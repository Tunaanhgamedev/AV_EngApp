'use client';

import React, { useState, useCallback, useEffect } from 'react';
import {
  Sparkles, Gem, RotateCcw, Crown, Zap,
  BookOpen, CheckCircle2, Flame, Clock, X, Volume2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { GACHA_CARD_POOL, RARITY_STYLE, GachaKnowledgeCard } from '@/data/gachaCards';
import { playSfx } from '@/lib/soundFx';
import { getGems, addGems, spendGems, unlockBadge, syncBackendXp } from '@/lib/gamification';
import { playAudioText } from '@/lib/ttsService';

interface OwnedCardState {
  cardId: string;
  stage: 1 | 2 | 3;
  srsLevel: number;
  copies: number;
  bonusPower: number;
  nextReviewAt: number; // timestamp ms
  obtainedAt: number;
}

const COLLECTION_KEY = 'engbot_gacha_collection_v1';
const PITY_KEY = 'engbot_gacha_pity_v1';
const DAILY_GIFT_KEY = 'engbot_gacha_daily_gift_date';
const SRS_INTERVALS_HOURS = [1, 12, 48, 96, 168]; // Real Spaced Repetition intervals

function loadCollection(): Record<string, OwnedCardState> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(COLLECTION_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function loadPity(): number {
  if (typeof window === 'undefined') return 0;
  return Number(localStorage.getItem(PITY_KEY) || 0);
}

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function nextTimestampAfterMinutes(minutes: number): number {
  return new Date().getTime() + minutes * 60 * 1000;
}

function rollCard(pityCount: number, forceRareOrBetter = false): { card: GachaKnowledgeCard; resetPity: boolean } {
  const poolByRarity = (r: 'SSR' | 'SR' | 'R' | 'N') => GACHA_CARD_POOL.filter(c => c.rarity === r);
  const pick = (arr: GachaKnowledgeCard[]) => arr[Math.floor(Math.random() * arr.length)];

  if (pityCount >= 9) {
    return { card: pick(poolByRarity('SSR')), resetPity: true };
  }

  const roll = Math.random();
  if (roll < 0.06) {
    return { card: pick(poolByRarity('SSR')), resetPity: true };
  }
  if (roll < 0.22) {
    return { card: pick(poolByRarity('SR')), resetPity: false };
  }
  if (roll < 0.58 || forceRareOrBetter) {
    return { card: pick(poolByRarity('R')), resetPity: false };
  }
  return { card: pick(poolByRarity('N')), resetPity: false };
}

export default function GachaCollectionPage() {
  const { user, refreshDbUser } = useAuth();
  const [gems, setGems] = useState<number>(() => getGems());
  const [pity, setPity] = useState<number>(() => loadPity());
  const [collection, setCollection] = useState<Record<string, OwnedCardState>>(() => loadCollection());
  const [filter, setFilter] = useState<'all' | 'due' | 'SSR' | 'SR'>('all');
  const [claimedDaily, setClaimedDaily] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(DAILY_GIFT_KEY) === getTodayStr();
  });

  // Pull Reveal Modal State
  const [summonedResults, setSummonedResults] = useState<{ card: GachaKnowledgeCard; isNew: boolean }[] | null>(null);
  const [revealedIdx, setRevealedIdx] = useState<Record<number, boolean>>({});
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  // SRS Evolution Modal State
  const [reviewingCard, setReviewingCard] = useState<GachaKnowledgeCard | null>(null);
  const [reviewOutcome, setReviewOutcome] = useState<'correct' | 'wrong' | null>(null);
  const [evolvedNotice, setEvolvedNotice] = useState<string | null>(null);

  // Sync gems if changed elsewhere
  useEffect(() => {
    const sync = () => setGems(getGems());
    window.addEventListener('gamificationUpdated', sync);
    return () => window.removeEventListener('gamificationUpdated', sync);
  }, []);

  const saveCollectionState = useCallback((nextCol: Record<string, OwnedCardState>, nextPity: number) => {
    setCollection(nextCol);
    setPity(nextPity);
    if (typeof window !== 'undefined') {
      localStorage.setItem(COLLECTION_KEY, JSON.stringify(nextCol));
      localStorage.setItem(PITY_KEY, String(nextPity));
    }
  }, []);

  const handleClaimDailyGems = () => {
    if (claimedDaily) return;
    playSfx('unlock');
    const nextGems = addGems(80);
    setGems(nextGems);
    setClaimedDaily(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem(DAILY_GIFT_KEY, getTodayStr());
    }
    setBannerMsg('🎁 Nhận quà điểm danh Kho Báu Tri Thức: +80 💎 Đá Tri Thức!');
  };

  const handleSummon = (count: 1 | 5) => {
    const cost = count === 1 ? 50 : 225;
    const spent = spendGems(cost);
    if (!spent.success) {
      playSfx('hurt');
      setBannerMsg(`⚠️ Không đủ Đá Tri Thức! Bạn cần ${cost} 💎 (hiện có ${gems} 💎). Hãy chơi Boss Fight, Focus World hoặc Daily Puzzle để kiếm thêm!`);
      return;
    }

    setGems(spent.remaining);
    setBannerMsg(null);

    const nextCol = { ...collection };
    let currentPity = pity;
    const pulled: { card: GachaKnowledgeCard; isNew: boolean }[] = [];
    let gotSSR = false;
    const now = Date.now();

    for (let i = 0; i < count; i++) {
      const { card, resetPity } = rollCard(currentPity, count === 5 && i === count - 1);
      if (card.rarity === 'SSR') gotSSR = true;
      currentPity = resetPity ? 0 : currentPity + 1;

      const existing = nextCol[card.id];
      if (!existing) {
        nextCol[card.id] = {
          cardId: card.id,
          stage: 1,
          srsLevel: 0,
          copies: 1,
          bonusPower: 0,
          nextReviewAt: now, // Immediately eligible for 1st SRS training!
          obtainedAt: now,
        };
        pulled.push({ card, isNew: true });
      } else {
        nextCol[card.id] = {
          ...existing,
          copies: existing.copies + 1,
          bonusPower: existing.bonusPower + 25,
        };
        pulled.push({ card, isNew: false });
      }
    }

    if (gotSSR) {
      playSfx('ssr');
      unlockBadge({
        id: 'gacha_ssr_lucky',
        title: 'Triệu Hồi Sư Huyền Thoại',
        icon: '🌟',
        description: 'Triệu hồi thành công Thẻ Kiến Thức bậc SSR!',
      });
    } else {
      playSfx('pull');
    }

    saveCollectionState(nextCol, currentPity);
    setRevealedIdx({});
    setSummonedResults(pulled);
  };

  const handleOpenReview = (card: GachaKnowledgeCard) => {
    playSfx('click');
    setReviewOutcome(null);
    setEvolvedNotice(null);
    setReviewingCard(card);
  };

  const handleSubmitReviewAnswer = async (optIdx: number) => {
    if (!reviewingCard || reviewOutcome !== null) return;
    const owned = collection[reviewingCard.id];
    if (!owned) return;

    const isCorrect = optIdx === reviewingCard.answer;
    if (isCorrect) {
      setReviewOutcome('correct');
      const nextSrs = owned.srsLevel + 1;
      const nextStage: 1 | 2 | 3 = nextSrs >= 3 ? 3 : nextSrs >= 1 ? 2 : 1;
      const didEvolve = nextStage > owned.stage;
      const hours = SRS_INTERVALS_HOURS[Math.min(nextSrs, SRS_INTERVALS_HOURS.length - 1)];

      const nextCol = {
        ...collection,
        [reviewingCard.id]: {
          ...owned,
          srsLevel: nextSrs,
          stage: nextStage,
          bonusPower: owned.bonusPower + (didEvolve ? 150 : 40),
          nextReviewAt: nextTimestampAfterMinutes(hours * 60),
        },
      };
      saveCollectionState(nextCol, pity);

      const gemReward = didEvolve ? 35 : 15;
      const xpReward = didEvolve ? 80 : 30;
      const newGems = addGems(gemReward);
      setGems(newGems);

      if (didEvolve) {
        playSfx('ssr');
        const newForm = reviewingCard.stages[nextStage - 1];
        setEvolvedNotice(`🧬 TIẾN HÓA THÀNH CÔNG → Stage ${nextStage}: ${newForm.avatar} ${newForm.name}! (+${xpReward} XP & +${gemReward} 💎)`);
        if (nextStage === 3) {
          unlockBadge({
            id: 'card_evolution_mythic',
            title: 'Bậc Thầy Tiến Hóa Tri Thức',
            icon: '🧬',
            description: 'Tiến hóa một Thẻ Kiến Thức lên Cấp 3 Tối Thượng!',
          });
        }
      } else {
        playSfx('unlock');
        setEvolvedNotice(`✅ Ôn tập SRS thành công! Lịch ôn tiếp theo sau ${hours}h (+${xpReward} XP & +${gemReward} 💎)`);
      }

      if (user) {
        await syncBackendXp(user, xpReward, `SRS Card Review: ${reviewingCard.term}`);
        refreshDbUser?.();
      }
    } else {
      playSfx('hurt');
      setReviewOutcome('wrong');
      // Slip back nextReviewAt slightly sooner
      const nextCol = {
        ...collection,
        [reviewingCard.id]: {
          ...owned,
          nextReviewAt: nextTimestampAfterMinutes(10),
        },
      };
      saveCollectionState(nextCol, pity);
      setEvolvedNotice('❌ Chưa chuẩn rồi! Hãy đọc lại nghĩa & ví dụ rồi ôn lại sau nhé.');
    }
  };

  const ownedList = GACHA_CARD_POOL.filter(c => Boolean(collection[c.id]));
  const [renderNow] = useState<number>(() => Date.now());
  const dueCardsCount = ownedList.filter(c => collection[c.id].nextReviewAt <= renderNow).length;

  const filteredOwned = ownedList.filter(card => {
    const owned = collection[card.id];
    if (filter === 'due') return owned.nextReviewAt <= renderNow;
    if (filter === 'SSR') return card.rarity === 'SSR';
    if (filter === 'SR') return card.rarity === 'SR';
    return true;
  });

  return (
    <div className="space-y-8 pb-16 animate-in fade-in duration-500">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 rounded-2xl text-white shadow-xl shadow-amber-500/20">
            <Crown className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl md:text-3xl font-black text-slate-800 dark:text-slate-100 tracking-tight">
                Gacha Thẻ Bài &amp; Tiến Hóa SRS
              </h1>
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                Common → SSR
              </span>
            </div>
            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 font-medium">
              Triệu hồi Sinh vật Tri thức và ôn lặp lại ngắt quãng (Spaced Repetition) để tiến hóa ngoại hình &amp; cấp độ thẻ!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="px-4 py-2.5 premium-card bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border-cyan-500/30 flex items-center gap-2">
            <Gem className="w-5 h-5 text-cyan-500 animate-pulse" />
            <div>
              <p className="text-[9px] font-black uppercase text-slate-400">Đá Tri Thức</p>
              <p className="text-base font-black text-cyan-600 dark:text-cyan-400">{gems} 💎</p>
            </div>
          </div>

          <button
            onClick={handleClaimDailyGems}
            disabled={claimedDaily}
            className={cn(
              'px-4 py-2.5 rounded-2xl font-black text-xs flex items-center gap-2 transition-all border',
              claimedDaily
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700 cursor-not-allowed'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-500 shadow-lg shadow-amber-400/20 cursor-pointer'
            )}
          >
            <Sparkles className="w-4 h-4" />
            {claimedDaily ? 'Đã Nhận Quà Hôm Nay' : 'Nhận +80 💎 Free'}
          </button>
        </div>
      </header>

      {bannerMsg && (
        <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-sm font-bold animate-in fade-in">
          {bannerMsg}
        </div>
      )}

      {/* Gacha Summon Altar */}
      <section className="premium-card p-6 md:p-8 bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-950 text-white rounded-[2rem] border border-purple-500/30 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-60 h-60 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center relative z-10">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-black">
              ✨ ĐÀI TRIỆU HỒI TRI THỨC • BẢO HIỂM SSR SAU {Math.max(1, 10 - pity)} LƯỢT
            </div>
            <h2 className="text-3xl font-black leading-tight">
              Triệu Hồi Linh Thú Từ Vựng &amp; Tiến Hóa Bậc Huyền Thoại
            </h2>
            <p className="text-sm text-indigo-200 leading-relaxed">
              Mỗi thẻ bài mang theo một từ vựng/kiến thức thực chiến. Trả lời đúng câu hỏi ôn tập Spaced Repetition để giúp thẻ bài lột xác qua <strong>3 Giai Đoạn Tiến Hóa (Ấu Thể → Trưởng Thành → Thức Tỉnh)</strong>!
            </p>

            {/* Pity Bar */}
            <div className="space-y-1 max-w-md">
              <div className="flex justify-between text-[11px] font-bold text-indigo-200">
                <span>Thanh Tích Lũy Pity SSR</span>
                <span>{pity} / 10</span>
              </div>
              <div className="w-full h-2.5 bg-black/50 rounded-full overflow-hidden border border-white/10">
                <div className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-500 transition-all duration-500" style={{ width: `${(pity / 10) * 100}%` }} />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3">
            <button
              onClick={() => handleSummon(1)}
              className="flex-1 py-4 px-6 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-black text-sm flex items-center justify-between transition-all cursor-pointer group"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-sky-300 group-hover:rotate-12 transition-transform" />
                Triệu Hồi x1 Thẻ
              </span>
              <span className="px-3 py-1 rounded-xl bg-cyan-500/20 text-cyan-300 text-xs">50 💎</span>
            </button>

            <button
              onClick={() => handleSummon(5)}
              className="flex-1 py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-slate-950 font-black text-sm flex items-center justify-between transition-all shadow-xl shadow-amber-500/25 cursor-pointer group"
            >
              <span className="flex items-center gap-2">
                <Crown className="w-5 h-5 group-hover:scale-110 transition-transform" />
                Triệu Hồi x5 (Đảm bảo R+)
              </span>
              <span className="px-3 py-1 rounded-xl bg-black/20 text-slate-950 text-xs font-black">225 💎</span>
            </button>
          </div>
        </div>
      </section>

      {/* Collection Album Header & Filter */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              Album Thẻ Bài Của Bạn ({ownedList.length} / {GACHA_CARD_POOL.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {dueCardsCount > 0 ? `Có ${dueCardsCount} thẻ đã đến hạn ôn tập SRS để tiến hóa!` : 'Chạm vào bất kỳ thẻ nào để ôn tập tăng cường & tiến hóa!'}
            </p>
          </div>

          <div className="flex gap-2 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
            {[
              { id: 'all', label: `Tất cả (${ownedList.length})` },
              { id: 'due', label: `Cần ôn SRS (${dueCardsCount})` },
              { id: 'SSR', label: 'SSR' },
              { id: 'SR', label: 'SR' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id as 'all' | 'due' | 'SSR' | 'SR')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer',
                  filter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-primary shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {ownedList.length === 0 ? (
          <div className="premium-card p-12 text-center space-y-4">
            <div className="text-5xl">🎴</div>
            <h3 className="text-lg font-black text-slate-800 dark:text-slate-100">Kho Thẻ Bài Đang Trống!</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Hãy bấm nút <strong>Triệu Hồi x1</strong> hoặc <strong>Triệu Hồi x5</strong> phía trên bằng Đá Tri Thức để mở khóa các sinh vật kiến thức đầu tiên!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredOwned.map(card => {
              const owned = collection[card.id];
              const style = RARITY_STYLE[card.rarity];
              const stageMeta = card.stages[owned.stage - 1];
              const isDue = owned.nextReviewAt <= renderNow;
              const power = card.basePower + owned.bonusPower;

              return (
                <div
                  key={card.id}
                  onClick={() => handleOpenReview(card)}
                  className={cn(
                    'rounded-3xl p-5 border-2 bg-gradient-to-br transition-all duration-300 hover:-translate-y-1 cursor-pointer relative overflow-hidden flex flex-col justify-between gap-4',
                    style.bg,
                    style.border,
                    style.glow
                  )}
                >
                  {/* Top Badges */}
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn('text-[10px] font-black px-2.5 py-0.5 rounded-full', style.badge)}>
                      {style.label}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isDue && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-500 text-white animate-pulse">
                          CẦN ÔN SRS
                        </span>
                      )}
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-black/10 dark:bg-white/10 text-slate-700 dark:text-slate-200">
                        Stage {owned.stage}/3
                      </span>
                    </div>
                  </div>

                  {/* Creature Visual + Term */}
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-white/80 dark:bg-slate-900/70 border border-white/50 dark:border-slate-700 flex items-center justify-center text-4xl shadow-md shrink-0">
                      {stageMeta.avatar}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-300 truncate">
                        {stageMeta.name}
                      </p>
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-lg font-black text-slate-900 dark:text-white truncate">{card.term}</h3>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            playAudioText(card.term);
                          }}
                          className="p-1 rounded-lg hover:bg-black/10 text-slate-600 dark:text-slate-300"
                          title="Nghe phát âm"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{card.phonetic}</p>
                    </div>
                  </div>

                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200 bg-white/60 dark:bg-slate-950/40 p-3 rounded-xl">
                    {card.meaningVi}
                  </p>

                  {/* Footer Stats & Evolution Trigger */}
                  <div className="flex items-center justify-between pt-1 border-t border-black/5 dark:border-white/10 text-xs">
                    <div className="flex items-center gap-3 font-black text-slate-600 dark:text-slate-300">
                      <span className="flex items-center gap-1"><Zap className="w-3.5 h-3.5 text-amber-500" /> PWR {power}</span>
                      <span>x{owned.copies}</span>
                    </div>
                    <span className="font-black text-primary flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-orange-500" />
                      {owned.stage < 3 ? 'Ôn & Tiến Hóa ➜' : 'Ôn SRS (+15 💎)'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Pack Opening Reveal Modal */}
      {summonedResults && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-slate-900 border border-amber-500/30 rounded-[2rem] p-6 md:p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto space-y-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-black text-amber-300 flex items-center gap-2">
                  ✨ Kết Quả Triệu Hồi ({summonedResults.length} Thẻ)
                </h3>
                <p className="text-xs text-slate-400">Chạm vào từng thẻ bài để lật mở linh thú tri thức!</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const all: Record<number, boolean> = {};
                    summonedResults.forEach((_, idx) => { all[idx] = true; });
                    setRevealedIdx(all);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-black text-xs hover:bg-amber-400 cursor-pointer"
                >
                  Lật Tất Cả
                </button>
                <button
                  onClick={() => setSummonedResults(null)}
                  className="p-2 bg-slate-800 hover:bg-slate-700 rounded-full cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className={cn('grid gap-4', summonedResults.length === 1 ? 'grid-cols-1 max-w-xs mx-auto' : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5')}>
              {summonedResults.map((item, idx) => {
                const isRevealed = Boolean(revealedIdx[idx]);
                const style = RARITY_STYLE[item.card.rarity];
                const stage1 = item.card.stages[0];

                return (
                  <button
                    key={idx}
                    onClick={() => {
                      playSfx(item.card.rarity === 'SSR' ? 'ssr' : 'click');
                      setRevealedIdx(prev => ({ ...prev, [idx]: true }));
                    }}
                    className={cn(
                      'rounded-2xl p-4 border-2 min-h-[210px] flex flex-col items-center justify-center text-center transition-all duration-300 cursor-pointer',
                      isRevealed
                        ? `bg-gradient-to-b ${style.bg} ${style.border} text-slate-900 dark:text-white`
                        : 'bg-gradient-to-b from-indigo-900 to-slate-900 border-indigo-400/50 hover:scale-105'
                    )}
                  >
                    {!isRevealed ? (
                      <div className="space-y-3">
                        <div className="text-4xl animate-bounce">🎴</div>
                        <p className="text-xs font-black text-indigo-200 uppercase tracking-widest">Chạm để mở</p>
                      </div>
                    ) : (
                      <div className="space-y-2 w-full">
                        <span className={cn('text-[9px] font-black px-2 py-0.5 rounded-full inline-block', style.badge)}>
                          {style.label}
                        </span>
                        <div className="text-4xl py-1">{stage1.avatar}</div>
                        <p className="font-black text-sm leading-tight">{item.card.term}</p>
                        <p className="text-[11px] opacity-80 line-clamp-2">{item.card.meaningVi}</p>
                        <span className="inline-block text-[10px] font-black px-2 py-0.5 rounded bg-black/15">
                          {item.isNew ? '🆕 THẺ MỚI' : '+25 PWR Trùng Lặp'}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SRS Review & Evolution Modal */}
      {reviewingCard && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-6 md:p-8 max-w-lg w-full space-y-5 shadow-2xl">
            {(() => {
              const owned = collection[reviewingCard.id] || { stage: 1, srsLevel: 0, bonusPower: 0 };
              const stageMeta = reviewingCard.stages[owned.stage - 1];
              const style = RARITY_STYLE[reviewingCard.rarity];
              return (
                <>
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <span className={cn('text-[10px] font-black px-2.5 py-1 rounded-full', style.badge)}>
                      {style.label} • Stage {owned.stage}/3
                    </span>
                    <button onClick={() => setReviewingCard(null)} className="p-1.5 rounded-full bg-slate-100 dark:bg-slate-800 cursor-pointer">
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Evolution Roadmap Strip */}
                  <div className="grid grid-cols-3 gap-2">
                    {reviewingCard.stages.map((st, sIdx) => {
                      const unlocked = owned.stage >= sIdx + 1;
                      return (
                        <div
                          key={sIdx}
                          className={cn(
                            'p-2.5 rounded-2xl border text-center transition-all',
                            unlocked
                              ? 'bg-amber-500/10 border-amber-400/50 text-slate-800 dark:text-white'
                              : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-50'
                          )}
                        >
                          <div className="text-2xl">{st.avatar}</div>
                          <p className="text-[10px] font-black mt-1 truncate">S{sIdx + 1}: {st.title}</p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 space-y-1.5 text-center">
                    <div className="text-4xl">{stageMeta.avatar}</div>
                    <h3 className="text-xl font-black text-slate-900 dark:text-white">{reviewingCard.term}</h3>
                    <p className="text-xs font-mono text-slate-500">{reviewingCard.phonetic}</p>
                    <p className="text-xs italic text-slate-500 dark:text-slate-400 pt-1">&quot;{reviewingCard.example}&quot;</p>
                  </div>

                  {/* SRS Verification Quiz */}
                  <div className="space-y-3">
                    <p className="font-black text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-primary" />
                      Kiểm tra SRS: {reviewingCard.quizQ}
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {reviewingCard.options.map((opt, idx) => (
                        <button
                          key={idx}
                          disabled={reviewOutcome !== null}
                          onClick={() => handleSubmitReviewAnswer(idx)}
                          className={cn(
                            'p-3.5 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer',
                            reviewOutcome === null
                              ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-primary hover:bg-primary/5'
                              : idx === reviewingCard.answer
                                ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                                : 'bg-slate-100 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 opacity-50'
                          )}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {evolvedNotice && (
                    <div className={cn(
                      'p-3.5 rounded-2xl text-xs font-black flex items-center gap-2 border',
                      reviewOutcome === 'correct'
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300'
                    )}>
                      {reviewOutcome === 'correct' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <RotateCcw className="w-4 h-4 shrink-0" />}
                      <span>{evolvedNotice}</span>
                    </div>
                  )}

                  {reviewOutcome !== null && (
                    <button
                      onClick={() => setReviewingCard(null)}
                      className="w-full py-3 rounded-xl bg-primary text-white font-black text-sm cursor-pointer hover:opacity-90"
                    >
                      Đóng
                    </button>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
