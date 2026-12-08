'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { BarChart3, Play, Shuffle, Grid, Eraser } from 'lucide-react';
import { cn } from '@/lib/utils';

type SortAlgo = 'bubble' | 'selection' | 'insertion' | 'quick';

function generateArray(size: number): number[] {
  return Array.from({ length: size }, () => Math.floor(Math.random() * 88) + 12);
}

const MAZE_ROWS = 9;
const MAZE_COLS = 16;
const START_CELL = '4,1';
const END_CELL = '4,14';

export default function AlgorithmLab() {
  const [subMode, setSubMode] = useState<'sort' | 'path'>('sort');

  // ── SORTING STATE ──
  const [algo, setAlgo] = useState<SortAlgo>('bubble');
  const [arraySize, setArraySize] = useState(24);
  const [speedMs, setSpeedMs] = useState(45);
  const [bars, setBars] = useState<number[]>(() => [52, 28, 84, 36, 91, 18, 67, 45, 73, 24, 60, 88, 31, 49, 77, 15, 64, 40, 95, 22, 58, 81, 34, 69]);
  const [activeIndices, setActiveIndices] = useState<number[]>([]);
  const [sortedIndices, setSortedIndices] = useState<number[]>([]);
  const [isSorting, setIsSorting] = useState(false);
  const [stats, setStats] = useState({ comparisons: 0, swaps: 0 });
  const stopSortRef = useRef(false);

  // ── PATHFINDING MAZE STATE ──
  const [walls, setWalls] = useState<Set<string>>(() => new Set(['2,6', '3,6', '4,6', '5,6', '6,6', '2,10', '3,10', '4,10', '5,10']));
  const [visitedCells, setVisitedCells] = useState<Set<string>>(new Set());
  const [pathCells, setPathCells] = useState<Set<string>>(new Set());
  const [isPathing, setIsPathing] = useState(false);

  useEffect(() => {
    return () => {
      stopSortRef.current = true;
    };
  }, []);

  const sleep = (ms: number) => new Promise(res => setTimeout(res, ms));

  const resetBars = useCallback((size: number) => {
    stopSortRef.current = true;
    setIsSorting(false);
    setActiveIndices([]);
    setSortedIndices([]);
    setStats({ comparisons: 0, swaps: 0 });
    setBars(generateArray(size));
  }, []);

  const runSorting = async () => {
    if (isSorting) return;
    stopSortRef.current = false;
    setIsSorting(true);
    setSortedIndices([]);
    let comps = 0;
    let swp = 0;
    const arr = [...bars];

    const syncStats = () => setStats({ comparisons: comps, swaps: swp });

    if (algo === 'bubble') {
      for (let i = 0; i < arr.length; i++) {
        for (let j = 0; j < arr.length - i - 1; j++) {
          if (stopSortRef.current) return;
          setActiveIndices([j, j + 1]);
          comps++;
          if (arr[j] > arr[j + 1]) {
            [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
            swp++;
            setBars([...arr]);
          }
          syncStats();
          await sleep(speedMs);
        }
        setSortedIndices(prev => [...prev, arr.length - 1 - i]);
      }
    } else if (algo === 'selection') {
      for (let i = 0; i < arr.length; i++) {
        let minIdx = i;
        for (let j = i + 1; j < arr.length; j++) {
          if (stopSortRef.current) return;
          setActiveIndices([minIdx, j]);
          comps++;
          syncStats();
          if (arr[j] < arr[minIdx]) minIdx = j;
          await sleep(speedMs);
        }
        if (minIdx !== i) {
          [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
          swp++;
          setBars([...arr]);
          syncStats();
        }
        setSortedIndices(prev => [...prev, i]);
      }
    } else if (algo === 'insertion') {
      setSortedIndices([0]);
      for (let i = 1; i < arr.length; i++) {
        const key = arr[i];
        let j = i - 1;
        while (j >= 0 && arr[j] > key) {
          if (stopSortRef.current) return;
          setActiveIndices([j, j + 1]);
          comps++;
          swp++;
          arr[j + 1] = arr[j];
          j--;
          setBars([...arr]);
          syncStats();
          await sleep(speedMs);
        }
        arr[j + 1] = key;
        setBars([...arr]);
        setSortedIndices(prev => [...prev, i]);
      }
    } else {
      // Quick Sort
      const quick = async (low: number, high: number) => {
        if (low >= high || stopSortRef.current) return;
        const pivot = arr[high];
        let i = low - 1;
        for (let j = low; j < high; j++) {
          if (stopSortRef.current) return;
          setActiveIndices([j, high]);
          comps++;
          if (arr[j] < pivot) {
            i++;
            [arr[i], arr[j]] = [arr[j], arr[i]];
            swp++;
            setBars([...arr]);
          }
          syncStats();
          await sleep(speedMs);
        }
        [arr[i + 1], arr[high]] = [arr[high], arr[i + 1]];
        swp++;
        setBars([...arr]);
        syncStats();
        const pi = i + 1;
        await quick(low, pi - 1);
        await quick(pi + 1, high);
      };
      await quick(0, arr.length - 1);
    }

    if (!stopSortRef.current) {
      setActiveIndices([]);
      setSortedIndices(arr.map((_, idx) => idx));
      setIsSorting(false);
    }
  };

  // BFS Shortest Path Finder
  const toggleWall = (key: string) => {
    if (isPathing || key === START_CELL || key === END_CELL) return;
    setVisitedCells(new Set());
    setPathCells(new Set());
    setWalls(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const runBfsMaze = async () => {
    if (isPathing) return;
    setIsPathing(true);
    setVisitedCells(new Set());
    setPathCells(new Set());

    const queue: string[] = [START_CELL];
    const visited = new Set<string>([START_CELL]);
    const parent: Record<string, string> = {};
    const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    let found = false;

    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (curr === END_CELL) {
        found = true;
        break;
      }

      const [r, c] = curr.split(',').map(Number);
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        const key = `${nr},${nc}`;
        if (nr >= 0 && nr < MAZE_ROWS && nc >= 0 && nc < MAZE_COLS && !walls.has(key) && !visited.has(key)) {
          visited.add(key);
          parent[key] = curr;
          queue.push(key);
          setVisitedCells(new Set(visited));
          await sleep(18);
        }
      }
    }

    if (found) {
      const trace: string[] = [];
      let cur: string | undefined = END_CELL;
      while (cur) {
        trace.push(cur);
        cur = parent[cur];
      }
      setPathCells(new Set(trace));
    }

    setIsPathing(false);
  };

  return (
    <div className="space-y-6">
      {/* Sub-mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700">
          <button
            onClick={() => setSubMode('sort')}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer',
              subMode === 'sort' ? 'bg-white dark:bg-slate-900 text-primary shadow-sm' : 'text-slate-500'
            )}
          >
            <BarChart3 className="w-4 h-4" /> Thuật Toán Sắp Xếp (Sorting)
          </button>
          <button
            onClick={() => setSubMode('path')}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer',
              subMode === 'path' ? 'bg-white dark:bg-slate-900 text-primary shadow-sm' : 'text-slate-500'
            )}
          >
            <Grid className="w-4 h-4" /> Tìm Đường Mê Cung (BFS Pathfinding)
          </button>
        </div>

        {subMode === 'sort' && (
          <div className="flex items-center gap-4 text-xs font-black">
            <span className="text-amber-500">So sánh: {stats.comparisons}</span>
            <span className="text-rose-500">Hoán đổi: {stats.swaps}</span>
          </div>
        )}
      </div>

      {/* SORTING VISUALIZER */}
      {subMode === 'sort' && (
        <div className="premium-card p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'bubble', label: 'Bubble Sort O(n²)' },
                  { id: 'selection', label: 'Selection Sort O(n²)' },
                  { id: 'insertion', label: 'Insertion Sort' },
                  { id: 'quick', label: 'Quick Sort O(n log n)' },
                ] as { id: SortAlgo; label: string }[]
              ).map(a => (
                <button
                  key={a.id}
                  disabled={isSorting}
                  onClick={() => setAlgo(a.id)}
                  className={cn(
                    'px-3.5 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer',
                    algo === a.id
                      ? 'bg-primary text-white border-primary'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  )}
                >
                  {a.label}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => resetBars(arraySize)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-black text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" /> Trộn Mảng
              </button>
              <button
                onClick={runSorting}
                disabled={isSorting}
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" /> Chạy Thuật Toán
              </button>
            </div>
          </div>

          {/* Visualizer Canvas */}
          <div className="h-64 bg-slate-950 rounded-2xl border border-slate-800 p-4 flex items-end gap-1">
            {bars.map((val, idx) => {
              const isActive = activeIndices.includes(idx);
              const isSorted = sortedIndices.includes(idx);
              return (
                <div
                  key={idx}
                  className={cn(
                    'flex-1 rounded-t-md transition-all duration-100',
                    isActive ? 'bg-rose-500' : isSorted ? 'bg-emerald-400' : 'bg-sky-400'
                  )}
                  style={{ height: `${val}%` }}
                  title={String(val)}
                />
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Số lượng phần tử (Array Size)</span>
                <span className="font-mono text-primary">{arraySize}</span>
              </div>
              <input
                type="range"
                min={10}
                max={45}
                value={arraySize}
                onChange={e => {
                  const next = Number(e.target.value);
                  setArraySize(next);
                  resetBars(next);
                }}
                className="w-full accent-primary cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Độ trễ mỗi bước (Step Delay)</span>
                <span className="font-mono text-amber-500">{speedMs} ms</span>
              </div>
              <input
                type="range"
                min={5}
                max={180}
                value={speedMs}
                onChange={e => setSpeedMs(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* MAZE PATHFINDING */}
      {subMode === 'path' && (
        <div className="premium-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Chạm vào các ô để <strong className="text-slate-800 dark:text-white">vẽ / xóa tường cản</strong>, sau đó nhấn Chạy BFS để tìm đường ngắn nhất từ 🟢 tới 🎯!
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setWalls(new Set());
                  setVisitedCells(new Set());
                  setPathCells(new Set());
                }}
                disabled={isPathing}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-black text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Eraser className="w-3.5 h-3.5" /> Xóa Tường
              </button>
              <button
                onClick={runBfsMaze}
                disabled={isPathing}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" /> Tìm Đường Ngắn Nhất
              </button>
            </div>
          </div>

          <div className="grid gap-1 bg-slate-950 p-3 rounded-2xl border border-slate-800 overflow-x-auto">
            {Array.from({ length: MAZE_ROWS }).map((_, r) => (
              <div key={r} className="flex gap-1">
                {Array.from({ length: MAZE_COLS }).map((__, c) => {
                  const key = `${r},${c}`;
                  const isStart = key === START_CELL;
                  const isEnd = key === END_CELL;
                  const isWall = walls.has(key);
                  const isPath = pathCells.has(key);
                  const isVisited = visitedCells.has(key);

                  return (
                    <button
                      key={key}
                      onClick={() => toggleWall(key)}
                      className={cn(
                        'w-8 h-8 sm:w-10 sm:h-10 rounded-lg text-xs font-black flex items-center justify-center transition-all cursor-pointer border',
                        isStart && 'bg-emerald-500 border-emerald-300 text-white',
                        isEnd && 'bg-rose-500 border-rose-300 text-white',
                        !isStart && !isEnd && isWall && 'bg-slate-600 border-slate-500',
                        !isStart && !isEnd && !isWall && isPath && 'bg-amber-400 border-amber-300 text-slate-950 scale-105',
                        !isStart && !isEnd && !isWall && !isPath && isVisited && 'bg-cyan-500/40 border-cyan-500/40',
                        !isStart && !isEnd && !isWall && !isPath && !isVisited && 'bg-slate-900 border-slate-800 hover:bg-slate-800'
                      )}
                    >
                      {isStart ? '🟢' : isEnd ? '🎯' : ''}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
