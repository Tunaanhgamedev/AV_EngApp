'use client';

// Web Audio API Multi-Channel Ambient Soundscape Synthesizer
// Supports independent live mixing: rain, cafe, keyboard, fire, brown

export type AmbientChannel = 'rain' | 'cafe' | 'keyboard' | 'fire' | 'brown';

interface ChannelNodes {
  masterGain: GainNode;
  cleanup: () => void;
}

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private channels: Partial<Record<AmbientChannel, ChannelNodes>> = {};
  private volumes: Record<AmbientChannel, number> = {
    rain: 0,
    cafe: 0,
    keyboard: 0,
    fire: 0,
    brown: 0,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'white' | 'pink' | 'brown', seconds = 3): AudioBuffer {
    const bufferSize = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    } else if (type === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
    } else {
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      }
    }
    return buffer;
  }

  private startChannel(channel: AmbientChannel) {
    if (this.channels[channel]) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const masterGain = ctx.createGain();
    masterGain.gain.value = (this.volumes[channel] || 0) * 0.5;
    masterGain.connect(ctx.destination);

    if (channel === 'brown') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'brown', 4);
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 260;
      src.connect(lp);
      lp.connect(masterGain);
      src.start();
      this.channels[channel] = {
        masterGain,
        cleanup: () => {
          try { src.stop(); src.disconnect(); } catch {}
          masterGain.disconnect();
        },
      };
    } else if (channel === 'rain') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'pink', 4);
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100;
      bp.Q.value = 0.55;

      const bodyLp = ctx.createBiquadFilter();
      bodyLp.type = 'lowpass';
      bodyLp.frequency.value = 2800;

      src.connect(bp);
      bp.connect(bodyLp);
      bodyLp.connect(masterGain);
      src.start();

      // Subtle random water droplet ticks
      const dropInterval = window.setInterval(() => {
        if ((this.volumes.rain || 0) <= 0.02) return;
        const osc = ctx.createOscillator();
        const dropGain = ctx.createGain();
        osc.type = 'sine';
        const base = 900 + Math.random() * 1400;
        osc.frequency.setValueAtTime(base, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(base * 1.4, ctx.currentTime + 0.04);
        dropGain.gain.setValueAtTime(0.03, ctx.currentTime);
        dropGain.gain.exponentialRampToValueAtTime(0.0005, ctx.currentTime + 0.06);
        osc.connect(dropGain);
        dropGain.connect(masterGain);
        osc.start();
        osc.stop(ctx.currentTime + 0.07);
      }, 320);

      this.channels[channel] = {
        masterGain,
        cleanup: () => {
          window.clearInterval(dropInterval);
          try { src.stop(); src.disconnect(); } catch {}
          masterGain.disconnect();
        },
      };
    } else if (channel === 'cafe') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'pink', 4);
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.value = 520;
      lp.Q.value = 0.8;

      // Gentle crowd modulation
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.18;
      lfoGain.gain.value = 0.12;
      lfo.connect(lfoGain);
      lfoGain.connect(masterGain.gain);
      lfo.start();

      src.connect(lp);
      lp.connect(masterGain);
      src.start();

      // Soft ceramic clinks
      const clinkInterval = window.setInterval(() => {
        if ((this.volumes.cafe || 0) <= 0.02 || Math.random() > 0.35) return;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2200 + Math.random() * 900, ctx.currentTime);
        g.gain.setValueAtTime(0.035, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0005, ctx.currentTime + 0.18);
        osc.connect(g);
        g.connect(masterGain);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
      }, 2400);

      this.channels[channel] = {
        masterGain,
        cleanup: () => {
          window.clearInterval(clinkInterval);
          try { src.stop(); lfo.stop(); } catch {}
          masterGain.disconnect();
        },
      };
    } else if (channel === 'fire') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'brown', 4);
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 180;
      src.connect(lp);
      lp.connect(masterGain);
      src.start();

      const crackleBuffer = this.createNoiseBuffer(ctx, 'white', 0.25);
      const crackleInterval = window.setInterval(() => {
        if ((this.volumes.fire || 0) <= 0.02 || Math.random() > 0.65) return;
        const burst = ctx.createBufferSource();
        burst.buffer = crackleBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 2600 + Math.random() * 2400;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.09 + Math.random() * 0.08, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
        burst.connect(hp);
        hp.connect(g);
        g.connect(masterGain);
        burst.start();
        burst.stop(ctx.currentTime + 0.05);
      }, 160);

      this.channels[channel] = {
        masterGain,
        cleanup: () => {
          window.clearInterval(crackleInterval);
          try { src.stop(); } catch {}
          masterGain.disconnect();
        },
      };
    } else if (channel === 'keyboard') {
      const clickBuffer = this.createNoiseBuffer(ctx, 'white', 0.15);
      const keyInterval = window.setInterval(() => {
        if ((this.volumes.keyboard || 0) <= 0.02 || Math.random() > 0.72) return;
        const burst = ctx.createBufferSource();
        burst.buffer = clickBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1900 + Math.random() * 1100;
        bp.Q.value = 2.2;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.14, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.032);
        burst.connect(bp);
        bp.connect(g);
        g.connect(masterGain);
        burst.start();
        burst.stop(ctx.currentTime + 0.038);
      }, 135);

      this.channels[channel] = {
        masterGain,
        cleanup: () => {
          window.clearInterval(keyInterval);
          masterGain.disconnect();
        },
      };
    }
  }

  public setChannelVolume(channel: AmbientChannel, volume0to1: number) {
    const clamped = Math.max(0, Math.min(1, volume0to1));
    this.volumes[channel] = clamped;

    if (clamped > 0.01) {
      this.startChannel(channel);
      const node = this.channels[channel];
      if (node && this.ctx) {
        node.masterGain.gain.setTargetAtTime(clamped * 0.55, this.ctx.currentTime, 0.05);
      }
    } else if (this.channels[channel]) {
      this.channels[channel]?.cleanup();
      delete this.channels[channel];
    }
  }

  public stopAll() {
    (Object.keys(this.channels) as AmbientChannel[]).forEach(ch => {
      this.channels[ch]?.cleanup();
      delete this.channels[ch];
      this.volumes[ch] = 0;
    });
  }
}

export const ambientAudio = new AmbientAudioEngine();
