import { useCallback, useEffect, useRef, useState } from 'react';
import { stopAllTactileAudio } from '../utils/tactileAudio';

const PHASE_GLOBE_FLY_MS = 2200;
const PHASE_CLOUD_WIPE_MS = 650;
const CLOUD_SWAP_MIDPOINT_MS = 340;
const DEFAULT_STAGE_MS = 8500;

/**
 * useAutopilotTour — 3-Phase Documentary Autopilot State Machine
 *
 * Cycle per stop:
 *  1. `globe_fly` (2.2s): 3D Globe fires glowing curved light pulse prevStop -> currentStop + GSAP camera orbit.
 *  2. `cloud_wipe` (0.65s): CloudWipeTransition + playCloudWhoosh(); opens 2.5D Stage cleanly at peak cloud veil.
 *  3. `stage_25d` (8.5s): 2.5D Cinema Stage with Ken Burns, staggered reveals, callouts, Day->Night sweep at t=4.0s.
 *  4. `cloud_return` (0.65s): CloudWipeTransition back to 3D Globe, advances stopIndex, loops into Phase 1.
 *
 * Guarantees:
 *  - Auto-pauses immediately on any user drag/click (`pauseForUserInteraction`) and preserves remaining ms.
 *  - Tracks & clears every single setTimeout and stops tactile audio nodes on exit, route switch, or unmount.
 */
export function useAutopilotTour({ stops = [] } = {}) {
  const [active, setActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [pauseReason, setPauseReason] = useState(''); // '' | 'manual' | 'interact'
  const [phase, setPhase] = useState('idle'); // 'idle' | 'globe_fly' | 'cloud_wipe' | 'stage_25d' | 'cloud_return'
  const [stageOpen, setStageOpen] = useState(false);
  const [stopIndex, setStopIndex] = useState(0);
  const [prevStopIndex, setPrevStopIndex] = useState(null);
  const [flightTriggerKey, setFlightTriggerKey] = useState(0);
  const [wipeKey, setWipeKey] = useState(0);
  const [wipeDirection, setWipeDirection] = useState('into_stage');
  const [stageRunId, setStageRunId] = useState(0);

  const stopsRef = useRef(stops);
  const timersRef = useRef(new Set());
  const stateRef = useRef({
    active: false,
    paused: false,
    phase: 'idle',
    stopIndex: 0,
    stageOpen: false,
  });

  // Tracks pausable phase countdown so Pause -> Resume resumes with exact remaining ms
  const phaseClockRef = useRef({
    startedAt: 0,
    remainingMs: 0,
    onDone: null,
  });

  useEffect(() => {
    stopsRef.current = stops;
  }, [stops]);

  useEffect(() => {
    stateRef.current = { active, paused, phase, stopIndex, stageOpen };
  }, [active, paused, phase, stopIndex, stageOpen]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current.clear();
  }, []);

  const addTrackedTimer = useCallback((fn, delayMs) => {
    const id = setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, delayMs);
    timersRef.current.add(id);
    return id;
  }, []);

  const schedulePausablePhase = useCallback(
    (durationMs, onDone) => {
      clearAllTimers();
      phaseClockRef.current = {
        startedAt: performance.now(),
        remainingMs: durationMs,
        onDone,
      };
      addTrackedTimer(() => {
        phaseClockRef.current = { startedAt: 0, remainingMs: 0, onDone: null };
        onDone();
      }, durationMs);
    },
    [clearAllTimers, addTrackedTimer]
  );

  // Forward declarations via refs so phase transitions never capture stale closures
  const runGlobeFlyRef = useRef(null);
  const runCloudIntoStageRef = useRef(null);
  const runStage25DRef = useRef(null);
  const runCloudReturnRef = useRef(null);

  runCloudReturnRef.current = (fromIdx, targetIdx) => {
    clearAllTimers();
    phaseClockRef.current = { startedAt: 0, remainingMs: 0, onDone: null };
    setPhase('cloud_return');
    setWipeDirection('to_globe');
    setWipeKey((k) => k + 1);

    // Hide 2.5D stage behind peak cloud veil so globe emerges seamlessly
    addTrackedTimer(() => {
      setStageOpen(false);
    }, CLOUD_SWAP_MIDPOINT_MS);

    addTrackedTimer(() => {
      runGlobeFlyRef.current?.(targetIdx, fromIdx);
    }, PHASE_CLOUD_WIPE_MS);
  };

  runStage25DRef.current = (idx) => {
    const currentStops = stopsRef.current;
    if (!currentStops.length) return;
    const stop = currentStops[idx];
    const stageMs = Math.max(4000, Math.round((stop?.durationSec || 8.5) * 1000));

    setPhase('stage_25d');
    setStageOpen(true);

    schedulePausablePhase(stageMs, () => {
      const list = stopsRef.current;
      if (!list.length) return;
      const nextIdx = (idx + 1) % list.length;
      runCloudReturnRef.current?.(idx, nextIdx);
    });
  };

  runCloudIntoStageRef.current = (idx) => {
    clearAllTimers();
    phaseClockRef.current = { startedAt: 0, remainingMs: 0, onDone: null };
    setPhase('cloud_wipe');
    setWipeDirection('into_stage');
    setWipeKey((k) => k + 1);

    // Reveal 2.5D Stage cleanly at peak cloud veil
    addTrackedTimer(() => {
      setStageOpen(true);
      setStageRunId((r) => r + 1);
    }, CLOUD_SWAP_MIDPOINT_MS);

    addTrackedTimer(() => {
      runStage25DRef.current?.(idx);
    }, PHASE_CLOUD_WIPE_MS);
  };

  runGlobeFlyRef.current = (targetIdx, fromIdx = null) => {
    const currentStops = stopsRef.current;
    if (!currentStops.length) return;

    const safeIdx = ((targetIdx % currentStops.length) + currentStops.length) % currentStops.length;
    setActive(true);
    setPaused(false);
    setPauseReason('');
    setStageOpen(false);
    setPrevStopIndex(fromIdx);
    setStopIndex(safeIdx);
    setPhase('globe_fly');
    setFlightTriggerKey((k) => k + 1);

    schedulePausablePhase(PHASE_GLOBE_FLY_MS, () => {
      runCloudIntoStageRef.current?.(safeIdx);
    });
  };

  const startTour = useCallback((startIndex = 0) => {
    if (!stopsRef.current.length) return;
    runGlobeFlyRef.current?.(startIndex, null);
  }, []);

  const pauseTour = useCallback(
    (reason = 'manual') => {
      const st = stateRef.current;
      if (!st.active || st.paused) return;

      const clock = phaseClockRef.current;
      if (clock.startedAt > 0 && clock.onDone) {
        const elapsed = performance.now() - clock.startedAt;
        phaseClockRef.current = {
          startedAt: 0,
          remainingMs: Math.max(300, clock.remainingMs - elapsed),
          onDone: clock.onDone,
        };
      }

      clearAllTimers();

      // Never leave the user frozen mid-cloud wipe — snap cleanly to destination phase
      if (st.phase === 'cloud_wipe') {
        setStageOpen(true);
        setPhase('stage_25d');
        const idx = st.stopIndex;
        const stop = stopsRef.current[idx];
        const stageMs = Math.max(4000, Math.round((stop?.durationSec || 8.5) * 1000));
        phaseClockRef.current = {
          startedAt: 0,
          remainingMs: stageMs,
          onDone: () => {
            const list = stopsRef.current;
            if (!list.length) return;
            runCloudReturnRef.current?.(idx, (idx + 1) % list.length);
          },
        };
      } else if (st.phase === 'cloud_return') {
        setStageOpen(false);
        setPhase('globe_fly');
      }

      setPaused(true);
      setPauseReason(reason);
    },
    [clearAllTimers]
  );

  const pauseForUserInteraction = useCallback(() => {
    pauseTour('interact');
  }, [pauseTour]);

  const resumeTour = useCallback(() => {
    const st = stateRef.current;
    if (!st.active || !st.paused) return;

    setPaused(false);
    setPauseReason('');

    const clock = phaseClockRef.current;
    if (clock.onDone && clock.remainingMs > 0) {
      schedulePausablePhase(clock.remainingMs, clock.onDone);
      return;
    }

    // Fallback resume path when user manually opened a stop in paused state
    if (st.stageOpen) {
      const idx = st.stopIndex;
      const list = stopsRef.current;
      const stop = list[idx];
      const stageMs = Math.max(4000, Math.round((stop?.durationSec || 8.5) * 1000));
      setPhase('stage_25d');
      schedulePausablePhase(stageMs, () => {
        if (!stopsRef.current.length) return;
        runCloudReturnRef.current?.(idx, (idx + 1) % stopsRef.current.length);
      });
    } else {
      runGlobeFlyRef.current?.(st.stopIndex, prevStopIndex);
    }
  }, [schedulePausablePhase, prevStopIndex]);

  const togglePause = useCallback(() => {
    if (stateRef.current.paused) {
      resumeTour();
    } else {
      pauseTour('manual');
    }
  }, [pauseTour, resumeTour]);

  const nextStop = useCallback(() => {
    const list = stopsRef.current;
    if (!list.length) return;
    const currentIdx = stateRef.current.stopIndex;
    const nextIdx = (currentIdx + 1) % list.length;

    setActive(true);
    setPaused(false);
    setPauseReason('');

    if (stateRef.current.stageOpen) {
      runCloudReturnRef.current?.(currentIdx, nextIdx);
    } else {
      runGlobeFlyRef.current?.(nextIdx, currentIdx);
    }
  }, []);

  const jumpToStop = useCallback(
    (targetIdx, { pauseAfterOpen = false } = {}) => {
      const list = stopsRef.current;
      if (!list.length) return;
      const safeIdx = ((targetIdx % list.length) + list.length) % list.length;

      clearAllTimers();
      setActive(true);
      setPrevStopIndex(stateRef.current.stopIndex);
      setStopIndex(safeIdx);

      if (pauseAfterOpen) {
        setPaused(true);
        setPauseReason('interact');
        setPhase('cloud_wipe');
        setWipeDirection('into_stage');
        setWipeKey((k) => k + 1);

        addTrackedTimer(() => {
          setStageOpen(true);
          setStageRunId((r) => r + 1);
          setPhase('stage_25d');
          const stop = stopsRef.current[safeIdx];
          const stageMs = Math.max(4000, Math.round((stop?.durationSec || 8.5) * 1000));
          phaseClockRef.current = {
            startedAt: 0,
            remainingMs: stageMs,
            onDone: () => {
              if (!stopsRef.current.length) return;
              runCloudReturnRef.current?.(safeIdx, (safeIdx + 1) % stopsRef.current.length);
            },
          };
        }, CLOUD_SWAP_MIDPOINT_MS);
      } else {
        setPaused(false);
        setPauseReason('');
        runGlobeFlyRef.current?.(safeIdx, stateRef.current.stopIndex);
      }
    },
    [clearAllTimers, addTrackedTimer]
  );

  const exitTour = useCallback(() => {
    clearAllTimers();
    stopAllTactileAudio();
    phaseClockRef.current = { startedAt: 0, remainingMs: 0, onDone: null };
    setActive(false);
    setPaused(false);
    setPauseReason('');
    setPhase('idle');
    setStageOpen(false);
    setPrevStopIndex(null);
  }, [clearAllTimers]);

  // Mandatory cleanup on unmount: zero orphaned timers or Web Audio nodes
  useEffect(() => {
    return () => {
      clearAllTimers();
      stopAllTactileAudio();
    };
  }, [clearAllTimers]);

  return {
    active,
    paused,
    pauseReason,
    phase,
    stageOpen,
    stopIndex,
    prevStopIndex,
    flightTriggerKey,
    wipeKey,
    wipeDirection,
    stageRunId,
    startTour,
    pauseTour,
    pauseForUserInteraction,
    resumeTour,
    togglePause,
    nextStop,
    jumpToStop,
    exitTour,
  };
}
