import { useEffect, useRef, useState } from 'react';
import type { StudyRecord } from '../types';
import { pickRandomTitle } from '../lib/reviewEngine';
import { playSound } from '../lib/sound';
import { minutesToHM } from '../lib/jst';

interface Props {
  record: StudyRecord;
  playerName: string;
  soundOn: boolean;
  onClose: () => void;
}

interface Particle {
  x: number; y: number; vx: number; vy: number; life: number; maxLife: number; hue: number; size: number;
}

export function Celebration({ record, playerName, soundOn, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const [title] = useState(() => pickRandomTitle());
  const [showGacha, setShowGacha] = useState(false);

  const minutes = Math.max(0, Math.round((record.endMs - record.startMs) / 60000));

  useEffect(() => {
    if (!soundOn) return;
    playSound(minutes >= 120 ? 'levelup' : minutes >= 60 ? 'firework' : 'coin');
  }, [soundOn, minutes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    const parts: Particle[] = [];
    const spawnCount = minutes >= 120 ? 200 : minutes >= 60 ? 120 : 60;
    for (let i = 0; i < spawnCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const speed = (minutes >= 120 ? 6 : minutes >= 60 ? 4 : 2.5) * Math.random() + 1;
      parts.push({
        x: canvas.width / 2, y: canvas.height / 2,
        vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
        life: 0, maxLife: 60 + Math.random() * 60,
        hue: Math.floor(Math.random() * 360), size: 2 + Math.random() * 3,
      });
    }
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of parts) {
        if (p.life >= p.maxLife) continue;
        p.life++;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = `hsl(${p.hue}, 90%, 60%)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafRef.current = requestAnimationFrame(draw);
    };
    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [minutes]);

  useEffect(() => {
    const t = setTimeout(() => setShowGacha(true), 900);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
      <div className="relative bg-white rounded-2xl p-8 max-w-sm w-full mx-4 shadow-2xl text-center" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-2xl font-bold text-gray-800">{playerName}さん、お疲れ様！</h2>
        <p className="mt-2 text-sm text-gray-600">勉強時間 <span className="font-bold text-sky-600">{minutesToHM(minutes)}</span> ／ 解いた問題 <span className="font-bold text-rose-600">{record.problemCount}問</span></p>
        {showGacha && (
          <div className="mt-5 animate-bounce">
            <div className="inline-block px-4 py-2 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-white font-bold text-sm shadow-lg">
              {title}
            </div>
          </div>
        )}
        <div className="mt-4 text-xs text-gray-400">画面タップで閉じる</div>
      </div>
    </div>
  );
}
