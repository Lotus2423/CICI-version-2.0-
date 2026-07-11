import React from 'react';

interface AIEyeProps {
  side: 'left' | 'right';
  state: 'idle' | 'listening' | 'thinking' | 'speaking' | 'happy' | 'sleep' | 'error' | 'sad' | 'excited' | 'wink' | 'shy' | 'angry';
  color: string;
  volume?: number;
}

export const AIEye: React.FC<AIEyeProps> = ({ side, state, color, volume = 0 }) => {
  let animationClass = '';
  const shadowColor = color || '#00E5FF';

  switch (state) {
    case 'listening':
      animationClass = 'animate-eye-listen animate-vibrate-subtle';
      break;
    case 'thinking':
      animationClass = 'animate-eye-thinking';
      break;
    case 'speaking':
      animationClass = side === 'left' ? 'animate-eye-speak-left' : 'animate-eye-speak-right';
      break;
    case 'sleep':
      animationClass = 'animate-pulse opacity-75';
      break;
    case 'happy':
      animationClass = 'animate-eye-happy';
      break;
    case 'excited':
      animationClass = 'animate-bounce';
      break;
    case 'sad':
      animationClass = 'animate-pulse opacity-85';
      break;
    case 'wink':
      animationClass = side === 'left' ? 'animate-eye-happy' : 'animate-blink';
      break;
    case 'shy':
      animationClass = 'animate-pulse opacity-90';
      break;
    case 'angry':
      animationClass = 'animate-vibrate-subtle';
      break;
    case 'error':
      animationClass = 'animate-vibrate-subtle';
      break;
    case 'idle':
    default:
      animationClass = 'animate-blink';
      break;
  }

  const renderPath = () => {
    switch (state) {
      case 'listening':
        return (
          <rect
            x="14"
            y={Math.max(2, 4 - (volume / 100) * 2)}
            width="12"
            height={Math.min(36, 32 + (volume / 100) * 4)}
            rx="6"
            fill="white"
            className="transition-all duration-75 ease-out"
          />
        );
      case 'thinking':
        return (
          <rect
            x="6"
            y="16"
            width="28"
            height="8"
            rx="4"
            fill="white"
            className="transition-all duration-300"
          />
        );
      case 'speaking':
        return (
          <rect
            x="13"
            y={Math.max(2, 6 - (volume / 100) * 4)}
            width="14"
            height={Math.min(36, 28 + (volume / 100) * 8)}
            rx="7"
            fill="white"
            className="transition-all duration-75 ease-out"
          />
        );
      case 'sleep':
        // Downward curved eyes representing a peaceful resting/closed state
        return (
          <path
            d="M 8 18 Q 20 30, 32 18"
            stroke="white"
            strokeWidth="5.5"
            strokeLinecap="round"
            fill="none"
            className="transition-all duration-300"
          />
        );
      case 'happy':
        // Cute smiling upward arch eyes
        return (
          <path
            d="M 8 22 Q 20 10, 32 22"
            stroke="white"
            strokeWidth={5.5 + (volume / 100) * 3}
            strokeLinecap="round"
            fill="none"
            className="transition-all duration-75 ease-out"
          />
        );
      case 'excited':
        // Upward pointed cute Anime-style arrow carets (^ ^)
        return (
          <path
            d="M 8 26 L 20 14 L 32 26"
            stroke="white"
            strokeWidth={6 + (volume / 100) * 3}
            strokeLinecap="round"
            fill="none"
            className="transition-all duration-75 ease-out"
          />
        );
      case 'sad':
        // Sorrowful/drooping curved eyes
        return (
          <path
            d="M 8 16 Q 20 28, 32 24"
            stroke="white"
            strokeWidth={5.5 + (volume / 100) * 2}
            strokeLinecap="round"
            fill="none"
            className="transition-all duration-75 ease-out"
          />
        );
      case 'wink':
        // Left eye closed in a cute happy curve, right eye open
        if (side === 'left') {
          return (
            <path
              d="M 8 22 Q 20 10, 32 22"
              stroke="white"
              strokeWidth={5.5 + (volume / 100) * 3}
              strokeLinecap="round"
              fill="none"
              className="transition-all duration-75 ease-out"
            />
          );
        } else {
          return (
            <rect
              x="13"
              y={Math.max(2, 8 - (volume / 100) * 4)}
              width="14"
              height={Math.min(36, 24 + (volume / 100) * 8)}
              rx="7"
              fill="white"
              className="transition-all duration-75 ease-out"
            />
          );
        }
      case 'shy':
        // Lowered bashful small ovals with blush support
        return (
          <g>
            <rect
              x="14"
              y={Math.max(10, 16 - (volume / 100) * 4)}
              width="12"
              height={Math.min(26, 16 + (volume / 100) * 6)}
              rx="6"
              fill="white"
              className="transition-all duration-75 ease-out"
            />
            {/* Cute pink blush lines below the eye */}
            <line
              x1="6"
              y1="34"
              x2="14"
              y2="34"
              stroke="#FDA4AF"
              strokeWidth={3.5 + (volume / 100) * 1.5}
              strokeLinecap="round"
            />
          </g>
        );
      case 'angry':
        // Slanted determined furrowed brows
        if (side === 'left') {
          return (
            <path
              d="M 8 14 L 28 26"
              stroke="white"
              strokeWidth={6 + (volume / 100) * 3}
              strokeLinecap="round"
              className="transition-all duration-75 ease-out"
            />
          );
        } else {
          return (
            <path
              d="M 32 14 L 12 26"
              stroke="white"
              strokeWidth={6 + (volume / 100) * 3}
              strokeLinecap="round"
              className="transition-all duration-75 ease-out"
            />
          );
        }
      case 'error':
        // Slanted cross alert slits
        if (side === 'left') {
          return (
            <path
              d="M 10 12 L 30 28"
              stroke="white"
              strokeWidth={6 + (volume / 100) * 3}
              strokeLinecap="round"
              className="transition-all duration-75 ease-out"
            />
          );
        } else {
          return (
            <path
              d="M 30 12 L 10 28"
              stroke="white"
              strokeWidth={6 + (volume / 100) * 3}
              strokeLinecap="round"
              className="transition-all duration-75 ease-out"
            />
          );
        }
      case 'idle':
      default:
        return (
          <rect
            x="13"
            y="8"
            width="14"
            height="24"
            rx="7"
            fill="white"
            className="transition-all duration-300"
          />
        );
    }
  };

  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 40 40"
      className={`transition-all duration-75 ease-out transform origin-center ${animationClass}`}
      style={{
        filter: `drop-shadow(0 0 ${8 + (volume / 100) * 12}px ${shadowColor}) drop-shadow(0 0 ${16 + (volume / 100) * 16}px ${shadowColor})`,
        transform: `scale(${1 + (volume / 100) * 0.3})`,
      }}
    >
      {renderPath()}
    </svg>
  );
};
