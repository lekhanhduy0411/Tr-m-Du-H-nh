import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Film, Volume2, VolumeX, X } from 'lucide-react';
import { CURATED_JOURNEYS, DEFAULT_JOURNEY_ID, getJourneyById } from '../../data/curatedJourneys';
import { FALLBACK_DESTINATIONS } from '../../data/fallbackDestinations';
import { useSound } from '../../context/SoundContext';
import { useAutopilotTour } from '../../hooks/useAutopilotTour';
import { playShutterClick } from '../../utils/tactileAudio';
import SmartImage from '../SmartImage';
import HeritageGlobe3D from '../cinema/HeritageGlobe3D';
import CloudWipeTransition from '../cinema/CloudWipeTransition';
import HeritageStage25D from '../cinema/HeritageStage25D';
import AutopilotBar from '../cinema/AutopilotBar';

/**
 * HeritageCinemaSection — Hướng A Cinematic Combo for Trạm Du Hành
 * Combines:
 *  1. 3D Heritage Globe (64 provinces + 4 Curated Journeys with glowing 3D QuadraticBezierCurve3 arcs)
 *  2. 0.65s CloudWipeTransition synced with procedural Web Audio `playCloudWhoosh()`
 *  3. 2.5D Documentary Stage with 8.5s Ken Burns, staggered reveals, Callout Pins, Day->Night sweep at t=4.0s
 *  4. Ultra-compact bottom-right AutopilotBar & instant auto-pause on any user drag/click
 */
export default function HeritageCinemaSection({ provinces = [], destinations = [] }) {
  const { enabled: soundEnabled, toggleSound, playRegionalSoundscape } = useSound();

  const [selectedJourneyId, setSelectedJourneyId] = useState(DEFAULT_JOURNEY_ID);
  const [inspectedProvinceSlug, setInspectedProvinceSlug] = useState(null);

  const selectedJourney = useMemo(() => getJourneyById(selectedJourneyId), [selectedJourneyId]);

  const provinceMap = useMemo(() => {
    const map = new Map();
    provinces.forEach((p) => {
      if (p?.slug) map.set(p.slug, p);
    });
    return map;
  }, [provinces]);

  const destinationMap = useMemo(() => {
    const map = new Map();
    FALLBACK_DESTINATIONS.forEach((d) => {
      if (d?.slug) map.set(d.slug, d);
    });
    destinations.forEach((d) => {
      if (d?.slug) map.set(d.slug, d);
    });
    return map;
  }, [destinations]);

  // Resolve each curated stop to live MongoDB province + destination documents
  const resolvedStops = useMemo(() => {
    return (selectedJourney?.stops || []).map((stop) => {
      const province = provinceMap.get(stop.provinceSlug) || null;
      const exactDest = destinationMap.get(stop.destinationSlug) || null;
      const provinceFallbackDest =
        exactDest ||
        destinations.find((d) => d.provinceSlug === stop.provinceSlug && d.isFeatured) ||
        destinations.find((d) => d.provinceSlug === stop.provinceSlug) ||
        null;

      return {
        ...stop,
        province,
        destination: provinceFallbackDest,
      };
    });
  }, [selectedJourney, provinceMap, destinationMap, destinations]);

  const tour = useAutopilotTour({ stops: resolvedStops });
  const {
    active: tourActive,
    paused: tourPaused,
    pauseReason: tourPauseReason,
    phase: tourPhase,
    stageOpen: tourStageOpen,
    stopIndex: tourStopIndex,
    prevStopIndex: tourPrevStopIndex,
    flightTriggerKey: tourFlightTriggerKey,
    wipeKey: tourWipeKey,
    wipeDirection: tourWipeDirection,
    stageRunId: tourStageRunId,
    startTour,
    pauseForUserInteraction,
    togglePause,
    nextStop,
    jumpToStop,
    exitTour,
  } = tour;

  const currentStop = resolvedStops[tourStopIndex] || resolvedStops[0] || null;

  // Optional Province Spotlight when user clicks any non-route province on the 64-province 3D Globe
  const inspectedProvince = useMemo(() => {
    if (!inspectedProvinceSlug) return null;
    const prov = provinceMap.get(inspectedProvinceSlug);
    if (!prov) return null;
    const primaryDest =
      destinations.find((d) => d.provinceSlug === prov.slug && d.isFeatured) ||
      destinations.find((d) => d.provinceSlug === prov.slug && d.imageStatus === 'verified') ||
      destinations.find((d) => d.provinceSlug === prov.slug) ||
      null;
    return { province: prov, primaryDest };
  }, [inspectedProvinceSlug, provinceMap, destinations]);

  // Sync regional soundscape ONLY when user has explicitly enabled global sound
  useEffect(() => {
    if (!soundEnabled || !tourStageOpen || !currentStop) return;
    const soundType =
      currentStop.destination?.soundscapeType ||
      currentStop.province?.soundscapeType ||
      'heritage';
    playRegionalSoundscape(soundType);
  }, [soundEnabled, tourStageOpen, tourStopIndex, currentStop, playRegionalSoundscape]);

  // Cinema keyboard shortcuts while Autopilot is active (Esc = exit, Space = pause/resume, ArrowRight = next)
  useEffect(() => {
    if (!tourActive) return undefined;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'Escape') {
        e.preventDefault();
        playShutterClick();
        exitTour();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        playShutterClick();
        nextStop();
      } else if (e.code === 'Space' && tag !== 'button' && tag !== 'a') {
        e.preventDefault();
        playShutterClick();
        togglePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tourActive, exitTour, nextStop, togglePause]);

  const handleSelectJourney = useCallback(
    (journeyId) => {
      if (journeyId === selectedJourneyId) return;
      exitTour();
      setInspectedProvinceSlug(null);
      setSelectedJourneyId(journeyId);
    },
    [selectedJourneyId, exitTour]
  );

  const handleStartAutopilot = useCallback(() => {
    setInspectedProvinceSlug(null);
    startTour(0);
  }, [startTour]);

  const handleInspectPin = useCallback(
    (hitData) => {
      if (!hitData) return;
      if (hitData.type === 'stop' && typeof hitData.stopIndex === 'number') {
        setInspectedProvinceSlug(null);
        jumpToStop(hitData.stopIndex, { pauseAfterOpen: true });
      } else if (hitData.type === 'province' && hitData.provinceSlug) {
        pauseForUserInteraction();
        setInspectedProvinceSlug(hitData.provinceSlug);
      }
    },
    [jumpToStop, pauseForUserInteraction]
  );

  const wipeTitle =
    tourWipeDirection === 'into_stage'
      ? currentStop?.destination?.name || currentStop?.province?.name || ''
      : selectedJourney?.title || '';
  const wipeSubtitle =
    tourWipeDirection === 'into_stage'
      ? `${currentStop?.province?.code ? `${currentStop.province.code} · ` : ''}${currentStop?.province?.name || ''}`
      : 'QUẢ CẦU DI SẢN 3D';

  return (
    <section
      id="hanh-trinh-3d"
      className="relative border-t border-[var(--border-brass)] bg-[#0B0A09] py-20 text-[#EDE8DF] md:py-28"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-12">
        {/* Section Editorial Header */}
        <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="label-mono flex items-center gap-2.5 text-[#C9A66B]">
              <Film className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>TRẢI NGHIỆM ĐIỆN ẢNH 3D // PHIM TÀI LIỆU TỰ ĐỘNG</span>
            </p>
            <h2 className="font-editorial mt-3 text-3xl leading-[1.12] font-normal text-[#EDE8DF] sm:text-5xl">
              Bay dọc <em className="text-[#C9A66B] italic">chữ S</em> qua bốn cung đường di sản
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed font-light text-[#968E82]">
              Chọn một tuyến hành trình kinh điển trên quả cầu 3D rồi nhấn{' '}
              <span className="text-[#EDE8DF]">Khởi hành Tự động</span> — ống kính sẽ tự bay qua
              từng trạm bằng tia sáng cong, xuyên qua màn mây và mở ra khung phim 2.5D chuyển giao
              ánh sáng ngày – đêm. Kéo quả cầu hoặc chạm bất kỳ điểm sáng nào để tạm dừng và tự
              làm chủ góc nhìn.
            </p>
          </div>

          {/* One-click Global Tactile & Ambient Audio Opt-In (Remains muted by default) */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                toggleSound(
                  currentStop?.destination?.soundscapeType ||
                    currentStop?.province?.soundscapeType ||
                    'heritage'
                )
              }
              className={`inline-flex min-h-[44px] items-center gap-2.5 border px-4 py-2 text-xs transition-colors ${
                soundEnabled
                  ? 'border-[#C9A66B] bg-[#C9A66B]/14 text-[#EDE8DF]'
                  : 'border-[var(--border-brass)] bg-[#161412] text-[#968E82] hover:border-[#C9A66B]/60 hover:text-[#EDE8DF]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-[#C9A66B]" strokeWidth={1.5} />
              ) : (
                <VolumeX className="h-4 w-4 text-[#968E82]" strokeWidth={1.5} />
              )}
              <span>
                {soundEnabled
                  ? 'Âm thanh xúc giác & vùng miền: Đang bật'
                  : 'Bật âm thanh xúc giác (Web Audio)'}
              </span>
            </button>
          </div>
        </div>

        {/* Interactive 3D Heritage Globe Stage */}
        <div className="relative">
          <HeritageGlobe3D
            provinces={provinces}
            resolvedStops={resolvedStops}
            journeys={CURATED_JOURNEYS}
            selectedJourney={selectedJourney}
            onSelectJourney={handleSelectJourney}
            onStartAutopilot={handleStartAutopilot}
            onTogglePause={togglePause}
            onInspectStop={handleInspectPin}
            onUserInteract={pauseForUserInteraction}
            autopilotActive={tourActive}
            autopilotPaused={tourPaused}
            autopilotPhase={tourPhase}
            activeStopIndex={tourStopIndex}
            prevStopIndex={tourPrevStopIndex}
            flightTriggerKey={tourFlightTriggerKey}
          />

          {/* Compact Spotlight Card when clicking any non-route province on the 64-province 3D Globe */}
          {inspectedProvince && !tourStageOpen && (
            <div className="absolute top-20 left-4 z-30 w-[290px] max-w-[calc(100%-2rem)] border border-[#C9A66B]/45 bg-[#161412]/94 p-3.5 shadow-2xl backdrop-blur-md sm:top-24 sm:left-6">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <p className="tabular-meta text-[9.5px] tracking-[0.18em] text-[#C9A66B] uppercase">
                    {inspectedProvince.province.code} · {inspectedProvince.province.region} Bộ
                  </p>
                  <h3 className="font-editorial mt-0.5 text-lg text-[#EDE8DF]">
                    {inspectedProvince.province.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playShutterClick();
                    setInspectedProvinceSlug(null);
                  }}
                  aria-label="Đóng xem nhanh tỉnh thành"
                  className="p-1 text-[#968E82] hover:text-[#EDE8DF]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <SmartImage
                src={
                  inspectedProvince.province.imageStatus === 'verified'
                    ? inspectedProvince.province.coverImage
                    : ''
                }
                imageStatus={inspectedProvince.province.imageStatus || 'missing'}
                coordinates={inspectedProvince.province.coordinates}
                fallbackTitle={inspectedProvince.province.name}
                aspectClass="aspect-[16/10]"
                compact
              />

              <p className="mt-2.5 line-clamp-2 text-[11.5px] leading-relaxed font-light text-[#968E82]">
                {inspectedProvince.province.signatureExperience ||
                  inspectedProvince.province.overview}
              </p>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#C9A66B]/20 pt-2.5">
                <span className="tabular-meta truncate text-[10px] text-[#968E82]">
                  {inspectedProvince.province.coordinates}
                </span>
                {inspectedProvince.primaryDest?.slug ? (
                  <Link
                    to={`/dia-danh/${inspectedProvince.primaryDest.slug}`}
                    onClick={() => playShutterClick()}
                    className="inline-flex shrink-0 items-center gap-1 text-[10.5px] tracking-[0.12em] text-[#C9A66B] uppercase hover:text-[#EDE8DF]"
                  >
                    <span>Khám phá</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <a
                    href="#ban-do-64"
                    onClick={() => {
                      playShutterClick();
                      setInspectedProvinceSlug(null);
                    }}
                    className="inline-flex shrink-0 items-center gap-1 text-[10.5px] tracking-[0.12em] text-[#C9A66B] uppercase hover:text-[#EDE8DF]"
                  >
                    <span>Xem Atlas</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Phase 2 & Return: 0.65s Zoom-Through-Clouds Transition synced with Web Audio playCloudWhoosh() */}
      <CloudWipeTransition
        triggerKey={tourWipeKey}
        direction={tourWipeDirection}
        title={wipeTitle}
        subtitle={wipeSubtitle}
      />

      {/* Phase 3: Fullscreen Minimalist 2.5D Documentary Stage */}
      <HeritageStage25D
        open={tourStageOpen}
        runId={tourStageRunId}
        journey={selectedJourney}
        stops={resolvedStops}
        stopIndex={tourStopIndex}
        durationSec={currentStop?.durationSec || 8.5}
        paused={tourPaused}
        pauseReason={tourPauseReason}
        onUserInteract={pauseForUserInteraction}
        onSelectStop={(idx) => jumpToStop(idx, { pauseAfterOpen: true })}
        onClose={exitTour}
      />

      {/* Ultra-compact Bottom-Right Autopilot Floating Bar */}
      <AutopilotBar
        active={tourActive}
        paused={tourPaused}
        pauseReason={tourPauseReason}
        phase={tourPhase}
        stopIndex={tourStopIndex}
        totalStops={resolvedStops.length}
        currentStopName={currentStop?.destination?.name || currentStop?.province?.name || ''}
        onTogglePause={togglePause}
        onNextStop={nextStop}
        onExit={exitTour}
      />
    </section>
  );
}
