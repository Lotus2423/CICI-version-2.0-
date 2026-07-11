import { CiciProvider, useCiciStore } from './stores/useCiciStore'
import { ChatPanel } from './components/ChatPanel'
import { Sidebar } from './components/Sidebar'
import { SettingsPanel } from './components/SettingsPanel'
import { VoicePanel } from './components/VoicePanel'
import { Dashboard } from './components/Dashboard'
import { MemoryPanel } from './components/MemoryPanel'
import { cn } from './utils/helpers'

const tabs = [
  { id: 'dashboard', label: 'Dashboard', icon: 'layoutDashboard' },
  { id: 'chat', label: 'Chat', icon: 'messageSquare' },
  { id: 'voice', label: 'Voice', icon: 'mic' },
  { id: 'memory', label: 'Memory', icon: 'database' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
] as const

type TabId = typeof tabs[number]['id']

function MainLayout() {
  const { activeTab, setActiveTab, sidebarCollapsed, toggleSidebar, isBooting, bootProgress, bootLog } = useCiciStore()

  if (isBooting) {
    return (
      <div className="fixed inset-0 bg-[#050816] z-50 flex flex-col items-center justify-center p-8 font-mono">
        <div className="w-full max-w-xl frosted-panel p-8 rounded-2xl border border-cyan-500/30 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <span className="text-cyan-400 font-bold tracking-widest text-lg">CICI OS // BOOT_LOADER</span>
            <span className="text-xs text-white/50">BUILD 3.0.0</span>
          </div>
          
          <div className="h-48 overflow-y-auto bg-black/40 p-4 rounded-lg text-xs space-y-1.5 border border-cyan-500/10 text-cyan-300 font-mono">
            {bootLog.map((log, i) => (
              <div key={i} className="flex gap-2">
                <span className="text-cyan-500 font-bold">{'>'}</span>
                <span>{log}</span>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span>INITIALIZING SYSTEM DRIVERS</span>
              <span>{bootProgress}%</span>
            </div>
            <div className="h-2 bg-slate-900 rounded-full overflow-hidden border border-cyan-500/20">
              <div 
                className="h-full bg-cyan-400 rounded-full transition-all duration-300"
                style={{ width: `${bootProgress}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full h-full bg-[#06020f] flex flex-col relative overflow-hidden">
      <div className="absolute inset-0 bg-blueprint-grid opacity-[0.05] pointer-events-none" />
      <div className="absolute inset-0 bg-dot-grid opacity-[0.45] pointer-events-none" />
      
      <div className="absolute top-[15%] left-[-5%] w-[550px] h-[550px] rounded-full bg-indigo-600/15 blur-[120px] mix-blend-screen pointer-events-none animate-pulse-glow" style={{ animationDuration: '6s' }} />
      <div className="absolute top-[25%] left-[25%] right-[25%] w-[500px] h-[500px] mx-auto rounded-full bg-fuchsia-500/10 blur-[130px] mix-blend-screen pointer-events-none animate-pulse-glow" style={{ animationDuration: '8s', animationDelay: '1.5s' }} />
      <div className="absolute bottom-[10%] right-[-5%] w-[600px] h-[600px] rounded-full bg-purple-600/12 blur-[140px] mix-blend-screen pointer-events-none animate-pulse-glow" style={{ animationDuration: '7s', animationDelay: '3s' }} />

      <div 
        className="absolute w-[600px] h-[600px] rounded-full filter blur-[100px] opacity-25 transition-all duration-300 pointer-events-none mix-blend-screen"
        style={{
          background: 'radial-gradient(circle, #00E5FF 0%, transparent 70%)',
        }}
      />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar />

        <main className="flex-1 flex flex-col overflow-hidden">
          <div className={cn(
            "flex items-center gap-1 px-4 py-3 bg-slate-950/50 backdrop-blur-sm border-b border-white/5",
            sidebarCollapsed ? "ml-0" : "ml-64"
          )}>
            <button
              onClick={toggleSidebar}
              className="btn-ghost p-2 mr-2"
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? '&rarr;' : '&larr;'}
            </button>
            
            <div className="flex gap-1 flex-1 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TabId)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200",
                    activeTab === tab.id
                      ? "text-cyan-400 bg-cyan-500/10 border-l-2 border-cyan-500"
                      : "text-slate-400 hover:text-white hover:bg-white/5"
                  )}
                >
                  <Icon name={tab.icon} size={16} />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-hidden">
            {activeTab === 'dashboard' && <Dashboard />}
            {activeTab === 'chat' && <ChatPanel />}
            {activeTab === 'voice' && <VoicePanel />}
            {activeTab === 'memory' && <MemoryPanel />}
            {activeTab === 'settings' && <SettingsPanel />}
          </div>
        </main>
      </div>
    </div>
  )
}

function Icon({ name, size = 16 }: { name: string; size?: number }) {
  const icons: Record<string, JSX.Element> = {
    layoutDashboard: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
    messageSquare: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
    mic: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="8" y1="22" x2="16" y2="22"/></svg>,
    database: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/></svg>,
    settings: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 21.49a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.65 9 1.65 1.65 0 0 0 3 10.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  }
  return icons[name] || <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10"/></svg>
}

export default function App() {
  return (
    <CiciProvider>
      <MainLayout />
    </CiciProvider>
  )
}