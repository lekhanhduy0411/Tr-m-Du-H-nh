import { useEffect, useRef } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSound } from '../context/SoundContext';
import { useReducedMotionPreference } from '../hooks/useReducedMotionPreference';
import { normalizeSoundType } from '../utils/noirAudio';

// Noir Heritage Procedural Web Audio player connected to shared SoundContext (single AudioContext).
// Automatically fades out on route unmount when `autoCleanup` is true.
export default function SoundscapePlayer({
  type = 'heritage',
  autoCleanup = false,
  className = '',
}) {
  const { t } = useLanguage();
  const {
    enabled,
    activeType,
    volume,
    setVolume,
    playRegionalSoundscape,
    stopSoundscape,
    getAnalyser,
  } = useSound();
  const reducedMotion = useReducedMotionPreference();
  const barRefs = useRef([]);

  const normalized = normalizeSoundType(type);
  const isPlayingThis = enabled && activeType === normalized;
  const soundLabel = t.soundscapes[normalized] || t.soundscapes.heritage;

  const handleToggle = async () => {
    if (isPlayingThis) {
      stopSoundscape();
    } else {
      await playRegionalSoundscape(normalized);
    }
  };

  // Switch region texture seamlessly if sound is already enabled and user inspects a new site
  useEffect(() => {
    if (enabled && activeType !== normalized) {
      playRegionalSoundscape(normalized);
    }
  }, [normalized, enabled, activeType, playRegionalSoundscape]);

  // Optional cleanup when leaving DestinationDetail
  useEffect(() => {
    if (!autoCleanup) return undefined;
    return () => {
      stopSoundscape();
    };
  }, [autoCleanup, stopSoundscape]);

  useEffect(() => {
    const bars = barRefs.current;
    if (!isPlayingThis || reducedMotion) {
      bars.forEach((el) => {
        if (el) el.style.transform = isPlayingThis ? 'scaleY(0.55)' : 'scaleY(0.18)';
      });
      return undefined;
    }

    let rafId = 0;
    const data = new Uint8Array(64);
    const loop = (time) => {
      const analyser = getAnalyser();
      if (analyser) analyser.getByteFrequencyData(data);
      const secs = time / 1000;
      bars.forEach((el, i) => {
        if (!el) return;
        const bucket = data[2 + i * 3] / 255;
        const wobble = 0.5 + 0.5 * Math.sin(secs * (2.2 + i * 0.5) + i * 1.6);
        const level = Math.min(1, 0.16 + bucket * 1.45 + wobble * 0.3);
        el.style.transform = `scaleY(${level.toFixed(3)})`;
      });
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isPlayingThis, reducedMotion, getAnalyser]);

  return (
    <div
      className={`flex items-center gap-3.5 border border-[var(--border-brass)] bg-[#0B0A09]/90 px-3.5 py-2.5 backdrop-blur-md transition-colors ${
        isPlayingThis ? 'border-[#C9A66B]/50' : ''
      } ${className}`}
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-label={isPlayingThis ? t.soundMuteAria : t.soundPlayAria}
        aria-pressed={isPlayingThis}
        className={`flex h-11 w-11 shrink-0 items-center justify-center border transition-colors duration-500 ${
          isPlayingThis
            ? 'border-[#C9A66B] bg-[#8C3B2B] text-[#EDE8DF]'
            : 'border-[var(--border-brass)] bg-[#161412] text-[#C9A66B] hover:border-[#C9A66B]'
        }`}
      >
        {isPlayingThis ? (
          <Volume2 className="h-4 w-4" strokeWidth={1.5} />
        ) : (
          <VolumeX className="h-4 w-4" strokeWidth={1.5} />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3">
          <span className="truncate text-xs font-normal text-[#EDE8DF]">{soundLabel}</span>
          <div aria-hidden="true" className="flex h-3.5 shrink-0 items-center gap-[2px]">
            {Array.from({ length: 8 }, (_, idx) => (
              <span
                key={idx}
                ref={(el) => {
                  barRefs.current[idx] = el;
                }}
                className="h-full w-[2px] origin-center will-change-transform"
                style={{
                  backgroundColor: isPlayingThis ? '#C9A66B' : 'rgba(201, 166, 107, 0.25)',
                  transform: 'scaleY(0.18)',
                }}
              />
            ))}
          </div>
        </div>

        <div className="mt-1 flex items-center justify-between gap-2">
          <span className="tabular-meta text-[10px] tracking-[0.14em] text-[#968E82] uppercase">
            {isPlayingThis ? t.soundPlaying : t.soundIdle}
          </span>
          {isPlayingThis && (
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label={t.soundVolumeAria}
              className="h-1 w-16 accent-[#C9A66B]"
            />
          )}
        </div>
      </div>
    </div>
  );
}
