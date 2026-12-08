'use client';

import React from 'react';
import DailyPuzzleHub from '@/components/DailyPuzzleHub';
import { SimpleGameProps } from './shared';

export default function DailyPuzzleGame({ onClose, awardXp }: SimpleGameProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 md:p-5 animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] shadow-2xl w-full max-w-4xl max-h-[94vh] overflow-y-auto no-scrollbar p-5 md:p-8">
        <DailyPuzzleHub onClose={onClose} awardXp={awardXp} />
      </div>
    </div>
  );
}
