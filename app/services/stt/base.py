"""Speech-to-text provider abstraction (faster-whisper default).

Audio is decoded to 16 kHz mono PCM via ffmpeg (available on the dev machine)
before transcription, so any input format in `audio_allowed_extensions` works.
The provider is lazily loaded — importing faster-whisper and the model happen
on first use, not at app import.
"""
from __future__ import annotations

import shutil
import subprocess
import tempfile
from abc import ABC, abstractmethod
from dataclasses import dataclass
from pathlib import Path

import httpx

from app.config import get_settings


class STTUnavailable(RuntimeError):
    """The STT backend cannot be loaded or failed to transcribe."""


@dataclass
class TranscriptionResult:
    text: str
    language: str = "en"
    duration_seconds: float = 0.0
    segments: list[str] = None  # type: ignore[assignment]

    def __post_init__(self) -> None:
        if self.segments is None:
            self.segments = []


class SpeechToTextProvider(ABC):
    name: str = "abstract"

    @abstractmethod
    def transcribe(self, audio_bytes: bytes, extension: str = "wav") -> TranscriptionResult:
        """Transcribe raw audio bytes. Raises STTUnavailable on failure."""

    @abstractmethod
    def available(self) -> bool:
        """Whether this backend is usable in this environment (cheap check)."""


class FasterWhisperProvider(SpeechToTextProvider):
    name = "faster_whisper"

    def __init__(self) -> None:
        s = get_settings()
        self.model_size = s.stt_model_size
        self.device = s.stt_device
        self.compute_type = s.stt_compute_type
        self.vad_enabled = s.vad_enabled
        self.vad_threshold = s.vad_threshold
        self._model = None

    def _ensure_model(self) -> None:
        if self._model is not None:
            return
        try:
            from faster_whisper import WhisperModel
        except ImportError as exc:  # pragma: no cover
            raise STTUnavailable("faster-whisper is not installed") from exc
        device = self.device
        compute_type = self.compute_type
        if device in ("auto", "cpu"):
            device = "cpu"
            if compute_type == "auto":
                compute_type = "int8"
        if device == "cuda" and compute_type == "auto":
            compute_type = "float16"
        try:
            self._model = WhisperModel(
                self.model_size, device=device, compute_type=compute_type
            )
        except Exception as exc:
            raise STTUnavailable(f"could not load faster-whisper model '{self.model_size}': {exc}") from exc

    def available(self) -> bool:
        return bool(shutil.which("ffmpeg")) and self.model_size in {
            "tiny",
            "base",
            "small",
            "medium",
            "large-v3",
        }

    def transcribe(self, audio_bytes: bytes, extension: str = "wav") -> TranscriptionResult:
        self._ensure_model()
        # Decode to 16 kHz mono wav in a temp file (faster-whisper's input format).
        with tempfile.TemporaryDirectory() as tmp:
            raw = Path(tmp, f"in.{extension or 'wav'}")
            raw.write_bytes(audio_bytes)
            wav = Path(tmp, "out.wav")
            dec = subprocess.run(
                [
                    "ffmpeg",
                    "-i",
                    str(raw),
                    "-ar",
                    "16000",
                    "-ac",
                    "1",
                    "-acodec",
                    "pcm_s16le",
                    "-y",
                    str(wav),
                ],
                capture_output=True,
            )
            if dec.returncode != 0:
                raise STTUnavailable(f"ffmpeg decode failed: {dec.stderr.decode(errors='ignore')[-300:]}")

            model = self._model
            segments, info = model.transcribe(
                str(wav),
                language=None,
                vad_filter=self.vad_enabled,
                vad_parameters=dict(threshold=self.vad_threshold),
            )
            text_parts = [seg.text.strip() for seg in segments if seg.text and seg.text.strip()]
            return TranscriptionResult(
                text=" ".join(text_parts),
                language=info.language or "en",
                duration_seconds=float(info.duration or 0.0),
                segments=text_parts,
            )


class NoopProvider(SpeechToTextProvider):
    """Used only when STT is explicitly disabled; makes availability explicit."""

    name = "none"

    def available(self) -> bool:
        return False

    def transcribe(self, audio_bytes: bytes, extension: str = "wav") -> TranscriptionResult:
        raise STTUnavailable("speech-to-text is disabled in this environment")


def get_stt_provider() -> SpeechToTextProvider:
    s = get_settings()
    if s.stt_provider == "faster_whisper":
        return FasterWhisperProvider()
    raise STTUnavailable(f"unknown stt_provider: {s.stt_provider}")


__all__ = [
    "STTUnavailable",
    "SpeechToTextProvider",
    "TranscriptionResult",
    "get_stt_provider",
    "FasterWhisperProvider",
    "NoopProvider",
]
