'use client';
import { useCallback, useRef } from 'react';

export const SOUND_KEY = 'bys-arena-sound';
export const VOLUME_KEY = 'bys-sound-volume';

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  const v = localStorage.getItem(SOUND_KEY);
  return v === null ? true : v === 'true';
}

export function setSoundEnabled(v: boolean) {
  localStorage.setItem(SOUND_KEY, String(v));
}

export function getSoundVolume(): number {
  if (typeof window === 'undefined') return 1;
  const v = localStorage.getItem(VOLUME_KEY);
  return v === null ? 0.8 : Math.max(0, Math.min(1, parseInt(v) / 100));
}

function getCtx(ctxRef: React.MutableRefObject<AudioContext | null>): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctxRef.current) {
    try { ctxRef.current = new AudioContext(); } catch { return null; }
  }
  if (ctxRef.current.state === 'suspended') ctxRef.current.resume().catch(() => {});
  return ctxRef.current;
}

export function useSoundEngine() {
  const ctxRef = useRef<AudioContext | null>(null);
  const ctx = () => getCtx(ctxRef);

  // Short high-pitched tick — normal scramble
  const playTick = useCallback(() => {
    if (!isSoundEnabled()) return;
    const c = ctx(); if (!c) return;
    const vol = getSoundVolume();
    const osc = c.createOscillator(); const gain = c.createGain();
    osc.connect(gain); gain.connect(c.destination);
    osc.type = 'square';
    osc.frequency.setValueAtTime(1200, c.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, c.currentTime + 0.04);
    gain.gain.setValueAtTime(0.08 * vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.05);
    osc.start(c.currentTime); osc.stop(c.currentTime + 0.05);
  }, []);

  // Slower, deeper tick — slowmo phase
  const playSlowTick = useCallback(() => {
    if (!isSoundEnabled()) return;
    const c = ctx(); if (!c) return;
    const vol = getSoundVolume();
    const osc = c.createOscillator(); const gain = c.createGain();
    osc.connect(gain); gain.connect(c.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, c.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, c.currentTime + 0.12);
    gain.gain.setValueAtTime(0.18 * vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.14);
    osc.start(c.currentTime); osc.stop(c.currentTime + 0.14);
  }, []);

  // Fanfare blast — winner revealed
  const playBlast = useCallback(() => {
    if (!isSoundEnabled()) return;
    const c = ctx(); if (!c) return;
    const vol = getSoundVolume();
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((freq, i) => {
      const osc = c.createOscillator(); const gain = c.createGain();
      osc.connect(gain); gain.connect(c.destination);
      osc.type = 'triangle';
      const t = c.currentTime + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, t + 0.3);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.22 * vol, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      osc.start(t); osc.stop(t + 0.65);
    });
    const bufSize = c.sampleRate * 0.15;
    const buf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    const noise = c.createBufferSource(); noise.buffer = buf;
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.12 * vol, c.currentTime);
    ng.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.15);
    noise.connect(ng); ng.connect(c.destination); noise.start(c.currentTime);
  }, []);

  // Ticket flip / reveal sound — rising shimmer
  const playTicketReveal = useCallback(() => {
    if (!isSoundEnabled()) return;
    const c = ctx(); if (!c) return;
    const vol = getSoundVolume();
    const osc = c.createOscillator(); const gain = c.createGain();
    osc.connect(gain); gain.connect(c.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, c.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1800, c.currentTime + 0.5);
    gain.gain.setValueAtTime(0.15 * vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.55);
    osc.start(c.currentTime); osc.stop(c.currentTime + 0.6);
    [0.1, 0.2, 0.35].forEach((delay) => {
      const s = c.createOscillator(); const sg = c.createGain();
      s.connect(sg); sg.connect(c.destination);
      s.type = 'triangle';
      s.frequency.setValueAtTime(2000 + delay * 1000, c.currentTime + delay);
      sg.gain.setValueAtTime(0.06 * vol, c.currentTime + delay);
      sg.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + 0.12);
      s.start(c.currentTime + delay); s.stop(c.currentTime + delay + 0.15);
    });
  }, []);

  // Grand winner blast — powerful multi-chord hit
  const playWinnerBlast = useCallback(() => {
    if (!isSoundEnabled()) return;
    const c = ctx(); if (!c) return;
    const vol = getSoundVolume();
    const freqs = [261.63, 329.63, 392.0, 523.25, 659.25];
    freqs.forEach((freq, i) => {
      const osc = c.createOscillator(); const gain = c.createGain();
      osc.connect(gain); gain.connect(c.destination);
      osc.type = i < 3 ? 'sawtooth' : 'triangle';
      const t = c.currentTime + i * 0.03;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.18 * vol, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
      osc.start(t); osc.stop(t + 1.3);
    });
    const bufSize = c.sampleRate * 0.25;
    const buf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 2);
    const noise = c.createBufferSource(); noise.buffer = buf;
    const ng = c.createGain(); ng.gain.setValueAtTime(0.25 * vol, c.currentTime);
    ng.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.25);
    noise.connect(ng); ng.connect(c.destination); noise.start(c.currentTime);
  }, []);

  // Crowd cheer — synthesized crowd noise
  const playCrowdCheer = useCallback(() => {
    if (!isSoundEnabled()) return;
    const c = ctx(); if (!c) return;
    const vol = getSoundVolume();
    const duration = 2.5;
    const bufSize = Math.floor(c.sampleRate * duration);
    const buf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const t = i / c.sampleRate;
      const envelope = Math.min(t * 4, 1) * Math.max(0, 1 - (t - 1.5) / 1.0);
      data[i] = (Math.random() * 2 - 1) * envelope * 0.3;
    }
    const noise = c.createBufferSource(); noise.buffer = buf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 800; bp.Q.value = 0.5;
    const gain = c.createGain(); gain.gain.setValueAtTime(0.6 * vol, c.currentTime);
    noise.connect(bp); bp.connect(gain); gain.connect(c.destination);
    noise.start(c.currentTime);
  }, []);

  // Fireworks burst — sharp pops
  const playFireworks = useCallback(() => {
    if (!isSoundEnabled()) return;
    const c = ctx(); if (!c) return;
    const vol = getSoundVolume();
    [0, 0.3, 0.7, 1.1, 1.6].forEach((delay) => {
      const bufSize = Math.floor(c.sampleRate * 0.08);
      const buf = c.createBuffer(1, bufSize, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      const noise = c.createBufferSource(); noise.buffer = buf;
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.35 * vol, c.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + 0.08);
      noise.connect(gain); gain.connect(c.destination);
      noise.start(c.currentTime + delay);
    });
  }, []);

  // Victory music — short triumphant arpeggio
  const playVictoryMusic = useCallback(() => {
    if (!isSoundEnabled()) return;
    const c = ctx(); if (!c) return;
    const vol = getSoundVolume();
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    const timing = [0, 0.15, 0.3, 0.45, 0.65, 0.8, 1.0];
    notes.forEach((freq, i) => {
      const osc = c.createOscillator(); const gain = c.createGain();
      osc.connect(gain); gain.connect(c.destination);
      osc.type = 'triangle';
      const t = c.currentTime + (timing[i] ?? 0);
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.12 * vol, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.start(t); osc.stop(t + 0.3);
    });
  }, []);

  // Applause / clapping — rhythmic noise bursts
  const playApplause = useCallback(() => {
    if (!isSoundEnabled()) return;
    const c = ctx(); if (!c) return;
    const vol = getSoundVolume();
    for (let clap = 0; clap < 12; clap++) {
      const delay = clap * 0.18 + Math.random() * 0.04;
      const bufSize = Math.floor(c.sampleRate * 0.06);
      const buf = c.createBuffer(1, bufSize, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 1.5);
      const src = c.createBufferSource(); src.buffer = buf;
      const gain = c.createGain();
      gain.gain.setValueAtTime((0.28 + Math.random() * 0.1) * vol, c.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + 0.07);
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200;
      src.connect(hp); hp.connect(gain); gain.connect(c.destination);
      src.start(c.currentTime + delay);
    }
  }, []);

  // Whistle — sharp ascending tone
  const playWhistle = useCallback(() => {
    if (!isSoundEnabled()) return;
    const c = ctx(); if (!c) return;
    const vol = getSoundVolume();
    const osc = c.createOscillator(); const gain = c.createGain();
    osc.connect(gain); gain.connect(c.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1400, c.currentTime);
    osc.frequency.exponentialRampToValueAtTime(2800, c.currentTime + 0.25);
    osc.frequency.exponentialRampToValueAtTime(2200, c.currentTime + 0.55);
    gain.gain.setValueAtTime(0, c.currentTime);
    gain.gain.linearRampToValueAtTime(0.22 * vol, c.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.6);
    osc.start(c.currentTime); osc.stop(c.currentTime + 0.65);
    const osc2 = c.createOscillator(); const gain2 = c.createGain();
    osc2.connect(gain2); gain2.connect(c.destination);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1600, c.currentTime + 0.7);
    osc2.frequency.exponentialRampToValueAtTime(3200, c.currentTime + 0.95);
    gain2.gain.setValueAtTime(0, c.currentTime + 0.7);
    gain2.gain.linearRampToValueAtTime(0.18 * vol, c.currentTime + 0.75);
    gain2.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 1.1);
    osc2.start(c.currentTime + 0.7); osc2.stop(c.currentTime + 1.15);
  }, []);

  return { playTick, playSlowTick, playBlast, playTicketReveal, playWinnerBlast, playCrowdCheer, playFireworks, playVictoryMusic, playApplause, playWhistle };
}
