// Procedural Web Audio API Engine for Noir Heritage (Zero external .mp3 links)
// Default OFF until explicit user interaction; smooth 0.5s linearRampToValueAtTime fades.

const FADE_SECONDS = 0.5;

export function normalizeSoundType(raw) {
  if (raw === 'mountain' || raw === 'wind') return 'mountain';
  if (raw === 'heritage' || raw === 'temple') return 'heritage';
  if (raw === 'island' || raw === 'waves') return 'island';
  if (raw === 'river' || raw === 'forest') return 'river';
  return 'heritage';
}

function createNoiseBuffer(ctx, type = 'pink', durationSeconds = 5) {
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * durationSeconds;
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch += 1) {
    const out = buffer.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    let lastBrown = 0;

    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      if (type === 'brown') {
        lastBrown = (lastBrown + 0.02 * white) / 1.02;
        out[i] = lastBrown * 3.1;
      } else {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.075;
        b6 = white * 0.115926;
      }
    }
  }
  return buffer;
}

function buildRegionalLayer(ctx, destGain, regionType) {
  const cleanups = [];
  const timers = [];

  const reg = (node) => {
    cleanups.push(() => {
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
    });
    return node;
  };

  if (regionType === 'mountain') {
    // Tây Bắc / Đông Bắc: drifting mountain wind + gentle pentatonic Hmong bamboo flute (sáo Mèo)
    const windSrc = reg(ctx.createBufferSource());
    windSrc.buffer = createNoiseBuffer(ctx, 'pink', 5);
    windSrc.loop = true;

    const band = reg(ctx.createBiquadFilter());
    band.type = 'bandpass';
    band.frequency.value = 460;
    band.Q.value = 2.4;

    const lfo = reg(ctx.createOscillator());
    lfo.type = 'sine';
    lfo.frequency.value = 0.07;
    const lfoDepth = reg(ctx.createGain());
    lfoDepth.gain.value = 230;
    lfo.connect(lfoDepth).connect(band.frequency);

    const windGain = reg(ctx.createGain());
    windGain.gain.value = 0.45;

    windSrc.connect(band).connect(windGain).connect(destGain);
    windSrc.start();
    lfo.start();

    // Soft pentatonic bamboo flute phrase (D4, F4, G4, A4, C5)
    const scale = [293.66, 349.23, 392.0, 440.0, 523.25];
    const playFlutePhrase = () => {
      if (ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const notes = 2 + (Math.random() > 0.5 ? 1 : 0);
      for (let i = 0; i < notes; i += 1) {
        const start = now + i * 1.15;
        const dur = 1.45;
        const freq = scale[Math.floor(Math.random() * scale.length)];

        const osc = ctx.createOscillator();
        const vib = ctx.createOscillator();
        const vibGain = ctx.createGain();
        const env = ctx.createGain();
        const lp = ctx.createBiquadFilter();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq * 0.985, start);
        osc.frequency.exponentialRampToValueAtTime(freq, start + 0.22);

        vib.type = 'sine';
        vib.frequency.value = 4.6;
        vibGain.gain.value = 3.2;
        vib.connect(vibGain).connect(osc.frequency);

        lp.type = 'lowpass';
        lp.frequency.value = 1100;

        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(0.042, start + 0.35);
        env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

        osc.connect(lp).connect(env).connect(destGain);
        osc.start(start);
        vib.start(start);
        osc.stop(start + dur + 0.08);
        vib.stop(start + dur + 0.08);
      }
    };

    timers.push(setTimeout(playFlutePhrase, 700));
    const scheduleFlute = () => {
      const t = setTimeout(() => {
        playFlutePhrase();
        scheduleFlute();
      }, 6200 + Math.random() * 4200);
      timers.push(t);
    };
    scheduleFlute();
  } else if (regionType === 'island') {
    // Biển Đảo Hoàng Sa – Trường Sa: deep LFO ocean swell + gentle sea breeze foam
    const swellSrc = reg(ctx.createBufferSource());
    swellSrc.buffer = createNoiseBuffer(ctx, 'brown', 5);
    swellSrc.loop = true;

    const lp = reg(ctx.createBiquadFilter());
    lp.type = 'lowpass';
    lp.frequency.value = 320;
    lp.Q.value = 0.65;

    const swellGain = reg(ctx.createGain());
    swellGain.gain.value = 0.46;

    const waveLfo = reg(ctx.createOscillator());
    waveLfo.type = 'sine';
    waveLfo.frequency.value = 0.1;
    const waveDepth = reg(ctx.createGain());
    waveDepth.gain.value = 0.26;
    waveLfo.connect(waveDepth).connect(swellGain.gain);

    const filterLfo = reg(ctx.createOscillator());
    filterLfo.type = 'sine';
    filterLfo.frequency.value = 0.06;
    const filterDepth = reg(ctx.createGain());
    filterDepth.gain.value = 160;
    filterLfo.connect(filterDepth).connect(lp.frequency);

    const foamSrc = reg(ctx.createBufferSource());
    foamSrc.buffer = createNoiseBuffer(ctx, 'pink', 4);
    foamSrc.loop = true;
    const foamBand = reg(ctx.createBiquadFilter());
    foamBand.type = 'bandpass';
    foamBand.frequency.value = 1350;
    foamBand.Q.value = 0.85;
    const foamGain = reg(ctx.createGain());
    foamGain.gain.value = 0.08;

    swellSrc.connect(lp).connect(swellGain).connect(destGain);
    foamSrc.connect(foamBand).connect(foamGain).connect(destGain);

    swellSrc.start();
    foamSrc.start();
    waveLfo.start();
    filterLfo.start();
  } else if (regionType === 'river') {
    // Nam Bộ / Sông nước: gentle flowing water + warm resonant đàn bầu harmonic glides
    const waterSrc = reg(ctx.createBufferSource());
    waterSrc.buffer = createNoiseBuffer(ctx, 'pink', 5);
    waterSrc.loop = true;

    const waterBp = reg(ctx.createBiquadFilter());
    waterBp.type = 'bandpass';
    waterBp.frequency.value = 920;
    waterBp.Q.value = 0.9;

    const flowLfo = reg(ctx.createOscillator());
    flowLfo.type = 'sine';
    flowLfo.frequency.value = 0.16;
    const flowDepth = reg(ctx.createGain());
    flowDepth.gain.value = 260;
    flowLfo.connect(flowDepth).connect(waterBp.frequency);

    const waterGain = reg(ctx.createGain());
    waterGain.gain.value = 0.24;

    waterSrc.connect(waterBp).connect(waterGain).connect(destGain);
    waterSrc.start();
    flowLfo.start();

    // Soft resonant monochord (đàn bầu) harmonic swell
    const notes = [196.0, 220.0, 261.63, 293.66];
    const pluckDanBau = () => {
      if (ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const base = notes[Math.floor(Math.random() * notes.length)];

      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const env = ctx.createGain();
      const hEnv = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * 0.96, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.03, now + 0.55);
      osc.frequency.exponentialRampToValueAtTime(base, now + 1.6);

      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(base * 2, now);
      harmonic.frequency.exponentialRampToValueAtTime(base * 2.04, now + 0.6);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.065, now + 0.08);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);

      hEnv.gain.setValueAtTime(0.0001, now);
      hEnv.gain.linearRampToValueAtTime(0.025, now + 0.1);
      hEnv.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

      osc.connect(env).connect(destGain);
      harmonic.connect(hEnv).connect(destGain);
      osc.start(now);
      harmonic.start(now);
      osc.stop(now + 3.7);
      harmonic.stop(now + 2.5);
    };

    timers.push(setTimeout(pluckDanBau, 650));
    const scheduleDanBau = () => {
      const t = setTimeout(() => {
        pluckDanBau();
        scheduleDanBau();
      }, 5400 + Math.random() * 3800);
      timers.push(t);
    };
    scheduleDanBau();
  } else {
    // Miền Trung / Di sản ('heritage'): gentle rain on ancient roof tiles + resonant bronze temple bell
    const rainSrc = reg(ctx.createBufferSource());
    rainSrc.buffer = createNoiseBuffer(ctx, 'pink', 5);
    rainSrc.loop = true;

    const rainShelf = reg(ctx.createBiquadFilter());
    rainShelf.type = 'highshelf';
    rainShelf.frequency.value = 1800;
    rainShelf.gain.value = -5;

    const rainLp = reg(ctx.createBiquadFilter());
    rainLp.type = 'lowpass';
    rainLp.frequency.value = 2600;

    const rainGain = reg(ctx.createGain());
    rainGain.gain.value = 0.2;

    rainSrc.connect(rainShelf).connect(rainLp).connect(rainGain).connect(destGain);
    rainSrc.start();

    const bells = [196.0, 220.0, 261.63, 293.66];
    let bellIdx = 0;

    const strikeBell = () => {
      if (ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const root = bells[bellIdx % bells.length];
      bellIdx += 1;

      [
        { ratio: 1.0, amp: 0.14, decay: 7.4 },
        { ratio: 2.02, amp: 0.055, decay: 4.8 },
        { ratio: 2.76, amp: 0.025, decay: 3.0 },
      ].forEach((p) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(root * p.ratio, now);
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(p.amp, now + 0.04);
        env.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
        osc.connect(env).connect(destGain);
        osc.start(now);
        osc.stop(now + p.decay + 0.1);
      });
    };

    timers.push(setTimeout(strikeBell, 450));
    const scheduleBell = () => {
      const t = setTimeout(() => {
        strikeBell();
        scheduleBell();
      }, 5800 + Math.random() * 3400);
      timers.push(t);
    };
    scheduleBell();
  }

  return () => {
    timers.forEach((t) => clearTimeout(t));
    cleanups.forEach((fn) => fn());
  };
}

class NoirAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.analyser = null;
    this.activeLayerGain = null;
    this.activeLayerStop = null;
    this.currentType = null;
    this.volume = 0.52;
    this.enabled = false;
  }

  async ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.78;

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    return this.ctx;
  }

  async playRegional(rawType) {
    const type = normalizeSoundType(rawType);
    const ctx = await this.ensureContext();
    if (!ctx) return;

    this.enabled = true;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
    this.masterGain.gain.linearRampToValueAtTime(this.volume, now + FADE_SECONDS);

    if (this.currentType === type && this.activeLayerStop) {
      return;
    }

    // Crossfade out old layer cleanly
    this.fadeOutActiveLayer();

    const layerGain = ctx.createGain();
    layerGain.gain.setValueAtTime(0.0001, now);
    layerGain.gain.linearRampToValueAtTime(1.0, now + FADE_SECONDS);
    layerGain.connect(this.masterGain);

    this.activeLayerGain = layerGain;
    this.activeLayerStop = buildRegionalLayer(ctx, layerGain, type);
    this.currentType = type;
  }

  fadeOutActiveLayer() {
    const oldGain = this.activeLayerGain;
    const oldStop = this.activeLayerStop;
    this.activeLayerGain = null;
    this.activeLayerStop = null;
    this.currentType = null;

    if (!oldStop) return;
    if (this.ctx && oldGain && this.ctx.state === 'running') {
      const now = this.ctx.currentTime;
      oldGain.gain.cancelScheduledValues(now);
      oldGain.gain.setValueAtTime(Math.max(oldGain.gain.value, 0.0001), now);
      oldGain.gain.linearRampToValueAtTime(0.0001, now + FADE_SECONDS);
      setTimeout(() => {
        oldStop();
        try {
          oldGain.disconnect();
        } catch {
          // already disconnected
        }
      }, FADE_SECONDS * 1000 + 80);
    } else {
      oldStop();
    }
  }

  stopAll() {
    this.enabled = false;
    this.fadeOutActiveLayer();
    if (this.ctx && this.masterGain && this.ctx.state === 'running') {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + FADE_SECONDS);
    }
  }

  setVolume(val) {
    this.volume = Math.min(1, Math.max(0.05, Number(val) || 0.5));
    if (this.enabled && this.ctx && this.masterGain && this.ctx.state === 'running') {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  // Ultra-subtle tactile micro-SFX — ONLY fires when soundscape system is enabled
  playMicroSfx(sfxType) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (sfxType === 'ceramic') {
      // Muted ceramic tap when selecting a province on the 64-Region Map
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.085);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.07 * this.volume, now + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(env).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (sfxType === 'paper') {
      // Whisper-soft dó-paper turn when opening FullscreenMenu or switching chapters
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, 'pink', 1);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600, now);
      bp.frequency.exponentialRampToValueAtTime(950, now + 0.14);
      bp.Q.value = 1.6;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.06 * this.volume, now + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      src.connect(bp).connect(env).connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.18);
    } else if (sfxType === 'khanh') {
      // Delicate antique stone chime (chuông khánh) when stamping & downloading the Postcard
      [880, 1318.5, 1760].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        const amp = (0.05 / (i + 1)) * this.volume;
        const decay = 1.4 - i * 0.35;
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(amp, now + 0.015);
        env.gain.exponentialRampToValueAtTime(0.0001, now + decay);
        osc.connect(env).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + decay + 0.05);
      });
    }
  }

  getAnalyser() {
    return this.analyser;
  }
}

export const noirAudio = new NoirAudioEngine();
