import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { playCloudWhoosh } from '../../utils/tactileAudio';

/**
 * CloudWipeTransition — 0.65s Zoom-Through-Clouds Cinematic Veil
 * Synchronized tightly with procedural `playCloudWhoosh()` Web Audio bandpass wind sweep.
 * Triggered whenever `triggerKey` increments (> 0).
 */
export default function CloudWipeTransition({
  triggerKey = 0,
  title = '',
  subtitle = '',
  direction = 'into_stage', // 'into_stage' | 'to_globe'
}) {
  const [visible, setVisible] = useState(false);
  const rootRef = useRef(null);
  const veilRef = useRef(null);
  const cloudOuterRef = useRef(null);
  const cloudMidRef = useRef(null);
  const cloudInnerRef = useRef(null);
  const ringRef = useRef(null);
  const captionRef = useRef(null);
  const tlRef = useRef(null);

  useEffect(() => {
    if (!triggerKey) return undefined;

    setVisible(true);
    playCloudWhoosh();

    const rafId = requestAnimationFrame(() => {
      if (!rootRef.current) return;

      if (tlRef.current) {
        tlRef.current.kill();
        tlRef.current = null;
      }

      const isIntoStage = direction !== 'to_globe';
      const startScale = isIntoStage ? 0.62 : 1.78;
      const midScale = 1.24;
      const endScale = isIntoStage ? 2.28 : 0.72;

      const tl = gsap.timeline({
        onComplete: () => {
          setVisible(false);
          tlRef.current = null;
        },
      });

      // Reset states before the 0.65s sweep
      gsap.set(veilRef.current, { opacity: 0 });
      gsap.set(cloudOuterRef.current, { opacity: 0, scale: startScale * 0.9, rotate: -6 });
      gsap.set(cloudMidRef.current, { opacity: 0, scale: startScale, rotate: 5 });
      gsap.set(cloudInnerRef.current, { opacity: 0, scale: startScale * 1.12, rotate: -3 });
      gsap.set(ringRef.current, { opacity: 0, scale: isIntoStage ? 0.65 : 1.4 });
      if (captionRef.current) {
        gsap.set(captionRef.current, { opacity: 0, y: 10 });
      }

      // 0.00s -> 0.30s: Rapid atmospheric entry through misty clouds
      tl.to(
        veilRef.current,
        { opacity: 0.92, duration: 0.28, ease: 'power2.in' },
        0
      )
        .to(
          cloudOuterRef.current,
          { opacity: 0.96, scale: midScale * 0.96, rotate: 0, duration: 0.3, ease: 'power2.out' },
          0
        )
        .to(
          cloudMidRef.current,
          { opacity: 0.9, scale: midScale * 1.06, rotate: 2, duration: 0.3, ease: 'power2.out' },
          0.02
        )
        .to(
          cloudInnerRef.current,
          { opacity: 0.78, scale: midScale * 1.16, rotate: 0, duration: 0.3, ease: 'power2.out' },
          0.04
        )
        .to(
          ringRef.current,
          { opacity: 0.55, scale: 1.04, duration: 0.28, ease: 'power2.out' },
          0.06
        );

      if (captionRef.current) {
        tl.to(
          captionRef.current,
          { opacity: 1, y: 0, duration: 0.2, ease: 'power2.out' },
          0.14
        ).to(
          captionRef.current,
          { opacity: 0, y: -8, duration: 0.18, ease: 'power2.in' },
          0.42
        );
      }

      // 0.34s -> 0.65s: Burst through mist into clear stage/globe
      tl.to(
        cloudInnerRef.current,
        { opacity: 0, scale: endScale * 1.12, duration: 0.31, ease: 'power2.in' },
        0.34
      )
        .to(
          cloudMidRef.current,
          { opacity: 0, scale: endScale, duration: 0.31, ease: 'power2.in' },
          0.34
        )
        .to(
          cloudOuterRef.current,
          { opacity: 0, scale: endScale * 0.94, duration: 0.31, ease: 'power2.in' },
          0.34
        )
        .to(
          ringRef.current,
          { opacity: 0, scale: isIntoStage ? 1.55 : 0.6, duration: 0.28, ease: 'power2.in' },
          0.35
        )
        .to(
          veilRef.current,
          { opacity: 0, duration: 0.27, ease: 'power2.inOut' },
          0.38
        );

      tlRef.current = tl;
    });

    return () => {
      cancelAnimationFrame(rafId);
      if (tlRef.current) {
        tlRef.current.kill();
        tlRef.current = null;
      }
    };
  }, [triggerKey, direction]);

  if (!visible) return null;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[90] overflow-hidden select-none"
    >
      {/* Smoked obsidian lacquer blackout peak */}
      <div
        ref={veilRef}
        className="absolute inset-0 bg-[#0B0A09]"
        style={{ willChange: 'opacity' }}
      />

      {/* Outer heavy cloud bank */}
      <div
        ref={cloudOuterRef}
        className="absolute -inset-[22%]"
        style={{
          willChange: 'transform, opacity',
          background:
            'radial-gradient(circle at 22% 32%, rgba(28,25,22,0.96) 0%, rgba(16,14,12,0.75) 36%, transparent 64%), ' +
            'radial-gradient(circle at 78% 68%, rgba(26,23,20,0.96) 0%, rgba(14,12,11,0.72) 38%, transparent 66%), ' +
            'radial-gradient(circle at 50% 50%, rgba(22,20,18,0.88) 0%, rgba(11,10,9,0.94) 55%, rgba(11,10,9,0.98) 100%)',
          filter: 'blur(24px)',
        }}
      />

      {/* Mid translucent mist with subtle warm antique-brass edge light */}
      <div
        ref={cloudMidRef}
        className="absolute -inset-[18%]"
        style={{
          willChange: 'transform, opacity',
          background:
            'radial-gradient(ellipse 46% 34% at 32% 42%, rgba(201,166,107,0.22) 0%, rgba(150,142,130,0.12) 42%, transparent 72%), ' +
            'radial-gradient(ellipse 48% 36% at 68% 58%, rgba(237,232,223,0.16) 0%, rgba(201,166,107,0.10) 44%, transparent 72%)',
          filter: 'blur(34px)',
        }}
      />

      {/* Inner bright altitude haze wisps zooming past lens */}
      <div
        ref={cloudInnerRef}
        className="absolute -inset-[12%]"
        style={{
          willChange: 'transform, opacity',
          background:
            'radial-gradient(circle at 50% 50%, transparent 14%, rgba(237,232,223,0.14) 38%, rgba(201,166,107,0.16) 56%, rgba(11,10,9,0.92) 86%)',
          filter: 'blur(18px)',
        }}
      />

      {/* Delicate brass optical aperture ring */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          ref={ringRef}
          className="h-56 w-56 rounded-full border border-[#C9A66B]/35 sm:h-72 sm:w-72"
          style={{
            willChange: 'transform, opacity',
            boxShadow: '0 0 60px rgba(201,166,107,0.16), inset 0 0 40px rgba(201,166,107,0.08)',
          }}
        />
      </div>

      {/* Whisper caption at cloud peak */}
      {(title || subtitle) && (
        <div
          ref={captionRef}
          className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
          style={{ willChange: 'transform, opacity' }}
        >
          {subtitle && (
            <p className="tabular-meta text-[10px] tracking-[0.26em] text-[#C9A66B] uppercase">
              {subtitle}
            </p>
          )}
          {title && (
            <p className="font-editorial mt-2 text-2xl font-normal text-[#EDE8DF] sm:text-4xl">
              {title}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
