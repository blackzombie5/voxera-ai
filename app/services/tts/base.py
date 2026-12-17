"""Text-to-speech provider abstraction.

Primary: Piper (piper-tts, ONNX) — high quality, offline, returns WAV bytes
so audio can be streamed over WebSockets or saved. Voices are downloaded on
first use into `data/voices/` (a one-time, user-approved action; the path and
voice name come from settings).
Fallback: pyttsx3 (Windows SAPI / NSpeech / eSpeak) — always-available OS
speech; it speaks locally but cannot reliably be captured as bytes, so results
carry an explicit note when bytes are empty.
"""
from __future__ import annotations

import tempfile
import wave
from abc import ABC, abstractmethod
from dataclasses import dataclass
from pathlib import Path

import httpx

from app.config import BASE_DIR, get_settings


class TTSUnavailable(RuntimeError):
    pass


@dataclass
class TTSResult:
    audio_bytes: bytes
    format: str = "wav"  # wav | none
    mime: str = "audio/wav"
    voice: str = ""
    note: str = ""
    success: bool = True

    @property
    def has_audio(self) -> bool:
        return bool(self.audio_bytes)


class TextToSpeechProvider(ABC):
    name: str = "abstract"

    @abstractmethod
    def synthesize(self, text: str) -> TTSResult:
        """Synthesize `text` to audio. Raises TTSUnavailable on hard failure."""

    @abstractmethod
    def available(self) -> bool:
        """Cheap check that this backend can produce speech here."""


def _voice_paths(voice_name: str, data_dir: Path) -> tuple[Path, Path]:
    """Resolve onnx + config file paths under data_dir for a Piper voice."""
    d = data_dir / "voices" / voice_name
    return d / f"{voice_name}.onnx", d / f"{voice_name}.onnx.json"


def _hf_voice_urls(voice_name: str) -> tuple[str, str]:
    """HuggingFace piper-voices URLs for `voice_name` (e.g. en_US-lessac-medium).

    Layout: <lang>/<lang_code>/<name>/<quality>/<voice>.onnx
    """
    parts = voice_name.split("-")  # [en_US, lessac, medium]
    lang = parts[0] if len(parts) > 0 else "en_US"
    lang_code = lang.split("_")[0]
    name = parts[1] if len(parts) > 1 else "medium"
    quality = parts[2] if len(parts) > 2 else "medium"
    base = f"https://huggingface.co/rhassp/piper-voices/resolve/main/{lang_code}/{lang}/{name}/{quality}/{voice_name}"
    return f"{base}.onnx", f"{base}.onnx.json"


class PiperProvider(TextToSpeechProvider):
    name = "piper"

    def __init__(self) -> None:
        s = get_settings()
        self.voice_name = s.piper_voice_name
        self.voice_path = Path(s.piper_voice_path) if s.piper_voice_path else None
        self.data_dir = BASE_DIR / "data"
        self._voice = None
        self._model_path: Path | None = None
        self._config_path: Path | None = None

    def _ensure_voice(self) -> tuple[Path, Path]:
        if self._voice is not None:
            assert self._model_path and self._config_path
            return self._model_path, self._config_path
        model_path, config_path = self.voice_path, (self.voice_path.with_suffix(".onnx.json") if self.voice_path else None)
        if self.voice_path and self.voice_path.exists():
            model_path = self.voice_path
            config_path = model_path.with_suffix(".onnx.json")
            if not config_path.exists():
                # allow a single-file .onnx where config sits beside it
                alt = model_path.with_name(f"{model_path.stem}.json")
                config_path = alt if alt.exists() else None
        else:
            model_path, config_path = _voice_paths(self.voice_name, self.data_dir)
            model_path, config_path = self._download_voice(model_path, config_path)

        try:
            import piper_tts

            self._voice = piper_tts.PiperVoice.load(
                str(model_path), str(config_path) if config_path else None
            )
        except Exception as exc:
            raise TTSUnavailable(f"could not load Piper voice {model_path}: {exc}") from exc
        self._model_path, self._config_path = model_path, config_path
        return model_path, config_path

    def _download_voice(self, model_path: Path, config_path: Path | None) -> tuple[Path, Path]:
        """One-time download of the voice onnx + json into data/voices/."""
        if model_path.exists() and (config_path is None or config_path.exists()):
            return model_path, config_path or model_path
        model_url, cfg_url = _hf_voice_urls(self.voice_name)
        model_path.parent.mkdir(parents=True, exist_ok=True)
        with httpx.stream("GET", model_url, timeout=600.0) as r:
            r.raise_for_status()
            with open(model_path, "wb") as f:
                for chunk in r.iter_bytes():
                    f.write(chunk)
        if config_path is not None:
            cfg = httpx.get(cfg_url, timeout=120.0)
            cfg.raise_for_status()
            config_path.write_text(cfg.text, encoding="utf-8")
        return model_path, config_path or model_path

    def available(self) -> bool:
        try:
            import piper_tts  # noqa: F401

            return True
        except ImportError:
            return False

    def synthesize(self, text: str) -> TTSResult:
        if not text.strip():
            return TTSResult(b"", voice=self.voice_name, note="empty text", success=False)
        self._ensure_voice()
        voice = self._voice
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp_path = Path(tmp.name)
        try:
            with wave.open(str(tmp_path), "wb") as wf:
                voice.synthesize_wav(text, wf)
            return TTSResult(
                audio_bytes=tmp_path.read_bytes(),
                format="wav",
                mime="audio/wav",
                voice=self.voice_name,
            )
        except Exception as exc:
            raise TTSUnavailable(f"Piper synthesis failed: {exc}") from exc
        finally:
            tmp_path.unlink(missing_ok=True)


class Pyttsx3Provider(TextToSpeechProvider):
    """OS-speech fallback. `synthesize` speaks via the OS engine and returns
    empty bytes with a note, since SAPI/NSpeech can't be captured to bytes
    cross-platform. Use Piper when you need actual audio bytes."""

    name = "pyttsx3"

    def available(self) -> bool:
        try:
            import pyttsx3  # noqa: F401

            return True
        except Exception:
            return False

    def synthesize(self, text: str) -> TTSResult:
        if not text.strip():
            return TTSResult(b"", voice=self.name, note="empty text", success=False)
        try:
            import pyttsx3

            engine = pyttsx3.init()
            engine.say(text)
            engine.runAndWait()
            engine.stop()
            return TTSResult(b"", format="none", mime="application/octet-stream",
                             voice=self.name, note="spoken via OS engine (no bytes)")
        except Exception as exc:
            raise TTSUnavailable(f"pyttsx3 synthesis failed: {exc}") from exc


def get_tts_provider() -> TextToSpeechProvider:
    s = get_settings()
    if s.tts_provider == "piper" and PiperProvider().available():
        return PiperProvider()
    if Pyttsx3Provider().available():
        return Pyttsx3Provider()
    if s.tts_provider == "pyttsx3":
        return Pyttsx3Provider()
    return PiperProvider()


__all__ = [
    "TTSUnavailable",
    "TTSResult",
    "TextToSpeechProvider",
    "PiperProvider",
    "Pyttsx3Provider",
    "get_tts_provider",
]
