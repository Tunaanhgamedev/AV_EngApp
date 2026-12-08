'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  X, RotateCcw, Swords, Shield, Zap, Sparkles,
  Heart, Flame, Clock, Volume2, VolumeX, Gem
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  STATIC_QUIZ_QUESTIONS,
  BOSS_MONSTERS,
  BOSS_BATTLE_SPELLS,
  BOSS_TOPIC_QUESTIONS,
  BossTopicQuestion,
} from '@/data/games/gameData';
import { shuffle, getCategoryLabel, GameComponentProps } from './shared';
import { playSfx, isSfxMuted, setSfxMuted } from '@/lib/soundFx';
import { addGems, unlockBadge } from '@/lib/gamification';

interface BattleItems {
  shield: number;
  doubleDmg: number;
  fiftyFifty: number;
}

const QUESTION_TIME_LIMIT = 12;

export default function WordBossBattleGame({ dbWords, category, onClose, awardXp }: GameComponentProps) {
  const [bossIndex, setBossIndex] = useState(0);
  const currentBoss = BOSS_MONSTERS[bossIndex];

  const [bossHp, setBossHp] = useState(currentBoss.hp);
  const [playerHp, setPlayerHp] = useState(120);
  const [playerMp, setPlayerMp] = useState(100);
  const [playerShield, setPlayerShield] = useState(0);
  const [doubleDamageActive, setDoubleDamageActive] = useState(false);

  const [items, setItems] = useState<BattleItems>({
    shield: 2,
    doubleDmg: 2,
    fiftyFifty: 3,
  });

  const [selectedSpell, setSelectedSpell] = useState<typeof BOSS_BATTLE_SPELLS[0] | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<BossTopicQuestion | null>(null);
  const [eliminatedOptions, setEliminatedOptions] = useState<number[]>([]);
  const [turnTimeLeft, setTurnTimeLeft] = useState<number>(QUESTION_TIME_LIMIT);

  const [combatLogs, setCombatLogs] = useState<string[]>([
    `🔥 Trận chiến mở màn! Đối đầu ${currentBoss.name} (Chủ đề: ${currentBoss.topicLabel})!`,
  ]);
  const [floatingDamage, setFloatingDamage] = useState<{ text: string; color: string; target: 'boss' | 'player'; id: number } | null>(null);
  const [bossShake, setBossShake] = useState(false);
  const [playerShake, setPlayerShake] = useState(false);

  const [gameWon, setGameWon] = useState(false);
  const [gameLost, setGameLost] = useState(false);
  const [streak, setStreak] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [defeatedCount, setDefeatedCount] = useState(0);
  const [muted, setMuted] = useState<boolean>(() => isSfxMuted());

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSfxMuted(next);
  };

  const addLog = useCallback((msg: string) => {
    setCombatLogs(prev => [msg, ...prev.slice(0, 6)]);
  }, []);

  const showDamageText = useCallback((text: string, color: string, target: 'boss' | 'player' = 'boss') => {
    const id = Date.now();
    setFloatingDamage({ text, color, target, id });
    setTimeout(() => setFloatingDamage(prev => (prev?.id === id ? null : prev)), 1200);
  }, []);

  const getQuestionPool = useCallback(() => {
    const topicBank = BOSS_TOPIC_QUESTIONS[currentBoss.topicId] || [];
    let pool: BossTopicQuestion[] = [...topicBank];

    if (currentBoss.topicId === 'vocab' && dbWords && dbWords.length >= 4) {
      const dbQuiz: BossTopicQuestion[] = dbWords.slice(0, 15).map(w => {
        const distractors = dbWords
          .filter(d => d.word !== w.word && d.meaningVi)
          .slice(0, 3)
          .map(d => d.meaningVi);
        const fallbackDist = ['Bất ngờ', 'Kiên định', 'Hòa bình'];
        const merged = [...distractors, ...fallbackDist].slice(0, 3);
        const options = shuffle([w.meaningVi, ...merged]);
        return {
          q: `Từ "${w.word}" ${w.phonetic ? `(${w.phonetic})` : ''} mang ý nghĩa là gì?`,
          options,
          answer: options.indexOf(w.meaningVi),
          explain: w.exampleVi ? `Ví dụ: ${w.example} (${w.exampleVi})` : undefined,
        };
      });
      pool = [...dbQuiz, ...topicBank];
    }

    if (pool.length === 0) {
      pool = STATIC_QUIZ_QUESTIONS;
    }
    return shuffle(pool);
  }, [currentBoss.topicId, dbWords]);

  const switchBossTopic = (idx: number) => {
    playSfx('click');
    const target = BOSS_MONSTERS[idx];
    setBossIndex(idx);
    setBossHp(target.hp);
    setSelectedSpell(null);
    setCurrentQuestion(null);
    setEliminatedOptions([]);
    setGameWon(false);
    setGameLost(false);
    addLog(`⚔️ Đổi mục tiêu! Thách đấu ${target.name} — Chủ đề: ${target.topicLabel}!`);
  };

  const handleUseShieldItem = () => {
    if (items.shield <= 0 || gameWon || gameLost) return;
    playSfx('shield');
    setItems(prev => ({ ...prev, shield: prev.shield - 1 }));
    setPlayerShield(s => s + 60);
    setPlayerHp(hp => Math.min(120, hp + 20));
    addLog(`🛡️ Dùng [Khiên Bảo Vệ]: +60 Giáp & hồi +20 Máu!`);
  };

  const handleUseDoubleItem = () => {
    if (items.doubleDmg <= 0 || doubleDamageActive || gameWon || gameLost) return;
    playSfx('unlock');
    setItems(prev => ({ ...prev, doubleDmg: prev.doubleDmg - 1 }));
    setDoubleDamageActive(true);
    addLog(`⚡ Dùng [Thuốc Nhân Đôi Sát Thương]: Đòn đánh tiếp theo gây 2x DAMAGE!`);
  };

  const handleUseFiftyFifty = () => {
    if (!currentQuestion || items.fiftyFifty <= 0 || eliminatedOptions.length > 0) return;
    playSfx('click');
    const wrongIndices = currentQuestion.options
      .map((_, i) => i)
      .filter(i => i !== currentQuestion.answer);
    const toHide = shuffle(wrongIndices).slice(0, 2);
    setEliminatedOptions(toHide);
    setItems(prev => ({ ...prev, fiftyFifty: prev.fiftyFifty - 1 }));
    addLog(`🎯 Dùng [Gợi Ý 50/50]: Loại bỏ 2 đáp án nhiễu!`);
  };

  const applyBossCounterAttack = useCallback(
    (reason: string) => {
      playSfx('hurt');
      setStreak(0);
      setDoubleDamageActive(false);
      setPlayerShake(true);
      setTimeout(() => setPlayerShake(false), 450);

      const bossDamage = currentBoss.atk;
      showDamageText(`-${bossDamage} HP`, 'text-rose-500 font-black text-2xl', 'player');

      if (playerShield > 0) {
        const absorbed = Math.min(playerShield, bossDamage);
        const leftover = bossDamage - absorbed;
        setPlayerShield(s => Math.max(0, s - bossDamage));
        if (leftover > 0) {
          setPlayerHp(hp => {
            const next = Math.max(0, hp - leftover);
            if (next === 0) {
              playSfx('defeat');
              setGameLost(true);
            }
            return next;
          });
          addLog(`🛡️ Khiên đỡ ${absorbed} ST, bạn nhận ${leftover} sát thương từ ${currentBoss.name}! (${reason})`);
        } else {
          addLog(`🛡️ Khiên Bảo Vệ chặn đứng toàn bộ ${bossDamage} ST từ ${currentBoss.name}!`);
        }
      } else {
        setPlayerHp(hp => {
          const next = Math.max(0, hp - bossDamage);
          if (next === 0) {
            playSfx('defeat');
            setGameLost(true);
          }
          return next;
        });
        addLog(`👹 ${reason}! ${currentBoss.name} phản công gây ${bossDamage} sát thương!`);
      }
    },
    [addLog, currentBoss.atk, currentBoss.name, playerShield, showDamageText]
  );

  const handleAnswerQuestion = useCallback(
    (selectedIdx: number) => {
      if (!selectedSpell || !currentQuestion) return;

      const elapsedSec = Math.max(0.1, Number((QUESTION_TIME_LIMIT - turnTimeLeft).toFixed(1)));

      if (selectedIdx === currentQuestion.answer) {
        const newCombo = streak + 1;
        setStreak(newCombo);
        setMaxCombo(m => Math.max(m, newCombo));

        const isLightningReflex = elapsedSec <= 4.0;
        const isFastReflex = elapsedSec <= 7.0;
        const reflexMultiplier = isLightningReflex ? 1.65 : isFastReflex ? 1.25 : 1.0;
        const comboMultiplier = 1 + Math.min(newCombo - 1, 5) * 0.12;
        const itemMultiplier = doubleDamageActive ? 2 : 1;
        const critRoll = isLightningReflex || selectedSpell.id === 'crit' && Math.random() > 0.35;

        const finalDamage = Math.round(selectedSpell.damage * reflexMultiplier * comboMultiplier * itemMultiplier);
        setDoubleDamageActive(false);

        if (critRoll || itemMultiplier > 1) {
          playSfx('crit');
        } else {
          playSfx('hit');
        }

        setBossShake(true);
        setTimeout(() => setBossShake(false), 450);

        const newBossHp = Math.max(0, bossHp - finalDamage);
        setBossHp(newBossHp);
        setPlayerMp(mp => Math.min(100, Math.max(0, mp - selectedSpell.mp + 18)));

        const tags: string[] = [];
        if (isLightningReflex) tags.push('⚡ SIÊU PHẢN XẠ');
        else if (isFastReflex) tags.push('🔥 NHANH TAY');
        if (itemMultiplier > 1) tags.push('2X BUFF');
        if (newCombo >= 3) tags.push(`COMBO x${newCombo}`);

        showDamageText(
          `-${finalDamage} ${tags.length > 0 ? tags[0] : ''}`,
          critRoll ? 'text-amber-300 font-black text-2xl animate-bounce' : 'text-yellow-400 font-black text-xl',
          'boss'
        );

        addLog(
          `⚔️ [${selectedSpell.name}] (${elapsedSec.toFixed(1)}s) trúng ${currentBoss.name} gây ${finalDamage} ST!${tags.length ? ` (${tags.join(' • ')})` : ''}`
        );

        if (selectedSpell.id === 'shield') {
          playSfx('heal');
          setPlayerShield(s => s + 40);
          setPlayerHp(hp => Math.min(120, hp + 35));
          addLog(`🛡️ Hồi 35 Máu & +40 Giáp!`);
        }

        if (newBossHp === 0) {
          playSfx('victory');
          setDefeatedCount(c => c + 1);
          addGems(35);
          awardXp?.(120, `Defeated Boss ${currentBoss.name}`);

          // Drop random support item on boss kill
          const roll = Math.random();
          if (roll < 0.34) {
            setItems(prev => ({ ...prev, shield: prev.shield + 1 }));
            addLog(`🎁 Rơi vật phẩm: +1 Khiên Bảo Vệ & +35 💎!`);
          } else if (roll < 0.67) {
            setItems(prev => ({ ...prev, doubleDmg: prev.doubleDmg + 1 }));
            addLog(`🎁 Rơi vật phẩm: +1 Nhân Đôi Sát Thương & +35 💎!`);
          } else {
            setItems(prev => ({ ...prev, fiftyFifty: prev.fiftyFifty + 1 }));
            addLog(`🎁 Rơi vật phẩm: +1 Gợi Ý 50/50 & +35 💎!`);
          }

          if (bossIndex < BOSS_MONSTERS.length - 1) {
            addLog(`🎉 Hạ gục ${currentBoss.name}! Chuẩn bị tiến sang Trùm tiếp theo...`);
            setTimeout(() => {
              const nextIdx = bossIndex + 1;
              setBossIndex(nextIdx);
              setBossHp(BOSS_MONSTERS[nextIdx].hp);
              setPlayerMp(100);
              addLog(`⚡ Trùm mới xuất hiện: ${BOSS_MONSTERS[nextIdx].name} (${BOSS_MONSTERS[nextIdx].topicLabel})!`);
            }, 1400);
          } else {
            unlockBadge({
              id: 'boss_slayer',
              title: 'Dũng Sĩ Diệt Trùm Toàn Năng',
              icon: '⚔️',
              description: 'Hạ gục toàn bộ 5 Boss theo chủ đề trong Boss Fight RPG',
            });
            setGameWon(true);
            awardXp?.(200, 'Word Boss Battle Champion');
            addLog(`🏆 XUẤT SẮC! Bạn đã phá đảo toàn bộ 5 Chủ Đề Trùm Kiến Thức!`);
          }
        }
      } else {
        const reason = selectedIdx === -1 ? 'Hết giờ phản xạ' : 'Trả lời sai';
        applyBossCounterAttack(reason);
      }

      setSelectedSpell(null);
      setCurrentQuestion(null);
      setEliminatedOptions([]);
    },
    [
      addLog,
      applyBossCounterAttack,
      awardXp,
      bossHp,
      bossIndex,
      currentBoss.name,
      currentQuestion,
      doubleDamageActive,
      selectedSpell,
      showDamageText,
      streak,
      turnTimeLeft,
    ]
  );

  const handleAnswerRef = useRef(handleAnswerQuestion);
  useEffect(() => {
    handleAnswerRef.current = handleAnswerQuestion;
  }, [handleAnswerQuestion]);

  // Per-question reflex countdown timer
  useEffect(() => {
    if (!selectedSpell || !currentQuestion || gameWon || gameLost) return;
    const interval = setInterval(() => {
      setTurnTimeLeft(prev => {
        const next = Number(Math.max(0, prev - 0.1).toFixed(1));
        if (next <= 0) {
          clearInterval(interval);
          setTimeout(() => handleAnswerRef.current(-1), 0);
        }
        return next;
      });
    }, 100);
    return () => clearInterval(interval);
  }, [selectedSpell, currentQuestion, gameWon, gameLost]);

  const handleSelectSpell = (spell: typeof BOSS_BATTLE_SPELLS[0]) => {
    if (playerMp < spell.mp) {
      playSfx('click');
      addLog(`⚠️ Không đủ MP để thi triển ${spell.name}! (Cần ${spell.mp} MP)`);
      return;
    }
    playSfx('click');
    const pool = getQuestionPool();
    const q = pool[0];
    setTurnTimeLeft(QUESTION_TIME_LIMIT);
    setEliminatedOptions([]);
    setSelectedSpell(spell);
    setCurrentQuestion(q);
  };

  const restartGame = () => {
    playSfx('click');
    setBossIndex(0);
    setBossHp(BOSS_MONSTERS[0].hp);
    setPlayerHp(120);
    setPlayerMp(100);
    setPlayerShield(0);
    setDoubleDamageActive(false);
    setItems({ shield: 2, doubleDmg: 2, fiftyFifty: 3 });
    setGameWon(false);
    setGameLost(false);
    setStreak(0);
    setMaxCombo(0);
    setDefeatedCount(0);
    setSelectedSpell(null);
    setCurrentQuestion(null);
    setCombatLogs([`🔥 Trận chiến bắt đầu! Đối đầu ${BOSS_MONSTERS[0].name}!`]);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 md:p-4 animate-in fade-in duration-300">
      <div className="bg-slate-900 border border-slate-800 rounded-[2rem] shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[94vh] text-white">

        {/* Top Header */}
        <div className="px-6 py-4 border-b border-slate-800 bg-gradient-to-r from-red-950 via-slate-900 to-amber-950 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-400 shadow-lg">
              <Swords className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-black text-white flex items-center gap-2">
                Đấu Trùm Kiến Thức <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-400 font-black border border-red-500/30">BOSS FIGHT RPG</span>
              </h2>
              <p className="text-[11px] text-slate-400 font-medium">
                Phản xạ nhanh &lt;4s = Chí mạng 1.65x • Kho từ: {getCategoryLabel(category)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700/60 text-center">
              <p className="text-[9px] text-amber-400 font-black uppercase tracking-widest">Combo</p>
              <p className="text-base font-black text-white flex items-center justify-center gap-1">
                <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-500" /> x{streak}
              </p>
            </div>
            <div className="bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700/60 text-center hidden sm:block">
              <p className="text-[9px] text-cyan-400 font-black uppercase tracking-widest">Đã Hạ</p>
              <p className="text-base font-black text-white">{defeatedCount} Boss</p>
            </div>
            <button
              onClick={toggleMute}
              title={muted ? 'Bật âm thanh SFX' : 'Tắt âm thanh SFX'}
              className="p-2 bg-slate-800 hover:bg-slate-700 rounded-full text-slate-300 transition-all cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>
            <button onClick={onClose} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-full text-slate-400 hover:text-white transition-all cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Topic-Based Boss Selector Strip */}
        <div className="px-6 py-2.5 bg-slate-950/70 border-b border-slate-800/80 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 shrink-0">Chọn Boss Chủ Đề:</span>
          {BOSS_MONSTERS.map((boss, idx) => {
            const isActive = idx === bossIndex;
            return (
              <button
                key={boss.id}
                onClick={() => switchBossTopic(idx)}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 border cursor-pointer',
                  isActive
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-md shadow-amber-500/10'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                )}
              >
                <span>{boss.avatar}</span>
                <span>{boss.topicLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Main Combat Arena */}
        <div className="p-5 md:p-6 space-y-5 overflow-y-auto no-scrollbar flex-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">

            {/* Player Card */}
            <div className={cn(
              'p-5 bg-slate-800/70 border border-slate-700/70 rounded-3xl space-y-4 relative overflow-hidden transition-transform duration-150',
              playerShake && 'translate-x-2 ring-2 ring-rose-500'
            )}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-13 h-13 rounded-2xl bg-indigo-600 flex items-center justify-center text-2xl shadow-lg border-2 border-indigo-400">
                    🧙‍♂️
                  </div>
                  <div>
                    <h3 className="font-black text-base text-white">Chiến Binh Tri Thức</h3>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {doubleDamageActive && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 animate-pulse">
                          ⚡ 2X SÁT THƯƠNG
                        </span>
                      )}
                      {playerShield > 0 && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 flex items-center gap-1">
                          <Shield className="w-3 h-3" /> {playerShield} Giáp
                        </span>
                      )}
                      {!doubleDamageActive && playerShield === 0 && (
                        <span className="text-xs text-indigo-400 font-bold">Sẵn sàng chiến đấu</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="text-slate-300 flex items-center gap-1"><Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> Máu (HP)</span>
                    <span className="text-rose-400">{playerHp} / 120</span>
                  </div>
                  <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden border border-slate-700">
                    <div className="h-full bg-gradient-to-r from-rose-500 to-red-600 transition-all duration-300 rounded-full" style={{ width: `${(playerHp / 120) * 100}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="text-slate-300 flex items-center gap-1"><Zap className="w-3.5 h-3.5 text-blue-400 fill-blue-400" /> Năng Lượng (MP)</span>
                    <span className="text-blue-400">{playerMp} / 100</span>
                  </div>
                  <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden border border-slate-700">
                    <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-300 rounded-full" style={{ width: `${playerMp}%` }} />
                  </div>
                </div>
              </div>

              {floatingDamage && floatingDamage.target === 'player' && (
                <div className="absolute top-3 right-5 pointer-events-none z-20">
                  <span className={floatingDamage.color}>{floatingDamage.text}</span>
                </div>
              )}
            </div>

            {/* Boss Card */}
            <div className={cn(
              'p-5 bg-gradient-to-br border border-white/15 rounded-3xl space-y-4 relative overflow-hidden transition-transform duration-150',
              currentBoss.color,
              bossShake && '-translate-x-2 ring-2 ring-amber-400'
            )}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-15 h-15 rounded-2xl bg-black/40 flex items-center justify-center text-4xl shadow-2xl border-2 border-white/25 animate-pulse">
                    {currentBoss.avatar}
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-black/30 text-amber-200">
                      {currentBoss.topicLabel}
                    </span>
                    <h3 className="font-black text-lg text-white mt-0.5">{currentBoss.name}</h3>
                    <p className="text-xs text-white/80 font-bold">Điểm yếu: {currentBoss.weakness} • ATK {currentBoss.atk}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold text-white">
                  <span>Thanh Máu Trùm</span>
                  <span className="font-mono">{bossHp} / {currentBoss.maxHp}</span>
                </div>
                <div className="w-full h-4 bg-black/50 rounded-full overflow-hidden border border-white/20">
                  <div className="h-full bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 transition-all duration-300 rounded-full" style={{ width: `${(bossHp / currentBoss.maxHp) * 100}%` }} />
                </div>
              </div>

              {floatingDamage && floatingDamage.target === 'boss' && (
                <div className="absolute top-3 right-5 pointer-events-none z-20">
                  <span className={floatingDamage.color}>{floatingDamage.text}</span>
                </div>
              )}
            </div>
          </div>

          {/* Support Items Bar */}
          {!gameWon && !gameLost && (
            <div className="p-3.5 bg-slate-950/60 border border-slate-800 rounded-2xl flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                🎒 Vật Phẩm Hỗ Trợ:
              </span>
              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={handleUseShieldItem}
                  disabled={items.shield <= 0}
                  className={cn(
                    'px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 border transition-all cursor-pointer',
                    items.shield > 0
                      ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25'
                      : 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
                  )}
                >
                  🛡️ Khiên Bảo Vệ <span className="px-1.5 py-0.5 rounded bg-black/40 text-[10px]">x{items.shield}</span>
                </button>
                <button
                  onClick={handleUseDoubleItem}
                  disabled={items.doubleDmg <= 0 || doubleDamageActive}
                  className={cn(
                    'px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 border transition-all cursor-pointer',
                    items.doubleDmg > 0 && !doubleDamageActive
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                      : 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
                  )}
                >
                  ⚡ Nhân Đôi ST <span className="px-1.5 py-0.5 rounded bg-black/40 text-[10px]">x{items.doubleDmg}</span>
                </button>
                <div className="px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 border bg-purple-500/10 border-purple-500/30 text-purple-300">
                  🎯 Gợi Ý 50/50 <span className="px-1.5 py-0.5 rounded bg-black/40 text-[10px]">x{items.fiftyFifty}</span>
                  <span className="text-[10px] font-medium text-purple-400 hidden sm:inline">(Dùng trong câu hỏi)</span>
                </div>
              </div>
            </div>
          )}

          {/* Spell Actions */}
          {!gameWon && !gameLost && (
            <div className="space-y-2.5">
              <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" /> Chọn Chiêu Thức Tung Đòn:
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {BOSS_BATTLE_SPELLS.map(spell => {
                  const canCast = playerMp >= spell.mp;
                  return (
                    <button
                      key={spell.id}
                      onClick={() => handleSelectSpell(spell)}
                      disabled={!canCast}
                      className={cn(
                        'p-4 rounded-2xl border text-left transition-all cursor-pointer group',
                        canCast
                          ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 hover:border-amber-500/50 hover:-translate-y-0.5'
                          : 'bg-slate-900/50 border-slate-800 opacity-50 cursor-not-allowed'
                      )}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-2xl">{spell.icon}</span>
                        <span className={cn('text-[10px] font-black px-2 py-0.5 rounded-full', spell.mp === 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-blue-500/20 text-blue-400')}>
                          {spell.mp === 0 ? 'FREE' : `${spell.mp} MP`}
                        </span>
                      </div>
                      <p className="font-black text-sm text-white group-hover:text-amber-400 transition-colors">{spell.name}</p>
                      <p className="text-[10px] text-slate-400 font-medium line-clamp-1 mt-0.5">{spell.desc}</p>
                      <div className="mt-2 text-[10px] font-black text-amber-400">⚔️ Sát thương cơ bản: {spell.damage}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Combat Log */}
          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-1 font-mono text-xs">
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Nhật Ký Giao Tranh</p>
            {combatLogs.map((log, idx) => (
              <p key={idx} className={cn('leading-relaxed', idx === 0 ? 'text-amber-300 font-bold' : 'text-slate-400')}>{log}</p>
            ))}
          </div>

          {/* Victory / Defeat Overlays */}
          {gameWon && (
            <div className="p-7 bg-gradient-to-b from-amber-950 to-slate-900 border border-amber-500/40 rounded-3xl text-center space-y-4 animate-in zoom-in duration-500">
              <div className="text-6xl animate-bounce">🏆</div>
              <h3 className="text-3xl font-black text-amber-400">PHÁ ĐẢO ĐẤU TRƯỜNG BOSS!</h3>
              <p className="text-sm text-slate-300">
                Max Combo: <strong className="text-orange-400">x{maxCombo}</strong> • Nhận thêm <strong className="text-amber-300">+200 XP</strong> &amp; <strong className="text-cyan-300 flex-inline items-center gap-1"><Gem className="w-3.5 h-3.5 inline" /> +35 Đá Tri Thức</strong>!
              </p>
              <div className="flex justify-center gap-4 pt-2">
                <button onClick={restartGame} className="px-6 py-3 bg-amber-500 text-slate-950 rounded-xl font-black hover:bg-amber-400 transition-all flex items-center gap-2 cursor-pointer">
                  <RotateCcw className="w-4 h-4" /> Đấu Lại Từ Đầu
                </button>
                <button onClick={onClose} className="px-6 py-3 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-700 transition-all cursor-pointer">
                  Thoát
                </button>
              </div>
            </div>
          )}

          {gameLost && (
            <div className="p-7 bg-gradient-to-b from-red-950 to-slate-900 border border-red-500/40 rounded-3xl text-center space-y-4 animate-in zoom-in duration-500">
              <div className="text-6xl">💀</div>
              <h3 className="text-3xl font-black text-rose-500">BẠN ĐÃ GỤC NGÃ!</h3>
              <p className="text-sm text-slate-300">Bạn đã hạ được {defeatedCount} Boss. Hãy dùng Khiên và 50/50 hợp lý hơn ở lượt sau nhé!</p>
              <div className="flex justify-center gap-4 pt-2">
                <button onClick={restartGame} className="px-6 py-3 bg-rose-600 text-white rounded-xl font-black hover:bg-rose-500 transition-all flex items-center gap-2 cursor-pointer">
                  <RotateCcw className="w-4 h-4" /> Thử Lại Ngay
                </button>
                <button onClick={onClose} className="px-6 py-3 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-700 transition-all cursor-pointer">
                  Thoát
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Question & Reflex Modal */}
      {selectedSpell && currentQuestion && (
        <div className="fixed inset-0 z-60 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in zoom-in-95 duration-200">
          <div className="bg-slate-900 border border-amber-500/40 rounded-3xl p-6 md:p-8 w-full max-w-xl space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-amber-400 font-black text-base">
                <span className="text-2xl">{selectedSpell.icon}</span> {selectedSpell.name}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleUseFiftyFifty}
                  disabled={items.fiftyFifty <= 0 || eliminatedOptions.length > 0}
                  className={cn(
                    'px-3 py-1.5 rounded-xl text-xs font-black border transition-all cursor-pointer',
                    items.fiftyFifty > 0 && eliminatedOptions.length === 0
                      ? 'bg-purple-600/30 border-purple-400 text-purple-200 hover:bg-purple-600/50'
                      : 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                  )}
                >
                  🎯 50/50 (x{items.fiftyFifty})
                </button>
              </div>
            </div>

            {/* Reflex Timer Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-bold">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  {turnTimeLeft >= 8
                    ? '⚡ Vùng Siêu Phản Xạ (1.65x Crit!)'
                    : turnTimeLeft >= 5
                      ? '🔥 Vùng Phản Xạ Nhanh (1.25x)'
                      : '⏳ Sắp hết giờ!' }
                </span>
                <span className={cn('font-mono font-black', turnTimeLeft <= 4 ? 'text-rose-400 animate-pulse' : 'text-amber-300')}>
                  {turnTimeLeft.toFixed(1)}s
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={cn(
                    'h-full transition-all duration-100 rounded-full',
                    turnTimeLeft >= 8 ? 'bg-emerald-400' : turnTimeLeft >= 5 ? 'bg-amber-400' : 'bg-rose-500'
                  )}
                  style={{ width: `${(turnTimeLeft / QUESTION_TIME_LIMIT) * 100}%` }}
                />
              </div>
            </div>

            <div className="p-5 bg-slate-800/80 rounded-2xl border border-slate-700 text-center">
              <p className="text-base md:text-lg font-black text-white leading-relaxed">{currentQuestion.q}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {currentQuestion.options.map((opt, idx) => {
                const isHidden = eliminatedOptions.includes(idx);
                return (
                  <button
                    key={idx}
                    disabled={isHidden}
                    onClick={() => handleAnswerQuestion(idx)}
                    className={cn(
                      'p-4 rounded-2xl text-left font-bold text-sm transition-all border',
                      isHidden
                        ? 'bg-slate-950/40 border-slate-800/40 text-slate-700 line-through cursor-not-allowed'
                        : 'bg-slate-800 hover:bg-indigo-600 border-slate-700 hover:border-indigo-400 text-white cursor-pointer active:scale-95 shadow-md'
                    )}
                  >
                    <span className="text-amber-400 mr-2">{String.fromCharCode(65 + idx)}.</span>
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
