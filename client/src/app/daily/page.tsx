'use client';

import React from 'react';
import DailyPuzzleHub from '@/components/DailyPuzzleHub';
import { useAuth } from '@/context/AuthContext';
import { syncBackendXp } from '@/lib/gamification';

export default function DailyPuzzlePage() {
  const { user, refreshDbUser } = useAuth();

  const handleAwardXp = async (amount: number, reason: string) => {
    if (user) {
      await syncBackendXp(user, amount, reason);
      refreshDbUser?.();
    }
  };

  return (
    <div className="pb-16 animate-in fade-in duration-500">
      <DailyPuzzleHub awardXp={handleAwardXp} />
    </div>
  );
}
