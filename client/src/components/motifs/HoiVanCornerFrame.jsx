// 2. Hồi Văn Chữ Công Corner Frame — 4 antique-brass Vietnamese geometric corners with open edges
function Corner({ className = '', flipX = false, flipY = false }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none absolute z-10 ${className}`}
      style={{
        transform: `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})`,
      }}
    >
      <path
        d="M1 23 V1 H23 M1 8 H10 V14 H6 V11 M8 1 V5 H15"
        stroke="#C9A66B"
        strokeWidth="0.8"
        strokeOpacity="0.48"
        strokeLinecap="square"
      />
    </svg>
  );
}

export default function HoiVanCornerFrame({ children, className = '' }) {
  return (
    <div className={`relative p-2.5 sm:p-3 ${className}`}>
      <Corner className="top-0 left-0" />
      <Corner className="top-0 right-0" flipX />
      <Corner className="bottom-0 left-0" flipY />
      <Corner className="right-0 bottom-0" flipX flipY />
      {children}
    </div>
  );
}
