import { useEffect, useState } from 'react';

interface AIEyesProps {
  state: string;
  size: number;
  intensity: number;
  listening?: boolean;
}

export function AIEyes({ state, size = 100, intensity, listening }: AIEyesProps) {
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [blink, setBlink ] = useState(false);

  useEffect(() => {
    if (state === 'sleep') {
      setGaze({ x: 0, y: 0.8 });
      setBlink(true);
      setTimeout(() => setBlink(false), 150);
    } else if (listening) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 0.3 + Math.random() * 0.4;
      setGaze({
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
      });
    } else {
      const interval = setInterval(() => {
        if (Math.random() < 0.02) setBlink(true);
        setTimeout(() => setBlink(false), 150);
        if (Math.random() < 0.1) {
          const angle = Math.random() * Math.PI * 2;
          const distance = 0.3 + Math.random() * 0.4;
          setGaze({
            x: Math.cos(angle) * distance,
            y: Math.sin(angle) * distance,
          });
        }
      }, 100);

      return () => clearInterval(interval);
    }
  }, [state, listening]);

  const getEyeColor = (state: string) => {
    const colors: Record<string, string> = {
      idle: '#00E5FF',
      listening: '#00FF88',
      thinking: '#FFAA00',
      speaking: '#FF3366',
      happy: '#00FF88',
      excited: '#FF6B35',
      shy: '#FF99CC',
      sad: '#6699FF',
      angry: '#FF3333',
      wink: '#FF9900',
      sleep: '#666699',
      error: '#FF0000',
    };
    return colors[state] || colors.idle;
  };

  const eyeColor = getEyeColor(state);
  const eyeSize = size;
  const pupilSize = eyeSize * (blink ? 0.05 : 0.35) * (0.7 + intensity * 0.5);
  const pupilOffset = eyeSize * 0.2;
  const highlightSize = pupilSize * 0.3;

  const eyeStyle = {
    width: eyeSize,
    height: eyeSize,
  } as React.CSSProperties;

  const eyeBackground = {
    background: `radial-gradient(circle at 30% 30%, ${eyeColor}20, transparent 70%)`,
    boxShadow: `inset 0 0 ${eyeSize * 0.3}px ${eyeColor}40`,
  } as React.CSSProperties;

  const pupilStyle = {
    width: pupilSize,
    height: pupilSize,
    left: `calc(50% + ${gaze.x * pupilOffset}px - ${pupilSize / 2}px)`,
    top: `calc(50% + ${gaze.y * pupilOffset}px - ${pupilSize / 2}px)`,
    background: `radial-gradient(circle at 30% 30%, ${eyeColor}, ${eyeColor}CC)`,
    boxShadow: `0 0 ${eyeSize * 0.2}px ${eyeColor}`,
    transform: blink ? 'scaleY(0.1)' : 'scaleY(1)',
    transformOrigin: 'center',
    transition: 'transform 100ms',
  } as React.CSSProperties;

  const highlightStyle = {
    width: highlightSize,
    height: highlightSize,
    left: `calc(50% + ${gaze.x * pupilOffset}px - ${highlightSize / 2}px)`,
    top: `calc(50% + ${gaze.y * pupilOffset}px - ${highlightSize / 2}px)`,
    background: 'rgba(255,255,255,0.9)',
    boxShadow: '0 0 4px rgba(255,255,255,0.8)',
    transform: blink ? 'scaleY(0.1)' : 'scaleY(1)',
    transformOrigin: 'center',
    transition: 'transform 100ms',
  } as React.CSSProperties;

  return (
    <div className="flex gap-4">
      {['left', 'right'].map((side) => (
        <div
          key={side}
          className="relative"
          style={eyeStyle}
        >
          <div className="absolute inset-0 rounded-full" style={eyeBackground} />
          <div className="absolute rounded-full transition-all duration-100" style={pupilStyle} />
          <div className="absolute rounded-full" style={highlightStyle} />
        </div>
      ))}
      <style>{`
        @keyframes blink {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(0.1); }
        }
      `}</style>
    </div>
  );
}