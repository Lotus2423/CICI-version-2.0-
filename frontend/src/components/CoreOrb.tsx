import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { cn } from '../utils/helpers';
import { AIEyes } from './AIEyes';

interface CoreOrbProps {
  state: 'idle' | 'listening' | 'thinking' | 'speaking' | 'sleep' | 'error';
  emotion?: 'happy' | 'excited' | 'shy' | 'sad' | 'angry' | 'neutral';
  intensity?: number;
  size?: number;
  onClick?: () => void;
}

const stateColors: Record<string, string> = {
  idle: '#00E5FF',
  listening: '#00FF88',
  thinking: '#FFAA00',
  speaking: '#FF3366',
  sleep: '#666699',
  error: '#FF0000',
};

const emotionColors: Record<string, string> = {
  happy: '#00FF88',
  excited: '#FF6B35',
  shy: '#FF99CC',
  sad: '#6699FF',
  angry: '#FF3333',
  neutral: '#00E5FF',
};

export function CoreOrb({
  state,
  emotion = 'neutral',
  intensity = 0.5,
  size = 200,
  onClick,
}: CoreOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const particlesRef = useRef<Array<{ x: number; y: number; vx: number; vy: number; size: number; color: string }>>([]);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.scale(dpr, dpr);

    const centerX = size / 2;
    const centerY = size / 2;
    const maxRadius = size / 2 - 10;

    const color = stateColors[state] || stateColors.idle;
    const emotionColor = emotionColors[emotion] || emotionColors.neutral;

    particlesRef.current = Array.from({ length: 60 }, () => ({
      x: centerX + (Math.random() - 0.5) * maxRadius * 0.8,
      y: centerY + (Math.random() - 0.5) * maxRadius * 0.8,
      vx: (Math.random() - 0.5) * 0.5,
      vy: (Math.random() - 0.5) * 0.5,
      size: Math.random() * 3 + 1,
      color: Math.random() > 0.5 ? color : emotionColor,
    }));

    let frame = 0;

    const draw = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, size, size);

      const pulse = Math.sin(frame * 0.05) * 0.1 + 1;
      const baseRadius = maxRadius * pulse * (0.8 + intensity * 0.3);

      const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, baseRadius);
      gradient.addColorStop(0, `${color}40`);
      gradient.addColorStop(0.5, `${color}20`);
      gradient.addColorStop(1, `${color}00`);

      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius, 0, Math.PI * 2);
      ctx.strokeStyle = `${color}${Math.floor(100 * (0.5 + intensity * 0.5)).toString(16).padStart(2, '0')}`;
      ctx.lineWidth = 2 + intensity * 3;
      ctx.stroke();

      for (let i = 0; i < 3; i++) {
        const ringRadius = baseRadius * (0.6 + i * 0.15) * (1 + Math.sin(frame * 0.03 + i) * 0.1);
        ctx.beginPath();
        ctx.arc(centerX, centerY, ringRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `${color}${Math.floor(30 * (1 - i * 0.2)).toString(16).padStart(2, '0')}`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      particlesRef.current.forEach((p) => {
        const dx = p.x - centerX;
        const dy = p.y - centerY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const force = Math.min(0.02, maxRadius / (dist * dist + 1));

        p.vx += -dx * force + (Math.random() - 0.5) * 0.05;
        p.vy += -dy * force + (Math.random() - 0.5) * 0.05;
        p.vx *= 0.98;
        p.vy *= 0.98;
        p.x += p.vx;
        p.y += p.vy;

        const ndist = Math.sqrt((p.x - centerX) ** 2 + (p.y - centerY) ** 2);
        if (ndist > maxRadius * 0.9) {
          p.x = centerX + (Math.random() - 0.5) * maxRadius * 0.5;
          p.y = centerY + (Math.random() - 0.5) * maxRadius * 0.5;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + intensity * 0.5), 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.6;
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      if (state === 'speaking') {
        const waveCount = 8;
        for (let i = 0; i < waveCount; i++) {
          const waveRadius = baseRadius * (1.1 + i * 0.08) * (1 + Math.sin(frame * 0.2 + i * 0.5) * 0.3 * intensity);
          ctx.beginPath();
          ctx.arc(centerX, centerY, waveRadius, 0, Math.PI * 2);
          ctx.strokeStyle = `${emotionColor}${Math.floor(80 / (i + 1)).toString(16).padStart(2, '0')}`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      frame++;
      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [state, emotion, intensity, size]);

  return (
    <motion.div
      ref={canvasRef as any}
      className={cn('relative flex items-center justify-center cursor-pointer', hovered && 'scale-[1.02]')}
      style={{ width: size, height: size }}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      animate={{ scale: hovered ? 1.02 : 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    >
      <canvas ref={canvasRef} className="absolute inset-0" />
      <div className="relative z-10 flex flex-col items-center gap-2 pointer-events-none">
        <AIEyes
          state={state}
          intensity={intensity}
          size={size * 0.12}
          listening={state === 'listening' || state === 'thinking'}
        />
        <div
          className="text-xs font-mono text-white/50 uppercase tracking-widest"
          style={{ color: stateColors[state] }}
        >
          {state.toUpperCase()}
        </div>
      </div>
    </motion.div>
  );
}