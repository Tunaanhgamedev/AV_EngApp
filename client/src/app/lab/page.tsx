'use client';

import React, { useState } from 'react';
import { FlaskConical, Volume2, Rocket, BarChart3 } from 'lucide-react';
import { cn } from '@/lib/utils';
import AudioSynthLab from './components/AudioSynthLab';
import PhysicsSandboxLab from './components/PhysicsSandboxLab';
import AlgorithmLab from './components/AlgorithmLab';
import { playSfx } from '@/lib/soundFx';

type LabTab = 'audio' | 'physics' | 'algo';

export default function MadLabPage() {
  const [activeTab, setActiveTab] = useState<LabTab>('audio');

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-gradient-to-br from-fuchsia-600 to-indigo-600 rounded-2xl text-white shadow-xl shadow-fuchsia-500/20">
            <FlaskConical className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl md:text-3xl font-black text-slate-800 dark:text-slate-100 tracking-tight">
                Phòng Thí Nghiệm Điên
              </h1>
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300 border border-fuchsia-500/30">
                Interactive Sandbox
              </span>
            </div>
            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 font-medium">
              Chạm, kéo-thả, tùy chỉnh thông số trực quan cùng Sóng Âm Web Audio, Vật Lý Quỹ Đạo &amp; Thuật Toán Trực Quan!
            </p>
          </div>
        </div>
      </header>

      {/* Lab Selector Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          {
            id: 'audio',
            title: 'Studio Sóng Âm & Nhạc Lý',
            desc: 'Web Audio Synth + Dao động ký + Hợp âm',
            icon: Volume2,
            activeBg: 'from-emerald-500 to-teal-600',
          },
          {
            id: 'physics',
            title: 'Mô Phỏng Vật Lý & Quỹ Đạo',
            desc: 'Trọng lực các hành tinh, ném xiên & quỹ đạo',
            icon: Rocket,
            activeBg: 'from-sky-500 to-indigo-600',
          },
          {
            id: 'algo',
            title: 'Sân Chơi Thuật Toán & Mê Cung',
            desc: 'Sorting 4 thuật toán & BFS vẽ tường tìm đường',
            icon: BarChart3,
            activeBg: 'from-violet-600 to-fuchsia-600',
          },
        ].map(t => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => {
                playSfx('click');
                setActiveTab(t.id as LabTab);
              }}
              className={cn(
                'p-4 rounded-2xl border text-left flex items-center gap-3.5 transition-all cursor-pointer',
                isActive
                  ? `bg-gradient-to-r ${t.activeBg} text-white border-transparent shadow-lg`
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-primary/40 text-slate-800 dark:text-slate-100'
              )}
            >
              <div className={cn('p-2.5 rounded-xl shrink-0', isActive ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-primary')}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-black text-sm truncate">{t.title}</p>
                <p className={cn('text-[11px] truncate', isActive ? 'text-white/85' : 'text-slate-500 dark:text-slate-400')}>
                  {t.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Sandbox Simulator */}
      <div>
        {activeTab === 'audio' && <AudioSynthLab />}
        {activeTab === 'physics' && <PhysicsSandboxLab />}
        {activeTab === 'algo' && <AlgorithmLab />}
      </div>
    </div>
  );
}
