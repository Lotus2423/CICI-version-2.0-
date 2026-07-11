import { useState } from 'react';
import { Search, Plus, Trash2, Brain, Zap } from 'lucide-react';
import { cn } from '../utils/helpers';
import { useCiciStore } from '../stores/useCiciStore';

const categoryColors: Record<string, string> = {
  preference: '#EC4899',
  style: '#A855F7',
  project: '#22C55E',
  general: '#00E5FF',
};

const categoryIcons: Record<string, React.ReactNode> = {
  preference: <Brain className="w-4 h-4" />,
  style: <Zap className="w-4 h-4" />,
  project: <Brain className="w-4 h-4" />,
  general: <Zap className="w-4 h-4" />,
};

export function MemoryPanel() {
  const { memories, addMemory, removeMemory } = useCiciStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMemoryLabel, setNewMemoryLabel] = useState('');
  const [newMemoryCategory, setNewMemoryCategory] = useState<'preference' | 'style' | 'project' | 'general'>('general');
  const [newMemoryConnections, setNewMemoryConnections] = useState<string>('');

  const filteredMemories = memories.filter((m) =>
    m.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddMemory = () => {
    if (!newMemoryLabel.trim()) return;
    const connectedIds = newMemoryConnections
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    addMemory({
      id: `mem-${Date.now()}`,
      label: newMemoryLabel,
      category: newMemoryCategory,
      connectedTo: connectedIds,
    });
    setNewMemoryLabel('');
    setNewMemoryConnections('');
    setShowAddModal(false);
  };

  return (
    <div className="p-6 bg-[#050816] min-h-full">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Memory Graph</h1>
            <p className="text-slate-400 mt-1">Visualize and manage CICI's persistent memories</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 rounded-xl hover:bg-cyan-500/30 transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Memory
          </button>
        </div>

        <div className="bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-2xl p-4">
          <div className="relative max-w-md mx-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search memories..."
              className="w-full pl-10 pr-4 py-2 bg-[#0a061a] border border-white/10 rounded-lg focus:outline-none focus:border-cyan-500/50 placeholder:text-slate-500 text-white"
            />
          </div>
        </div>

        <div className="bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden">
          {filteredMemories.length === 0 ? (
            <div className="p-12 text-center">
              <Brain className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">No memories found</p>
              <p className="text-slate-500 text-sm mt-1">
                {searchQuery ? 'Try a different search term' : 'Add your first memory to get started'}
              </p>
            </div>
          ) : (
            <div className="p-6">
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {filteredMemories.map((memory) => (
                  <div
                    key={memory.id}
                    className={cn(
                      'flex items-center gap-4 p-4 bg-black/30 border border-white/5 rounded-xl hover:border-white/10 transition-colors',
                      `border-l-4 ${categoryColors[memory.category]}`
                    )}
                  >
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: `${categoryColors[memory.category]}20` }}
                    >
                      <span style={{ color: categoryColors[memory.category] }}>
                        {categoryIcons[memory.category]}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-white truncate">{memory.label}</span>
                        <span
                          className="px-2 py-0.5 text-xs rounded-full text-white"
                          style={{ backgroundColor: `${categoryColors[memory.category]}30` }}
                        >
                          {memory.category}
                        </span>
                      </div>
                      {memory.connectedTo.length > 0 && (
                        <div className="text-xs text-slate-400 mt-1">
                          Connected to: {memory.connectedTo.join(', ')}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => removeMemory(memory.id)}
                      className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between">
                <span className="text-sm text-slate-400">
                  {filteredMemories.length} of {memories.length} memories
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Memories', value: memories.length, color: '#00E5FF', icon: Brain },
            { label: 'Preferences', value: memories.filter(m => m.category === 'preference').length, color: '#EC4899', icon: Brain },
            { label: 'Projects', value: memories.filter(m => m.category === 'project').length, color: '#22C55E', icon: Zap },
            { label: 'Connections', value: memories.reduce((sum, m) => sum + m.connectedTo.length, 0), color: '#A855F7', icon: Zap },
          ].map((stat) => (
            <div key={stat.label} className="p-4 bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <stat.icon className="w-5 h-5" style={{ color: stat.color }} />
                <span className="text-sm text-slate-400">{stat.label}</span>
              </div>
              <div className="text-2xl font-bold font-mono text-white">{stat.value}</div>
            </div>
          ))}
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
          <div className="bg-[#0F172A] border border-white/10 rounded-2xl p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-bold text-white mb-4">Add New Memory</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white mb-1">Label</label>
                <input
                  type="text"
                  value={newMemoryLabel}
                  onChange={(e) => setNewMemoryLabel(e.target.value)}
                  placeholder="e.g., User prefers dark mode"
                  className="w-full px-3 py-2 bg-[#0a061a] border border-white/10 rounded-lg focus:outline-none focus:border-cyan-500/50 placeholder:text-slate-500 text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white mb-1">Category</label>
                <select
                  value={newMemoryCategory}
                  onChange={(e) => setNewMemoryCategory(e.target.value as any)}
                  className="w-full px-3 py-2 bg-[#0a061a] border border-white/10 rounded-lg focus:outline-none focus:border-cyan-500/50 text-white"
                >
                  <option value="preference">Preference</option>
                  <option value="style">Style</option>
                  <option value="project">Project</option>
                  <option value="general">General</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-white mb-1">Connected Memories (comma-separated IDs)</label>
                <input
                  type="text"
                  value={newMemoryConnections}
                  onChange={(e) => setNewMemoryConnections(e.target.value)}
                  placeholder="mem-123, mem-456"
                  className="w-full px-3 py-2 bg-[#0a061a] border border-white/10 rounded-lg focus:outline-none focus:border-cyan-500/50 placeholder:text-slate-500 text-white"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => { setShowAddModal(false); setNewMemoryLabel(''); }}
                className="flex-1 px-4 py-2 bg-slate-800 border border-white/10 rounded-lg hover:border-white/20 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAddMemory}
                disabled={!newMemoryLabel.trim()}
                className="flex-1 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Add Memory
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}