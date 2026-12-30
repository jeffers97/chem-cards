import { create } from "zustand";

/** Every sound is made by the browser as it plays, so there are no audio files. */
function playBubbleSound(ctx: AudioContext) {
  const now = ctx.currentTime;
  const bubbleCount = 3 + Math.floor(Math.random() * 3);

  for (let i = 0; i < bubbleCount; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    const startTime = now + i * 0.08;
    const freq = 800 + Math.random() * 600;
    
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, startTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, startTime + 0.05);
    
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(0.08, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.1);
    
    osc.start(startTime);
    osc.stop(startTime + 0.1);
  }
}

function playFizzSound(ctx: AudioContext) {
  const now = ctx.currentTime;
  const bufferSize = ctx.sampleRate * 0.3;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
  }

  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  source.buffer = buffer;
  filter.type = "highpass";
  filter.frequency.value = 3000;

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  gain.gain.setValueAtTime(0.15, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

  source.start(now);
}

function playPourSound(ctx: AudioContext) {
  const now = ctx.currentTime;
  const duration = 0.4;

  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(150, now);
  osc.frequency.linearRampToValueAtTime(80, now + duration);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(600, now);
  filter.Q.value = 2;

  gain.gain.setValueAtTime(0.1, now);
  gain.gain.linearRampToValueAtTime(0.15, now + 0.1);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.start(now);
  osc.stop(now + duration);
}

function playReactionSound(ctx: AudioContext) {

  playFizzSound(ctx);

  setTimeout(() => {
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    
    osc.type = "sine";
    osc.frequency.setValueAtTime(523, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(784, ctx.currentTime + 0.15);
    
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(659, ctx.currentTime);
    osc2.frequency.exponentialRampToValueAtTime(988, ctx.currentTime + 0.15);
    
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    
    osc.start(ctx.currentTime);
    osc2.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.25);
    osc2.stop(ctx.currentTime + 0.25);
  }, 100);
}

function playFailSound(ctx: AudioContext) {
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(200, now);
  osc.frequency.exponentialRampToValueAtTime(80, now + 0.3);

  gain.gain.setValueAtTime(0.1, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

  osc.start(now);
  osc.stop(now + 0.3);
}

function playPurchaseSound(ctx: AudioContext) {
  const now = ctx.currentTime;

  playBubbleSound(ctx);

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.type = "sine";
  osc.frequency.setValueAtTime(440, now);
  osc.frequency.setValueAtTime(554, now + 0.1);
  osc.frequency.setValueAtTime(659, now + 0.2);

  gain.gain.setValueAtTime(0.1, now);
  gain.gain.setValueAtTime(0.1, now + 0.25);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

  osc.start(now);
  osc.stop(now + 0.4);
}

function playSelectSound(ctx: AudioContext) {
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.type = "sine";
  osc.frequency.setValueAtTime(600, now);
  osc.frequency.exponentialRampToValueAtTime(900, now + 0.05);

  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

  osc.start(now);
  osc.stop(now + 0.08);
}

const SOUNDS = { bubble: playBubbleSound, pour: playPourSound, reaction: playReactionSound, fail: playFailSound, purchase: playPurchaseSound, select: playSelectSound };

let ctx: AudioContext | null = null;

export const useSound = create<{ on: boolean; toggle: () => void }>((set, get) => ({
  on: false,
  toggle: () => set({ on: !get().on }),
}));

export function sound(name: keyof typeof SOUNDS) {
  if (!useSound.getState().on) return;
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    SOUNDS[name](ctx);
  } catch {
    // No audio available: play on silently.
  }
}
