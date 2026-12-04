import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import {
  ArrowUpRight,
  Calendar,
  Clock,
  Compass,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import SmartImage from '../SmartImage';
import { useSound } from '../../context/SoundContext';
import { lockScroll, unlockScroll } from '../../utils/scroll';
import { playShutterClick } from '../../utils/tactileAudio';

const PIN_POSITIONS = [
  { left: '20%', top: '31%' },
  { left: '53%', top: '24%' },
  { left: '76%', top: '40%' },
];

function buildCalloutPins(destination, province) {
  const pins = [];

  if (destination?.threeExperiences?.scenery) {
    pins.push({
      id: 'scenery',
      eyebrow: 'Cảnh sắc',
      title: 'Khung hình di sản',
      body: destination.threeExperiences.scenery,
      ...PIN_POSITIONS[0],
    });
  }
  if (destination?.threeExperiences?.culture) {
    pins.push({
      id: 'culture',
      eyebrow: 'Văn hóa',
      title: 'Chiều sâu ký ức',
      body: destination.threeExperiences.culture,
      ...PIN_POSITIONS[1],
    });
  }
  if (destination?.threeExperiences?.cuisine) {
    pins.push({
      id: 'cuisine',
      eyebrow: 'Hương vị',
      title: 'Ẩm thực bản địa',
      body: destination.threeExperiences.cuisine,
      ...PIN_POSITIONS[2],
    });
  }

  // Graceful editorial fallback for secondary destinations without threeExperiences
  if (pins.length === 0) {
    const tips = Array.isArray(destination?.localTips) ? destination.localTips : [];
    const highlights = Array.isArray(destination?.highlights) ? destination.highlights : [];
    const candidates = [
      destination?.goldenMoment?.title && {
        eyebrow: 'Khoảnh khắc vàng',
        title: destination.goldenMoment.time || 'Ánh sáng đẹp nhất',
        body: destination.goldenMoment.title,
      },
      province?.signatureExperience && {
        eyebrow: 'Trải nghiệm vùng miền',
        title: province.name,
        body: province.signatureExperience,
      },
      tips[0] && { eyebrow: 'Ghi chú lữ hành', title: 'Kinh nghiệm địa phương', body: tips[0] },
      highlights[0] && { eyebrow: 'Điểm nhấn', title: destination?.name, body: highlights[0] },
    ].filter(Boolean);

    candidates.slice(0, 3).forEach((item, idx) => {
      pins.push({
        id: `auto-${idx}`,
        ...item,
        ...PIN_POSITIONS[idx % PIN_POSITIONS.length],
      });
    });
  }

  return pins.slice(0, 3);
}

/**
 * HeritageStage25D — Fullscreen Minimalist 2.5D Documentary Cinema Stage (z-[80])
 *
 * Strictly adheres to:
 *  - Verified-Only Image Policy via <SmartImage imageStatus={...} /> (never renders unverified photos).
 *  - 8.5s GSAP choreography (Ken Burns + Title -> Stat Overlay -> Sequential Callout Pins + bottom 2px #C9A66B bar).
 *  - Automated smooth Day -> Night sweep starting at t = 4.0s for the 6 featured dossiers with both day & night plates.
 *  - Minimal 2-corner HUD during Autopilot, instant pause on any user pin click or Day/Night scrub.
 */
export default function HeritageStage25D({
  open = false,
  runId = 0,
  journey,
  stops = [],
  stopIndex = 0,
  durationSec = 8.5,
  paused = false,
  pauseReason = '',
  onUserInteract,
  onSelectStop,
  onClose,
}) {
  const { enabled: soundEnabled, toggleSound } = useSound();

  const currentStop = stops[stopIndex] || null;
  const destination = currentStop?.destination || null;
  const province = currentStop?.province || null;

  const isVerified = destination?.imageStatus === 'verified';
  const daySrc = isVerified ? destination?.dayImage || destination?.heroImage || '' : '';
  const nightSrc = isVerified ? destination?.nightImage || '' : '';
  const hasDayNightPair = Boolean(isVerified && daySrc && nightSrc && daySrc !== nightSrc);

  const calloutPins = useMemo(
    () => buildCalloutPins(destination, province),
    [destination, province]
  );

  const [activePinIndex, setActivePinIndex] = useState(-1);
  const [manualPinLock, setManualPinLock] = useState(false);
  const [splitPercent, setSplitPercent] = useState(100); // 100 = full Day, 0 = full Night
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);

  const stageRef = useRef(null);
  const kenBurnsRef = useRef(null);
  const titleRef = useRef(null);
  const statsRef = useRef(null);
  const progressBarRef = useRef(null);
  const tlRef = useRef(null);
  const manualSplitTweenRef = useRef(null);
  const splitProxyRef = useRef({ pct: 100 });
  const manualPinLockRef = useRef(false);
  const pausedRef = useRef(paused);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    manualPinLockRef.current = manualPinLock;
  }, [manualPinLock]);

  // Lock background Lenis/body scrolling while fullscreen 2.5D cinema stage is open
  useEffect(() => {
    if (!open) return undefined;
    lockScroll();
    return () => {
      unlockScroll();
    };
  }, [open]);

  // Main 8.5s GSAP Documentary Choreography Timeline
  useEffect(() => {
    if (!open || !currentStop) return undefined;

    setActivePinIndex(-1);
    setManualPinLock(false);
    manualPinLockRef.current = false;
    setSplitPercent(100);
    splitProxyRef.current.pct = 100;

    const rafId = requestAnimationFrame(() => {
      if (tlRef.current) {
        tlRef.current.kill();
        tlRef.current = null;
      }

      const totalSec = Math.max(4, Number(durationSec) || 8.5);
      const startsPaused = pausedRef.current;
      const tl = gsap.timeline({ paused: startsPaused });

      // 1. Continuous 2.5D Ken Burns camera push & gentle pan
      if (kenBurnsRef.current) {
        gsap.set(kenBurnsRef.current, { scale: 1, xPercent: -0.7, yPercent: 0.45 });
        tl.to(
          kenBurnsRef.current,
          {
            scale: 1.095,
            xPercent: 1.15,
            yPercent: -0.75,
            duration: totalSec,
            ease: 'none',
          },
          0
        );
      }

      // 2. Bottom 2px #C9A66B progress bar
      if (progressBarRef.current) {
        gsap.set(progressBarRef.current, { scaleX: 0, transformOrigin: 'left center' });
        tl.to(
          progressBarRef.current,
          {
            scaleX: 1,
            duration: totalSec,
            ease: 'none',
          },
          0
        );
      }

      // 3. Staggered reveal: Title block (t = 0.25s) -> Stat overlay (t = 1.15s)
      if (titleRef.current) {
        gsap.set(titleRef.current, { opacity: 0, y: 24 });
        tl.to(
          titleRef.current,
          { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' },
          0.25
        );
      }

      if (statsRef.current) {
        gsap.set(statsRef.current, { opacity: 0, y: 18 });
        tl.to(
          statsRef.current,
          { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' },
          1.15
        );
      }

      // 4. Sequential Callout Pins (t = 2.1s, 4.4s, 6.2s)
      const pinTimings = [2.1, 4.4, 6.2];
      calloutPins.forEach((_, idx) => {
        const at = pinTimings[idx];
        if (at !== undefined && at < totalSec - 0.8) {
          tl.call(
            () => {
              if (!manualPinLockRef.current) {
                setActivePinIndex(idx);
              }
            },
            null,
            at
          );
        }
      });

      // 5. Smooth Automated Day -> Night Sweep starting at exact t = 4.0s (for the 6 featured dossiers)
      if (hasDayNightPair) {
        tl.to(
          splitProxyRef.current,
          {
            pct: 0,
            duration: 2.35,
            ease: 'power2.inOut',
            onUpdate: () => {
              setSplitPercent(splitProxyRef.current.pct);
            },
          },
          4.0
        );
      }

      // If opened directly in manual/paused inspect mode, seek past Title & Stat reveals (~1.95s)
      if (startsPaused) {
        tl.time(1.95, true);
        tl.pause();
      }

      tlRef.current = tl;
    });

    return () => {
      cancelAnimationFrame(rafId);
      if (tlRef.current) {
        tlRef.current.kill();
        tlRef.current = null;
      }
      if (manualSplitTweenRef.current) {
        manualSplitTweenRef.current.kill();
        manualSplitTweenRef.current = null;
      }
      if (kenBurnsRef.current) {
        gsap.killTweensOf(kenBurnsRef.current);
      }
    };
  }, [open, runId, stopIndex, durationSec, hasDayNightPair, calloutPins]);

  // Synchronize Pause / Resume seamlessly with GSAP timeline
  useEffect(() => {
    const tl = tlRef.current;
    if (!tl) return;
    if (paused) {
      tl.pause();
    } else {
      setManualPinLock(false);
      tl.resume();
    }
  }, [paused]);

  // Interactive Day/Night split dragging (immediately hands control to user & pauses Autopilot)
  useEffect(() => {
    if (!isDraggingSplit) return undefined;

    const updateSplitFromClientX = (clientX) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect || !rect.width) return;
      const pct = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
      splitProxyRef.current.pct = pct;
      setSplitPercent(pct);
    };

    const onMove = (e) => updateSplitFromClientX(e.clientX);
    const onUp = () => setIsDraggingSplit(false);

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [isDraggingSplit]);

  // Subtle 2.5D pointer parallax when user is exploring while paused
  const handleStagePointerMove = (e) => {
    if (!paused || isDraggingSplit || !kenBurnsRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    gsap.to(kenBurnsRef.current, {
      xPercent: -nx * 1.6,
      yPercent: -ny * 1.1,
      duration: 0.85,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  if (!open || !currentStop) return null;

  const titleText = destination?.name || province?.name || currentStop.destinationSlug;
  const locationText = destination?.location || province?.name || '';
  const coordText = destination?.coordinates || province?.coordinates || '';
  const bestSeasonText = destination?.bestSeason || province?.bestSeason || 'Quanh năm';
  const goldenMomentText =
    destination?.goldenMoment?.time ||
    province?.goldenMoment ||
    destination?.goldenMoment?.title ||
    'Bình minh & Hoàng hôn';
  const quoteText = destination?.quote || destination?.summary || province?.overview || '';
  const soundType = destination?.soundscapeType || province?.soundscapeType || 'heritage';

  const handlePinClick = (idx) => {
    playShutterClick();
    onUserInteract?.();
    setManualPinLock(true);
    setActivePinIndex((prev) => (prev === idx ? -1 : idx));
  };

  const handleManualDayNight = (targetPct) => {
    playShutterClick();
    onUserInteract?.();
    if (manualSplitTweenRef.current) {
      manualSplitTweenRef.current.kill();
    }
    manualSplitTweenRef.current = gsap.to(splitProxyRef.current, {
      pct: targetPct,
      duration: 0.7,
      ease: 'power2.inOut',
      onUpdate: () => setSplitPercent(splitProxyRef.current.pct),
      onComplete: () => {
        manualSplitTweenRef.current = null;
      },
    });
  };

  return (
    <div
      ref={stageRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Phim tài liệu 2.5D — ${titleText}`}
      onPointerMove={handleStagePointerMove}
      data-lenis-prevent
      className="fixed inset-0 z-[80] overflow-hidden bg-[#0B0A09] text-[#EDE8DF] select-none"
    >
      {/* 2.5D Ken Burns & Verified-Only Photo Canvas */}
      <div
        ref={kenBurnsRef}
        className="absolute -inset-4 will-change-transform"
        style={{ transformOrigin: 'center center' }}
      >
        {/* Base Layer: Day Plate (or single verified image / Noir Heritage Hồi văn exhibition frame) */}
        <SmartImage
          src={daySrc}
          imageStatus={destination?.imageStatus || 'missing'}
          coordinates={coordText}
          alt={titleText}
          fallbackTitle={titleText}
          fallbackSubtitle={locationText}
          aspectClass="h-full w-full"
          instantReveal
          priority
        />

        {/* Upper Clipped Layer: Night Plate for the 6 featured dossiers (sweeps smoothly at t = 4.0s) */}
        {hasDayNightPair && (
          <div
            className="absolute inset-0"
            style={{
              clipPath: `inset(0% 0% 0% ${splitPercent}%)`,
              willChange: 'clip-path',
            }}
          >
            <SmartImage
              src={nightSrc}
              imageStatus="verified"
              coordinates={coordText}
              alt={`${titleText} — Đêm di sản`}
              fallbackTitle={titleText}
              aspectClass="h-full w-full"
              instantReveal
              priority
            />
          </div>
        )}
      </div>

      {/* Interactive Vertical Antique-Brass Day/Night Seam (visible during sweep or when paused on paired dossiers) */}
      {hasDayNightPair && (splitPercent > 1 && splitPercent < 99 || paused) && (
        <div
          className="absolute top-0 bottom-0 z-20 -translate-x-1/2"
          style={{ left: `${splitPercent}%` }}
        >
          <div
            className="h-full w-px bg-[#C9A66B]/85"
            style={{ boxShadow: '0 0 18px rgba(201,166,107,0.7)' }}
          />
          <button
            type="button"
            aria-label="Kéo so sánh ánh sáng ngày và đêm"
            onPointerDown={(e) => {
              e.stopPropagation();
              playShutterClick();
              onUserInteract?.();
              setIsDraggingSplit(true);
            }}
            className="absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border border-[#C9A66B] bg-[#161412]/90 text-[#C9A66B] shadow-lg backdrop-blur-md transition-transform hover:scale-105"
          >
            <span className="tabular-meta text-[9px] tracking-tight">⇄</span>
          </button>
        </div>
      )}

      {/* Atmospheric Noir Vignette & Readability Scrims */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[5]"
        style={{
          background:
            'linear-gradient(180deg, rgba(11,10,9,0.72) 0%, rgba(11,10,9,0.12) 28%, rgba(11,10,9,0.18) 58%, rgba(11,10,9,0.92) 100%)',
        }}
      />

      {/* CORNER 1 (Top-Left): Minimal Cinema Journey Indicator */}
      <div className="absolute top-5 left-5 z-30 flex max-w-[60vw] flex-col gap-2 sm:top-7 sm:left-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 border border-[#C9A66B]/35 bg-[#161412]/78 px-3 py-1.5 backdrop-blur-md">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                paused ? 'bg-[#8C3B2B]' : 'animate-pulse bg-[#C9A66B]'
              }`}
            />
            <span className="tabular-meta text-[10px] tracking-[0.2em] text-[#C9A66B] uppercase">
              {journey?.title || 'Hành trình Di sản'}
            </span>
            <span className="tabular-meta text-[10px] text-[#968E82]">
              {String(stopIndex + 1).padStart(2, '0')}/{String(stops.length).padStart(2, '0')}
            </span>
          </div>

          {hasDayNightPair && (
            <div className="inline-flex items-center border border-[#C9A66B]/25 bg-[#161412]/75 p-0.5 backdrop-blur-md">
              <button
                type="button"
                onClick={() => handleManualDayNight(100)}
                className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] tracking-[0.12em] uppercase transition-colors ${
                  splitPercent > 50
                    ? 'bg-[#C9A66B]/20 text-[#EDE8DF]'
                    : 'text-[#968E82] hover:text-[#EDE8DF]'
                }`}
              >
                <Sun className="h-3 w-3 text-[#C9A66B]" />
                <span>Ngày</span>
              </button>
              <button
                type="button"
                onClick={() => handleManualDayNight(0)}
                className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] tracking-[0.12em] uppercase transition-colors ${
                  splitPercent <= 50
                    ? 'bg-[#C9A66B]/20 text-[#EDE8DF]'
                    : 'text-[#968E82] hover:text-[#EDE8DF]'
                }`}
              >
                <Moon className="h-3 w-3 text-[#C9A66B]" />
                <span>Đêm</span>
              </button>
            </div>
          )}
        </div>

        {/* Minimal clickable stop strip */}
        <div className="flex items-center gap-1.5">
          {stops.map((st, idx) => {
            const isCurrent = idx === stopIndex;
            return (
              <button
                key={`${st.provinceSlug}-${st.destinationSlug}-${idx}`}
                type="button"
                title={st.destination?.name || st.province?.name}
                onClick={() => {
                  playShutterClick();
                  onSelectStop?.(idx);
                }}
                className={`h-1 transition-all duration-300 ${
                  isCurrent
                    ? 'w-7 bg-[#C9A66B]'
                    : idx < stopIndex
                      ? 'w-3.5 bg-[#C9A66B]/45 hover:bg-[#C9A66B]/80'
                      : 'w-3.5 bg-[#EDE8DF]/20 hover:bg-[#EDE8DF]/50'
                }`}
                aria-label={`Chuyển tới trạm ${idx + 1}: ${st.destination?.name || st.province?.name}`}
              />
            );
          })}
          {paused && pauseReason === 'interact' && (
            <span className="ml-2 text-[10px] tracking-[0.08em] text-[#C9A66B]/90">
              Đã tạm dừng để bạn khám phá
            </span>
          )}
        </div>
      </div>

      {/* CORNER 2 (Top-Right): Coordinates, Soundscape Toggle & Full Dossier Link */}
      <div className="absolute top-5 right-5 z-30 flex items-center gap-2 sm:top-7 sm:right-8">
        {coordText && (
          <span className="tabular-meta hidden border border-[#C9A66B]/25 bg-[#161412]/72 px-2.5 py-1.5 text-[10px] tracking-[0.16em] text-[#EDE8DF]/80 backdrop-blur-md md:inline-flex">
            {coordText}
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleSound(soundType)}
          aria-label={soundEnabled ? 'Tắt âm thanh không gian' : 'Bật âm thanh không gian'}
          title={soundEnabled ? 'Tắt âm thanh không gian' : 'Bật âm thanh không gian & xúc giác'}
          className={`inline-flex h-9 items-center gap-1.5 border px-2.5 text-[10px] tracking-[0.14em] uppercase backdrop-blur-md transition-colors ${
            soundEnabled
              ? 'border-[#C9A66B]/60 bg-[#C9A66B]/18 text-[#EDE8DF]'
              : 'border-[#C9A66B]/25 bg-[#161412]/75 text-[#968E82] hover:border-[#C9A66B]/55 hover:text-[#EDE8DF]'
          }`}
        >
          {soundEnabled ? (
            <Volume2 className="h-3.5 w-3.5 text-[#C9A66B]" strokeWidth={1.6} />
          ) : (
            <VolumeX className="h-3.5 w-3.5" strokeWidth={1.6} />
          )}
          <span className="hidden sm:inline">{soundEnabled ? 'Âm thanh' : 'Im lặng'}</span>
        </button>

        {destination?.slug && (
          <Link
            to={`/dia-danh/${destination.slug}`}
            onClick={() => {
              playShutterClick();
              onClose?.();
            }}
            className="inline-flex h-9 items-center gap-1.5 border border-[#C9A66B]/35 bg-[#161412]/78 px-3 text-[10px] tracking-[0.14em] text-[#EDE8DF] uppercase backdrop-blur-md transition-colors hover:border-[#C9A66B] hover:text-[#C9A66B]"
          >
            <span className="hidden sm:inline">Hồ sơ</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#C9A66B]" strokeWidth={1.6} />
          </Link>
        )}

        <button
          type="button"
          onClick={() => {
            playShutterClick();
            onClose?.();
          }}
          aria-label="Đóng sân khấu 2.5D"
          className="inline-flex h-9 w-9 items-center justify-center border border-[#C9A66B]/30 bg-[#161412]/80 text-[#EDE8DF] backdrop-blur-md transition-colors hover:border-[#C9A66B] hover:text-[#C9A66B]"
        >
          <X className="h-4 w-4" strokeWidth={1.6} />
        </button>
      </div>

      {/* Interactive Sequential Callout Pins (hidden on extra-narrow phones to keep frame clean) */}
      <div className="pointer-events-none absolute inset-0 z-20 hidden md:block">
        {calloutPins.map((pin, idx) => {
          const isExpanded = activePinIndex === idx;
          return (
            <div
              key={pin.id}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: pin.left, top: pin.top }}
            >
              <button
                type="button"
                onClick={() => handlePinClick(idx)}
                className="group relative flex h-8 w-8 items-center justify-center rounded-full border border-[#C9A66B]/75 bg-[#161412]/85 text-[#C9A66B] shadow-[0_0_24px_rgba(201,166,107,0.35)] backdrop-blur-md transition-transform duration-300 hover:scale-110"
                aria-label={`${pin.eyebrow}: ${pin.title}`}
              >
                <span
                  className={`absolute inset-0 rounded-full border border-[#C9A66B]/55 ${
                    isExpanded ? 'animate-ping opacity-60' : 'opacity-25'
                  }`}
                />
                <span className="tabular-meta text-[10px] font-medium">0{idx + 1}</span>
              </button>

              {isExpanded && (
                <div className="mt-2.5 w-64 -translate-x-1/4 border border-[#C9A66B]/40 bg-[#161412]/90 p-3.5 text-left shadow-2xl backdrop-blur-md">
                  <p className="tabular-meta text-[9.5px] tracking-[0.2em] text-[#C9A66B] uppercase">
                    {pin.eyebrow}
                  </p>
                  <p className="font-editorial mt-1 text-sm text-[#EDE8DF]">{pin.title}</p>
                  <p className="mt-1.5 line-clamp-3 text-[11.5px] leading-relaxed font-light text-[#EDE8DF]/80">
                    {pin.body}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom-Left Documentary Title & Staggered Stat Overlay */}
      <div className="pointer-events-none absolute right-5 bottom-20 left-5 z-20 max-w-2xl sm:bottom-10 sm:left-8">
        <div ref={titleRef} style={{ willChange: 'transform, opacity' }}>
          <p className="tabular-meta text-[10.5px] tracking-[0.24em] text-[#C9A66B] uppercase">
            {province?.code ? `${province.code} · ` : ''}
            {locationText}
          </p>
          <h3 className="font-editorial mt-2 text-3xl leading-[1.08] font-normal text-[#EDE8DF] sm:text-5xl md:text-6xl">
            {titleText}
          </h3>
          {quoteText && (
            <p className="mt-3 line-clamp-2 max-w-xl text-xs leading-relaxed font-light text-[#EDE8DF]/82 italic sm:text-sm">
              &ldquo;{quoteText}&rdquo;
            </p>
          )}
        </div>

        {/* Stat Overlay: Season, Golden Moment & Coordinates */}
        <div
          ref={statsRef}
          className="mt-5 grid max-w-xl grid-cols-1 gap-2 border-t border-[#C9A66B]/25 pt-3.5 sm:grid-cols-3 sm:gap-4"
          style={{ willChange: 'transform, opacity' }}
        >
          <div className="flex items-start gap-2">
            <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C9A66B]" strokeWidth={1.5} />
            <div className="min-w-0">
              <p className="tabular-meta text-[9px] tracking-[0.18em] text-[#968E82] uppercase">
                Mùa di sản
              </p>
              <p className="mt-0.5 line-clamp-1 text-[11.5px] text-[#EDE8DF]">{bestSeasonText}</p>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C9A66B]" strokeWidth={1.5} />
            <div className="min-w-0">
              <p className="tabular-meta text-[9px] tracking-[0.18em] text-[#968E82] uppercase">
                Khoảnh khắc vàng
              </p>
              <p className="mt-0.5 line-clamp-1 text-[11.5px] text-[#EDE8DF]">{goldenMomentText}</p>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Compass className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C9A66B]" strokeWidth={1.5} />
            <div className="min-w-0">
              <p className="tabular-meta text-[9px] tracking-[0.18em] text-[#968E82] uppercase">
                Tọa độ
              </p>
              <p className="tabular-meta mt-0.5 truncate text-[11px] text-[#EDE8DF]">
                {coordText || 'Việt Nam'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Edge: Minimalist 2px #C9A66B Progress Bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 left-0 z-30 h-[2px] bg-[#EDE8DF]/12"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full bg-[#C9A66B]"
          style={{
            transform: 'scaleX(0)',
            transformOrigin: 'left center',
            boxShadow: '0 0 12px rgba(201,166,107,0.85)',
            willChange: 'transform',
          }}
        />
      </div>
    </div>
  );
}
