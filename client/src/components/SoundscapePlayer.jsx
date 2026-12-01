import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { SOUNDSCAPE_LABELS } from '../data/fallbackDestinations';
import { useReducedMotionPreference } from '../hooks/useReducedMotionPreference';
import { readableTextOn } from '../lib/color';

const FADE_SECONDS = 0.4;

function createNoiseBuffer(ctx, type = 'pink', durationSeconds = 4) {
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * durationSeconds;
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch += 1) {
    const output = buffer.getChannelData(ch);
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
        output[i] = lastBrown * 3.2;
      } else {
        // Paul Kellet refined pink noise filter
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
    }
  }
  return buffer;
}

function startProceduralSoundscape(ctx, masterGain, type) {
  const cleanups = [];
  const timers = [];

  const registerNode = (node) => {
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

  if (type === 'waves') {
    const brownSrc = registerNode(ctx.createBufferSource());
    brownSrc.buffer = createNoiseBuffer(ctx, 'brown', 5);
    brownSrc.loop = true;

    const lowpass = registerNode(ctx.createBiquadFilter());
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 340;
    lowpass.Q.value = 0.7;

    const swellGain = registerNode(ctx.createGain());
    swellGain.gain.value = 0.48;

    const swellLfo = registerNode(ctx.createOscillator());
    swellLfo.type = 'sine';
    swellLfo.frequency.value = 0.11;

    const swellDepth = registerNode(ctx.createGain());
    swellDepth.gain.value = 0.28;

    const filterLfo = registerNode(ctx.createOscillator());
    filterLfo.type = 'sine';
    filterLfo.frequency.value = 0.07;

    const filterDepth = registerNode(ctx.createGain());
    filterDepth.gain.value = 180;

    swellLfo.connect(swellDepth).connect(swellGain.gain);
    filterLfo.connect(filterDepth).connect(lowpass.frequency);

    // Subtle shoreline foam layer
    const foamSrc = registerNode(ctx.createBufferSource());
    foamSrc.buffer = createNoiseBuffer(ctx, 'pink', 4);
    foamSrc.loop = true;

    const foamBand = registerNode(ctx.createBiquadFilter());
    foamBand.type = 'bandpass';
    foamBand.frequency.value = 1400;
    foamBand.Q.value = 0.9;

    const foamGain = registerNode(ctx.createGain());
    foamGain.gain.value = 0.09;

    brownSrc.connect(lowpass).connect(swellGain).connect(masterGain);
    foamSrc.connect(foamBand).connect(foamGain).connect(masterGain);

    brownSrc.start();
    foamSrc.start();
    swellLfo.start();
    filterLfo.start();
  } else if (type === 'wind') {
    const pinkSrc = registerNode(ctx.createBufferSource());
    pinkSrc.buffer = createNoiseBuffer(ctx, 'pink', 5);
    pinkSrc.loop = true;

    const band1 = registerNode(ctx.createBiquadFilter());
    band1.type = 'bandpass';
    band1.frequency.value = 420;
    band1.Q.value = 2.6;

    const band2 = registerNode(ctx.createBiquadFilter());
    band2.type = 'bandpass';
    band2.frequency.value = 920;
    band2.Q.value = 3.2;

    const lfo1 = registerNode(ctx.createOscillator());
    lfo1.type = 'sine';
    lfo1.frequency.value = 0.08;
    const lfo1Gain = registerNode(ctx.createGain());
    lfo1Gain.gain.value = 210;
    lfo1.connect(lfo1Gain).connect(band1.frequency);

    const lfo2 = registerNode(ctx.createOscillator());
    lfo2.type = 'sine';
    lfo2.frequency.value = 0.05;
    const lfo2Gain = registerNode(ctx.createGain());
    lfo2Gain.gain.value = 340;
    lfo2.connect(lfo2Gain).connect(band2.frequency);

    const mix1 = registerNode(ctx.createGain());
    mix1.gain.value = 0.55;
    const mix2 = registerNode(ctx.createGain());
    mix2.gain.value = 0.25;

    // Very soft valley air drone
    const drone = registerNode(ctx.createOscillator());
    drone.type = 'sine';
    drone.frequency.value = 146.83; // D3
    const droneGain = registerNode(ctx.createGain());
    droneGain.gain.value = 0.028;

    pinkSrc.connect(band1).connect(mix1).connect(masterGain);
    pinkSrc.connect(band2).connect(mix2).connect(masterGain);
    drone.connect(droneGain).connect(masterGain);

    pinkSrc.start();
    lfo1.start();
    lfo2.start();
    drone.start();
  } else if (type === 'temple') {
    // Soft quiet courtyard air bed
    const airSrc = registerNode(ctx.createBufferSource());
    airSrc.buffer = createNoiseBuffer(ctx, 'pink', 4);
    airSrc.loop = true;

    const airFilter = registerNode(ctx.createBiquadFilter());
    airFilter.type = 'lowpass';
    airFilter.frequency.value = 520;

    const airGain = registerNode(ctx.createGain());
    airGain.gain.value = 0.14;

    airSrc.connect(airFilter).connect(airGain).connect(masterGain);
    airSrc.start();

    // Resonant bronze temple bell / singing bowl synthesizer
    const fundamentals = [196.0, 220.0, 261.63, 293.66]; // Pentatonic calm tones
    let strikeCount = 0;

    const strikeBell = () => {
      if (ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const baseFreq = fundamentals[strikeCount % fundamentals.length];
      strikeCount += 1;

      const partials = [
        { ratio: 1.0, amp: 0.16, decay: 7.2 },
        { ratio: 2.02, amp: 0.065, decay: 4.8 },
        { ratio: 2.76, amp: 0.032, decay: 3.1 },
        { ratio: 4.07, amp: 0.015, decay: 1.9 },
      ];

      partials.forEach((p) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq * p.ratio, now);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(p.amp, now + 0.04);
        env.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

        osc.connect(env).connect(masterGain);
        osc.start(now);
        osc.stop(now + p.decay + 0.1);
      });
    };

    const firstTimer = setTimeout(strikeBell, 350);
    timers.push(firstTimer);

    const scheduleNext = () => {
      const delay = 5200 + Math.random() * 3400;
      const t = setTimeout(() => {
        strikeBell();
        scheduleNext();
      }, delay);
      timers.push(t);
    };
    scheduleNext();
  } else {
    // 'forest' — rustling ancient canopy + gentle distant birdsong
    const canopySrc = registerNode(ctx.createBufferSource());
    canopySrc.buffer = createNoiseBuffer(ctx, 'pink', 5);
    canopySrc.loop = true;

    const canopyBand = registerNode(ctx.createBiquadFilter());
    canopyBand.type = 'bandpass';
    canopyBand.frequency.value = 1150;
    canopyBand.Q.value = 0.8;

    const canopyGain = registerNode(ctx.createGain());
    canopyGain.gain.value = 0.22;

    const breezeLfo = registerNode(ctx.createOscillator());
    breezeLfo.type = 'sine';
    breezeLfo.frequency.value = 0.13;
    const breezeDepth = registerNode(ctx.createGain());
    breezeDepth.gain.value = 0.09;
    breezeLfo.connect(breezeDepth).connect(canopyGain.gain);

    canopySrc.connect(canopyBand).connect(canopyGain).connect(masterGain);
    canopySrc.start();
    breezeLfo.start();

    // Subtle distant birdsong chirps
    const triggerBird = () => {
      if (ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const notes = Math.random() > 0.4 ? 2 : 3;
      const startFreq = 2400 + Math.random() * 900;

      for (let i = 0; i < notes; i += 1) {
        const offset = i * 0.17;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(startFreq + i * 240, now + offset);
        osc.frequency.exponentialRampToValueAtTime(startFreq + 580 - i * 110, now + offset + 0.09);

        env.gain.setValueAtTime(0.0001, now + offset);
        env.gain.linearRampToValueAtTime(0.026, now + offset + 0.025);
        env.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.14);

        osc.connect(env).connect(masterGain);
        osc.start(now + offset);
        osc.stop(now + offset + 0.16);
      }
    };

    const scheduleBird = () => {
      const delay = 2600 + Math.random() * 4200;
      const t = setTimeout(() => {
        triggerBird();
        scheduleBird();
      }, delay);
      timers.push(t);
    };
    timers.push(setTimeout(triggerBird, 900));
    scheduleBird();
  }

  return () => {
    timers.forEach((t) => clearTimeout(t));
    cleanups.forEach((fn) => fn());
  };
}

export default function SoundscapePlayer({ type = 'forest', accentColor = '#2D6A4F' }) {
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.55);
  const reducedMotion = useReducedMotionPreference();

  const ctxRef = useRef(null);
  const masterGainRef = useRef(null);
  const stopSynthRef = useRef(null);

  const meta = SOUNDSCAPE_LABELS[type] || SOUNDSCAPE_LABELS.forest;

  // Fade out over 0.4s on a captured context so a quick re-toggle can never close the new one
  const stopAudio = () => {
    const ctx = ctxRef.current;
    const gain = masterGainRef.current;
    const stopSynth = stopSynthRef.current;
    ctxRef.current = null;
    masterGainRef.current = null;
    stopSynthRef.current = null;
    setPlaying(false);
    if (!ctx) return;

    const finish = () => {
      stopSynth?.();
      ctx.close().catch(() => {});
    };

    if (gain && ctx.state === 'running') {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
      gain.gain.linearRampToValueAtTime(0.0001, now + FADE_SECONDS);
      setTimeout(finish, FADE_SECONDS * 1000 + 60);
    } else {
      finish();
    }
  };

  const toggleAudio = async () => {
    if (playing) {
      stopAudio();
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(volume, ctx.currentTime + FADE_SECONDS);
    masterGain.connect(ctx.destination);

    ctxRef.current = ctx;
    masterGainRef.current = masterGain;
    stopSynthRef.current = startProceduralSoundscape(ctx, masterGain, type);
    setPlaying(true);
  };

  useEffect(() => {
    if (masterGainRef.current && ctxRef.current && playing) {
      masterGainRef.current.gain.setTargetAtTime(volume, ctxRef.current.currentTime, 0.08);
    }
  }, [volume, playing]);

  // Stop & clean up when navigating away or changing destination soundscape
  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [type]);

  return (
    <div className="fixed right-3 bottom-3 z-40 max-w-[calc(100vw-1.5rem)] sm:right-6 sm:bottom-6">
      <div className="flex items-center gap-3 border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/95 px-3 py-2 backdrop-blur-md">
        <button
          type="button"
          onClick={toggleAudio}
          aria-label={playing ? 'Tắt âm thanh môi trường' : 'Bật âm thanh môi trường'}
          aria-pressed={playing}
          className="flex h-11 w-11 shrink-0 items-center justify-center border border-[var(--border-hairline)] transition-colors hover:border-[var(--accent)]"
          style={
            playing
              ? { backgroundColor: accentColor, borderColor: accentColor, color: readableTextOn(accentColor) }
              : undefined
          }
        >
          {playing ? (
            <Volume2 className="h-4 w-4" strokeWidth={1.5} />
          ) : (
            <VolumeX className="h-4 w-4" strokeWidth={1.5} />
          )}
        </button>

        <div className="pr-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--text-primary)]">{meta.label}</span>
            {/* Subtle waveform equalizer bars */}
            <div aria-hidden="true" className="flex h-3 items-end gap-[2px]">
              {[0.45, 0.9, 0.65, 0.8].map((h, idx) => (
                <span
                  key={idx}
                  className="w-[2px] transition-all duration-300"
                  style={{
                    backgroundColor: playing ? accentColor : 'var(--border-strong)',
                    height: playing ? `${Math.round(h * 12)}px` : '3px',
                    animation:
                      playing && !reducedMotion
                        ? `soundBar ${0.7 + idx * 0.18}s ease-in-out infinite alternate`
                        : 'none',
                  }}
                />
              ))}
            </div>
          </div>

          <div className="mt-1 flex items-center gap-2">
            <span className="text-[11px] text-[var(--text-muted)]">
              {playing ? 'Đang phát Web Audio' : 'Âm thanh môi trường'}
            </span>
            {playing && (
              <input
                type="range"
                min="0.1"
                max="1"
                step="0.05"
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Âm lượng không gian"
                className="h-1 w-16 accent-[var(--accent)]"
              />
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes soundBar {
          0% { transform: scaleY(0.35); }
          100% { transform: scaleY(1); }
        }
      `}</style>
    </div>
  );
}
