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
  Alert,
} from '../components/UI';
import {
  Settings,
  Bell,
  Shield,
  Palette,
  Globe,
  Database,
  Server,
  Key,
  Mail,
  Save,
  Loader2,
  TestTube,
  CheckCircle,
  XCircle,
  RefreshCw,
  Moon,
  Sun,
  Monitor,
} from 'lucide-react';
import type { AppSettings, User } from '../types';
import { clsx } from 'clsx';

export function Settings() {
  const { user, hasRole, refreshUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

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

  const [notifications, setNotifications] = useState({
    email_enabled: true,
    email_on_ticket_created: true,
    email_on_ticket_assigned: true,
    email_on_escalation: true,
    email_on_sla_breach: true,
    webhook_enabled: false,
    webhook_url: '',
    webhook_events: [] as string[],
  });

  const [security, setSecurity] = useState({
    mfa_enabled: false,
    mfa_method: 'totp' as 'totp' | 'email',
    password_min_length: 8,
    password_require_uppercase: true,
    password_require_lowercase: true,
    password_require_numbers: true,
    password_require_symbols: false,
    session_timeout_minutes: 30,
    max_failed_attempts: 5,
    lockout_duration_minutes: 15,
    api_rate_limit: 100,
  });

  const [appearance, setAppearance] = useState({
    theme: 'system' as 'light' | 'dark' | 'system',
    primary_color: 'blue',
    compact_mode: false,
    sidebar_collapsed: false,
    animations_enabled: true,
  });

  const [integrations, setIntegrations] = useState({
    ollama_url: 'http://localhost:11434',
    ollama_model: 'qwen3:8b',
    redis_url: '',
    sentry_dsn: '',
    slack_webhook: '',
    teams_webhook: '',
  });

  const fetchAllSettings = useCallback(async () => {
    try {
      setLoading(true);
      const [general, notif, sec, appear, integ] = await Promise.all([
        api.getSettings(),
        api.getNotificationSettings(),
        api.getSecuritySettings(),
        api.getAppearanceSettings(),
        api.getIntegrationSettings(),
      ]);
      setGeneralSettings(general);
      setNotifications(notif);
      setSecurity(sec);
      setAppearance(appear);
      setIntegrations(integ);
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

  const handleSaveNotifications = async () => {
    setSaving('notifications');
    setError(null);
    setSuccess(null);
    try {
      await api.updateNotificationSettings(notifications);
      setSuccess('Notification settings saved successfully');
    } catch (err) {
      console.error('Failed to save notification settings:', err);
      setError('Failed to save notification settings');
    } finally {
      setSaving(null);
    }
  };

  const handleSaveSecurity = async () => {
    setSaving('security');
    setError(null);
    setSuccess(null);
    try {
      await api.updateSecuritySettings(security);
      setSuccess('Security settings saved successfully');
    } catch (err) {
      console.error('Failed to save security settings:', err);
      setError('Failed to save security settings');
    } finally {
      setSaving(null);
    }
  };

  const handleSaveAppearance = async () => {
    setSaving('appearance');
    setError(null);
    setSuccess(null);
    try {
      await api.updateAppearanceSettings(appearance);
      setSuccess('Appearance settings saved successfully');
      // Apply theme immediately
      applyTheme(appearance.theme);
    } catch (err) {
      console.error('Failed to save appearance settings:', err);
      setError('Failed to save appearance settings');
    } finally {
      setSaving(null);
    }
  };

  const handleSaveIntegrations = async () => {
    setSaving('integrations');
    setError(null);
    setSuccess(null);
    try {
      await api.updateIntegrationSettings(integrations);
      setSuccess('Integration settings saved successfully');
    } catch (err) {
      console.error('Failed to save integration settings:', err);
      setError('Failed to save integration settings');
    } finally {
      setSaving(null);
    }
  };

  const handleTestWebhook = async () => {
    if (!notifications.webhook_url) {
      setError('Please enter a webhook URL first');
      return;
    }
    setTesting('webhook');
    setError(null);
    setSuccess(null);
    try {
      await api.testWebhook(notifications.webhook_url);
      setSuccess('Webhook test successful');
    } catch (err) {
      console.error('Webhook test failed:', err);
      setError('Webhook test failed');
    } finally {
      setTesting(null);
    }
  };

  const handleTestOllama = async () => {
    setTesting('ollama');
    setError(null);
    setSuccess(null);
    try {
      await api.testOllamaConnection(integrations.ollama_url, integrations.ollama_model);
      setSuccess('Ollama connection test successful');
    } catch (err) {
      console.error('Ollama test failed:', err);
      setError('Ollama connection test failed');
    } finally {
      setTesting(null);
    }
  };

  const applyTheme = (theme: 'light' | 'dark' | 'system') => {
    const root = document.documentElement;
    if (theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.classList.toggle('dark', prefersDark);
    } else {
      root.classList.toggle('dark', theme === 'dark');
    }
  };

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
          System Settings
        </h1>
        <p className="text-voxera-blue-light/60 mt-1">Configure application behavior, integrations, and preferences</p>
      </div>

      {error && (
        <Alert variant="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert variant="success" onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      <Tabs defaultValue="general" className="w-full">
        <Tabs.List className="grid w-full grid-cols-5">
          <Tabs.Trigger value="general" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            General
          </Tabs.Trigger>
          <Tabs.Trigger value="notifications" className="flex items-center gap-2">
            <Bell className="w-4 h-4" />
            Notifications
          </Tabs.Trigger>
          <Tabs.Trigger value="security" className="flex items-center gap-2">
            <Shield className="w-4 h-4" />
            Security
          </Tabs.Trigger>
          <Tabs.Trigger value="appearance" className="flex items-center gap-2">
            <Palette className="w-4 h-4" />
            Appearance
          </Tabs.Trigger>
          <Tabs.Trigger value="integrations" className="flex items-center gap-2">
            <Server className="w-4 h-4" />
            Integrations
          </Tabs.Trigger>
        </Tabs.List>

        {/* General Settings */}
        <Tabs.Content value="general" className="space-y-6 mt-6">
          <Card variant="glass" padding="lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-voxera-blue" />
                General Application Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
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
                  <Select
                    value={generalSettings.timezone}
                    onChange={(e) => setGeneralSettings({ ...generalSettings, timezone: e.target.value })}
                    options={[
                      { value: 'UTC', label: 'UTC' },
                      { value: 'America/New_York', label: 'Eastern Time (US)' },
                      { value: 'America/Chicago', label: 'Central Time (US)' },
                      { value: 'America/Denver', label: 'Mountain Time (US)' },
                      { value: 'America/Los_Angeles', label: 'Pacific Time (US)' },
                      { value: 'Europe/London', label: 'London' },
                      { value: 'Europe/Paris', label: 'Paris' },
                      { value: 'Asia/Tokyo', label: 'Tokyo' },
                      { value: 'Asia/Shanghai', label: 'Shanghai' },
                      { value: 'Australia/Sydney', label: 'Sydney' },
                    ]}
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

              <div className="space-y-4 pt-4 border-t border-white/10">
                <h4 className="text-lg font-semibold text-white">Feature Toggles</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
              </div>

              <div className="flex gap-3 pt-4">
                <Button onClick={handleSaveGeneral} disabled={saving === 'general'} leftIcon={<Save className="w-4 h-4" />}>
                  {saving === 'general' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save General Settings'}
                </Button>
              </div>
            </CardContent          </Card>
        </Tabs.Content>

        {/* Notifications */}
        <Tabs.Content value="notifications" className="space-y-6 mt-6">
          <Card variant="glass" padding="lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-yellow-400" />
                Email Notifications
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <label className="flex items-center gap-3 cursor-pointer">
                  <Switch
                    checked={notifications.email_enabled}
                    onChange={(checked) => setNotifications({ ...notifications, email_enabled: checked })}
                  />
                  <span className="text-white font-medium">Enable Email Notifications</span>
                </label>
              </div>

              {notifications.email_enabled && (
                <div className="space-y-4 ml-6 pl-4 border-l-2 border-voxera-blue-light/20">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <Switch
                      checked={notifications.email_on_ticket_created}
                      onChange={(checked) => setNotifications({ ...notifications, email_on_ticket_created: checked })}
                    />
                    <span className="text-white">New Ticket Created</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <Switch
                      checked={notifications.email_on_ticket_assigned}
                      onChange={(checked) => setNotifications({ ...notifications, email_on_ticket_assigned: checked })}
                    />
                    <span className="text-white">Ticket Assigned to Me</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <Switch
                      checked={notifications.email_on_escalation}
                      onChange={(checked) => setNotifications({ ...notifications, email_on_escalation: checked })}
                    />
                    <span className="text-white">Escalation Triggered</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <Switch
                      checked={notifications.email_on_sla_breach}
                      onChange={(checked) => setNotifications({ ...notifications, email_on_sla_breach: checked })}
                    />
                    <span className="text-white">SLA Breach Warning</span>
                  </label>
                </div>
              )}

              <div className="pt-4 border-t border-white/10">
                <h4 className="text-lg font-semibold text-white mb-4">Webhook Notifications</h4>
                <div className="space-y-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <Switch
                      checked={notifications.webhook_enabled}
                      onChange={(checked) => setNotifications({ ...notifications, webhook_enabled: checked })}
                    />
                    <span className="text-white font-medium">Enable Webhook Notifications</span>
                  </label>

                  {notifications.webhook_enabled && (
                    <div className="space-y-4 ml-6 pl-4 border-l-2 border-voxera-blue-light/20">
                      <div>
                        <label className="block text-sm font-medium text-voxera-blue-light mb-2">Webhook URL</label>
                        <Input
                          value={notifications.webhook_url}
                          onChange={(e) => setNotifications({ ...notifications, webhook_url: e.target.value })}
                          placeholder="https://your-webhook-endpoint.com"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-voxera-blue-light mb-2">Events to Send</label>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                          {[
                            'ticket.created',
                            'ticket.updated',
                            'ticket.assigned',
                            'ticket.escalated',
                            'conversation.started',
                            'conversation.ended',
                            'escalation.created',
                            'sla.breach',
                          ].map(event => (
                            <label key={event} className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={notifications.webhook_events.includes(event)}
                                onChange={(e) => setNotifications({
                                  ...notifications,
                                  webhook_events: e.target.checked
                                    ? [...notifications.webhook_events, event]
                                    : notifications.webhook_events.filter(e => e !== event)
                                })}
                              />
                              <span className="text-sm text-white">{event}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <Button
                          variant="secondary"
                          onClick={handleTestWebhook}
                          disabled={testing === 'webhook' || !notifications.webhook_url}
                          leftIcon={testing === 'webhook' ? <Loader2 className="w-4 h-4 animate-spin" /> : <TestTube className="w-4 h-4" />}
                        >
                          {testing === 'webhook' ? 'Testing...' : 'Test Webhook'}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button onClick={handleSaveNotifications} disabled={saving === 'notifications'} leftIcon={<Save className="w-4 h-4" />}>
                  {saving === 'notifications' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Notification Settings'}
                </Button>
              </div>
            </CardContent          </Card>
        </Tabs.Content>

        {/* Security */}
        <Tabs.Content value="security" className="space-y-6 mt-6">
          <Card variant="glass" padding="lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-green-400" />
                Security Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h4 className="text-lg font-semibold text-white">Multi-Factor Authentication</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <Switch
                      checked={security.mfa_enabled}
                      onChange={(checked) => setSecurity({ ...security, mfa_enabled: checked })}
                    />
                    <span className="text-white">Enable MFA for All Users</span>
                  </label>
                  <div>
                    <label className="block text-sm font-medium text-voxera-blue-light mb-2">MFA Method</label>
                    <Select
                      value={security.mfa_method}
                      onChange={(e) => setSecurity({ ...security, mfa_method: e.target.value as any })}
                      options={[
                        { value: 'totp', label: 'TOTP (Authenticator App)' },
                        { value: 'email', label: 'Email Code' },
                      ]}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 space-y-4">
                <h4 className="text-lg font-semibold text-white">Password Policy</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-voxera-blue-light mb-2">Minimum Length: {security.password_min_length}</label>
                    <input
                      type="range"
                      min="6"
                      max="32"
                      step="1"
                      value={security.password_min_length}
                      onChange={(e) => setSecurity({ ...security, password_min_length: parseInt(e.target.value) })}
                      className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={security.password_require_uppercase}
                      onChange={(e) => setSecurity({ ...security, password_require_uppercase: e.target.checked })}
                    />
                    <span className="text-sm text-white">Require Uppercase</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={security.password_require_lowercase}
                      onChange={(e) => setSecurity({ ...security, password_require_lowercase: e.target.checked })}
                    />
                    <span className="text-sm text-white">Require Lowercase</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={security.password_require_numbers}
                      onChange={(e) => setSecurity({ ...security, password_require_numbers: e.target.checked })}
                    />
                    <span className="text-sm text-white">Require Numbers</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={security.password_require_symbols}
                      onChange={(e) => setSecurity({ ...security, password_require_symbols: e.target.checked })}
                    />
                    <span className="text-sm text-white">Require Symbols</span>
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 space-y-4">
                <h4 className="text-lg font-semibold text-white">Session & Rate Limiting</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-voxera-blue-light mb-2">Session Timeout (minutes): {security.session_timeout_minutes}</label>
                    <input
                      type="range"
                      min="5"
                      max="480"
                      step="5"
                      value={security.session_timeout_minutes}
                      onChange={(e) => setSecurity({ ...security, session_timeout_minutes: parseInt(e.target.value) })}
                      className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-voxera-blue-light mb-2">Max Failed Attempts: {security.max_failed_attempts}</label>
                    <input
                      type="range"
                      min="3"
                      max="20"
                      step="1"
                      value={security.max_failed_attempts}
                      onChange={(e) => setSecurity({ ...security, max_failed_attempts: parseInt(e.target.value) })}
                      className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-voxera-blue-light mb-2">Lockout Duration (minutes): {security.lockout_duration_minutes}</label>
                    <input
                      type="range"
                      min="5"
                      max="120"
                      step="5"
                      value={security.lockout_duration_minutes}
                      onChange={(e) => setSecurity({ ...security, lockout_duration_minutes: parseInt(e.target.value) })}
                      className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-sm font-medium text-voxera-blue-light mb-2">API Rate Limit (requests/min): {security.api_rate_limit}</label>
                    <input
                      type="range"
                      min="10"
                      max="1000"
                      step="10"
                      value={security.api_rate_limit}
                      onChange={(e) => setSecurity({ ...security, api_rate_limit: parseInt(e.target.value) })}
                      className="w-full h-2 bg-voxera-charcoal rounded-lg appearance-none accent-voxera-blue"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button onClick={handleSaveSecurity} disabled={saving === 'security'} leftIcon={<Save className="w-4 h-4" />}>
                  {saving === 'security' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Security Settings'}
                </Button>
              </div>
            </CardContent          </Card>
        </Tabs.Content>

        {/* Appearance */}
        <Tabs.Content value="appearance" className="space-y-6 mt-6">
          <Card variant="glass" padding="lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="w-5 h-5 text-violet-400" />
                Appearance & UI Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-voxera-blue-light mb-2">Theme</label>
                  <Select
                    value={appearance.theme}
                    onChange={(e) => setAppearance({ ...appearance, theme: e.target.value as any })}
                    options={[
                      { value: 'light', label: 'Light' },
                      { value: 'dark', label: 'Dark' },
                      { value: 'system', label: 'System' },
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-voxera-blue-light mb-2">Primary Color</label>
                  <Select
                    value={appearance.primary_color}
                    onChange={(e) => setAppearance({ ...appearance, primary_color: e.target.value })}
                    options={[
                      { value: 'blue', label: 'Blue' },
                      { value: 'violet', label: 'Violet' },
                      { value: 'green', label: 'Green' },
                      { value: 'orange', label: 'Orange' },
                      { value: 'red', label: 'Red' },
                    ]}
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 space-y-4">
                <h4 className="text-lg font-semibold text-white">UI Preferences</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <Switch
                      checked={appearance.compact_mode}
                      onChange={(checked) => setAppearance({ ...appearance, compact_mode: checked })}
                    />
                    <span className="text-white">Compact Mode</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <Switch
                      checked={appearance.sidebar_collapsed}
                      onChange={(checked) => setAppearance({ ...appearance, sidebar_collapsed: checked })}
                    />
                    <span className="text-white">Collapse Sidebar by Default</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <Switch
                      checked={appearance.animations_enabled}
                      onChange={(checked) => setAppearance({ ...appearance, animations_enabled: checked })}
                    />
                    <span className="text-white">Enable Animations</span>
                  </label>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button onClick={handleSaveAppearance} disabled={saving === 'appearance'} leftIcon={<Save className="w-4 h-4" />}>
                  {saving === 'appearance' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Appearance Settings'}
                </Button>
              </div>
            </CardContent          </Card>
        </Tabs.Content>

        {/* Integrations */}
        <Tabs.Content value="integrations" className="space-y-6 mt-6">
          <Card variant="glass" padding="lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Server className="w-5 h-5 text-blue-400" />
                External Integrations
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-voxera-blue-light mb-2">Ollama URL</label>
                  <Input
                    value={integrations.ollama_url}
                    onChange={(e) => setIntegrations({ ...integrations, ollama_url: e.target.value })}
                    placeholder="http://localhost:11434"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-voxera-blue-light mb-2">Ollama Model</label>
                  <Input
                    value={integrations.ollama_model}
                    onChange={(e) => setIntegrations({ ...integrations, ollama_model: e.target.value })}
                    placeholder="qwen3:8b"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-voxera-blue-light mb-2">Redis URL (optional)</label>
                  <Input
                    value={integrations.redis_url}
                    onChange={(e) => setIntegrations({ ...integrations, redis_url: e.target.value })}
                    placeholder="redis://localhost:6379"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-voxera-blue-light mb-2">Sentry DSN (optional)</label>
                  <Input
                    value={integrations.sentry_dsn}
                    onChange={(e) => setIntegrations({ ...integrations, sentry_dsn: e.target.value })}
                    placeholder="https://xxx@sentry.io/xxx"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-voxera-blue-light mb-2">Slack Webhook (optional)</label>
                  <Input
                    value={integrations.slack_webhook}
                    onChange={(e) => setIntegrations({ ...integrations, slack_webhook: e.target.value })}
                    placeholder="https://hooks.slack.com/services/..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-voxera-blue-light mb-2">Teams Webhook (optional)</label>
                  <Input
                    value={integrations.teams_webhook}
                    onChange={(e) => setIntegrations({ ...integrations, teams_webhook: e.target.value })}
                    placeholder="https://outlook.office.com/webhook/..."
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  variant="secondary"
                  onClick={handleTestOllama}
                  disabled={testing === 'ollama'}
                  leftIcon={testing === 'ollama' ? <Loader2 className="w-4 h-4 animate-spin" /> : <TestTube className="w-4 h-4" />}
                >
                  {testing === 'ollama' ? 'Testing...' : 'Test Ollama Connection'}
                </Button>
                <Button onClick={handleSaveIntegrations} disabled={saving === 'integrations'} leftIcon={<Save className="w-4 h-4" />}>
                  {saving === 'integrations' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Integration Settings'}
                </Button>
              </div>
            </CardContent          </Card>
        </Tabs.Content>
      </Tabs>
    </div>
  );
}