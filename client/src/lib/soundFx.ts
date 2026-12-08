'use client';

// Pure Web Audio API Sound Effects Synthesizer — zero external network dependencies

type SfxType =
  | 'hit'
  | 'crit'
  | 'shield'
  | 'hurt'
  | 'heal'
  | 'victory'
  | 'defeat'
  | 'click'
  | 'unlock'
  | 'pull'
  | 'ssr'
  | 'tick';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function isSfxMuted(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem('engbot_sfx_muted') === 'true';
}

export function setSfxMuted(muted: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('engbot_sfx_muted', muted ? 'true' : 'false');
}

function playTone(
  ctx: AudioContext,
  freq: number,
  endFreq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.14,
  delay = 0
) {
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
  }
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playSfx(type: SfxType): void {
  if (isSfxMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    switch (type) {
      case 'click':
        playTone(ctx, 620, 480, 0.06, 'triangle', 0.08);
        break;
      case 'tick':
        playTone(ctx, 900, 900, 0.03, 'sine', 0.04);
        break;
      case 'hit':
        playTone(ctx, 320, 90, 0.14, 'sawtooth', 0.14);
        playTone(ctx, 540, 220, 0.1, 'square', 0.08, 0.02);
        break;
      case 'crit':
        playTone(ctx, 440, 880, 0.1, 'sawtooth', 0.16);
        playTone(ctx, 880, 140, 0.25, 'square', 0.14, 0.08);
        playTone(ctx, 1175, 1760, 0.18, 'triangle', 0.12, 0.1);
        break;
      case 'shield':
        playTone(ctx, 330, 520, 0.18, 'sine', 0.13);
        playTone(ctx, 520, 780, 0.22, 'triangle', 0.11, 0.07);
        break;
      case 'heal':
        playTone(ctx, 523, 659, 0.15, 'sine', 0.12);
        playTone(ctx, 659, 784, 0.2, 'sine', 0.12, 0.1);
        break;
      case 'hurt':
        playTone(ctx, 190, 65, 0.22, 'sawtooth', 0.18);
        playTone(ctx, 140, 55, 0.24, 'square', 0.1, 0.03);
        break;
      case 'unlock':
        playTone(ctx, 523.25, 523.25, 0.1, 'triangle', 0.12);
        playTone(ctx, 659.25, 659.25, 0.1, 'triangle', 0.12, 0.09);
        playTone(ctx, 783.99, 1046.5, 0.22, 'triangle', 0.14, 0.18);
        break;
      case 'pull':
        playTone(ctx, 280, 720, 0.3, 'sine', 0.12);
        playTone(ctx, 420, 960, 0.25, 'triangle', 0.1, 0.12);
        break;
      case 'ssr':
        playTone(ctx, 523.25, 523.25, 0.12, 'triangle', 0.14, 0);
        playTone(ctx, 659.25, 659.25, 0.12, 'triangle', 0.14, 0.1);
        playTone(ctx, 783.99, 783.99, 0.12, 'triangle', 0.14, 0.2);
        playTone(ctx, 1046.5, 1318.5, 0.38, 'sine', 0.16, 0.3);
        break;
      case 'victory':
        playTone(ctx, 523.25, 523.25, 0.12, 'triangle', 0.14, 0);
        playTone(ctx, 659.25, 659.25, 0.12, 'triangle', 0.14, 0.12);
        playTone(ctx, 783.99, 783.99, 0.12, 'triangle', 0.14, 0.24);
        playTone(ctx, 1046.5, 1046.5, 0.4, 'triangle', 0.16, 0.36);
        break;
      case 'defeat':
        playTone(ctx, 300, 220, 0.22, 'sawtooth', 0.12, 0);
        playTone(ctx, 220, 140, 0.3, 'sawtooth', 0.12, 0.2);
        playTone(ctx, 140, 80, 0.4, 'sawtooth', 0.14, 0.42);
        break;
    }
  } catch {
    // Audio playback safely ignored if restricted by browser autoplay policy
  }
}
