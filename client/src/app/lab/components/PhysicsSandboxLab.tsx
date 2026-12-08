'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Rocket, Trash2, Sparkles, Sliders } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  trail: { x: number; y: number }[];
}

const GRAVITY_PRESETS = [
  { name: 'Không trọng lực', g: 0.0, icon: '🛸' },
  { name: 'Mặt Trăng', g: 1.62, icon: '🌕' },
  { name: 'Sao Hỏa', g: 3.72, icon: '🔴' },
  { name: 'Trái Đất', g: 9.81, icon: '🌍' },
  { name: 'Sao Mộc', g: 24.79, icon: '🪐' },
];

const BALL_COLORS = ['#38bdf8', '#f472b6', '#fbbf24', '#34d399', '#a78bfa'];

export default function PhysicsSandboxLab() {
  const [gravity, setGravity] = useState(9.81);
  const [angleDeg, setAngleDeg] = useState(52);
  const [speed, setSpeed] = useState(14);
  const [bounciness, setBounciness] = useState(0.78);
  const [airDrag, setAirDrag] = useState(0.005);
  const [orbitMode, setOrbitMode] = useState(false);
  const [ballCount, setBallCount] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const paramsRef = useRef({ gravity, bounciness, airDrag, orbitMode });

  useEffect(() => {
    paramsRef.current = { gravity, bounciness, airDrag, orbitMode };
  }, [gravity, bounciness, airDrag, orbitMode]);

  const launchProjectile = useCallback(
    (customX?: number, customY?: number, customVx?: number, customVy?: number) => {
      const rad = (angleDeg * Math.PI) / 180;
      const vx = customVx ?? Math.cos(rad) * speed;
      const vy = customVy ?? -Math.sin(rad) * speed;
      const color = BALL_COLORS[particlesRef.current.length % BALL_COLORS.length];

      particlesRef.current.push({
        x: customX ?? 60,
        y: customY ?? 270,
        vx,
        vy,
        radius: 10,
        color,
        trail: [],
      });
      if (particlesRef.current.length > 25) {
        particlesRef.current.shift();
      }
      setBallCount(particlesRef.current.length);
    },
    [angleDeg, speed]
  );

  const clearParticles = () => {
    particlesRef.current = [];
    setBallCount(0);
  };

  useEffect(() => {
    let rafId: number;

    const step = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const g = canvas.getContext('2d');
        if (g) {
          const w = canvas.width;
          const h = canvas.height;
          const { gravity: grav, bounciness: bounce, airDrag: drag, orbitMode: orbit } = paramsRef.current;

          // Clear with subtle fade backdrop
          g.fillStyle = '#090d16';
          g.fillRect(0, 0, w, h);

          // Draw faint grid
          g.strokeStyle = 'rgba(148, 163, 184, 0.08)';
          g.lineWidth = 1;
          for (let gx = 0; gx < w; gx += 40) {
            g.beginPath();
            g.moveTo(gx, 0);
            g.lineTo(gx, h);
            g.stroke();
          }
          for (let gy = 0; gy < h; gy += 40) {
            g.beginPath();
            g.moveTo(0, gy);
            g.lineTo(w, gy);
            g.stroke();
          }

          if (orbit) {
            // Draw Central Gravity Star
            g.beginPath();
            g.arc(w / 2, h / 2, 22, 0, Math.PI * 2);
            g.fillStyle = '#f59e0b';
            g.fill();
            g.beginPath();
            g.arc(w / 2, h / 2, 34, 0, Math.PI * 2);
            g.strokeStyle = 'rgba(245, 158, 11, 0.35)';
            g.stroke();
          } else {
            // Draw Launcher Cannon Guide
            const rad = (angleDeg * Math.PI) / 180;
            g.strokeStyle = 'rgba(56, 189, 248, 0.7)';
            g.lineWidth = 4;
            g.beginPath();
            g.moveTo(60, 270);
            g.lineTo(60 + Math.cos(rad) * 45, 270 - Math.sin(rad) * 45);
            g.stroke();
          }

          // Update & Draw Particles
          particlesRef.current.forEach(p => {
            p.trail.push({ x: p.x, y: p.y });
            if (p.trail.length > 26) p.trail.shift();

            if (orbit) {
              const dx = w / 2 - p.x;
              const dy = h / 2 - p.y;
              const distSq = Math.max(900, dx * dx + dy * dy);
              const force = (grav * 380) / distSq;
              const dist = Math.sqrt(distSq);
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            } else {
              p.vy += grav * 0.045;
            }

            p.vx *= 1 - drag;
            p.vy *= 1 - drag;
            p.x += p.vx;
            p.y += p.vy;

            // Floor & Wall Collisions
            if (p.y + p.radius > h) {
              p.y = h - p.radius;
              p.vy = -Math.abs(p.vy) * bounce;
              p.vx *= 0.96;
            } else if (p.y - p.radius < 0) {
              p.y = p.radius;
              p.vy = Math.abs(p.vy) * bounce;
            }

            if (p.x + p.radius > w) {
              p.x = w - p.radius;
              p.vx = -Math.abs(p.vx) * bounce;
            } else if (p.x - p.radius < 0) {
              p.x = p.radius;
              p.vx = Math.abs(p.vx) * bounce;
            }

            // Draw Trail
            if (p.trail.length > 1) {
              g.beginPath();
              g.moveTo(p.trail[0].x, p.trail[0].y);
              for (let i = 1; i < p.trail.length; i++) {
                g.lineTo(p.trail[i].x, p.trail[i].y);
              }
              g.strokeStyle = p.color;
              g.globalAlpha = 0.45;
              g.lineWidth = 3;
              g.stroke();
              g.globalAlpha = 1;
            }

            // Draw Ball
            g.beginPath();
            g.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            g.fillStyle = p.color;
            g.fill();
          });
        }
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [angleDeg]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    if (orbitMode) {
      // Tangential velocity around center
      const dx = clickX - canvas.width / 2;
      const dy = clickY - canvas.height / 2;
      const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      launchProjectile(clickX, clickY, (-dy / len) * 6.5, (dx / len) * 6.5);
    } else {
      const rad = (angleDeg * Math.PI) / 180;
      launchProjectile(clickX, clickY, Math.cos(rad) * speed * 0.7, -Math.sin(rad) * speed * 0.7);
    }
  };

  return (
    <div className="space-y-6">
      {/* Simulation Canvas */}
      <div className="premium-card p-5 bg-slate-950 border border-slate-800 rounded-3xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sky-400 font-black text-sm flex items-center gap-2">
            <Rocket className="w-5 h-5" />
            Mô Phỏng Quỹ Đạo &amp; Hấp Dẫn 60FPS ({ballCount} vật thể • Click vào khung để thả!)
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setOrbitMode(o => !o)}
              className={cn(
                'px-3.5 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer',
                orbitMode ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-800 text-slate-300 border-slate-700'
              )}
            >
              {orbitMode ? '☀️ Quỹ Đạo Hành Tinh: BẬT' : '🎯 Ném Xiên Parabol'}
            </button>
            <button
              onClick={() => launchProjectile()}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" /> Bắn Vật Thể
            </button>
            <button
              onClick={clearParticles}
              className="p-2 rounded-xl bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white cursor-pointer"
              title="Xóa hết"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          width={760}
          height={310}
          onClick={handleCanvasClick}
          className="w-full h-64 md:h-80 rounded-2xl border border-slate-800 cursor-crosshair bg-slate-950"
        />
      </div>

      {/* Physics Tuning Panel */}
      <div className="premium-card p-5 space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5 mr-2">
            <Sliders className="w-4 h-4 text-primary" /> Hành Tinh:
          </span>
          {GRAVITY_PRESETS.map(p => (
            <button
              key={p.name}
              onClick={() => setGravity(p.g)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-black border transition-all cursor-pointer',
                Math.abs(gravity - p.g) < 0.05
                  ? 'bg-primary text-white border-primary'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              )}
            >
              {p.icon} {p.name} ({p.g})
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div>
            <div className="flex justify-between text-xs font-bold mb-1">
              <span>Trọng lực (Gravity g)</span>
              <span className="font-mono text-primary">{gravity.toFixed(2)} m/s²</span>
            </div>
            <input type="range" min={0} max={25} step={0.1} value={gravity} onChange={e => setGravity(Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold mb-1">
              <span>Góc Phóng (Angle θ)</span>
              <span className="font-mono text-sky-500">{angleDeg}°</span>
            </div>
            <input type="range" min={10} max={85} value={angleDeg} onChange={e => setAngleDeg(Number(e.target.value))} className="w-full accent-sky-500 cursor-pointer" />
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold mb-1">
              <span>Vận Tốc Đầu (Velocity)</span>
              <span className="font-mono text-emerald-500">{speed} m/s</span>
            </div>
            <input type="range" min={4} max={24} value={speed} onChange={e => setSpeed(Number(e.target.value))} className="w-full accent-emerald-500 cursor-pointer" />
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold mb-1">
              <span>Đàn Hồi / Cản Khí</span>
              <span className="font-mono text-amber-500">{Math.round(bounciness * 100)}% / {(airDrag * 100).toFixed(1)}%</span>
            </div>
            <div className="flex gap-2">
              <input type="range" min={0.1} max={0.99} step={0.01} value={bounciness} onChange={e => setBounciness(Number(e.target.value))} className="w-full accent-amber-500 cursor-pointer" />
              <input type="range" min={0} max={0.04} step={0.002} value={airDrag} onChange={e => setAirDrag(Number(e.target.value))} className="w-full accent-rose-500 cursor-pointer" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
