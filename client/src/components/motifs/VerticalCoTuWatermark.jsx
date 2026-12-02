// 5. Vertical Cổ Tự Watermark — Subtle vertical heritage script on desktop margins (>= 1280px)
const PRESETS = {
  sonHa: { chars: ['山', '河'], sub: 'SƠN HÀ' },
  coTich: { chars: ['古', '蹟'], sub: 'CỔ TÍCH' },
  vanHien: { chars: ['文', '獻'], sub: 'VĂN HIẾN' },
  linhKhi: { chars: ['靈', '氣'], sub: 'LINH KHÍ' },
};

export default function VerticalCoTuWatermark({
  variant = 'sonHa',
  side = 'left',
  className = '',
}) {
  const item = PRESETS[variant] || PRESETS.sonHa;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute top-24 hidden flex-col items-center gap-4 select-none xl:flex ${
        side === 'left' ? 'left-4' : 'right-4'
      } ${className}`}
      style={{ opacity: 0.055 }}
    >
      <span className="h-14 w-px bg-[#C9A66B]" />
      <div className="flex flex-col items-center gap-2 font-editorial text-4xl leading-none text-[#C9A66B]">
        {item.chars.map((ch, idx) => (
          <span key={idx}>{ch}</span>
        ))}
      </div>
      <span
        className="tabular-meta text-[9px] tracking-[0.35em] text-[#C9A66B]"
        style={{ writingMode: 'vertical-rl' }}
      >
        {item.sub}
      </span>
      <span className="h-14 w-px bg-[#C9A66B]" />
    </div>
  );
}
