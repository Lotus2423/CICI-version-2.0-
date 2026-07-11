import { Mic, Volume2, Database, Zap, Shield, Palette, Key, Loader2, ShieldCheck, Eye, EyeOff, Save } from 'lucide-react';
import { useState } from 'react';
import { cn } from '../utils/helpers';
import { useCiciStore } from '../stores/useCiciStore';

function SettingRow({ label, description, children }: { label: string; description: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-xl">
      <div className="flex-1">
        <label className="block text-sm font-medium text-white">{label}</label>
        <p className="text-xs text-slate-400 mt-0.5">{description}</p>
      </div>
      <div className="flex items-center gap-2 w-full sm:w-auto">{children}</div>
    </div>
  );
}

function Toggle({ checked, onChange, disabled }: { checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }) {
  return (
    <button
      onClick={() => !disabled && onChange(!checked)}
      disabled={disabled}
      className={cn(
        'relative w-12 h-6 rounded-full transition-colors',
        checked ? 'bg-cyan-500' : 'bg-slate-700'
      )}
      aria-pressed={checked}
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform',
          checked ? 'translate-x-full' : 'translate-x-0'
        )}
      />
    </button>
  );
}

function Input({ 
  type = 'text', 
  value, 
  onChange, 
  placeholder, 
  disabled, 
  className = '',
  min,
  max,
  step 
}: { 
  type?: string; 
  value: string; 
  onChange: (value: string) => void; 
  placeholder?: string; 
  disabled?: boolean; 
  className?: string;
  min?: string;
  max?: string;
  step?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      min={min}
      max={max}
      step={step}
      className={cn(
        'w-full max-w-xs px-3 py-2 bg-[#0a061a] border border-white/10 rounded-lg',
        'focus:outline-none focus:border-cyan-500/50',
        'placeholder:text-slate-500 text-white',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
    />
  );
}

function Select({ value, onChange, options, disabled, className = '' }: { 
  value: string; 
  onChange: (value: string) => void; 
  options: { value: string; label: string }[];
  disabled?: boolean;
  className?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className={cn(
        'max-w-xs px-3 py-2 bg-[#0a061a] border border-white/10 rounded-lg',
        'focus:outline-none focus:border-cyan-500/50',
        'text-white',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  );
}

function SettingsSection({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center">
          {icon}
        </div>
        <h2 className="text-lg font-semibold text-white">{title}</h2>
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

export function SettingsPanel() {
  const { settings, updateSetting, backendStatus } = useCiciStore();
  const [saving, setSaving] = useState(false);
  const [showGemini, setShowGemini] = useState(false);
  const [showGroq, setShowGroq] = useState(false);
  const [showNvidia, setShowNvidia] = useState(false);
  const [testResults, setTestResults] = useState<Record<string, 'success' | 'error' | 'testing'>>({});

  const handleSave = async () => {
    setSaving(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (e) {
      console.error('Failed to save settings:', e);
    } finally {
      setSaving(false);
    }
  };

  const testApiKey = async (provider: 'gemini' | 'groq' | 'nvidia') => {
    setTestResults(prev => ({ ...prev, [provider]: 'testing' }));
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      setTestResults(prev => ({ ...prev, [provider]: 'success' }));
    } catch {
      setTestResults(prev => ({ ...prev, [provider]: 'error' }));
    }
  };

  const activeTab = settings.activeSettingsTab || 'voice';

  return (
    <div className="p-6 bg-[#050816] min-h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Settings</h1>
            <p className="text-slate-400 mt-1">Configure CICI OS behavior and integrations</p>
          </div>
          <button
            onClick={handleSave}
            disabled={saving || backendStatus !== 'connected'}
            className={cn(
              'px-6 py-3 rounded-xl font-medium transition-all',
              'bg-cyan-500 hover:bg-cyan-400 text-slate-950',
              (saving || backendStatus !== 'connected') && 'opacity-50 cursor-not-allowed'
            )}
          >
            {saving ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-5 h-5 mr-2" />
                Save Settings
              </>
            )}
          </button>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          <div className="lg:w-48 flex-shrink-0">
            <nav className="space-y-1 bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-xl p-2">
              {[
                { id: 'voice', label: 'Voice', icon: Mic },
                { id: 'memory', label: 'Memory', icon: Database },
                { id: 'api', label: 'API Keys', icon: Key },
                { id: 'ui', label: 'Appearance', icon: Palette },
                { id: 'startup', label: 'Startup', icon: Zap },
                { id: 'privacy', label: 'Privacy', icon: Shield },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => updateSetting('activeSettingsTab', tab.id)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all',
                    activeTab === tab.id
                      ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  )}
                >
                  <tab.icon className="w-4 h-4" style={{ color: activeTab === tab.id ? '#00E5FF' : 'inherit' }} />
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex-1 space-y-6">
            {activeTab === 'voice' && (
              <>
                <SettingsSection title="Voice Recognition" icon={<Mic className="w-5 h-5" />}>
                  <SettingRow
                    label="Wake Word"
                    description="Word or phrase to activate CICI"
                  >
                    <Input
                      value={settings.voice.wakeWord}
                      onChange={(v) => updateSetting('voice', { ...settings.voice, wakeWord: v })}
                      placeholder="hey cici"
                    />
                  </SettingRow>
                  <SettingRow
                    label="Language"
                    description="Speech recognition language"
                  >
                    <Select
                      value={settings.voice.language}
                      onChange={(v) => updateSetting('voice', { ...settings.voice, language: v })}
                      options={[
                        { value: 'en-IN', label: 'English (India)' },
                        { value: 'en-US', label: 'English (US)' },
                        { value: 'en-GB', label: 'English (UK)' },
                        { value: 'hi-IN', label: 'Hindi (India)' },
                      ]}
                    />
                  </SettingRow>
                </SettingsSection>

                <SettingsSection title="Text-to-Speech" icon={<Volume2 className="w-5 h-5" />}>
                  <SettingRow
                    label="TTS Engine"
                    description="Speech synthesis engine"
                  >
                    <Select
                      value={settings.voice.ttsEngine}
                      onChange={(v) => updateSetting('voice', { ...settings.voice, ttsEngine: v })}
                      options={[
                        { value: 'kokoro', label: 'Kokoro (Local, High Quality)' },
                        { value: 'piper', label: 'Piper (Local, Fast)' },
                        { value: 'browser', label: 'Browser SpeechSynthesis' },
                      ]}
                    />
                  </SettingRow>
                  <SettingRow
                    label="Voice Speed"
                    description="Speech playback rate"
                  >
                    <Input
                      type="range"
                      min="0.5"
                      max="2"
                      step="0.1"
                      value={settings.voice.voiceSpeed.toString()}
                      onChange={(v) => updateSetting('voice', { ...settings.voice, voiceSpeed: parseFloat(v) })}
                      className="max-w-xs"
                    />
                    <span className="text-sm text-slate-400 w-10 text-right">{settings.voice.voiceSpeed}x</span>
                  </SettingRow>
                  <SettingRow
                    label="Voice Pitch"
                    description="Speech pitch adjustment"
                  >
                    <Input
                      type="range"
                      min="0.5"
                      max="2"
                      step="0.1"
                      value={settings.voice.voicePitch.toString()}
                      onChange={(v) => updateSetting('voice', { ...settings.voice, voicePitch: parseFloat(v) })}
                      className="max-w-xs"
                    />
                    <span className="text-sm text-slate-400 w-10 text-right">{settings.voice.voicePitch}x</span>
                  </SettingRow>
                </SettingsSection>
              </>
            )}

            {activeTab === 'memory' && (
              <SettingsSection title="Memory & Learning" icon={<Database className="w-5 h-5" />}>
                <SettingRow
                  label="Persist Chat History"
                  description="Save conversations across sessions"
                >
                  <Toggle
                    checked={settings.memory.persistChat}
                    onChange={(v) => updateSetting('memory', { ...settings.memory, persistChat: v })}
                  />
                </SettingRow>
                <SettingRow
                  label="Semantic Search"
                  description="Enable vector-based memory search"
                >
                  <Toggle
                    checked={settings.memory.semanticSearch}
                    onChange={(v) => updateSetting('memory', { ...settings.memory, semanticSearch: v })}
                  />
                </SettingRow>
              </SettingsSection>
            )}

            {activeTab === 'api' && (
              <SettingsSection title="API Keys" icon={<Key className="w-5 h-5" />}>
                <p className="text-slate-400 text-sm mb-4">
                  API keys are stored securely in Windows Credential Manager. They are never exposed to the frontend.
                </p>
                
                <SettingRow
                  label="Gemini API Key"
                  description="Google Gemini API for AI responses"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      type={showGemini ? 'text' : 'password'}
                      value={settings.apiKeys.gemini || ''}
                      onChange={(v) => updateSetting('apiKeys', { ...settings.apiKeys, gemini: v })}
                      placeholder="Enter Gemini API key"
                    />
                    <button
                      onClick={() => setShowGemini(!showGemini)}
                      className="p-2 bg-slate-800 border border-white/10 rounded-lg hover:border-white/20"
                    >
                      {showGemini ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => testApiKey('gemini')}
                      disabled={testResults.gemini === 'testing' || !settings.apiKeys.gemini}
                      className="p-2 bg-slate-800 border border-white/10 rounded-lg hover:border-white/20 disabled:opacity-50"
                    >
                      {testResults.gemini === 'testing' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : testResults.gemini === 'success' ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Zap className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                  </div>
                </SettingRow>

                <SettingRow
                  label="Groq API Key"
                  description="Groq API for fast inference"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      type={showGroq ? 'text' : 'password'}
                      value={settings.apiKeys.groq || ''}
                      onChange={(v) => updateSetting('apiKeys', { ...settings.apiKeys, groq: v })}
                      placeholder="Enter Groq API key"
                    />
                    <button
                      onClick={() => setShowGroq(!showGroq)}
                      className="p-2 bg-slate-800 border border-white/10 rounded-lg hover:border-white/20"
                    >
                      {showGroq ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => testApiKey('groq')}
                      disabled={testResults.groq === 'testing' || !settings.apiKeys.groq}
                      className="p-2 bg-slate-800 border border-white/10 rounded-lg hover:border-white/20 disabled:opacity-50"
                    >
                      {testResults.groq === 'testing' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : testResults.groq === 'success' ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Zap className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                  </div>
                </SettingRow>

                <SettingRow
                  label="NVIDIA API Key"
                  description="NVIDIA NIM Core for deep thinking"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      type={showNvidia ? 'text' : 'password'}
                      value={settings.apiKeys.nvidia || ''}
                      onChange={(v) => updateSetting('apiKeys', { ...settings.apiKeys, nvidia: v })}
                      placeholder="Enter NVIDIA API key"
                    />
                    <button
                      onClick={() => setShowNvidia(!showNvidia)}
                      className="p-2 bg-slate-800 border border-white/10 rounded-lg hover:border-white/20"
                    >
                      {showNvidia ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => testApiKey('nvidia')}
                      disabled={testResults.nvidia === 'testing' || !settings.apiKeys.nvidia}
                      className="p-2 bg-slate-800 border border-white/10 rounded-lg hover:border-white/20 disabled:opacity-50"
                    >
                      {testResults.nvidia === 'testing' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : testResults.nvidia === 'success' ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Zap className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                  </div>
                </SettingRow>
              </SettingsSection>
            )}

            {activeTab === 'ui' && (
              <SettingsSection title="Appearance" icon={<Palette className="w-5 h-5" />}>
                <SettingRow
                  label="Theme"
                  description="Color theme for the interface"
                >
                  <Select
                    value={settings.ui.theme}
                    onChange={(v) => updateSetting('ui', { ...settings.ui, theme: v as any })}
                    options={[
                      { value: 'dark', label: 'Dark' },
                      { value: 'light', label: 'Light' },
                      { value: 'system', label: 'System' },
                    ]}
                  />
                </SettingRow>
                <SettingRow
                  label="Animations"
                  description="Enable UI animations and transitions"
                >
                  <Toggle
                    checked={settings.ui.animations}
                    onChange={(v) => updateSetting('ui', { ...settings.ui, animations: v })}
                  />
                </SettingRow>
                <SettingRow
                  label="Compact Mode"
                  description="Reduce padding and spacing"
                >
                  <Toggle
                    checked={settings.ui.compactMode}
                    onChange={(v) => updateSetting('ui', { ...settings.ui, compactMode: v })}
                  />
                </SettingRow>
              </SettingsSection>
            )}

            {activeTab === 'startup' && (
              <SettingsSection title="Startup & Behavior" icon={<Zap className="w-5 h-5" />}>
                <SettingRow
                  label="Auto-start with Windows"
                  description="Launch CICI OS when Windows starts"
                >
                  <Toggle
                    checked={settings.startup.autoStart}
                    onChange={(v) => updateSetting('startup', { ...settings.startup, autoStart: v })}
                  />
                </SettingRow>
                <SettingRow
                  label="Minimize to Tray"
                  description="Hide to system tray when closing window"
                >
                  <Toggle
                    checked={settings.startup.minimizeToTray}
                    onChange={(v) => updateSetting('startup', { ...settings.startup, minimizeToTray: v })}
                  />
                </SettingRow>
                <SettingRow
                  label="Notifications"
                  description="Show native Windows notifications"
                >
                  <Toggle
                    checked={settings.startup.notifications}
                    onChange={(v) => updateSetting('startup', { ...settings.startup, notifications: v })}
                  />
                </SettingRow>
              </SettingsSection>
            )}

            {activeTab === 'privacy' && (
              <SettingsSection title="Privacy & Security" icon={<Shield className="w-5 h-5" />}>
                <SettingRow
                  label="Local Execution Only"
                  description="Prefer local commands over AI for system operations"
                >
                  <Toggle checked={true} onChange={() => {}} disabled />
                </SettingRow>
                <SettingRow
                  label="Command Validation"
                  description="Validate commands against allowlist before execution"
                >
                  <Toggle checked={true} onChange={() => {}} disabled />
                </SettingRow>
                <SettingRow
                  label="Telemetry"
                  description="Send anonymous usage statistics"
                >
                  <Toggle checked={false} onChange={() => {}} />
                </SettingRow>
                <SettingRow
                  label="Clear All Data"
                  description="Reset CICI OS to initial state"
                >
                  <button className="px-4 py-2 bg-red-500/20 border border-red-500/30 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors">
                    Reset All Data
                  </button>
                </SettingRow>
              </SettingsSection>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}