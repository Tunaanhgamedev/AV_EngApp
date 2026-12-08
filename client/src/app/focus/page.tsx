'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play, Pause, AlertTriangle, Trees, Building2, Rocket,
  Volume2, VolumeX, Sparkles, Flame, Gem, Award, RefreshCw, CheckCircle2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { ambientAudio, AmbientChannel } from '@/lib/ambientAudio';
import { playSfx } from '@/lib/soundFx';
import { addGems, unlockBadge, syncBackendXp } from '@/lib/gamification';

type WorldTheme = 'island' | 'city' | 'space';

interface FocusWorldState {
  theme: WorldTheme;
  level: number;
  growthXp: number;
  totalMinutes: number;
  completedSessions: number;
  wilted: boolean;
  abandonedCount: number;
}

const STORAGE_KEY = 'engbot_focus_world_v1';

const DEFAULT_WORLD: FocusWorldState = {
  theme: 'island',
  level: 1,
  growthXp: 20,
  totalMinutes: 0,
  completedSessions: 0,
  wilted: false,
  abandonedCount: 0,
};

function loadWorldState(): FocusWorldState {
  if (typeof window === 'undefined') return DEFAULT_WORLD;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_WORLD, ...JSON.parse(raw) } : DEFAULT_WORLD;
  } catch {
    return DEFAULT_WORLD;
  }
}

const SOUND_CHANNELS: { id: AmbientChannel; label: string; icon: string; desc: string; color: string }[] = [
  { id: 'rain', label: 'Mưa Rào Nhẹ', icon: '🌧️', desc: 'Tiếng mưa rơi êm dịu', color: 'accent-sky-500' },
  { id: 'cafe', label: 'Quán Cà Phê', icon: '☕', desc: 'Không khí tiệm cafe ấm áp', color: 'accent-amber-500' },
  { id: 'keyboard', label: 'Gõ Phím Cơ', icon: '⌨️', desc: 'Nhịp phím cơ tập trung', color: 'accent-violet-500' },
  { id: 'fire', label: 'Lửa Trại Tí Tách', icon: '🔥', desc: 'Tiếng củi nổ tí tách', color: 'accent-orange-500' },
  { id: 'brown', label: 'Brown Noise Sâu', icon: '🌊', desc: 'Tần số trầm chặn tạp âm', color: 'accent-teal-500' },
];

const SOUND_PRESETS: { name: string; icon: string; mix: Record<AmbientChannel, number> }[] = [
  { name: 'Cà Phê Ngày Mưa', icon: '☔', mix: { rain: 0.65, cafe: 0.45, keyboard: 0, fire: 0, brown: 0.15 } },
  { name: 'Code Đêm Lửa Trại', icon: '🏕️', mix: { rain: 0, cafe: 0, keyboard: 0.55, fire: 0.6, brown: 0.25 } },
  { name: 'Thiền Sâu Tĩnh Lặng', icon: '🧘', mix: { rain: 0.25, cafe: 0, keyboard: 0, fire: 0, brown: 0.75 } },
];

const TIMER_PRESETS = [
  { minutes: 1, label: '1m Quick' },
  { minutes: 15, label: '15m Nhanh' },
  { minutes: 25, label: '25m Chuẩn' },
  { minutes: 45, label: '45m Sâu' },
  { minutes: 60, label: '60m Cày Cuốc' },
];

function LivingWorldCanvas({
  world,
  sessionProgress,
  isRunning,
}: {
  world: FocusWorldState;
  sessionProgress: number;
  isRunning: boolean;
}) {
  const effectiveLevel = world.level + (sessionProgress > 0.5 ? 0.5 : 0);
  const wilted = world.wilted;

  if (world.theme === 'island') {
    return (
      <div className={cn(
        'relative w-full h-72 md:h-80 rounded-3xl overflow-hidden border transition-all duration-700',
        wilted
          ? 'bg-gradient-to-b from-slate-800 via-stone-800 to-amber-950/80 border-rose-500/40'
          : isRunning
            ? 'bg-gradient-to-b from-sky-400 via-cyan-300 to-teal-500 dark:from-indigo-950 dark:via-sky-900 dark:to-teal-950 border-emerald-400/40 shadow-xl shadow-teal-500/15'
            : 'bg-gradient-to-b from-sky-300 via-sky-200 to-cyan-400 dark:from-slate-900 dark:via-sky-950 dark:to-slate-950 border-slate-200 dark:border-slate-800'
      )}>
        <svg viewBox="0 0 600 280" className="w-full h-full">
          {/* Sky Sun / Storm Moon */}
          <circle
            cx="490"
            cy="55"
            r={isRunning ? 28 : 22}
            fill={wilted ? '#94a3b8' : '#fde047'}
            opacity={wilted ? 0.4 : 0.9}
          />
          {!wilted && (
            <>
              <ellipse cx="130" cy="52" rx="34" ry="12" fill="white" opacity="0.65" />
              <ellipse cx="155" cy="48" rx="22" ry="10" fill="white" opacity="0.7" />
              <ellipse cx="330" cy="40" rx="28" ry="10" fill="white" opacity="0.5" />
            </>
          )}

          {/* Ocean Waves */}
          <path d="M0 225 Q150 212 300 225 T600 225 L600 280 L0 280 Z" fill={wilted ? '#1e293b' : '#0284c7'} opacity="0.55" />
          <path d="M0 242 Q150 230 300 242 T600 242 L600 280 L0 280 Z" fill={wilted ? '#0f172a' : '#0369a1'} opacity="0.7" />

          {/* Floating Island Base */}
          <ellipse cx="300" cy="212" rx="195" ry="34" fill={wilted ? '#78716c' : '#fde68a'} />
          <path
            d="M115 210 Q300 175 485 210 Q460 225 300 232 Q140 225 115 210 Z"
            fill={wilted ? '#854d0e' : '#22c55e'}
          />

          {/* Level 2+: Sparkling Waterfall */}
          {world.level >= 2 && (
            <path d="M350 188 L372 248 L354 248 L338 190 Z" fill={wilted ? '#64748b' : '#38bdf8'} opacity="0.85" />
          )}

          {/* Main Tree Stage based on Level & Real-time Progress */}
          <rect x="292" y={wilted ? 140 : 122 - Math.min(24, sessionProgress * 24)} width="16" height={wilted ? 60 : 78 + Math.min(24, sessionProgress * 24)} rx="4" fill="#78350f" />
          <circle
            cx="300"
            cy={wilted ? 132 : 108 - Math.min(22, sessionProgress * 22)}
            r={wilted ? 26 : 36 + Math.min(10, world.level * 3)}
            fill={wilted ? '#a16207' : '#16a34a'}
          />
          {!wilted && (
            <>
              <circle cx="274" cy="122" r="24" fill="#15803d" />
              <circle cx="326" cy="122" r="24" fill="#22c55e" />
            </>
          )}

          {/* Extra Trees on Higher Levels */}
          {effectiveLevel >= 2 && (
            <g>
              <rect x="196" y="160" width="10" height="40" fill="#78350f" />
              <polygon points="201,115 175,168 227,168" fill={wilted ? '#92400e' : '#15803d'} />
            </g>
          )}

          {/* Level 3+: Cozy Cabin & Campfire */}
          {world.level >= 3 && (
            <g>
              <rect x="380" y="166" width="44" height="32" rx="3" fill={wilted ? '#475569' : '#f97316'} />
              <polygon points="374,168 402,142 430,168" fill={wilted ? '#334155' : '#9a3412'} />
              <rect x="396" y="178" width="12" height="20" fill="#fef08a" opacity={wilted ? 0.2 : 0.9} />
            </g>
          )}

          {/* Level 4+: Island Wildlife / Sprouts */}
          {!wilted && (
            <g>
              <text x="155" y="198" fontSize="22">🌺</text>
              {world.level >= 4 && <text x="235" y="198" fontSize="24">🦌</text>}
              {world.level >= 5 && <text x="435" y="155" fontSize="26">🗼</text>}
              {isRunning && <text x="260" y="88" fontSize="20">🦋</text>}
            </g>
          )}
          {wilted && <text x="275" y="95" fontSize="34">🥀</text>}
        </svg>

        <div className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-black/45 backdrop-blur-md text-white text-xs font-black flex items-center gap-2 border border-white/15">
          <span>🏝️ Đảo Sinh Thái • Lv.{world.level}</span>
          {wilted && <span className="text-rose-300 animate-pulse">• CÂY ĐANG HÉO!</span>}
        </div>
      </div>
    );
  }

  if (world.theme === 'city') {
    const lit = !wilted;
    return (
      <div className={cn(
        'relative w-full h-72 md:h-80 rounded-3xl overflow-hidden border transition-all duration-700',
        wilted
          ? 'bg-gradient-to-b from-slate-950 via-zinc-900 to-black border-rose-500/40'
          : 'bg-gradient-to-b from-indigo-950 via-purple-950 to-slate-900 border-indigo-500/30 shadow-xl shadow-purple-500/15'
      )}>
        <svg viewBox="0 0 600 280" className="w-full h-full">
          {/* Stars */}
          <circle cx="80" cy="45" r="2" fill="white" opacity="0.6" />
          <circle cx="210" cy="30" r="1.5" fill="white" opacity="0.8" />
          <circle cx="420" cy="52" r="2.2" fill="#a78bfa" opacity="0.8" />
          <circle cx="520" cy="35" r="28" fill={lit ? '#c084fc' : '#334155'} opacity={lit ? 0.35 : 0.25} />

          {/* Skyline Buildings */}
          <rect x="65" y="135" width="60" height="145" fill="#1e293b" />
          <rect x="140" y="95" width="72" height="185" fill="#0f172a" />
          <rect x="228" y={70 - Math.min(20, world.level * 4)} width="85" height={210 + Math.min(20, world.level * 4)} fill="#1e1b4b" />
          <rect x="330" y="110" width="70" height="170" fill="#1e293b" />
          {world.level >= 2 && <rect x="415" y="85" width="68" height="195" fill="#0f172a" />}
          {world.level >= 3 && <rect x="495" y="130" width="55" height="150" fill="#1e293b" />}

          {/* Glowing Neon Windows (Off when Brownout!) */}
          {[0, 1, 2, 3, 4].map(row => (
            <g key={row}>
              <rect x="78" y={150 + row * 22} width="12" height="10" fill={lit ? '#38bdf8' : '#334155'} opacity={lit ? 0.9 : 0.25} />
              <rect x="100" y={150 + row * 22} width="12" height="10" fill={lit ? '#f472b6' : '#334155'} opacity={lit ? 0.9 : 0.25} />
              <rect x="155" y={115 + row * 26} width="16" height="12" fill={lit ? '#fde047' : '#334155'} opacity={lit ? 0.85 : 0.2} />
              <rect x="182" y={115 + row * 26} width="16" height="12" fill={lit ? '#38bdf8' : '#334155'} opacity={lit ? 0.85 : 0.2} />
              <rect x="246" y={90 + row * 28} width="20" height="14" fill={lit ? '#a78bfa' : '#334155'} opacity={lit ? 0.95 : 0.2} />
              <rect x="278" y={90 + row * 28} width="20" height="14" fill={lit ? '#22d3ee' : '#334155'} opacity={lit ? 0.95 : 0.2} />
              <rect x="348" y={130 + row * 24} width="14" height="11" fill={lit ? '#fb7185' : '#334155'} opacity={lit ? 0.9 : 0.2} />
            </g>
          ))}

          {/* Monorail bridge at Level 3+ */}
          {world.level >= 3 && (
            <g>
              <rect x="0" y="218" width="600" height="10" fill={lit ? '#06b6d4' : '#334155'} opacity="0.65" />
              {lit && isRunning && <rect x={Math.round(sessionProgress * 460) + 40} y="205" width="54" height="13" rx="6" fill="#fde047" />}
            </g>
          )}
          {wilted && <text x="270" y="55" fontSize="30">⚡</text>}
        </svg>

        <div className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-black/55 backdrop-blur-md text-white text-xs font-black flex items-center gap-2 border border-white/15">
          <span>🏙️ Thành Phố Đêm • Lv.{world.level}</span>
          {wilted && <span className="text-rose-400 animate-pulse">• CÚP ĐIỆN NHẸ!</span>}
        </div>
      </div>
    );
  }

  // Space Station Theme
  return (
    <div className={cn(
      'relative w-full h-72 md:h-80 rounded-3xl overflow-hidden border transition-all duration-700',
      wilted
        ? 'bg-gradient-to-b from-rose-950 via-slate-950 to-black border-rose-500/50'
        : 'bg-gradient-to-b from-slate-950 via-indigo-950 to-black border-cyan-500/30 shadow-xl shadow-cyan-500/15'
    )}>
      <svg viewBox="0 0 600 280" className="w-full h-full">
        {/* Deep space nebula */}
        <circle cx="120" cy="210" r="85" fill={wilted ? '#991b1b' : '#0891b2'} opacity="0.16" />
        <circle cx="480" cy="70" r="65" fill={wilted ? '#7f1d1d' : '#7c3aed'} opacity="0.18" />

        {/* Distant Planet */}
        <circle cx="110" cy="95" r="34" fill={wilted ? '#475569' : '#38bdf8'} opacity="0.65" />
        <ellipse cx="110" cy="95" rx="58" ry="11" fill="none" stroke={wilted ? '#64748b' : '#bae6fd'} strokeWidth="3" transform="rotate(-15 110 95)" />

        {/* Solar Arrays */}
        <rect x="135" y="130" width="95" height="28" rx="4" fill={wilted ? '#334155' : '#0284c7'} stroke="#38bdf8" strokeWidth="1.5" />
        <rect x="370" y="130" width="95" height="28" rx="4" fill={wilted ? '#334155' : '#0284c7'} stroke="#38bdf8" strokeWidth="1.5" />

        {/* Central Station Truss */}
        <rect x="225" y="138" width="150" height="12" fill="#94a3b8" />
        <rect x="272" y="102" width="56" height="84" rx="14" fill="#e2e8f0" />
        <circle cx="300" cy="144" r="16" fill={wilted ? '#ef4444' : isRunning ? '#22d3ee' : '#3b82f6'} />

        {/* Level 2+: Greenhouse Biodome */}
        {world.level >= 2 && (
          <g>
            <path d="M272 102 Q300 62 328 102 Z" fill={wilted ? '#7f1d1d' : '#10b981'} opacity="0.75" />
            <text x="291" y="96" fontSize="16">{wilted ? '🥀' : '🌿'}</text>
          </g>
        )}

        {/* Level 3+: Orbiting Shuttle */}
        {world.level >= 3 && !wilted && <text x={180 + Math.round(sessionProgress * 220)} y="70" fontSize="22">🛸</text>}
        {wilted && <text x="284" y="55" fontSize="26">🚨</text>}
      </svg>

      <div className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-black/55 backdrop-blur-md text-white text-xs font-black flex items-center gap-2 border border-white/15">
        <span>🚀 Trạm Vũ Trụ • Lv.{world.level}</span>
        {wilted && <span className="text-rose-400 animate-pulse">• MẤT ĐIỆN KHẨN CẤP!</span>}
      </div>
    </div>
  );
}

export default function FocusWorldPage() {
  const { user, refreshDbUser } = useAuth();
  const [world, setWorld] = useState<FocusWorldState>(() => loadWorldState());
  const [presetMinutes, setPresetMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [hasStartedSession, setHasStartedSession] = useState(false);
  const [volumes, setVolumes] = useState<Record<AmbientChannel, number>>({
    rain: 0,
    cafe: 0,
    keyboard: 0,
    fire: 0,
    brown: 0,
  });
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const persistWorld = useCallback((next: FocusWorldState) => {
    setWorld(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  }, []);

  // Stop ambient sounds on unmount
  useEffect(() => {
    return () => {
      ambientAudio.stopAll();
    };
  }, []);

  const completeSession = useCallback(async () => {
    playSfx('victory');
    setIsRunning(false);
    setHasStartedSession(false);

    const earnedXp = Math.max(15, presetMinutes * 5);
    const earnedGems = Math.max(10, presetMinutes * 2);

    const nextGrowth = world.growthXp + presetMinutes * 4;
    const leveledUp = nextGrowth >= 100;
    const nextState: FocusWorldState = {
      ...world,
      wilted: false,
      totalMinutes: world.totalMinutes + presetMinutes,
      completedSessions: world.completedSessions + 1,
      level: leveledUp ? world.level + 1 : world.level,
      growthXp: leveledUp ? nextGrowth - 100 : nextGrowth,
    };
    persistWorld(nextState);
    addGems(earnedGems);

    if (nextState.completedSessions >= 1) {
      unlockBadge({
        id: 'focus_sprout',
        title: 'Người Gieo Mầm Tập Trung',
        icon: '🌱',
        description: 'Hoàn thành phiên Pomodoro đầu tiên tại Thế Giới Tập Trung!',
      });
    }

    setStatusBanner(
      world.wilted
        ? `✨ Bạn đã hồi sinh thế giới thành công! (+${earnedXp} XP & +${earnedGems} 💎)`
        : `🎉 Hoàn thành ${presetMinutes} phút tập trung! Hệ sinh thái phát triển mạnh mẽ (+${earnedXp} XP & +${earnedGems} 💎)`
    );

    if (user) {
      await syncBackendXp(user, earnedXp, `Focus World ${presetMinutes}m Session`);
      refreshDbUser?.();
    }

    setSecondsLeft(presetMinutes * 60);
  }, [persistWorld, presetMinutes, refreshDbUser, user, world]);

  const completeRef = useRef(completeSession);
  useEffect(() => {
    completeRef.current = completeSession;
  }, [completeSession]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimeout(() => completeRef.current(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  const handleSelectPreset = (mins: number) => {
    if (isRunning) return;
    playSfx('click');
    setPresetMinutes(mins);
    setSecondsLeft(mins * 60);
    setHasStartedSession(false);
    setStatusBanner(null);
  };

  const handleToggleRun = () => {
    playSfx('click');
    if (!isRunning) {
      setHasStartedSession(true);
      setStatusBanner(null);
    }
    setIsRunning(r => !r);
  };

  const handleAbandonSession = () => {
    playSfx('hurt');
    setIsRunning(false);
    setHasStartedSession(false);
    setSecondsLeft(presetMinutes * 60);

    const nextState: FocusWorldState = {
      ...world,
      wilted: true,
      abandonedCount: world.abandonedCount + 1,
    };
    persistWorld(nextState);
    setStatusBanner(
      '🥀 Ôi không! Bạn đã bỏ dở giữa chừng nên cây bị héo / trạm mất điện nhẹ! Hãy hoàn thành 1 phiên mới để hồi phục nhé.'
    );
  };

  const handleVolumeChange = (ch: AmbientChannel, val: number) => {
    setVolumes(prev => ({ ...prev, [ch]: val }));
    ambientAudio.setChannelVolume(ch, val / 100);
  };

  const applySoundPreset = (mix: Record<AmbientChannel, number>) => {
    playSfx('click');
    const nextPct: Record<AmbientChannel, number> = {
      rain: Math.round(mix.rain * 100),
      cafe: Math.round(mix.cafe * 100),
      keyboard: Math.round(mix.keyboard * 100),
      fire: Math.round(mix.fire * 100),
      brown: Math.round(mix.brown * 100),
    };
    setVolumes(nextPct);
    (Object.keys(mix) as AmbientChannel[]).forEach(ch => {
      ambientAudio.setChannelVolume(ch, mix[ch]);
    });
  };

  const handleMuteAllAudio = () => {
    playSfx('click');
    ambientAudio.stopAll();
    setVolumes({ rain: 0, cafe: 0, keyboard: 0, fire: 0, brown: 0 });
  };

  const totalSeconds = presetMinutes * 60;
  const elapsedSeconds = totalSeconds - secondsLeft;
  const sessionProgress = totalSeconds > 0 ? elapsedSeconds / totalSeconds : 0;

  const formatTimer = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const activeSoundsCount = Object.values(volumes).filter(v => v > 0).length;

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-500">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-gradient-to-br from-teal-500 to-emerald-600 rounded-2xl text-white shadow-xl shadow-teal-500/20">
            <Trees className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl md:text-3xl font-black text-slate-800 dark:text-slate-100 tracking-tight">
                Thế Giới Tập Trung
              </h1>
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/30">
                Pomodoro + Eco World
              </span>
            </div>
            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 font-medium">
              Mix âm thanh môi trường, bật Pomodoro để nuôi Đảo / Thành Phố / Trạm Vũ Trụ phát triển theo thời gian thực!
            </p>
          </div>
        </div>

        {/* World Stats Summary */}
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 premium-card flex items-center gap-2 text-xs font-black">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>{world.completedSessions} Phiên</span>
          </div>
          <div className="px-4 py-2 premium-card flex items-center gap-2 text-xs font-black">
            <Flame className="w-4 h-4 text-orange-500" />
            <span>{world.totalMinutes} Phút</span>
          </div>
        </div>
      </header>

      {statusBanner && (
        <div className={cn(
          'p-4 rounded-2xl border text-sm font-bold flex items-center gap-3 animate-in slide-in-from-top-3 duration-300',
          world.wilted
            ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
        )}>
          {world.wilted ? <AlertTriangle className="w-5 h-5 shrink-0" /> : <Sparkles className="w-5 h-5 shrink-0" />}
          <span>{statusBanner}</span>
        </div>
      )}

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Living World + Pomodoro Timer */}
        <div className="lg:col-span-7 space-y-5">
          {/* Theme Switcher */}
          <div className="flex gap-2 bg-slate-100 dark:bg-slate-800/80 p-1.5 rounded-2xl border border-slate-200/50 dark:border-slate-700/50">
            {[
              { id: 'island', label: 'Đảo Sinh Thái', icon: Trees },
              { id: 'city', label: 'Thành Phố Đêm', icon: Building2 },
              { id: 'space', label: 'Trạm Vũ Trụ', icon: Rocket },
            ].map(t => {
              const Icon = t.icon;
              const active = world.theme === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    playSfx('click');
                    persistWorld({ ...world, theme: t.id as WorldTheme });
                  }}
                  className={cn(
                    'flex-1 py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer',
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Interactive Living World Canvas */}
          <LivingWorldCanvas world={world} sessionProgress={sessionProgress} isRunning={isRunning} />

          {/* Growth Bar + Pomodoro Controls */}
          <div className="premium-card p-6 space-y-5">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-black">
                <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" /> Tiến độ nâng cấp Thế Giới (Lv.{world.level} → Lv.{world.level + 1})
                </span>
                <span className="text-primary">{world.growthXp} / 100 XP</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all duration-500 rounded-full" style={{ width: `${world.growthXp}%` }} />
              </div>
            </div>

            {/* Timer Display & Presets */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="text-center sm:text-left">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
                  {isRunning ? '🔥 Đang sạc năng lượng tập trung...' : hasStartedSession ? '⏸️ Tạm dừng' : '⏱️ Sẵn sàng'}
                </span>
                <div className="text-5xl font-black font-mono tracking-wider text-slate-800 dark:text-white mt-1">
                  {formatTimer(secondsLeft)}
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-2">
                {TIMER_PRESETS.map(p => (
                  <button
                    key={p.minutes}
                    disabled={isRunning}
                    onClick={() => handleSelectPreset(p.minutes)}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-black border transition-all',
                      presetMinutes === p.minutes
                        ? 'bg-primary text-white border-primary shadow-md shadow-primary/20'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300',
                      isRunning ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-primary/40'
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Control Buttons */}
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleToggleRun}
                className={cn(
                  'flex-1 py-3.5 px-6 rounded-2xl font-black text-sm text-white flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg',
                  isRunning
                    ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:opacity-90 shadow-emerald-500/25'
                )}
              >
                {isRunning ? <><Pause className="w-4 h-4" /> Tạm Dừng</> : <><Play className="w-4 h-4" /> {hasStartedSession ? 'Tiếp Tục Tập Trung' : 'Bắt Đầu Tập Trung'}</>}
              </button>

              {hasStartedSession && (
                <button
                  onClick={handleAbandonSession}
                  className="px-5 py-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 text-rose-600 dark:text-rose-400 font-black text-xs hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" /> Bỏ Dở (Cảnh Báo Héo!)
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Web Audio Ambient Soundscape Mixer */}
        <div className="lg:col-span-5 space-y-5">
          <div className="premium-card p-6 space-y-5 bg-slate-900 text-white border border-slate-800 rounded-3xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-black flex items-center gap-2">
                  <Volume2 className="w-5 h-5 text-cyan-400" />
                  Bộ Mix Âm Thanh Môi Trường
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Tổng hợp âm thanh thực tế trực tiếp bằng Web Audio ({activeSoundsCount} kênh đang bật)
                </p>
              </div>
              {activeSoundsCount > 0 && (
                <button
                  onClick={handleMuteAllAudio}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-black flex items-center gap-1 hover:bg-rose-500/30 cursor-pointer"
                >
                  <VolumeX className="w-3.5 h-3.5" /> Tắt Hết
                </button>
              )}
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-2">
              {SOUND_PRESETS.map(preset => (
                <button
                  key={preset.name}
                  onClick={() => applySoundPreset(preset.mix)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <span>{preset.icon}</span>
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>

            {/* Channel Sliders */}
            <div className="space-y-4 pt-2 border-t border-slate-800">
              {SOUND_CHANNELS.map(ch => {
                const vol = volumes[ch.id] || 0;
                return (
                  <div key={ch.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold flex items-center gap-2 text-slate-200">
                        <span className="text-lg">{ch.icon}</span>
                        <span>{ch.label}</span>
                      </span>
                      <span className={cn('font-mono font-black', vol > 0 ? 'text-cyan-300' : 'text-slate-500')}>
                        {vol}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={vol}
                      onChange={e => handleVolumeChange(ch.id, Number(e.target.value))}
                      aria-label={ch.label}
                      className={cn('w-full h-2 bg-slate-800 rounded-lg cursor-pointer', ch.color)}
                    />
                    <p className="text-[10px] text-slate-500">{ch.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Rules & Rewards Box */}
          <div className="premium-card p-5 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
            <h3 className="font-black text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" /> Quy Tắc Kỷ Luật &amp; Phần Thưởng
            </h3>
            <p className="leading-relaxed">
              • Hoàn thành mỗi phiên Pomodoro sẽ cộng <strong className="text-emerald-600 dark:text-emerald-400">XP</strong> và <strong className="text-cyan-600 dark:text-cyan-400"><Gem className="w-3 h-3 inline" /> Đá Tri Thức</strong> giúp nâng cấp Đảo / Thành phố / Trạm Vũ Trụ.
            </p>
            <p className="leading-relaxed">
              • Bấm <strong>Bỏ Dở</strong> giữa chừng sẽ khiến hệ sinh thái bị héo úa hoặc mất điện nhẹ. Hãy hoàn thành 1 phiên mới để phục hồi toàn bộ sức sống!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
