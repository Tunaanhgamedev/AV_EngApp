'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Volume2, Play, Square, Music, Sliders } from 'lucide-react';
import { cn } from '@/lib/utils';

type WaveShape = 'sine' | 'square' | 'sawtooth' | 'triangle';

const PIANO_KEYS: { note: string; label: string; freq: number; isBlack: boolean; kbd: string }[] = [
  { note: 'C4', label: 'Do', freq: 261.63, isBlack: false, kbd: 'A' },
  { note: 'C#4', label: 'C#', freq: 277.18, isBlack: true, kbd: 'W' },
  { note: 'D4', label: 'Re', freq: 293.66, isBlack: false, kbd: 'S' },
  { note: 'D#4', label: 'D#', freq: 311.13, isBlack: true, kbd: 'E' },
  { note: 'E4', label: 'Mi', freq: 329.63, isBlack: false, kbd: 'D' },
  { note: 'F4', label: 'Fa', freq: 349.23, isBlack: false, kbd: 'F' },
  { note: 'F#4', label: 'F#', freq: 369.99, isBlack: true, kbd: 'T' },
  { note: 'G4', label: 'Sol', freq: 392.00, isBlack: false, kbd: 'G' },
  { note: 'G#4', label: 'G#', freq: 415.30, isBlack: true, kbd: 'Y' },
  { note: 'A4', label: 'La', freq: 440.00, isBlack: false, kbd: 'H' },
  { note: 'A#4', label: 'A#', freq: 466.16, isBlack: true, kbd: 'U' },
  { note: 'B4', label: 'Si', freq: 493.88, isBlack: false, kbd: 'J' },
  { note: 'C5', label: 'Do5', freq: 523.25, isBlack: false, kbd: 'K' },
];

const CHORDS: { name: string; freqs: number[]; mood: string }[] = [
  { name: 'C Major (Vui tươi)', freqs: [261.63, 329.63, 392.0], mood: 'Sáng sủa, ổn định' },
  { name: 'A Minor (Sâu lắng)', freqs: [220.0, 261.63, 329.63], mood: 'Trữ tình, man mác' },
  { name: 'F Major (Hùng tráng)', freqs: [349.23, 440.0, 523.25], mood: 'Mạnh mẽ, mở rộng' },
  { name: 'G7 (Cao trào)', freqs: [392.0, 493.88, 587.33, 698.46], mood: 'Căng thẳng muốn giải quyết' },
];

export default function AudioSynthLab() {
  const [waveform, setWaveform] = useState<WaveShape>('sine');
  const [droneFreq, setDroneFreq] = useState(440);
  const [cutoffFreq, setCutoffFreq] = useState(4200);
  const [volume, setVolume] = useState(35);
  const [isDronePlaying, setIsDronePlaying] = useState(false);
  const [activeNote, setActiveNote] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);
  const droneOscRef = useRef<OscillatorNode | null>(null);
  const droneGainRef = useRef<GainNode | null>(null);
  const rafRef = useRef<number | null>(null);

  const ensureAudio = useCallback(() => {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!ctxRef.current) {
      const ctx = new AudioCtx();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoffFreq;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;

      filter.connect(analyser);
      analyser.connect(ctx.destination);

      ctxRef.current = ctx;
      filterRef.current = filter;
      analyserRef.current = analyser;
    }

    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {});
    }
    return ctxRef.current;
  }, [cutoffFreq]);

  // Update live drone params when sliders change
  useEffect(() => {
    if (filterRef.current && ctxRef.current) {
      filterRef.current.frequency.setTargetAtTime(cutoffFreq, ctxRef.current.currentTime, 0.03);
    }
    if (droneOscRef.current && ctxRef.current) {
      droneOscRef.current.type = waveform;
      droneOscRef.current.frequency.setTargetAtTime(droneFreq, ctxRef.current.currentTime, 0.03);
    }
    if (droneGainRef.current && ctxRef.current) {
      droneGainRef.current.gain.setTargetAtTime((volume / 100) * 0.35, ctxRef.current.currentTime, 0.03);
    }
  }, [waveform, droneFreq, cutoffFreq, volume]);

  // Oscilloscope Canvas Loop
  useEffect(() => {
    const draw = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const g = canvas.getContext('2d');
        if (g) {
          const w = canvas.width;
          const h = canvas.height;
          g.fillStyle = '#020617';
          g.fillRect(0, 0, w, h);

          // Grid lines
          g.strokeStyle = 'rgba(148, 163, 184, 0.12)';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(0, h / 2);
          g.lineTo(w, h / 2);
          g.stroke();

          const analyser = analyserRef.current;
          if (analyser) {
            const bufferLen = analyser.frequencyBinCount;
            const freqData = new Uint8Array(bufferLen);
            analyser.getByteFrequencyData(freqData);

            // Spectrum Bars
            const barCount = 48;
            const barW = w / barCount;
            for (let i = 0; i < barCount; i++) {
              const val = freqData[i * 2] || 0;
              const barH = (val / 255) * (h * 0.45);
              g.fillStyle = 'rgba(56, 189, 248, 0.25)';
              g.fillRect(i * barW, h - barH, barW - 2, barH);
            }

            // Time-domain Oscilloscope Wave
            const timeData = new Uint8Array(bufferLen);
            analyser.getByteTimeDomainData(timeData);
            g.lineWidth = 3;
            g.strokeStyle = '#34d399';
            g.beginPath();
            const sliceWidth = w / bufferLen;
            let x = 0;
            for (let i = 0; i < bufferLen; i++) {
              const v = timeData[i] / 128.0;
              const y = (v * h) / 2;
              if (i === 0) g.moveTo(x, y);
              else g.lineTo(x, y);
              x += sliceWidth;
            }
            g.lineTo(w, h / 2);
            g.stroke();
          } else {
            // Flat idle preview wave matching selected waveform
            g.lineWidth = 2.5;
            g.strokeStyle = 'rgba(52, 211, 153, 0.45)';
            g.beginPath();
            for (let x = 0; x < w; x++) {
              const t = (x / w) * Math.PI * 6;
              let yOff = Math.sin(t);
              if (waveform === 'square') yOff = Math.sin(t) >= 0 ? 0.8 : -0.8;
              else if (waveform === 'sawtooth') yOff = ((t % (Math.PI * 2)) / Math.PI) - 1;
              else if (waveform === 'triangle') yOff = (2 / Math.PI) * Math.asin(Math.sin(t));
              const y = h / 2 + yOff * 36;
              if (x === 0) g.moveTo(x, y);
              else g.lineTo(x, y);
            }
            g.stroke();
          }
        }
      }
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (droneOscRef.current) {
        try { droneOscRef.current.stop(); } catch {}
      }
    };
  }, [waveform]);

  const toggleDrone = () => {
    const ctx = ensureAudio();
    if (!ctx || !filterRef.current) return;

    if (isDronePlaying && droneOscRef.current) {
      try { droneOscRef.current.stop(); droneOscRef.current.disconnect(); } catch {}
      droneOscRef.current = null;
      droneGainRef.current = null;
      setIsDronePlaying(false);
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = waveform;
      osc.frequency.value = droneFreq;
      gain.gain.value = (volume / 100) * 0.35;
      osc.connect(gain);
      gain.connect(filterRef.current);
      osc.start();
      droneOscRef.current = osc;
      droneGainRef.current = gain;
      setIsDronePlaying(true);
    }
  };

  const playNoteFreq = useCallback(
    (freq: number, label: string, duration = 0.45) => {
      const ctx = ensureAudio();
      if (!ctx || !filterRef.current) return;
      setActiveNote(label);
      setTimeout(() => setActiveNote(prev => (prev === label ? null : prev)), 250);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = waveform;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime((volume / 100) * 0.35, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(filterRef.current);
      osc.start();
      osc.stop(ctx.currentTime + duration + 0.02);
    },
    [ensureAudio, volume, waveform]
  );

  const playChord = (freqs: number[], name: string) => {
    freqs.forEach(f => playNoteFreq(f, name, 0.9));
  };

  return (
    <div className="space-y-6">
      {/* Live Oscilloscope Display */}
      <div className="premium-card p-5 bg-slate-950 border border-slate-800 rounded-3xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-emerald-400 font-black text-sm">
            <Volume2 className="w-5 h-5" /> Dao Động Ký Sóng Âm Thời Gian Thực (Oscilloscope &amp; Spectrum)
          </div>
          <button
            onClick={toggleDrone}
            className={cn(
              'px-4 py-2 rounded-xl font-black text-xs flex items-center gap-2 transition-all cursor-pointer',
              isDronePlaying ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20' : 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
            )}
          >
            {isDronePlaying ? <><Square className="w-3.5 h-3.5 fill-current" /> Dừng Sóng Liên Tục</> : <><Play className="w-3.5 h-3.5 fill-current" /> Phát Sóng {droneFreq} Hz</>}
          </button>
        </div>

        <canvas
          ref={canvasRef}
          width={760}
          height={210}
          className="w-full h-48 md:h-56 rounded-2xl border border-slate-800 bg-slate-950"
        />
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="premium-card p-5 space-y-4">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
            <Sliders className="w-4 h-4 text-primary" /> Dạng Sóng (Waveform / Timbre)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: 'sine', label: 'Sine', desc: 'Êm ái' },
                { id: 'triangle', label: 'Triangle', desc: 'Ấm áp' },
                { id: 'square', label: 'Square', desc: '8-bit Retro' },
                { id: 'sawtooth', label: 'Sawtooth', desc: 'Gắt, dày' },
              ] as { id: WaveShape; label: string; desc: string }[]
            ).map(w => (
              <button
                key={w.id}
                onClick={() => setWaveform(w.id)}
                className={cn(
                  'p-3 rounded-2xl border text-left transition-all cursor-pointer',
                  waveform === w.id
                    ? 'bg-primary text-white border-primary shadow-md'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                )}
              >
                <p className="font-black text-xs">{w.label}</p>
                <p className="text-[10px] opacity-75">{w.desc}</p>
              </button>
            ))}
          </div>

          <div className="space-y-3 pt-2">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Tần số sóng cơ bản (Frequency / Pitch)</span>
                <span className="font-mono text-primary">{droneFreq} Hz</span>
              </div>
              <input
                type="range"
                min={110}
                max={880}
                value={droneFreq}
                onChange={e => setDroneFreq(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Bộ lọc thông thấp (Low-Pass Cutoff)</span>
                <span className="font-mono text-emerald-500">{cutoffFreq} Hz</span>
              </div>
              <input
                type="range"
                min={250}
                max={8000}
                step={50}
                value={cutoffFreq}
                onChange={e => setCutoffFreq(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Biên độ âm lượng (Amplitude)</span>
                <span className="font-mono text-amber-500">{volume}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                value={volume}
                onChange={e => setVolume(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Interactive Piano & Chords */}
        <div className="premium-card p-5 space-y-4">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
            <Music className="w-4 h-4 text-fuchsia-500" /> Bàn Phím Nhạc Lý &amp; Hợp Âm (Chords)
          </h3>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {PIANO_KEYS.map(k => (
              <button
                key={k.note}
                onClick={() => playNoteFreq(k.freq, k.note)}
                className={cn(
                  'flex-1 min-w-[36px] py-6 rounded-xl font-black text-[11px] flex flex-col items-center justify-end gap-1 transition-all cursor-pointer border active:scale-95',
                  k.isBlack
                    ? 'bg-slate-900 text-white border-slate-700 hover:bg-slate-800'
                    : 'bg-white dark:bg-slate-100 text-slate-900 border-slate-300 hover:bg-sky-50',
                  activeNote === k.note && 'ring-2 ring-emerald-400 bg-emerald-100 text-emerald-900'
                )}
              >
                <span>{k.label}</span>
                <span className="text-[9px] opacity-60">{k.note}</span>
              </button>
            ))}
          </div>

          <div className="space-y-2 pt-2">
            <p className="text-[11px] font-black text-slate-500 uppercase">Thử Hợp Âm Nhạc Lý (Harmonic Chords):</p>
            <div className="grid grid-cols-2 gap-2">
              {CHORDS.map(c => (
                <button
                  key={c.name}
                  onClick={() => playChord(c.freqs, c.name)}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-primary/10 border border-slate-200 dark:border-slate-700 text-left transition-all cursor-pointer"
                >
                  <p className="text-xs font-black text-slate-800 dark:text-white">{c.name}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">{c.mood}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
