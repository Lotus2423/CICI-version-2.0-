import { 
  Mic, MicOff, Volume2, Settings, 
  Activity, 
} from 'lucide-react';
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

function getStateColor(state: string) {
  const colors: Record<string, string> = {
    idle: '#64748b',
    wake_word: '#f59e0b',
    vad_listening: '#00E5FF',
    stt_streaming: '#22c55e',
    processing: '#a855f7',
    tts_streaming: '#ec4899',
    error: '#ef4444',
  };
  return colors[state] || '#64748b';
}

function getStateLabel(state: string) {
  const labels: Record<string, string> = {
    idle: 'Idle',
    wake_word: 'Wake Word',
    vad_listening: 'VAD Listening',
    stt_streaming: 'STT Streaming',
    processing: 'Processing',
    tts_streaming: 'Speaking',
    error: 'Error',
  };
  return labels[state] || state;
}

export function VoicePanel() {
  const { 
    voiceState, 
    listeningEnabled, 
    wakeWordDetected, 
    setListeningEnabled, 
    settings, 
    updateSetting,
    telemetry 
  } = useCiciStore();
  const [micLevel] = useState(0);

  return (
    <div className="p-6 bg-[#050816] min-h-full">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Voice Control</h1>
            <p className="text-slate-400 mt-1">Configure and monitor voice interaction</p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setListeningEnabled(!listeningEnabled)}
              className={cn(
                'p-3 rounded-xl transition-all',
                listeningEnabled
                  ? 'bg-cyan-500/20 border border-cyan-500/30 text-cyan-400'
                  : 'bg-slate-800 border border-white/10 text-slate-400 hover:border-white/20'
              )}
              title={listeningEnabled ? 'Pause listening' : 'Resume listening'}
            >
              {listeningEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
            </button>
            <button className="p-3 rounded-xl bg-slate-800 border border-white/10 text-slate-400 hover:border-white/20 transition-all">
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-white">Voice State</h3>
                <div 
                  className="w-3 h-3 rounded-full animate-pulse"
                  style={{ backgroundColor: getStateColor(voiceState) }}
                />
              </div>
              <div className="flex items-center justify-center">
                <div className="relative">
                  <div 
                    className="w-48 h-48 rounded-full flex items-center justify-center"
                    style={{ 
                      border: `4px solid ${getStateColor(voiceState)}`,
                      boxShadow: `0 0 40px ${getStateColor(voiceState)}40`
                    }}
                  >
                    <div className="w-32 h-32 rounded-full flex items-center justify-center" style={{ backgroundColor: `${getStateColor(voiceState)}20` }}>
                      <Activity className="w-16 h-16" style={{ color: getStateColor(voiceState) }} />
                    </div>
                  </div>
                  {wakeWordDetected && (
                    <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-amber-400/20 border border-amber-400 flex items-center justify-center animate-pulse">
                      <Activity className="w-4 h-4 text-amber-400" />
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-6 text-center">
                <div className="text-3xl font-bold font-mono text-white mb-1">{getStateLabel(voiceState)}</div>
                <div className="text-slate-400">
                  {voiceState === 'idle' && 'Say "Hey CICI" to activate'}
                  {voiceState === 'wake_word' && 'Listening for wake word...'}
                  {voiceState === 'vad_listening' && 'Voice activity detected, processing...'}
                  {voiceState === 'stt_streaming' && 'Transcribing speech...'}
                  {voiceState === 'processing' && 'Understanding your command...'}
                  {voiceState === 'tts_streaming' && 'Speaking response...'}
                  {voiceState === 'error' && 'Voice system error, check logs'}
                </div>
              </div>
            </div>

            <div className="bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Microphone Input</h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-400">Input Level</span>
                    <span className="font-mono text-white">{micLevel}%</span>
                  </div>
                  <div className="h-4 bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full transition-all duration-100" 
                      style={{ 
                        width: `${micLevel}%`, 
                        background: `linear-gradient(90deg, #00E5FF, #22c55e)` 
                      }}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 bg-black/30 rounded-xl border border-white/5 text-center">
                    <div className="text-2xl font-bold font-mono text-cyan-400">{micLevel.toFixed(1)}</div>
                    <div className="text-xs text-slate-400">Volume</div>
                  </div>
                  <div className="p-4 bg-black/30 rounded-xl border border-white/5 text-center">
                    <div className="text-2xl font-bold font-mono text-emerald-400">{telemetry.cpu.toFixed(1)}%</div>
                    <div className="text-xs text-slate-400">CPU</div>
                  </div>
                  <div className="p-4 bg-black/30 rounded-xl border border-white/5 text-center">
                    <div className="text-2xl font-bold font-mono text-amber-400">{telemetry.memory.toFixed(1)}%</div>
                    <div className="text-xs text-slate-400">Memory</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <button className="w-full p-4 bg-black/30 border border-white/5 rounded-xl flex items-center gap-3 text-left hover:border-cyan-500/30 transition-colors">
                  <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                    <Mic className="w-5 h-5 text-cyan-400" />
                  </div>
                  <div>
                    <div className="font-medium text-white">Test Wake Word</div>
                    <div className="text-xs text-slate-400">Verify "Hey CICI" detection</div>
                  </div>
                </button>
                <button className="w-full p-4 bg-black/30 border border-white/5 rounded-xl flex items-center gap-3 text-left hover:border-cyan-500/30 transition-colors">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                    <Volume2 className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <div className="font-medium text-white">Test TTS</div>
                    <div className="text-xs text-slate-400">Play sample response</div>
                  </div>
                </button>
                <button className="w-full p-4 bg-black/30 border border-white/5 rounded-xl flex items-center gap-3 text-left hover:border-cyan-500/30 transition-colors">
                  <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                    <Activity className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <div className="font-medium text-white">Calibrate Mic</div>
                    <div className="text-xs text-slate-400">Adjust sensitivity</div>
                  </div>
                </button>
              </div>
            </div>

            <div className="bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Voice Settings</h3>
              <div className="space-y-4">
                <SettingRow
                  label="Wake Word"
                  description="Word to activate CICI"
                >
                  <Input
                    value={settings.voice.wakeWord}
                    onChange={(v) => updateSetting('voice', { ...settings.voice, wakeWord: v })}
                    placeholder="hey cici"
                  />
                </SettingRow>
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
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}