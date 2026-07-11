import { Cpu, HardDrive, Wifi, Shield, Activity, Database, Zap, Cloud, Terminal, Globe, FileText } from 'lucide-react';
import { cn } from '../utils/helpers';
import { useCiciStore } from '../stores/useCiciStore';
import { useWebSocket } from '../hooks/useWebSocket';

interface MetricCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  unit?: string;
  color: string;
  trend?: 'up' | 'down' | 'neutral';
}

function MetricCard({ icon, label, value, unit = '', color, trend }: MetricCardProps) {
  return (
    <div className="p-5 bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-2xl shadow-[0_4px_20px_rgba(0,229,255,0.05)]">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] text-slate-400 uppercase tracking-widest font-mono">{label}</span>
        <span className={cn('text-xs font-mono', trend === 'up' && 'text-emerald-400', trend === 'down' && 'text-red-400', trend === 'neutral' && 'text-slate-500')}>
          {trend !== 'neutral' && (trend === 'up' ? '\u25B2' : '\u25BC')}
        </span>
      </div>
      <div className="flex items-center gap-2 mb-3">
        <span style={{ color }}>{icon}</span>
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-mono font-bold" style={{ color }}>
            {value}
          </span>
          {unit && <span className="text-slate-500 font-mono">{unit}</span>}
        </div>
      </div>
      <div className="w-full h-1.5 bg-white/5 rounded-full mt-3 overflow-hidden">
        <div 
          className="h-full rounded-full transition-all duration-500" 
          style={{ background: color, width: typeof value === 'number' ? `${Math.min(100, value)}%` : '50%' }}
        />
      </div>
    </div>
  );
}

function QuickAction({ icon, label, onClick, color }: { icon: React.ReactNode; label: string; onClick: () => void; color: string }) {
  return (
    <button
      onClick={onClick}
      className="group p-4 bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-xl flex flex-col items-center gap-2 transition-all hover:border-white/20"
    >
      <div className="w-12 h-12 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform" style={{ background: `${color}20` }}>
        <span style={{ color }}>{icon}</span>
      </div>
      <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">{label}</span>
    </button>
  );
}

export function Dashboard() {
  const { telemetry, backendStatus, sendTextCommand } = useCiciStore();
  const { isConnected } = useWebSocket({ url: 'ws://localhost:8000/ws' });

  const handleQuickAction = (command: string) => {
    sendTextCommand(command);
  };

  return (
    <div className="p-6 bg-[#050816] min-h-full">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Dashboard</h1>
            <p className="text-slate-400 mt-1">System overview and quick actions</p>
          </div>
          <div className="flex items-center gap-3">
            <div className={cn('w-3 h-3 rounded-full', backendStatus === 'connected' ? 'bg-emerald-400' : 'bg-red-400')} />
            <span className="text-sm text-slate-400 font-mono">
              {backendStatus === 'connected' ? 'ONLINE' : backendStatus.toUpperCase()}
            </span>
            <div className={cn('w-2 h-2 rounded-full', isConnected ? 'bg-cyan-400 animate-pulse' : 'bg-slate-500')} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            icon={<Cpu className="w-5 h-5" />}
            label="CPU Load"
            value={telemetry.cpu.toFixed(1)}
            unit="%"
            color="#00E5FF"
            trend={telemetry.cpu > 80 ? 'up' : 'neutral'}
          />
          <MetricCard
            icon={<HardDrive className="w-5 h-5" />}
            label="Memory Usage"
            value={telemetry.memory.toFixed(1)}
            unit="%"
            color="#A855F7"
            trend={telemetry.memory > 85 ? 'up' : 'neutral'}
          />
          <MetricCard
            icon={<Wifi className="w-5 h-5" />}
            label="Network"
            value={Math.round(telemetry.network || 0)}
            unit="Mbps"
            color="#22C55E"
            trend="neutral"
          />
          <MetricCard
            icon={<Shield className="w-5 h-5" />}
            label="Battery"
            value={telemetry.battery !== null ? `${telemetry.battery}%` : 'N/A'}
            color="#F59E0B"
            trend={telemetry.battery !== null && telemetry.battery < 20 ? 'down' : 'neutral'}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 p-6 bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-2xl">
            <h3 className="text-md font-bold mb-4 flex items-center gap-2 text-white">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span> System Activity Stream
            </h3>
            <div className="space-y-3 font-mono text-xs">
              <div className="p-3 bg-black/40 rounded-xl border border-white/5 flex justify-between">
                <span className="text-cyan-400">\u003E NEURAL_CORE: Multi-agent system initialized</span>
                <span className="text-slate-500">{new Date().toLocaleTimeString()}</span>
              </div>
              <div className="p-3 bg-black/40 rounded-xl border border-white/5 flex justify-between">
                <span className="text-purple-400">\u003E EVENT_BUS: 15 agents registered and healthy</span>
                <span className="text-slate-500">{new Date().toLocaleTimeString()}</span>
              </div>
              <div className="p-3 bg-black/40 rounded-xl border border-white/5 flex justify-between">
                <span className="text-emerald-400">\u003E VOICE_PIPELINE: Porcupine + Silero + Whisper ready</span>
                <span className="text-slate-500">{new Date().toLocaleTimeString()}</span>
              </div>
              <div className="p-3 bg-black/40 rounded-xl border border-white/5 flex justify-between">
                <span className="text-amber-400">\u003E MEMORY_STORE: SQLite + ChromaDB connected</span>
                <span className="text-slate-500">{new Date().toLocaleTimeString()}</span>
              </div>
              <div className="p-3 bg-black/40 rounded-xl border border-white/5 flex justify-between">
                <span className="text-pink-400">\u003E VISION_ENGINE: OpenCV + MediaPipe camera stream active</span>
                <span className="text-slate-500">{new Date().toLocaleTimeString()}</span>
              </div>
            </div>
          </div>

          <div className="p-6 bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-2xl">
            <h3 className="text-md font-bold mb-4 flex items-center gap-2 text-white">
              <Zap className="w-4 h-4 text-amber-400" />
              Quick Actions
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <QuickAction
                icon={<Terminal className="w-5 h-5" />}
                label="Open Terminal"
                color="#00E5FF"
                onClick={() => handleQuickAction('open terminal')}
              />
              <QuickAction
                icon={<FileText className="w-5 h-5" />}
                label="Open VS Code"
                color="#A855F7"
                onClick={() => handleQuickAction('open vscode')}
              />
              <QuickAction
                icon={<Globe className="w-5 h-5" />}
                label="Open Browser"
                color="#22C55E"
                onClick={() => handleQuickAction('open chrome')}
              />
              <QuickAction
                icon={<Cloud className="w-5 h-5" />}
                label="Check Weather"
                color="#F59E0B"
                onClick={() => handleQuickAction('what is the weather')}
              />
              <QuickAction
                icon={<Database className="w-5 h-5" />}
                label="Show Memory"
                color="#EC4899"
                onClick={() => handleQuickAction('show my memories')}
              />
              <QuickAction
                icon={<Shield className="w-5 h-5" />}
                label="System Status"
                color="#6366F1"
                onClick={() => handleQuickAction('system status')}
              />
            </div>
          </div>
        </div>

        <div className="p-6 bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-2xl">
          <h3 className="text-md font-bold mb-4 flex items-center gap-2 text-white">
            <Activity className="w-4 h-4 text-purple-400" />
            Capabilities Status
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Voice Pipeline', status: 'ready', color: '#00E5FF' },
              { label: 'Memory System', status: 'ready', color: '#A855F7' },
              { label: 'Vision Engine', status: 'ready', color: '#22C55E' },
              { label: 'Automation', status: 'ready', color: '#F59E0B' },
              { label: 'Learning', status: 'ready', color: '#EC4899' },
              { label: 'Plugins', status: 'ready', color: '#6366F1' },
              { label: 'Weather API', status: 'ready', color: '#06B6D4' },
              { label: 'News API', status: 'ready', color: '#84CC16' },
            ].map((cap) => (
              <div key={cap.label} className="p-4 bg-black/30 rounded-xl border border-white/5">
                <div className="flex items-center gap-2 mb-1">
                  <div className={cn('w-2 h-2 rounded-full', cap.status === 'ready' ? `bg-${cap.color.replace('#', '')}` : 'bg-slate-500')} />
                  <span className="text-sm font-medium text-white">{cap.label}</span>
                </div>
                <span className={cn('text-xs', cap.status === 'ready' ? 'text-emerald-400' : 'text-slate-500')}>
                  {cap.status === 'ready' ? 'Operational' : 'Offline'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}