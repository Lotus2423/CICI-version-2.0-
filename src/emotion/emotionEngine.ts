/**
 * Emotion Visualizer and Expression Engine Module
 * Computes aesthetic properties and animations for the visualizer orb based on AI state & theme
 */

export interface CoreVisualStyles {
  backgroundClass: string;
  scale: string;
  blurGlow: string;
  eyeHeight: string;
  eyeWidth: string;
  eyeEffect: string;
  statusColor: string;
}

/**
 * Computes the correct idle background gradient style according to chosen theme.
 */
export function getIdleBgGradient(theme: string): string {
  switch (theme) {
    case 'purple': return 'spectrum-idle-purple animate-spin-cw';
    case 'emerald': return 'spectrum-idle-emerald animate-spin-cw';
    case 'amber': return 'spectrum-idle-amber animate-spin-cw';
    case 'crimson': return 'spectrum-idle-crimson animate-spin-cw';
    case 'mono': return 'spectrum-idle-mono animate-spin-cw';
    case 'blue':
    default:
      return 'spectrum-idle-blue animate-spin-cw';
  }
}

/**
 * Gets the interactive styles, scaling, and glow properties mapping for each CICI emotion state.
 */
export function getCoreStyles(
  aiState: 'idle' | 'listening' | 'thinking' | 'speaking' | 'sleep' | 'happy' | 'sad' | 'excited' | 'wink' | 'shy' | 'angry' | 'error',
  theme: string,
  primaryColor: string
): CoreVisualStyles {
  switch (aiState) {
    case 'listening':
      return {
        backgroundClass: 'spectrum-listening animate-spin-cw-fast',
        scale: 'scale-105',
        blurGlow: 'bg-[#00E5FF]/45 shadow-[0_0_60px_rgba(0,229,255,0.4)]',
        eyeHeight: 'h-9',
        eyeWidth: 'w-2.5',
        eyeEffect: 'animate-vibrate-subtle shadow-[0_0_18px_rgba(255,255,255,0.95)]',
        statusColor: '#00E5FF'
      };
    case 'thinking':
      return {
        backgroundClass: 'spectrum-thinking animate-spin-cw-fast',
        scale: 'scale-100',
        blurGlow: 'bg-[#A855F7]/40 shadow-[0_0_55px_rgba(168,85,247,0.4)]',
        eyeHeight: 'h-2.5',
        eyeWidth: 'w-8',
        eyeEffect: 'animate-pulse shadow-[0_0_15px_rgba(255,255,255,0.9)]',
        statusColor: '#A855F7'
      };
    case 'speaking':
      return {
        backgroundClass: 'spectrum-speaking animate-spin-cw-fast',
        scale: 'scale-105',
        blurGlow: 'bg-[#EC4899]/40 shadow-[0_0_60px_rgba(236,72,153,0.45)]',
        eyeHeight: 'h-8',
        eyeWidth: 'w-2.5',
        eyeEffect: 'animate-pulse shadow-[0_0_16px_rgba(255,255,255,0.95)]',
        statusColor: '#EC4899'
      };
    case 'sleep':
      return {
        backgroundClass: 'bg-gradient-to-tr from-[#0F172A] via-[#1E293B] to-[#475569] opacity-55',
        scale: 'scale-90',
        blurGlow: 'bg-slate-800/20 shadow-[0_0_30px_rgba(30,41,59,0.3)]',
        eyeHeight: 'h-1',
        eyeWidth: 'w-6',
        eyeEffect: 'opacity-50 shadow-[0_0_6px_rgba(255,255,255,0.4)]',
        statusColor: '#475569'
      };
    case 'happy':
      return {
        backgroundClass: 'spectrum-happy animate-spin-cw',
        scale: 'scale-102',
        blurGlow: 'bg-[#10B981]/40 shadow-[0_0_50px_rgba(16,185,129,0.4)]',
        eyeHeight: 'h-7',
        eyeWidth: 'w-2.5',
        eyeEffect: 'shadow-[0_0_15px_rgba(255,255,255,0.95)]',
        statusColor: '#10B981'
      };
    case 'sad':
      return {
        backgroundClass: 'bg-gradient-to-tr from-[#1E3A8A] via-[#3B82F6]/50 to-[#93C5FD]/30 animate-pulse',
        scale: 'scale-95',
        blurGlow: 'bg-blue-600/30 shadow-[0_0_50px_rgba(59,130,246,0.35)]',
        eyeHeight: 'h-4',
        eyeWidth: 'w-4',
        eyeEffect: 'shadow-[0_0_12px_rgba(59,130,246,0.85)]',
        statusColor: '#3B82F6'
      };
    case 'excited':
      return {
        backgroundClass: 'bg-gradient-to-tr from-amber-500 via-yellow-400 to-orange-400 animate-spin-cw-fast',
        scale: 'scale-110',
        blurGlow: 'bg-amber-400/45 shadow-[0_0_60px_rgba(245,158,11,0.5)]',
        eyeHeight: 'h-6',
        eyeWidth: 'w-6',
        eyeEffect: 'shadow-[0_0_15px_rgba(251,191,36,0.95)]',
        statusColor: '#F59E0B'
      };
    case 'wink':
      return {
        backgroundClass: 'bg-gradient-to-tr from-[#8B5CF6] via-[#D946EF]/70 to-[#F472B6]/40 animate-spin-cw',
        scale: 'scale-103',
        blurGlow: 'bg-fuchsia-500/40 shadow-[0_0_50px_rgba(217,70,239,0.4)]',
        eyeHeight: 'h-7',
        eyeWidth: 'w-2.5',
        eyeEffect: 'shadow-[0_0_14px_rgba(217,70,239,0.9)]',
        statusColor: '#D946EF'
      };
    case 'shy':
      return {
        backgroundClass: 'bg-gradient-to-tr from-rose-500/80 via-pink-400 to-amber-200/50 animate-pulse',
        scale: 'scale-97',
        blurGlow: 'bg-rose-400/35 shadow-[0_0_45px_rgba(251,113,133,0.4)]',
        eyeHeight: 'h-5',
        eyeWidth: 'w-4',
        eyeEffect: 'shadow-[0_0_12px_rgba(253,164,189,0.8)]',
        statusColor: '#FDA4AF'
      };
    case 'angry':
      return {
        backgroundClass: 'bg-gradient-to-tr from-red-600 via-orange-500 to-yellow-600 animate-vibrate-subtle',
        scale: 'scale-102',
        blurGlow: 'bg-red-500/50 shadow-[0_0_55px_rgba(239,68,68,0.5)]',
        eyeHeight: 'h-5',
        eyeWidth: 'w-5',
        eyeEffect: 'shadow-[0_0_15px_rgba(239,68,68,0.9)]',
        statusColor: '#EF4444'
      };
    case 'error':
      return {
        backgroundClass: 'spectrum-error animate-pulse',
        scale: 'scale-98',
        blurGlow: 'bg-red-600/40 shadow-[0_0_50px_rgba(239,68,68,0.5)]',
        eyeHeight: 'h-5',
        eyeWidth: 'w-5',
        eyeEffect: 'shadow-[0_0_15px_#EF4444]',
        statusColor: '#EF4444'
      };
    case 'idle':
    default:
      return {
        backgroundClass: getIdleBgGradient(theme),
        scale: 'scale-100',
        blurGlow: `bg-cyan-500/25 shadow-[0_0_40px_rgba(0,229,255,0.25)]`,
        eyeHeight: 'h-7',
        eyeWidth: 'w-2.5',
        eyeEffect: 'animate-blink shadow-[0_0_12px_rgba(255,255,255,0.85)]',
        statusColor: primaryColor
      };
  }
}
