// Procedural Tactile Web Audio Synthesizer for Trạm Du Hành (Zero MP3 files, instant playback)
// - Strictly respects the global sound enabled/muted state & volume.
// - Lazily initializes/resumes AudioContext ONLY after an explicit user gesture (never blocked by browser policy).
// - Tracks and disconnects every active AudioNode on completion or stopAllTactileAudio() to avoid memory leaks.

let audioCtx = null;
let userHasInteracted = false;
let globalSoundEnabled = false;
let globalVolume = 0.52;
let cachedPinkWhiteBuffer = null;
let cachedShortWhiteBuffer = null;
let lastCompassTickMs = 0;

const COMPASS_TICK_THROTTLE_MS = 80;
const activeCleanups = new Set();

function attachGestureListeners() {
  if (typeof window === 'undefined') return;
  const markInteracted = () => {
    userHasInteracted = true;
    if (audioCtx && audioCtx.state === 'suspended' && globalSoundEnabled) {
      audioCtx.resume().catch(() => {});
    }
  };
  window.addEventListener('pointerdown', markInteracted, { once: true, passive: true });
  window.addEventListener('keydown', markInteracted, { once: true, passive: true });
}

attachGestureListeners();

export function setTactileAudioEnabled(enabled) {
  globalSoundEnabled = Boolean(enabled);
  if (!globalSoundEnabled) {
    stopAllTactileAudio();
  }
}

export function setTactileAudioVolume(volume) {
  const num = Number(volume);
  if (Number.isFinite(num)) {
    globalVolume = Math.min(1, Math.max(0.05, num));
  }
}

export function unlockTactileAudio() {
  userHasInteracted = true;
  if (!globalSoundEnabled) return null;
  return getRunningContext();
}

function getRunningContext() {
  if (typeof window === 'undefined' || !userHasInteracted || !globalSoundEnabled) return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;

  if (!audioCtx) {
    try {
      audioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }

  return audioCtx;
}

function getBlendedCloudNoiseBuffer(ctx) {
  if (cachedPinkWhiteBuffer && cachedPinkWhiteBuffer.sampleRate === ctx.sampleRate) {
    return cachedPinkWhiteBuffer;
  }
  const duration = 0.75;
  const length = Math.ceil(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch += 1) {
    const out = buffer.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.085;
      b6 = white * 0.115926;
      // Blend 72% warm pink noise + 28% airy white noise
      out[i] = pink * 0.72 + white * 0.28 * 0.35;
    }
  }

  cachedPinkWhiteBuffer = buffer;
  return buffer;
}

function getShortWhiteBuffer(ctx) {
  if (cachedShortWhiteBuffer && cachedShortWhiteBuffer.sampleRate === ctx.sampleRate) {
    return cachedShortWhiteBuffer;
  }
  const length = Math.ceil(ctx.sampleRate * 0.04);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const out = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    out[i] = Math.random() * 2 - 1;
  }
  cachedShortWhiteBuffer = buffer;
  return buffer;
}

function trackNodes(nodes, primarySource) {
  const cleanup = () => {
    activeCleanups.delete(cleanup);
    for (const node of nodes) {
      try {
        node.stop?.();
      } catch {
        // already stopped
      }
      try {
        node.disconnect?.();
      } catch {
        // already disconnected
      }
    }
  };
  activeCleanups.add(cleanup);
  if (primarySource) {
    primarySource.onended = cleanup;
  }
  return cleanup;
}

/**
 * 1. playCloudWhoosh(): 0.65s deep cinematic wind-through-clouds sweep
 *    Pink/white blended noise -> Bandpass BiquadFilter sweeping 180Hz -> 950Hz -> 140Hz with smooth envelope.
 */
export function playCloudWhoosh() {
  const ctx = getRunningContext();
  if (!ctx || ctx.state !== 'running') return;

  const now = ctx.currentTime;
  const dur = 0.65;

  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = getBlendedCloudNoiseBuffer(ctx);

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.Q.setValueAtTime(2.4, now);
  bandpass.frequency.setValueAtTime(180, now);
  bandpass.frequency.exponentialRampToValueAtTime(950, now + 0.3);
  bandpass.frequency.exponentialRampToValueAtTime(140, now + dur);

  const airGain = ctx.createGain();
  airGain.gain.setValueAtTime(0.0001, now);
  airGain.gain.linearRampToValueAtTime(0.32 * globalVolume, now + 0.19);
  airGain.gain.linearRampToValueAtTime(0.24 * globalVolume, now + 0.42);
  airGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  // Subtle low-end atmospheric pressure body
  const subLp = ctx.createBiquadFilter();
  subLp.type = 'lowpass';
  subLp.frequency.setValueAtTime(240, now);
  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.0001, now);
  subGain.gain.linearRampToValueAtTime(0.16 * globalVolume, now + 0.24);
  subGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  noiseSrc.connect(bandpass).connect(airGain).connect(ctx.destination);
  noiseSrc.connect(subLp).connect(subGain).connect(ctx.destination);

  trackNodes([noiseSrc, bandpass, airGain, subLp, subGain], noiseSrc);
  noiseSrc.start(now);
  noiseSrc.stop(now + dur + 0.02);
}

/**
 * 2. playShutterClick(): Warm, crisp 18ms Leica mechanical shutter click
 *    Short 18ms filtered noise impulse (highpass + lowpass) paired with brass-body damped snap.
 */
export function playShutterClick() {
  const ctx = getRunningContext();
  if (!ctx || ctx.state !== 'running') return;

  const now = ctx.currentTime;
  const dur = 0.018;

  // Primary shutter curtain release
  const src = ctx.createBufferSource();
  src.buffer = getShortWhiteBuffer(ctx);

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(920, now);

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(4200, now);
  lp.Q.setValueAtTime(1.3, now);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(0.26 * globalVolume, now + 0.0015);
  env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  // Warm mechanical brass-body resonance
  const bodyOsc = ctx.createOscillator();
  bodyOsc.type = 'triangle';
  bodyOsc.frequency.setValueAtTime(270, now);
  bodyOsc.frequency.exponentialRampToValueAtTime(95, now + dur);

  const bodyEnv = ctx.createGain();
  bodyEnv.gain.setValueAtTime(0.0001, now);
  bodyEnv.gain.linearRampToValueAtTime(0.14 * globalVolume, now + 0.0012);
  bodyEnv.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  src.connect(hp).connect(lp).connect(env).connect(ctx.destination);
  bodyOsc.connect(bodyEnv).connect(ctx.destination);

  trackNodes([src, hp, lp, env, bodyOsc, bodyEnv], src);
  src.start(now);
  bodyOsc.start(now);
  src.stop(now + dur + 0.005);
  bodyOsc.stop(now + dur + 0.005);
}

/**
 * 3. playCompassTick(): Whisper-light 4ms antique-brass metallic tick on 3D Globe pin hover
 *    Throttled at 80ms to remain crisp and artifact-free during rapid cursor sweeps.
 */
export function playCompassTick() {
  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (nowMs - lastCompassTickMs < COMPASS_TICK_THROTTLE_MS) return;

  const ctx = getRunningContext();
  if (!ctx || ctx.state !== 'running') return;

  lastCompassTickMs = nowMs;
  const now = ctx.currentTime;
  const impulseDur = 0.004;
  const tailDur = 0.016;

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(3450, now);
  osc.frequency.exponentialRampToValueAtTime(2480, now + tailDur);

  const overtone = ctx.createOscillator();
  overtone.type = 'triangle';
  overtone.frequency.setValueAtTime(5180, now);

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(2100, now);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(0.055 * globalVolume, now + 0.0008);
  env.gain.exponentialRampToValueAtTime(0.008 * globalVolume, now + impulseDur);
  env.gain.exponentialRampToValueAtTime(0.0001, now + tailDur);

  osc.connect(hp);
  overtone.connect(hp);
  hp.connect(env).connect(ctx.destination);

  trackNodes([osc, overtone, hp, env], osc);
  osc.start(now);
  overtone.start(now);
  osc.stop(now + tailDur + 0.004);
  overtone.stop(now + tailDur + 0.004);
}

/**
 * Stops and disconnects every active tactile audio node cleanly (e.g. on Autopilot exit or unmount).
 */
export function stopAllTactileAudio() {
  const snapshot = [...activeCleanups];
  snapshot.forEach((cleanup) => cleanup());
  activeCleanups.clear();
}
