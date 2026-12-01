import { useCallback, useRef, useState } from 'react';
import { MoveHorizontal, Moon, Sun } from 'lucide-react';
import SmartImage from './SmartImage';

export default function DayNightSlider({
  dayImage,
  nightImage,
  name,
  accentColor = '#2D6A4F',
}) {
  const containerRef = useRef(null);
  const draggingRef = useRef(false);
  const [position, setPosition] = useState(50);

  const updatePositionFromClientX = useCallback((clientX) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const percent = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(98, Math.max(2, percent)));
  }, []);

  const handlePointerDown = (event) => {
    draggingRef.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    updatePositionFromClientX(event.clientX);
  };

  const handlePointerMove = (event) => {
    if (!draggingRef.current) return;
    updatePositionFromClientX(event.clientX);
  };

  const handlePointerUp = (event) => {
    draggingRef.current = false;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setPosition((p) => Math.max(2, p - 4));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setPosition((p) => Math.min(98, p + 4));
    }
  };

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        role="slider"
        tabIndex={0}
        aria-label={`So sánh cảnh sắc ngày và đêm tại ${name}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(position)}
        data-cursor="KÉO SO SÁNH"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        onDragStart={(e) => e.preventDefault()}
        style={{ touchAction: 'pan-y' }}
        className="relative aspect-[16/10] w-full overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)] select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        {/* Night layer (base full layer) */}
        <div className="pointer-events-none absolute inset-0">
          <SmartImage
            src={nightImage}
            alt={`${name} về đêm`}
            fallbackTitle={`${name} — Về đêm`}
            accentColor={accentColor}
            aspectClass="h-full w-full"
          />
        </div>

        {/* Day layer (clipped dynamically via clipPath so aspect never shifts) */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <SmartImage
            src={dayImage}
            alt={`${name} ban ngày`}
            fallbackTitle={`${name} — Ban ngày`}
            accentColor={accentColor}
            aspectClass="h-full w-full"
          />
        </div>

        {/* Corner quiet time labels */}
        <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-1.5 bg-[#111315]/70 px-3 py-1.5 text-[11px] text-[#F7F5F0] backdrop-blur-sm">
          <Sun className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Ban ngày</span>
        </div>
        <div className="pointer-events-none absolute top-4 right-4 flex items-center gap-1.5 bg-[#111315]/70 px-3 py-1.5 text-[11px] text-[#F7F5F0] backdrop-blur-sm">
          <Moon className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Hoàng hôn & Đêm</span>
        </div>

        {/* Vertical divider line & tactile drag handle (>= 44x44px hit target) */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 z-10 w-[1.5px]"
          style={{
            left: `${position}%`,
            backgroundColor: '#F7F5F0',
          }}
        >
          <div
            className="absolute top-1/2 left-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#F7F5F0]/80 bg-[#111315]/85 text-[#F7F5F0] backdrop-blur-sm"
            style={{ borderColor: accentColor }}
          >
            <MoveHorizontal className="h-4 w-4" strokeWidth={1.5} />
          </div>
        </div>
      </div>

      {/* Quiet quick-position bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <span>Kéo ngang trực tiếp hoặc dùng phím mũi tên để đối chiếu ánh sáng</span>
        <div className="flex items-center gap-1">
          {[
            { label: 'Ban ngày', val: 92 },
            { label: '50 / 50', val: 50 },
            { label: 'Về đêm', val: 8 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setPosition(preset.val)}
              className="min-h-[36px] border border-[var(--border-hairline)] px-3 py-1 text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
