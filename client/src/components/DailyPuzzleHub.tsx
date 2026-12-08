'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Sparkles, Clock, Shuffle, RotateCcw, CheckCircle2, Heart,
  Share2, Gem, HelpCircle, Grid2x2, Type, X
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  EMOJI_WORDLE_PUZZLES,
  CONNECTIONS_BOARDS,
  DIFFICULTY_STYLES,
  ConnectionsGroup,
} from '@/data/dailyPuzzles';
import { playSfx } from '@/lib/soundFx';
import { addGems, unlockBadge } from '@/lib/gamification';

type TileStatus = 'correct' | 'present' | 'absent' | 'empty';

const QWERTY_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'DEL'],
];

const DAILY_STREAK_KEY = 'engbot_daily_puzzle_streak_v1';

function getDailyIndex(length: number): number {
  const now = new Date();
  const daySeed = now.getFullYear() * 366 + (now.getMonth() + 1) * 31 + now.getDate();
  return daySeed % length;
}

function evaluateWordleGuess(guess: string, target: string): TileStatus[] {
  const result: TileStatus[] = Array(5).fill('absent');
  const remaining: Record<string, number> = {};

  for (let i = 0; i < 5; i++) {
    if (guess[i] === target[i]) {
      result[i] = 'correct';
    } else {
      remaining[target[i]] = (remaining[target[i]] || 0) + 1;
    }
  }

  for (let i = 0; i < 5; i++) {
    if (result[i] === 'correct') continue;
    const ch = guess[i];
    if ((remaining[ch] || 0) > 0) {
      result[i] = 'present';
      remaining[ch] -= 1;
    }
  }

  return result;
}

function shuffleArr<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

export default function DailyPuzzleHub({
  onClose,
  awardXp,
}: {
  onClose?: () => void;
  awardXp?: (amount: number, reason: string) => void;
}) {
  const [mode, setMode] = useState<'wordle' | 'connections'>('wordle');
  const [streak, setStreak] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    return Number(localStorage.getItem(DAILY_STREAK_KEY) || 0);
  });

  // ── WORDLE STATE ──
  const [wordleIdx, setWordleIdx] = useState<number>(() => getDailyIndex(EMOJI_WORDLE_PUZZLES.length));
  const puzzle = EMOJI_WORDLE_PUZZLES[wordleIdx];
  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentGuess, setCurrentGuess] = useState('');
  const [wordleWon, setWordleWon] = useState(false);
  const [wordleLost, setWordleLost] = useState(false);
  const [blitzActive, setBlitzActive] = useState(true);
  const [wordleTimeLeft, setWordleTimeLeft] = useState(60);
  const [wordleHintOpen, setWordleHintOpen] = useState(false);
  const [wordleAlert, setWordleAlert] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  // ── CONNECTIONS STATE ──
  const [connIdx, setConnIdx] = useState<number>(() => getDailyIndex(CONNECTIONS_BOARDS.length));
  const board = CONNECTIONS_BOARDS[connIdx];
  const [remainingWords, setRemainingWords] = useState<string[]>(() =>
    shuffleArr(CONNECTIONS_BOARDS[getDailyIndex(CONNECTIONS_BOARDS.length)].groups.flatMap(g => g.words))
  );
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [solvedGroups, setSolvedGroups] = useState<ConnectionsGroup[]>([]);
  const [mistakesLeft, setMistakesLeft] = useState(4);
  const [connStatus, setConnStatus] = useState<string | null>(null);

  const incrementStreakAndReward = useCallback(
    (xpAmount: number, gemAmount: number, reason: string) => {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      if (typeof window !== 'undefined') {
        localStorage.setItem(DAILY_STREAK_KEY, String(nextStreak));
      }
      addGems(gemAmount);
      awardXp?.(xpAmount, reason);
      unlockBadge({
        id: 'daily_puzzle_solver',
        title: 'Thợ Săn Daily Puzzle',
        icon: '🧩',
        description: 'Giải thành công thử thách Wordle / Connections!',
      });
    },
    [awardXp, streak]
  );

  // Wordle reset helper
  const resetWordle = (nextIdx: number) => {
    playSfx('click');
    setWordleIdx(nextIdx);
    setGuesses([]);
    setCurrentGuess('');
    setWordleWon(false);
    setWordleLost(false);
    setWordleTimeLeft(60);
    setWordleHintOpen(false);
    setWordleAlert(null);
    setCopiedShare(false);
  };

  // Wordle 60s countdown
  const wordleTimeoutRef = useRef<() => void>(() => {});
  useEffect(() => {
    wordleTimeoutRef.current = () => {
      playSfx('defeat');
      setWordleLost(true);
      setWordleAlert(`⏱️ Hết 60 giây! Đáp án hôm nay là "${puzzle.word}" (${puzzle.meaningVi}).`);
    };
  }, [puzzle.meaningVi, puzzle.word]);

  useEffect(() => {
    if (mode !== 'wordle' || !blitzActive || wordleWon || wordleLost) return;
    const interval = setInterval(() => {
      setWordleTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimeout(() => wordleTimeoutRef.current(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [mode, blitzActive, wordleWon, wordleLost, wordleIdx]);

  const handleWordleKey = useCallback(
    (key: string) => {
      if (wordleWon || wordleLost) return;
      setWordleAlert(null);

      if (key === 'DEL' || key === 'BACKSPACE') {
        playSfx('tick');
        setCurrentGuess(prev => prev.slice(0, -1));
        return;
      }

      if (key === 'ENTER') {
        if (currentGuess.length < 5) {
          playSfx('hurt');
          setWordleAlert('⚠️ Vui lòng nhập đủ 5 chữ cái!');
          return;
        }
        const nextGuesses = [...guesses, currentGuess];
        setGuesses(nextGuesses);
        setCurrentGuess('');

        if (currentGuess === puzzle.word) {
          playSfx('victory');
          setWordleWon(true);
          incrementStreakAndReward(120, 30, `Daily Wordle: ${puzzle.word}`);
          setWordleAlert(`🎉 Chuẩn xác! "${puzzle.word}" = ${puzzle.meaningVi} (+120 XP & +30 💎)`);
        } else if (nextGuesses.length >= 6) {
          playSfx('defeat');
          setWordleLost(true);
          setWordleAlert(`😅 Hết 6 lượt đoán! Đáp án là "${puzzle.word}" (${puzzle.meaningVi}).`);
        } else {
          playSfx('click');
        }
        return;
      }

      if (/^[A-Z]$/.test(key) && currentGuess.length < 5) {
        playSfx('tick');
        setCurrentGuess(prev => prev + key);
      }
    },
    [currentGuess, guesses, incrementStreakAndReward, puzzle.meaningVi, puzzle.word, wordleLost, wordleWon]
  );

  // Physical keyboard support for Wordle mode
  useEffect(() => {
    if (mode !== 'wordle') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const upper = e.key.toUpperCase();
      if (upper === 'ENTER' || upper === 'BACKSPACE' || /^[A-Z]$/.test(upper)) {
        handleWordleKey(upper);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, handleWordleKey]);

  // Letter keyboard coloring map
  const keyColors: Record<string, TileStatus> = {};
  const statusPriority: Record<TileStatus, number> = { empty: 0, absent: 1, present: 2, correct: 3 };
  guesses.forEach(g => {
    const evalRow = evaluateWordleGuess(g, puzzle.word);
    for (let i = 0; i < 5; i++) {
      const ch = g[i];
      const st = evalRow[i];
      if (!keyColors[ch] || statusPriority[st] > statusPriority[keyColors[ch]]) {
        keyColors[ch] = st;
      }
    }
  });

  const handleCopyWordleShare = () => {
    const grid = guesses
      .map(g =>
        evaluateWordleGuess(g, puzzle.word)
          .map(st => (st === 'correct' ? '🟩' : st === 'present' ? '🟨' : '⬛'))
          .join('')
      )
      .join('\n');
    const summary = `EngBot Emoji Wordle (${puzzle.emojis.join('')}) ${wordleWon ? guesses.length : 'X'}/6\n${grid}`;
    navigator.clipboard?.writeText(summary).catch(() => {});
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  };

  // Connections helpers
  const resetConnections = (nextIdx: number) => {
    playSfx('click');
    const targetBoard = CONNECTIONS_BOARDS[nextIdx];
    setConnIdx(nextIdx);
    setRemainingWords(shuffleArr(targetBoard.groups.flatMap(g => g.words)));
    setSelectedWords([]);
    setSolvedGroups([]);
    setMistakesLeft(4);
    setConnStatus(null);
  };

  const toggleSelectWord = (word: string) => {
    if (mistakesLeft <= 0 || solvedGroups.length === 4) return;
    playSfx('tick');
    setConnStatus(null);
    if (selectedWords.includes(word)) {
      setSelectedWords(prev => prev.filter(w => w !== word));
    } else if (selectedWords.length < 4) {
      setSelectedWords(prev => [...prev, word]);
    }
  };

  const handleSubmitConnection = () => {
    if (selectedWords.length !== 4 || mistakesLeft <= 0) return;

    const matchedGroup = board.groups.find(group =>
      group.words.every(w => selectedWords.includes(w))
    );

    if (matchedGroup) {
      playSfx('unlock');
      const nextSolved = [...solvedGroups, matchedGroup];
      setSolvedGroups(nextSolved);
      setRemainingWords(prev => prev.filter(w => !matchedGroup.words.includes(w)));
      setSelectedWords([]);

      if (nextSolved.length === 4) {
        playSfx('victory');
        incrementStreakAndReward(150, 35, `Daily Connections: ${board.title}`);
        setConnStatus(`🏆 XUẤT SẮC! Bạn đã giải toàn bộ 4 nhóm kiến thức (+150 XP & +35 💎)!`);
      } else {
        setConnStatus(`✨ Chính xác! Nhóm "${matchedGroup.title}"!`);
      }
      return;
    }

    // Check "One away" (3/4 words match one group)
    const isOneAway = board.groups.some(
      g => g.words.filter(w => selectedWords.includes(w)).length === 3
    );

    playSfx('hurt');
    const nextMistakes = mistakesLeft - 1;
    setMistakesLeft(nextMistakes);
    if (nextMistakes <= 0) {
      playSfx('defeat');
      // Reveal remaining groups
      const unsolved = board.groups.filter(g => !solvedGroups.some(sg => sg.title === g.title));
      setSolvedGroups([...solvedGroups, ...unsolved]);
      setRemainingWords([]);
      setSelectedWords([]);
      setConnStatus('💔 Hết lượt sai! Hệ thống đã mở khóa toàn bộ đáp án bên dưới.');
    } else {
      setConnStatus(isOneAway ? '🔥 CỰC SÁT! Còn đúng 1 từ bị lệch nhóm thôi (One away)!' : '❌ Chưa cùng nhóm kiến thức rồi. Thử kết hợp khác nhé!');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-lg">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl md:text-2xl font-black text-slate-800 dark:text-white flex items-center gap-2">
              Daily Knowledge Puzzles
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300 border border-fuchsia-500/30 font-black">
                STREAK {streak} 🔥
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Thử thách 60s đoán khái niệm qua Emoji hoặc gom 16 từ khóa vào 4 nhóm kiến thức ẩn!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => { playSfx('click'); setMode('wordle'); }}
              className={cn(
                'px-3.5 py-2 rounded-lg text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer',
                mode === 'wordle' ? 'bg-white dark:bg-slate-900 text-primary shadow-sm' : 'text-slate-500'
              )}
            >
              <Type className="w-4 h-4" /> Emoji Wordle
            </button>
            <button
              onClick={() => { playSfx('click'); setMode('connections'); }}
              className={cn(
                'px-3.5 py-2 rounded-lg text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer',
                mode === 'connections' ? 'bg-white dark:bg-slate-900 text-primary shadow-sm' : 'text-slate-500'
              )}
            >
              <Grid2x2 className="w-4 h-4" /> Connections 16→4
            </button>
          </div>

          {onClose && (
            <button onClick={onClose} className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* MODE 1: EMOJI CONCEPT WORDLE */}
      {mode === 'wordle' && (
        <div className="premium-card p-5 md:p-7 space-y-6">
          {/* Top Controls & Puzzle Picker */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Bộ câu đố:</span>
              {EMOJI_WORDLE_PUZZLES.map((p, idx) => (
                <button
                  key={p.id}
                  onClick={() => resetWordle(idx)}
                  className={cn(
                    'w-8 h-8 rounded-xl text-xs font-black border transition-all cursor-pointer',
                    idx === wordleIdx
                      ? 'bg-primary text-white border-primary shadow'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40'
                  )}
                >
                  #{idx + 1}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setBlitzActive(b => !b)}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-black border flex items-center gap-1.5 cursor-pointer',
                  blitzActive ? 'bg-rose-500/15 border-rose-400 text-rose-600 dark:text-rose-300' : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
                )}
              >
                <Clock className="w-3.5 h-3.5" />
                {blitzActive ? `60s Blitz: ${wordleTimeLeft}s` : 'Thư giãn (Tắt giờ)'}
              </button>
              <button
                onClick={() => setWordleHintOpen(h => !h)}
                className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-600 dark:text-amber-300 text-xs font-black flex items-center gap-1 cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" /> Gợi ý
              </button>
            </div>
          </div>

          {/* Emoji Clues Card */}
          <div className="p-5 rounded-3xl bg-gradient-to-br from-indigo-950 to-slate-900 text-white text-center space-y-2 border border-indigo-500/30">
            <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-white/10 text-indigo-200">
              Chủ đề: {puzzle.category} • Từ tiếng Anh 5 chữ cái
            </span>
            <div className="text-4xl md:text-5xl tracking-[0.35em] py-2">{puzzle.emojis.join('')}</div>
            {wordleHintOpen && (
              <p className="text-xs text-amber-300 font-bold animate-in fade-in">💡 {puzzle.hint}</p>
            )}
          </div>

          {wordleAlert && (
            <div className={cn(
              'p-3.5 rounded-2xl text-center text-sm font-black border',
              wordleWon
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300'
            )}>
              {wordleAlert}
            </div>
          )}

          {/* 6x5 Wordle Grid */}
          <div className="flex flex-col items-center gap-2">
            {[0, 1, 2, 3, 4, 5].map(rowIdx => {
              const submitted = guesses[rowIdx];
              const isCurrent = rowIdx === guesses.length && !wordleWon && !wordleLost;
              const letters = submitted
                ? submitted.split('')
                : isCurrent
                  ? currentGuess.padEnd(5, ' ').split('')
                  : Array(5).fill(' ');
              const statuses = submitted ? evaluateWordleGuess(submitted, puzzle.word) : Array(5).fill('empty' as TileStatus);

              return (
                <div key={rowIdx} className="flex gap-2">
                  {letters.map((ch, colIdx) => {
                    const st = statuses[colIdx];
                    return (
                      <div
                        key={colIdx}
                        className={cn(
                          'w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-2 flex items-center justify-center text-xl font-black uppercase transition-all',
                          st === 'correct' && 'bg-emerald-500 border-emerald-500 text-white shadow-md',
                          st === 'present' && 'bg-amber-400 border-amber-400 text-slate-950 shadow-md',
                          st === 'absent' && 'bg-slate-600 border-slate-600 text-white',
                          st === 'empty' && ch.trim()
                            ? 'bg-white dark:bg-slate-800 border-primary text-slate-900 dark:text-white scale-105'
                            : st === 'empty' && 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400'
                        )}
                      >
                        {ch}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Victory Share Actions or On-Screen Keyboard */}
          {(wordleWon || wordleLost) ? (
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                onClick={handleCopyWordleShare}
                className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs flex items-center gap-2 cursor-pointer shadow-lg"
              >
                <Share2 className="w-4 h-4" />
                {copiedShare ? 'Đã Copy Bảng Điểm! ✓' : 'Chia Sẻ Kết Quả 🟩'}
              </button>
              <button
                onClick={() => resetWordle((wordleIdx + 1) % EMOJI_WORDLE_PUZZLES.length)}
                className="px-5 py-3 rounded-xl bg-primary text-white font-black text-xs flex items-center gap-2 cursor-pointer shadow-lg"
              >
                <RotateCcw className="w-4 h-4" /> Chơi Từ Tiếp Theo ➜
              </button>
            </div>
          ) : (
            <div className="space-y-1.5 max-w-lg mx-auto">
              {QWERTY_ROWS.map((row, rIdx) => (
                <div key={rIdx} className="flex justify-center gap-1 sm:gap-1.5">
                  {row.map(k => {
                    const st = keyColors[k] || 'empty';
                    return (
                      <button
                        key={k}
                        onClick={() => handleWordleKey(k)}
                        className={cn(
                          'h-11 rounded-xl font-black text-xs transition-all cursor-pointer active:scale-95',
                          k.length > 1 ? 'px-2.5 sm:px-3.5 text-[10px]' : 'flex-1 max-w-[42px]',
                          st === 'correct' && 'bg-emerald-500 text-white',
                          st === 'present' && 'bg-amber-400 text-slate-950',
                          st === 'absent' && 'bg-slate-400 dark:bg-slate-700 text-white opacity-60',
                          st === 'empty' && 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                        )}
                      >
                        {k}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODE 2: KNOWLEDGE CONNECTIONS */}
      {mode === 'connections' && (
        <div className="premium-card p-5 md:p-7 space-y-5">
          {/* Board Switcher & Mistakes */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-2 flex-wrap">
              {CONNECTIONS_BOARDS.map((b, idx) => (
                <button
                  key={b.id}
                  onClick={() => resetConnections(idx)}
                  className={cn(
                    'px-3 py-1.5 rounded-xl text-xs font-black border transition-all cursor-pointer',
                    idx === connIdx
                      ? 'bg-primary text-white border-primary shadow'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  )}
                >
                  {b.title}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 text-xs font-black">
              <span className="text-slate-400 mr-1">Mạng còn lại:</span>
              {[0, 1, 2, 3].map(i => (
                <Heart
                  key={i}
                  className={cn(
                    'w-4 h-4 transition-all',
                    i < mistakesLeft ? 'text-rose-500 fill-rose-500' : 'text-slate-300 dark:text-slate-700'
                  )}
                />
              ))}
            </div>
          </div>

          {connStatus && (
            <div className={cn(
              'p-3.5 rounded-2xl text-center text-sm font-black border',
              solvedGroups.length === 4 && mistakesLeft > 0
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-700 dark:text-indigo-300'
            )}>
              {connStatus}
            </div>
          )}

          {/* Solved Categories */}
          <div className="space-y-2.5">
            {solvedGroups.map(group => {
              const st = DIFFICULTY_STYLES[group.difficulty];
              return (
                <div key={group.title} className={cn('p-4 rounded-2xl border-2 text-center space-y-1 animate-in zoom-in-95 duration-300', st.bg)}>
                  <p className="text-xs font-black uppercase tracking-wider">
                    [{st.label}] {group.title}
                  </p>
                  <p className="font-black text-sm tracking-wide">{group.words.join('  •  ')}</p>
                  <p className="text-xs opacity-85 font-semibold">{group.explanationVi}</p>
                </div>
              );
            })}
          </div>

          {/* 4x4 Unsolved Grid */}
          {remainingWords.length > 0 && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {remainingWords.map(word => {
                  const isSelected = selectedWords.includes(word);
                  return (
                    <button
                      key={word}
                      onClick={() => toggleSelectWord(word)}
                      className={cn(
                        'py-4 px-3 rounded-2xl font-black text-xs sm:text-sm tracking-wide border-2 transition-all cursor-pointer active:scale-95',
                        isSelected
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-lg -translate-y-0.5'
                          : 'bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700'
                      )}
                    >
                      {word}
                    </button>
                  );
                })}
              </div>

              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => {
                    playSfx('click');
                    setRemainingWords(prev => shuffleArr(prev));
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-black text-xs flex items-center gap-1.5 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <Shuffle className="w-4 h-4" /> Xáo Trộn
                </button>
                <button
                  onClick={() => setSelectedWords([])}
                  disabled={selectedWords.length === 0}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-black text-xs disabled:opacity-40 cursor-pointer"
                >
                  Bỏ Chọn ({selectedWords.length}/4)
                </button>
                <button
                  onClick={handleSubmitConnection}
                  disabled={selectedWords.length !== 4}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-black text-xs disabled:opacity-40 cursor-pointer shadow-lg shadow-violet-500/25 flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" /> Kiểm Tra Nhóm
                </button>
              </div>
            </>
          )}

          {(solvedGroups.length === 4 || mistakesLeft <= 0) && (
            <div className="flex justify-center pt-2">
              <button
                onClick={() => resetConnections((connIdx + 1) % CONNECTIONS_BOARDS.length)}
                className="px-6 py-3 rounded-xl bg-primary text-white font-black text-xs flex items-center gap-2 cursor-pointer shadow-lg"
              >
                <RotateCcw className="w-4 h-4" /> Chơi Bảng Tiếp Theo <Gem className="w-3.5 h-3.5 text-cyan-200" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
