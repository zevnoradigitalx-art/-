import { SoundEventKey, SoundPreset, SoundSettings } from './types';

let audioCtx: AudioContext | null = null;
let activeNodes: Array<{ stop: () => void }> = [];
let lastPlayedAt: Partial<Record<SoundEventKey, number>> = {};

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function stopCurrentPlayback() {
  for (const node of activeNodes) {
    try {
      node.stop();
    } catch {
      // ignore already stopped nodes
    }
  }
  activeNodes = [];
}

interface ToneNote {
  freq: number;
  startOffset: number;
  duration: number;
  type: OscillatorType;
  gainScale?: number;
}

const PRESET_PATTERNS: Record<SoundPreset, Record<'default' | 'soft' | 'celebrate', ToneNote[]>> = {
  soft_chime: {
    default: [
      { freq: 523.25, startOffset: 0, duration: 0.24, type: 'sine', gainScale: 0.7 },
      { freq: 659.25, startOffset: 0.14, duration: 0.34, type: 'sine', gainScale: 0.85 },
    ],
    soft: [
      { freq: 440, startOffset: 0, duration: 0.22, type: 'sine', gainScale: 0.55 },
    ],
    celebrate: [
      { freq: 523.25, startOffset: 0, duration: 0.2, type: 'sine', gainScale: 0.7 },
      { freq: 659.25, startOffset: 0.12, duration: 0.2, type: 'sine', gainScale: 0.75 },
      { freq: 783.99, startOffset: 0.24, duration: 0.4, type: 'sine', gainScale: 0.85 },
    ],
  },
  crystal_bell: {
    default: [
      { freq: 880, startOffset: 0, duration: 0.36, type: 'triangle', gainScale: 0.6 },
      { freq: 1174.66, startOffset: 0.16, duration: 0.45, type: 'sine', gainScale: 0.55 },
    ],
    soft: [
      { freq: 783.99, startOffset: 0, duration: 0.25, type: 'triangle', gainScale: 0.45 },
    ],
    celebrate: [
      { freq: 783.99, startOffset: 0, duration: 0.25, type: 'triangle', gainScale: 0.6 },
      { freq: 987.77, startOffset: 0.14, duration: 0.25, type: 'triangle', gainScale: 0.6 },
      { freq: 1174.66, startOffset: 0.28, duration: 0.45, type: 'sine', gainScale: 0.65 },
    ],
  },
  warm_marimba: {
    default: [
      { freq: 392.0, startOffset: 0, duration: 0.2, type: 'triangle', gainScale: 0.75 },
      { freq: 523.25, startOffset: 0.12, duration: 0.28, type: 'triangle', gainScale: 0.75 },
    ],
    soft: [
      { freq: 349.23, startOffset: 0, duration: 0.18, type: 'triangle', gainScale: 0.55 },
    ],
    celebrate: [
      { freq: 392.0, startOffset: 0, duration: 0.18, type: 'triangle', gainScale: 0.7 },
      { freq: 493.88, startOffset: 0.11, duration: 0.18, type: 'triangle', gainScale: 0.7 },
      { freq: 587.33, startOffset: 0.22, duration: 0.34, type: 'triangle', gainScale: 0.8 },
    ],
  },
  zen_bowl: {
    default: [
      { freq: 293.66, startOffset: 0, duration: 0.65, type: 'sine', gainScale: 0.8 },
      { freq: 440.0, startOffset: 0.04, duration: 0.55, type: 'sine', gainScale: 0.35 },
    ],
    soft: [
      { freq: 261.63, startOffset: 0, duration: 0.45, type: 'sine', gainScale: 0.6 },
    ],
    celebrate: [
      { freq: 293.66, startOffset: 0, duration: 0.5, type: 'sine', gainScale: 0.75 },
      { freq: 440.0, startOffset: 0.2, duration: 0.6, type: 'sine', gainScale: 0.65 },
    ],
  },
  gentle_pulse: {
    default: [
      { freq: 440, startOffset: 0, duration: 0.15, type: 'sine', gainScale: 0.55 },
      { freq: 440, startOffset: 0.2, duration: 0.18, type: 'sine', gainScale: 0.5 },
    ],
    soft: [
      { freq: 392, startOffset: 0, duration: 0.14, type: 'sine', gainScale: 0.45 },
    ],
    celebrate: [
      { freq: 440, startOffset: 0, duration: 0.15, type: 'sine', gainScale: 0.6 },
      { freq: 554.37, startOffset: 0.16, duration: 0.15, type: 'sine', gainScale: 0.65 },
      { freq: 659.25, startOffset: 0.32, duration: 0.28, type: 'sine', gainScale: 0.7 },
    ],
  },
};

function getPatternVariant(event: SoundEventKey): 'default' | 'soft' | 'celebrate' {
  if (event === 'pause' || event === 'stop') return 'soft';
  if (event === 'dailyGoalComplete' || event === 'focusComplete') return 'celebrate';
  return 'default';
}

export function playTonePreset(preset: SoundPreset, volume: number, variant: 'default' | 'soft' | 'celebrate' = 'default'): void {
  const ctx = getAudioContext();
  if (!ctx || volume <= 0) return;

  stopCurrentPlayback();

  const clampedVol = Math.max(0.02, Math.min(1, volume)) * 0.28;
  const notes = PRESET_PATTERNS[preset]?.[variant] ?? PRESET_PATTERNS.soft_chime.default;
  const now = ctx.currentTime;

  for (const note of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = note.type;
    osc.frequency.setValueAtTime(note.freq, now + note.startOffset);

    const peak = clampedVol * (note.gainScale ?? 1);
    const start = now + note.startOffset;
    const end = start + note.duration;

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(end + 0.02);

    activeNodes.push(osc);
  }
}

export function playSoundEvent(event: SoundEventKey, settings: SoundSettings): void {
  if (!settings.masterEnabled) return;
  const cfg = settings.events[event];
  if (!cfg?.enabled) return;

  const now = Date.now();
  const prev = lastPlayedAt[event] ?? 0;
  // Prevent duplicate triggers within 650ms
  if (now - prev < 650) return;
  lastPlayedAt[event] = now;

  playTonePreset(cfg.preset, settings.volume, getPatternVariant(event));
}

export function previewSoundEvent(preset: SoundPreset, volume: number, event: SoundEventKey): void {
  playTonePreset(preset, volume, getPatternVariant(event));
}
