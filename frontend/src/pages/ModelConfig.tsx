import React, { useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Input,
  Select,
  Modal,
  Spinner,
  Switch,
  Textarea,
  Tabs,
  Badge,
} from '../components/UI';
import {
  Settings,
  Brain,
  Database,
  Mic,
  Volume2,
  Save,
  Loader2,
  TestTube,
  CheckCircle,
  XCircle,
  RefreshCw,
  Zap,
  Cpu,
  Gpu,
} from 'lucide-react';
import type { ModelConfig, EmbeddingConfig, STTConfig, TTSConfig, AppSettings } from '../types';
import { clsx } from 'clsx';

export function ModelConfig() {
  const { hasRole } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [llmConfig, setLlmConfig] = useState<ModelConfig>({
    provider: 'ollama',
    model: 'qwen3:8b',
    base_url: 'http://localhost:11434',
    temperature: 0.2,
    max_tokens: 1024,
    timeout_seconds: 60,
    top_p: 0.9,
    top_k: 40,
    repeat_penalty: 1.1,
    num_ctx: 4096,
    num_gpu: -1,
    num_thread: 0,
  });

  const [embeddingConfig, setEmbeddingConfig] = useState<EmbeddingConfig>({
    provider: 'fastembed',
    model: 'BAAI/bge-small-en-v1.5',
    dimensions: 384,
    batch_size: 32,
    normalize: true,
    cache_dir: './data/models',
  });

  const [sttConfig, setSttConfig] = useState<STTConfig>({
    provider: 'faster_whisper',
    model: 'base',
    device: 'cpu',
    compute_type: 'int8',
    language: 'en',
    beam_size: 5,
    vad_filter: true,
    download_root: './data/models',
  });

  const [ttsConfig, setTtsConfig] = useState<TTSConfig>({
    provider: 'piper',
    voice: 'en_US-lessac-medium',
    speaker_id: 0,
    length_scale: 1.0,
    noise_scale: 0.667,
    noise_w: 0.8,
    sample_rate: 22050,
    download_dir: './data/voices',
  });

  const [generalSettings, setGeneralSettings] = useState<AppSettings>({
    app_name: 'Voxera AI',
    default_language: 'en',
    timezone: 'UTC',
    session_timeout_minutes: 30,
    max_conversation_turns: 20,
    enable_voice: true,
    enable_rag: true,
    enable_escalation: true,
    log_level: 'INFO',
    maintenance_mode: false,
  });

  const fetchAllSettings = useCallback(async () => {
    try {
      setLoading(true);
      const [llm, embedding, stt, tts, general] = await Promise.all([
        api.getModelConfig(),
        api.getEmbeddingConfig(),
        api.getSttConfig(),
        api.getTtsConfig(),
        api.getSettings(),
      ]);
      setLlmConfig(llm);
      setEmbeddingConfig(embedding);
      setSttConfig(stt);
      setTtsConfig(tts);
      setGeneralSettings(general);
    } catch (err) {
      console.error('Failed to load settings:', err);
      setError('Failed to load settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllSettings();
  }, [fetchAllSettings]);

  const handleSaveLlm = async () => {
    setSaving('llm');
    setError(null);
    setSuccess(null);
    try {
      await api.updateModelConfig(llmConfig);
      setSuccess('LLM configuration saved successfully');
    } catch (err) {
      console.error('Failed to save LLM config:', err);
      setError('Failed to save LLM configuration');
    } finally {
      setSaving(null);
    }
  };

  const handleSaveEmbedding = async () => {
    setSaving('embedding');
    setError(null);
    setSuccess(null);
    try {
      await api.updateEmbeddingConfig(embeddingConfig);
      setSuccess('Embedding configuration saved successfully');
    } catch (err) {
      console.error('Failed to save embedding config:', err);
      setError('Failed to save embedding configuration');
    } finally {
      setSaving(null);
    }
  };

  const handleSaveStt = async () => {
    setSaving('stt');
    setError(null);
    setSuccess(null);
    try {
      await api.updateSttConfig(sttConfig);
      setSuccess('STT configuration saved successfully');
    } catch (err) {
      console.error('Failed to save STT config:', err);
      setError('Failed to save STT configuration');
    } finally {
      setSaving(null);
    }
  };

  const handleSaveTts = async () => {
    setSaving('tts');
    setError(null);
    setSuccess(null);
    try {
      await api.updateTtsConfig(ttsConfig);
      setSuccess('TTS configuration saved successfully');
    } catch (err) {
      console.error('Failed to save TTS config:', err);
      setError('Failed to save TTS configuration');
    } finally {
      setSaving(null);
    }
  };

  const handleSaveGeneral = async () => {
    setSaving('general');
    setError(null);
    setSuccess(null);
    try {
      await api.updateSettings(generalSettings);
      setSuccess('General settings saved successfully');
    } catch (err) {
      console.error('Failed to save general settings:', err);
      setError('Failed to save general settings');
    } finally {
      setSaving(null);
    }
  };

  const handleTestLlm = async () => {
    setTesting('llm');
    setError(null);
    setSuccess(null);
    try {
      const result = await api.testModelConfig(llmConfig);
      setSuccess(`LLM test successful: ${result.response?.slice(0, 100)}...`);
    } catch (err) {
      console.error('LLM test failed:', err);
      setError('LLM test failed - check configuration');
    } finally {
      setTesting(null);
    }
  };

  const handleTestEmbedding = async () => {
    setTesting('embedding');
    setError(null);
    setSuccess(null);
    try {
      const result = await api.testEmbeddingConfig(embeddingConfig);
      setSuccess(`Embedding test successful: ${result.dimensions}d vector generated`);
    } catch (err) {
      console.error('Embedding test failed:', err);
      setError('Embedding test failed - check configuration');
    } finally {
      setTesting(null);
    }
  };

  const handleTestStt = async () => {
    setTesting('stt');
    setError(null);
    setSuccess(null);
    try {
      const result = await api.testSttConfig(sttConfig);
      setSuccess(`STT test successful: model loaded`);
    } catch (err) {
      console.error('STT test failed:', err);
      setError('STT test failed - check configuration');
    } finally {
      setTesting(null);
    }
  };

  const handleTestTts = async () => {
    setTesting('tts');
    setError(null);
    setSuccess(null);
    try {
      const result = await api.testTtsConfig(ttsConfig);
      setSuccess(`TTS test successful: audio generated`);
    } catch (err) {
      console.error('TTS test failed:', err);
      setError('TTS test failed - check configuration');
    } finally {
      setTesting(null);
    }
  };

  const formatNumber = (val: number) => val.toString();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <Settings className="w-7 h-7 text-voxera-blue" />
          Model & Provider Configuration
        </h1>
        <p className="text-voxera-blue-light/60 mt-1">Configure AI models, embeddings, STT, and TTS providers</p>
      </div>

      {error && (
        <div className="p-4 bg-red-900/30 border border-red-500/30 rounded-lg text-red-300 flex items-center justify-between">
          <span>{error}</span>
          <Button variant="ghost" size="sm" onClick={() => setError(null)}>
            <XCircle className="w-4 h-4" />
          </Button>
        </div>
      )}

      {success && (
        <div className="p-4 bg-green-900/30 border border-green-500/30 rounded-lg text-green-300 flex items-center justify-between">
          <span>{success}</span>
          <Button variant="ghost" size="sm" onClick={() => setSuccess(null)}>
            <XCircle className="w-4 h-4" />
          </Button>
        </div>
      )}

      <Tabs defaultValue="llm" className="w-full">
        <Tabs.List className="grid w-full grid-cols-5">
          <Tabs.Trigger value="llm" className="flex items-center gap-2">
            <Brain className="w-4 h-4" />
            LLM
          </Tabs.Trigger>
          <Tabs.Trigger value="embedding" className="flex items-center gap-2">
            <Database className="w-4 h-4" />
            Embeddings
          </Tabs.Trigger>
          <Tabs.Trigger value="stt" className="flex items-center gap-2">
            <Mic className="w-4 h-4" />
            STT
          </Tabs.Trigger>
          <Tabs.Trigger value="tts" className="flex items-center gap-2">
            <Volume2 className="w-4 h-4" />
            TTS
          </Tabs.Trigger>
          <Tabs.Trigger value="general" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            General
          </Tabs.Trigger>
        </Tabs.List>

        {/* LLM Config */}
        <Tabs.Content value="llm" className="space-y-6 mt-6">
          <Card variant="glass" padding="lg">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Brain className="w-5 h-5 text-voxera-blue" />
                Large Language Model
              </h3>
              <Badge variant={llmConfig.provider === 'ollama' ? 'success' : 'default'}>
                {llmConfig.provider.toUpperCase()}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Provider</label>
                <Select
                  value={llmConfig.provider}
                  onChange={(e) => setLlmConfig({ ...llmConfig, provider: e.target.value as any })}
                  options={[
                    { value: 'ollama', label: 'Ollama (Local)' },
                    { value: 'openai', label: 'OpenAI' },
                    { value: 'anthropic', label: 'Anthropic' },
                  ]}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Model</label>
                <Input
                  value={llmConfig.model}
                  onChange={(e) => setLlmConfig({ ...llmConfig, model: e.target.value })}
                  placeholder="e.g., qwen3:8b"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Base URL</label>
                <Input
                  value={llmConfig.base_url}
                  onChange={(e) => setLlmConfig({ ...llmConfig, base_url: e.target.value })}
                  placeholder="http://localhost:11434"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">API Key (if needed)</label>
                <Input
                  type="password"
                  value={llmConfig.api_key || ''}
                  onChange={(e) => setLlmConfig({ ...llmConfig, api_key: e.target.value })}
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Temperature: {llmConfig.temperature}</label>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={llmConfig.temperature}
                  onChange={(e) => setLlmConfig({ ...llmConfig, temperature: parseFloat(e.target.value) })}
                  className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Max Tokens: {llmConfig.max_tokens}</label>
                <input
                  type="range"
                  min="128"
                  max="8192"
                  step="128"
                  value={llmConfig.max_tokens}
                  onChange={(e) => setLlmConfig({ ...llmConfig, max_tokens: parseInt(e.target.value) })}
                  className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Top P: {llmConfig.top_p}</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={llmConfig.top_p}
                  onChange={(e) => setLlmConfig({ ...llmConfig, top_p: parseFloat(e.target.value) })}
                  className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Top K: {llmConfig.top_k}</label>
                <input
                  type="range"
                  min="1"
                  max="100"
                  step="1"
                  value={llmConfig.top_k}
                  onChange={(e) => setLlmConfig({ ...llmConfig, top_k: parseInt(e.target.value) })}
                  className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Repeat Penalty: {llmConfig.repeat_penalty}</label>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.05"
                  value={llmConfig.repeat_penalty}
                  onChange={(e) => setLlmConfig({ ...llmConfig, repeat_penalty: parseFloat(e.target.value) })}
                  className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Context Window: {llmConfig.num_ctx}</label>
                <input
                  type="range"
                  min="512"
                  max="32768"
                  step="512"
                  value={llmConfig.num_ctx}
                  onChange={(e) => setLlmConfig({ ...llmConfig, num_ctx: parseInt(e.target.value) })}
                  className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">GPU Layers (-1 = all)</label>
                <Input
                  type="number"
                  value={llmConfig.num_gpu}
                  onChange={(e) => setLlmConfig({ ...llmConfig, num_gpu: parseInt(e.target.value) })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Threads (0 = auto)</label>
                <Input
                  type="number"
                  value={llmConfig.num_thread}
                  onChange={(e) => setLlmConfig({ ...llmConfig, num_thread: parseInt(e.target.value) })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Timeout (seconds)</label>
                <Input
                  type="number"
                  value={llmConfig.timeout_seconds}
                  onChange={(e) => setLlmConfig({ ...llmConfig, timeout_seconds: parseInt(e.target.value) })}
                />
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <Button onClick={handleSaveLlm} disabled={saving === 'llm'} leftIcon={<Save className="w-4 h-4" />}>
                {saving === 'llm' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save LLM Config'}
              </Button>
              <Button variant="secondary" onClick={handleTestLlm} disabled={testing === 'llm'} leftIcon={<TestTube className="w-4 h-4" />}>
                {testing === 'llm' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Test Connection'}
              </Button>
            </div>
          </Card>

          {/* Ollama Models List */}
          <Card variant="glass" padding="lg">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Cpu className="w-5 h-5 text-voxera-violet" />
              Available Ollama Models
            </h3>
            <div className="grid gap-3" id="ollama-models">
              <div className="flex items-center justify-center py-8">
                <Spinner />
                <span className="ml-3 text-voxera-blue-light">Loading models...</span>
              </div>
            </div>
          </Card>
        </Tabs.Content>

        {/* Embedding Config */}
        <Tabs.Content value="embedding" className="space-y-6 mt-6">
          <Card variant="glass" padding="lg">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Database className="w-5 h-5 text-voxera-violet" />
                Embedding Model
              </h3>
              <Badge variant={embeddingConfig.provider === 'fastembed' ? 'success' : 'default'}>
                {embeddingConfig.provider.toUpperCase()}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Provider</label>
                <Select
                  value={embeddingConfig.provider}
                  onChange={(e) => setEmbeddingConfig({ ...embeddingConfig, provider: e.target.value as any })}
                  options={[
                    { value: 'fastembed', label: 'FastEmbed (Local ONNX)' },
                    { value: 'ollama', label: 'Ollama Embeddings' },
                    { value: 'openai', label: 'OpenAI Embeddings' },
                  ]}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Model</label>
                <Input
                  value={embeddingConfig.model}
                  onChange={(e) => setEmbeddingConfig({ ...embeddingConfig, model: e.target.value })}
                  placeholder="BAAI/bge-small-en-v1.5"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Dimensions: {embeddingConfig.dimensions}</label>
                <Input
                  type="number"
                  value={embeddingConfig.dimensions}
                  onChange={(e) => setEmbeddingConfig({ ...embeddingConfig, dimensions: parseInt(e.target.value) })}
                  readOnly
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Batch Size: {embeddingConfig.batch_size}</label>
                <input
                  type="range"
                  min="1"
                  max="128"
                  step="1"
                  value={embeddingConfig.batch_size}
                  onChange={(e) => setEmbeddingConfig({ ...embeddingConfig, batch_size: parseInt(e.target.value) })}
                  className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2 flex items-center gap-2">
                  Normalize Embeddings
                  <Switch
                    checked={embeddingConfig.normalize}
                    onChange={(checked) => setEmbeddingConfig({ ...embeddingConfig, normalize: checked })}
                  />
                </label>
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Cache Directory</label>
                <Input
                  value={embeddingConfig.cache_dir}
                  onChange={(e) => setEmbeddingConfig({ ...embeddingConfig, cache_dir: e.target.value })}
                  placeholder="./data/models"
                />
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <Button onClick={handleSaveEmbedding} disabled={saving === 'embedding'} leftIcon={<Save className="w-4 h-4" />}>
                {saving === 'embedding' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Embedding Config'}
              </Button>
              <Button variant="secondary" onClick={handleTestEmbedding} disabled={testing === 'embedding'} leftIcon={<TestTube className="w-4 h-4" />}>
                {testing === 'embedding' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Test Embedding'}
              </Button>
            </div>
          </Card>
        </Tabs.Content>

        {/* STT Config */}
        <Tabs.Content value="stt" className="space-y-6 mt-6">
          <Card variant="glass" padding="lg">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Mic className="w-5 h-5 text-green-400" />
                Speech to Text
              </h3>
              <Badge variant={sttConfig.provider === 'faster_whisper' ? 'success' : 'default'}>
                {sttConfig.provider.toUpperCase()}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Provider</label>
                <Select
                  value={sttConfig.provider}
                  onChange={(e) => setSttConfig({ ...sttConfig, provider: e.target.value as any })}
                  options={[
                    { value: 'faster_whisper', label: 'Faster Whisper (Local)' },
                    { value: 'whisper_cpp', label: 'Whisper.cpp' },
                  ]}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Model</label>
                <Select
                  value={sttConfig.model}
                  onChange={(e) => setSttConfig({ ...sttConfig, model: e.target.value })}
                  options={[
                    { value: 'tiny', label: 'Tiny (39 MB) - Fastest' },
                    { value: 'base', label: 'Base (74 MB) - Balanced' },
                    { value: 'small', label: 'Small (244 MB) - Better' },
                    { value: 'medium', label: 'Medium (769 MB) - Good' },
                    { value: 'large-v3', label: 'Large v3 (1550 MB) - Best' },
                  ]}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Device</label>
                <Select
                  value={sttConfig.device}
                  onChange={(e) => setSttConfig({ ...sttConfig, device: e.target.value as any })}
                  options={[
                    { value: 'cpu', label: 'CPU' },
                    { value: 'cuda', label: 'CUDA (GPU)' },
                  ]}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Compute Type</label>
                <Select
                  value={sttConfig.compute_type}
                  onChange={(e) => setSttConfig({ ...sttConfig, compute_type: e.target.value })}
                  options={[
                    { value: 'int8', label: 'INT8 (Fast, Lower Quality)' },
                    { value: 'int16', label: 'INT16' },
                    { value: 'float16', label: 'FP16 (GPU Recommended)' },
                    { value: 'float32', label: 'FP32 (Highest Quality)' },
                  ]}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Language</label>
                <Input
                  value={sttConfig.language}
                  onChange={(e) => setSttConfig({ ...sttConfig, language: e.target.value })}
                  placeholder="en"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Beam Size: {sttConfig.beam_size}</label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  step="1"
                  value={sttConfig.beam_size}
                  onChange={(e) => setSttConfig({ ...sttConfig, beam_size: parseInt(e.target.value) })}
                  className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-voxera-blue-light mb-2 flex items-center gap-2">
                  VAD Filter
                  <Switch
                    checked={sttConfig.vad_filter}
                    onChange={(checked) => setSttConfig({ ...sttConfig, vad_filter: checked })}
                  />
                </label>
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Download Root</label>
                <Input
                  value={sttConfig.download_root}
                  onChange={(e) => setSttConfig({ ...sttConfig, download_root: e.target.value })}
                  placeholder="./data/models"
                />
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <Button onClick={handleSaveStt} disabled={saving === 'stt'} leftIcon={<Save className="w-4 h-4" />}>
                {saving === 'stt' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save STT Config'}
              </Button>
              <Button variant="secondary" onClick={handleTestStt} disabled={testing === 'stt'} leftIcon={<TestTube className="w-4 h-4" />}>
                {testing === 'stt' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Test STT'}
              </Button>
            </div>
          </Card>
        </Tabs.Content>

        {/* TTS Config */}
        <Tabs.Content value="tts" className="space-y-6 mt-6">
          <Card variant="glass" padding="lg">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Volume2 className="w-5 h-5 text-yellow-400" />
                Text to Speech
              </h3>
              <Badge variant={ttsConfig.provider === 'piper' ? 'success' : 'default'}>
                {ttsConfig.provider.toUpperCase()}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Provider</label>
                <Select
                  value={ttsConfig.provider}
                  onChange={(e) => setTtsConfig({ ...ttsConfig, provider: e.target.value as any })}
                  options={[
                    { value: 'piper', label: 'Piper TTS (Local)' },
                    { value: 'coqui', label: 'Coqui TTS' },
                    { value: 'pyttsx3', label: 'pyttsx3 (System)' },
                  ]}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Voice</label>
                <Input
                  value={ttsConfig.voice}
                  onChange={(e) => setTtsConfig({ ...ttsConfig, voice: e.target.value })}
                  placeholder="en_US-lessac-medium"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Speaker ID: {ttsConfig.speaker_id}</label>
                <input
                  type="range"
                  min="0"
                  max="10"
                  step="1"
                  value={ttsConfig.speaker_id}
                  onChange={(e) => setTtsConfig({ ...ttsConfig, speaker_id: parseInt(e.target.value) })}
                  className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Length Scale: {ttsConfig.length_scale}</label>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.05"
                  value={ttsConfig.length_scale}
                  onChange={(e) => setTtsConfig({ ...ttsConfig, length_scale: parseFloat(e.target.value) })}
                  className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Noise Scale: {ttsConfig.noise_scale}</label>
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.05"
                  value={ttsConfig.noise_scale}
                  onChange={(e) => setTtsConfig({ ...ttsConfig, noise_scale: parseFloat(e.target.value) })}
                  className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Noise W: {ttsConfig.noise_w}</label>
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.05"
                  value={ttsConfig.noise_w}
                  onChange={(e) => setTtsConfig({ ...ttsConfig, noise_w: parseFloat(e.target.value) })}
                  className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Sample Rate: {ttsConfig.sample_rate} Hz</label>
                <Select
                  value={ttsConfig.sample_rate.toString()}
                  onChange={(e) => setTtsConfig({ ...ttsConfig, sample_rate: parseInt(e.target.value) })}
                  options={[
                    { value: '16000', label: '16 kHz' },
                    { value: '22050', label: '22.05 kHz' },
                    { value: '24000', label: '24 kHz' },
                    { value: '44100', label: '44.1 kHz' },
                  ]}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Download Directory</label>
                <Input
                  value={ttsConfig.download_dir}
                  onChange={(e) => setTtsConfig({ ...ttsConfig, download_dir: e.target.value })}
                  placeholder="./data/voices"
                />
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <Button onClick={handleSaveTts} disabled={saving === 'tts'} leftIcon={<Save className="w-4 h-4" />}>
                {saving === 'tts' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save TTS Config'}
              </Button>
              <Button variant="secondary" onClick={handleTestTts} disabled={testing === 'tts'} leftIcon={<TestTube className="w-4 h-4" />}>
                {testing === 'tts' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Test TTS'}
              </Button>
            </div>
          </Card>
        </Tabs.Content>

        {/* General Settings */}
        <Tabs.Content value="general" className="space-y-6 mt-6">
          <Card variant="glass" padding="lg">
            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
              <Settings className="w-5 h-5 text-voxera-blue" />
              General Application Settings
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Application Name</label>
                <Input
                  value={generalSettings.app_name}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, app_name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Default Language</label>
                <Input
                  value={generalSettings.default_language}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, default_language: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Timezone</label>
                <Input
                  value={generalSettings.timezone}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, timezone: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Session Timeout (minutes): {generalSettings.session_timeout_minutes}</label>
                <input
                  type="range"
                  min="5"
                  max="480"
                  step="5"
                  value={generalSettings.session_timeout_minutes}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, session_timeout_minutes: parseInt(e.target.value) })}
                  className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Max Conversation Turns: {generalSettings.max_conversation_turns}</label>
                <input
                  type="range"
                  min="5"
                  max="100"
                  step="1"
                  value={generalSettings.max_conversation_turns}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, max_conversation_turns: parseInt(e.target.value) })}
                  className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-2">Log Level</label>
                <Select
                  value={generalSettings.log_level}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, log_level: e.target.value as any })}
                  options={[
                    { value: 'DEBUG', label: 'Debug' },
                    { value: 'INFO', label: 'Info' },
                    { value: 'WARNING', label: 'Warning' },
                    { value: 'ERROR', label: 'Error' },
                  ]}
                />
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <Switch
                  checked={generalSettings.enable_voice}
                  onChange={(checked) => setGeneralSettings({ ...generalSettings, enable_voice: checked })}
                />
                <span className="text-white">Enable Voice Conversations</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <Switch
                  checked={generalSettings.enable_rag}
                  onChange={(checked) => setGeneralSettings({ ...generalSettings, enable_rag: checked })}
                />
                <span className="text-white">Enable RAG / Knowledge Base</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <Switch
                  checked={generalSettings.enable_escalation}
                  onChange={(checked) => setGeneralSettings({ ...generalSettings, enable_escalation: checked })}
                />
                <span className="text-white">Enable Escalation to Human</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <Switch
                  checked={generalSettings.maintenance_mode}
                  onChange={(checked) => setGeneralSettings({ ...generalSettings, maintenance_mode: checked })}
                />
                <span className="text-white text-red-400">Maintenance Mode (Read-only)</span>
              </label>
            </div>

            <div className="mt-6 flex gap-3">
              <Button onClick={handleSaveGeneral} disabled={saving === 'general'} leftIcon={<Save className="w-4 h-4" />}>
                {saving === 'general' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save General Settings'}
              </Button>
            </div>
          </Card>
        </Tabs.Content>
      </Tabs>
    </div>
  );
}