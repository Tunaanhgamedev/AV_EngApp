'use client';

export interface EarnedBadge {
  id: string;
  title: string;
  icon: string;
  description: string;
  earnedAt: string;
}

const GEMS_KEY = 'engbot_knowledge_gems';
const BADGES_KEY = 'engbot_fun_badges';
const DEFAULT_STARTER_GEMS = 250;

function emitUpdate() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('gamificationUpdated'));
  }
}

export function getGems(): number {
  if (typeof window === 'undefined') return DEFAULT_STARTER_GEMS;
  const raw = localStorage.getItem(GEMS_KEY);
  if (raw === null) {
    localStorage.setItem(GEMS_KEY, String(DEFAULT_STARTER_GEMS));
    return DEFAULT_STARTER_GEMS;
  }
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 ? num : DEFAULT_STARTER_GEMS;
}

export function addGems(amount: number): number {
  if (typeof window === 'undefined') return DEFAULT_STARTER_GEMS;
  const next = Math.max(0, getGems() + Math.round(amount));
  localStorage.setItem(GEMS_KEY, String(next));
  emitUpdate();
  return next;
}

export function spendGems(amount: number): { success: boolean; remaining: number } {
  const current = getGems();
  if (current < amount) {
    return { success: false, remaining: current };
  }
  const remaining = current - amount;
  if (typeof window !== 'undefined') {
    localStorage.setItem(GEMS_KEY, String(remaining));
    emitUpdate();
  }
  return { success: true, remaining };
}

export function getEarnedBadges(): EarnedBadge[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(BADGES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function unlockBadge(badge: Omit<EarnedBadge, 'earnedAt'>): boolean {
  if (typeof window === 'undefined') return false;
  const existing = getEarnedBadges();
  if (existing.some(b => b.id === badge.id)) return false;
  const updated = [{ ...badge, earnedAt: new Date().toISOString() }, ...existing];
  localStorage.setItem(BADGES_KEY, JSON.stringify(updated));
  emitUpdate();
  return true;
}

export async function syncBackendXp(
  user: { getIdToken: () => Promise<string> } | null,
  xpToAdd: number,
  reason: string
): Promise<boolean> {
  if (!user || xpToAdd <= 0) return false;
  try {
    const token = await user.getIdToken();
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    const res = await fetch(`${API_BASE}/users/add-xp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ xpToAdd, reason }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
