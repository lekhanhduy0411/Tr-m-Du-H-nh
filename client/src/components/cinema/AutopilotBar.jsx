import { Pause, Play, SkipForward, Square } from 'lucide-react';
import { playShutterClick } from '../../utils/tactileAudio';

/**
 * AutopilotBar — Ultra-compact bottom-right floating control cluster during Documentary Autopilot.
 * Buttons: Tạm dừng / Tiếp tục, Trạm tiếp theo ⏭, Thoát chế độ Phim.
 */
export default function AutopilotBar({
  active = false,
  paused = false,
  pauseReason = '',
  phase = 'idle',
  stopIndex = 0,
  totalStops = 0,
  currentStopName = '',
  onTogglePause,
  onNextStop,
  onExit,
}) {
  if (!active) return null;

  const phaseLabel =
    paused
      ? pauseReason === 'interact'
        ? 'Tạm dừng · Chế độ tự do'
        : 'Đang tạm dừng'
      : phase === 'globe_fly'
        ? 'Đang bay tới trạm'
        : phase === 'stage_25d'
          ? 'Đang chiếu tư liệu 2.5D'
          : 'Đang chuyển cảnh';

  return (
    <aside
      aria-label="Điều khiển chế độ Phim tài liệu Tự động"
      className="fixed right-4 bottom-4 z-[85] max-w-[calc(100vw-2rem)] border border-[#C9A66B]/40 bg-[#161412]/88 px-3 py-2 text-[#EDE8DF] shadow-[0_18px_48px_rgba(0,0,0,0.72)] backdrop-blur-md sm:right-6 sm:bottom-6"
    >
      <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3">
        {/* Compact current stop telemetry */}
        <div className="min-w-0 pr-1">
          <div className="flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                paused ? 'bg-[#8C3B2B]' : 'animate-pulse bg-[#C9A66B]'
              }`}
            />
            <span className="tabular-meta text-[9.5px] tracking-[0.16em] text-[#C9A66B] uppercase">
              {String(stopIndex + 1).padStart(2, '0')}/{String(totalStops).padStart(2, '0')} ·{' '}
              {phaseLabel}
            </span>
          </div>
          {currentStopName && (
            <p className="font-editorial mt-0.5 max-w-[180px] truncate text-sm text-[#EDE8DF]">
              {currentStopName}
            </p>
          )}
        </div>

        <span aria-hidden="true" className="hidden h-7 w-px bg-[#C9A66B]/22 sm:block" />

        {/* 3 Compact Tactile Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playShutterClick();
              onTogglePause?.();
            }}
            className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#C9A66B]/45 bg-[#C9A66B]/14 px-2.5 py-1.5 text-[11px] font-medium text-[#EDE8DF] transition-colors hover:border-[#C9A66B] hover:bg-[#C9A66B]/24"
          >
            {paused ? (
              <>
                <Play className="h-3.5 w-3.5 fill-current text-[#C9A66B]" />
                <span>Tiếp tục</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5 fill-current text-[#C9A66B]" />
                <span>Tạm dừng</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playShutterClick();
              onNextStop?.();
            }}
            className="inline-flex min-h-[36px] items-center gap-1.5 border border-white/12 bg-[#0B0A09]/65 px-2.5 py-1.5 text-[11px] text-[#EDE8DF]/90 transition-colors hover:border-[#C9A66B]/60 hover:text-[#EDE8DF]"
          >
            <span>Trạm tiếp theo</span>
            <SkipForward className="h-3.5 w-3.5 text-[#C9A66B]" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={() => {
              playShutterClick();
              onExit?.();
            }}
            className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#8C3B2B]/55 bg-[#8C3B2B]/18 px-2.5 py-1.5 text-[11px] text-[#EDE8DF]/90 transition-colors hover:border-[#8C3B2B] hover:bg-[#8C3B2B]/32"
          >
            <Square className="h-3 w-3 fill-current text-[#E08A78]" />
            <span className="hidden sm:inline">Thoát chế độ Phim</span>
            <span className="sm:hidden">Thoát</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
