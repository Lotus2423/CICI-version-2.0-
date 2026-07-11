import { useState, useRef, useEffect } from 'react'
import { Send, Mic, MicOff, Bot, User, Copy, Loader2 } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import { useCiciStore } from '../stores/useCiciStore'
import { useWebSocket } from '../hooks/useWebSocket'
import { cn } from '../utils/helpers'

export function ChatPanel() {
  const { 
    chatHistory, 
    streamingMessage, 
    isStreaming, 
    backendStatus,
    listeningEnabled,
    setListeningEnabled,
  } = useCiciStore()

  const { 
    sendTextCommand,
    sendInterrupt,
    isConnected,
  } = useWebSocket({ url: 'ws://localhost:8000/ws' })

  const [input, setInput] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, streamingMessage])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() && !streamingMessage) return;
    
    const text = input.trim();
    setInput('');
    sendTextCommand(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="flex flex-col h-full bg-[#06020f]">
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <AnimatePresence mode="popLayout">
          {chatHistory.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className={cn('flex gap-4', msg.sender === 'user' && 'flex-row-reverse')}
            >
              <div
                className={cn(
                  'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
                  msg.sender === 'user' 
                    ? 'bg-cyan-500/20 border border-cyan-500/30' 
                    : 'bg-purple-500/20 border border-purple-500/30'
                )}
              >
                {msg.sender === 'user' ? (
                  <User className="w-5 h-5 text-cyan-400" />
                ) : (
                  <Bot className="w-5 h-5 text-purple-400" />
                )}
              </div>
              <div
                className={cn(
                  'max-w-[70%] px-4 py-3 rounded-2xl',
                  msg.sender === 'user'
                    ? 'bg-cyan-500/10 border border-cyan-500/20 text-white text-right'
                    : 'bg-purple-500/10 border border-purple-500/20 text-white'
                )}
              >
                <div className="text-sm whitespace-pre-wrap">{msg.text}</div>
                {msg.thoughts && (
                  <div className="mt-2 text-xs text-slate-400 italic border-t border-white/5 pt-2">
                    {msg.thoughts}
                  </div>
                )}
                <div className="flex gap-2 mt-2 justify-end">
                  <button
                    onClick={() => copyToClipboard(msg.text)}
                    className="p-1 hover:bg-white/5 rounded transition-colors"
                    title="Copy"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isStreaming && streamingMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex gap-4"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center flex-shrink-0">
              <Bot className="w-5 h-5 text-purple-400" />
            </div>
            <div className="max-w-[70%] px-4 py-3 rounded-2xl bg-purple-500/10 border border-purple-500/20">
              <div className="text-sm whitespace-pre-wrap flex items-center gap-2">
                <span>{streamingMessage}</span>
                <span className="text-cyan-400 animate-pulse">▌</span>
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 border-t border-white/5 bg-[#06020f]/80 backdrop-blur-sm">
        <form onSubmit={handleSubmit} className="flex gap-3">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isConnected && backendStatus === 'connected' ? 'Type your message...' : 'Backend disconnected...'}
            disabled={!isConnected || backendStatus !== 'connected'}
            rows={1}
            className={cn(
              'flex-1 px-4 py-3 bg-[#0a061a] border rounded-xl resize-none',
              'focus:outline-none focus:border-cyan-500/50',
              'placeholder:text-slate-500 text-white',
              (!isConnected || backendStatus !== 'connected') && 'opacity-50 cursor-not-allowed'
            )}
            style={{ minHeight: '48px', maxHeight: '120px' }}
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setListeningEnabled(!listeningEnabled)}
              disabled={!isConnected}
              className={cn(
                'p-3 rounded-xl transition-all',
                listeningEnabled
                  ? 'bg-cyan-500/20 border border-cyan-500/30 text-cyan-400'
                  : 'bg-slate-800 border border-white/10 text-slate-400 hover:border-white/20',
                !isConnected && 'opacity-50 cursor-not-allowed'
              )}
              title={listeningEnabled ? 'Pause listening' : 'Resume listening'}
            >
              {listeningEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={sendInterrupt}
              disabled={!isStreaming || !isConnected}
              className={cn(
                'p-3 rounded-xl transition-all',
                isStreaming
                  ? 'bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30'
                  : 'bg-slate-800 border border-white/10 text-slate-400 opacity-50 cursor-not-allowed'
              )}
              title="Interrupt"
            >
              <Loader2 className="w-5 h-5 animate-spin" />
            </button>
            <button
              type="submit"
              disabled={!input.trim() && !isStreaming || !isConnected}
              className={cn(
                'p-3 rounded-xl transition-all',
                'bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-medium',
                (!input.trim() && !isStreaming || !isConnected) && 'opacity-50 cursor-not-allowed'
              )}
              title="Send"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}