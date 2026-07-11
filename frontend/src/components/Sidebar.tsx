import { LayoutDashboard, MessageSquare, Mic, Database, Settings, ChevronLeft, ChevronRight, Cpu, HardDrive, Wifi, Battery } from 'lucide-react';
import { cn } from '../utils/helpers';
import { useCiciStore } from '../stores/useCiciStore';

const tabs = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'voice', label: 'Voice', icon: Mic },
  { id: 'memory', label: 'Memory', icon: Database },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const;

type TabId = typeof tabs[number]['id'];

export function Sidebar() {
  const { 
    activeTab, 
    setActiveTab, 
    sidebarCollapsed, 
    toggleSidebar,
    backendStatus,
    wsConnected,
    telemetry 
  } = useCiciStore();

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 h-full bg-[#050816]/95 backdrop-blur-xl border-r border-white/5',
        'transition-all duration-300 ease-in-out',
        sidebarCollapsed ? 'w-16' : 'w-64'
      )}
    >
      <div className="h-full flex flex-col">
        <div className="flex items-center justify-between h-16 px-4 border-b border-white/5">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-cyan-400 flex items-center justify-center text-slate-950 font-bold">C</div>
              <span className="text-xl font-bold tracking-wider text-cyan-400">CICI OS</span>
            </div>
          )}
          <button
            onClick={toggleSidebar}
            className={cn(
              'btn-ghost p-2 rounded-lg transition-colors',
              sidebarCollapsed ? 'ml-auto' : ''
            )}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabId)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                activeTab === tab.id
                  ? 'text-cyan-400 bg-cyan-500/10 border-l-2 border-cyan-500'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              )}
            >
              <tab.icon className="w-5 h-5 flex-shrink-0" />
              {!sidebarCollapsed && <span>{tab.label}</span>}
            </button>
          ))}
        </nav>

        {!sidebarCollapsed && (
          <div className="p-3 border-t border-white/5">
            <div className="space-y-2">
              <h4 className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">SYSTEM</h4>
              <div className="grid grid-cols-2 gap-2">
                <MetricTile
                  icon={<Cpu className="w-4 h-4" />}
                  label="CPU"
                  value={`${telemetry.cpu.toFixed(0)}%`}
                  color="#00E5FF"
                />
                <MetricTile
                  icon={<HardDrive className="w-4 h-4" />}
                  label="RAM"
                  value={`${telemetry.memory.toFixed(0)}%`}
                  color="#A855F7"
                />
                <MetricTile
                  icon={<Wifi className="w-4 h-4" />}
                  label="NET"
                  value={`${Math.round(telemetry.network || 0)}Mbps`}
                  color="#22C55E"
                />
                <MetricTile
                  icon={<Battery className="w-4 h-4" />}
                  label="BAT"
                  value={telemetry.battery !== null ? `${telemetry.battery}%` : 'N/A'}
                  color="#F59E0B"
                />
              </div>
            </div>
          </div>
        )}

        <div className="p-3 border-t border-white/5">
          <div className="flex items-center justify-between px-3">
            <div className="flex items-center gap-2">
              <div className={cn('w-2.5 h-2.5 rounded-full', backendStatus === 'connected' ? 'bg-emerald-400' : 'bg-red-400')} />
              {!sidebarCollapsed && (
                <span className="text-xs text-slate-400 font-mono">
                  {backendStatus === 'connected' ? 'ONLINE' : backendStatus.toUpperCase()}
                </span>
              )}
            </div>
            <div className={cn('w-2 h-2 rounded-full', wsConnected ? 'bg-cyan-400 animate-pulse' : 'bg-slate-500')} />
          </div>
        </div>
      </div>
    </aside>
  );
}

function MetricTile({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  return (
    <div className="p-2 bg-black/30 border border-white/5 rounded-lg">
      <div className="flex items-center gap-1.5 mb-1">
        <span style={{ color }}>{icon}</span>
        <span className="text-[10px] text-slate-400 uppercase tracking-widest font-mono">{label}</span>
      </div>
      <div className="text-sm font-mono font-bold text-white">{value}</div>
    </div>
  );
}