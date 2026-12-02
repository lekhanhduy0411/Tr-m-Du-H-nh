// 6. Regional Motif Badge — Dynamically renders the fine-line Vietnamese emblem matching each of the 7 regions
const REGION_TITLES = {
  'tay-bac': 'Hoa văn thổ cẩm Tây Bắc',
  'dong-bac': 'Hoa văn thổ cẩm Đông Bắc',
  dbsh: 'Hoa văn lá đề & rồng thời Lý',
  'mien-trung': 'Hoa văn Bát Bửu & tháp Chàm',
  'tay-nguyen': 'Hoa văn cồng chiêng & nhà Rông',
  'nam-bo': 'Hoa sen & sóng nước Cửu Long',
  'bien-dao': 'Hải đồ & la bàn cổ phương Đông',
};

export default function RegionalMotifBadge({
  culturalRegion = 'mien-trung',
  size = 28,
  className = '',
}) {
  const title = REGION_TITLES[culturalRegion] || REGION_TITLES['mien-trung'];

  const renderGlyph = () => {
    if (culturalRegion === 'tay-bac' || culturalRegion === 'dong-bac') {
      // Geometric highland brocade diamond (Thổ cẩm)
      return (
        <>
          <polygon points="16,2 30,16 16,30 2,16" stroke="#C9A66B" strokeWidth="0.8" />
          <polygon points="16,7 25,16 16,25 7,16" stroke="#C9A66B" strokeWidth="0.8" />
          <polygon points="16,12 20,16 16,20 12,16" stroke="#C9A66B" strokeWidth="0.8" />
          <path d="M16 2 V7 M30 16 H25 M16 30 V25 M2 16 H7" stroke="#C9A66B" strokeWidth="0.8" />
        </>
      );
    }

    if (culturalRegion === 'dbsh') {
      // Lý-dynasty Bodhi leaf & stylized dragon crest (Lá đề & Rồng thời Lý)
      return (
        <>
          <path
            d="M16 3 C23 9, 27 16, 24 23 C22 27, 18 28, 16 29 C14 28, 10 27, 8 23 C5 16, 9 9, 16 3 Z"
            stroke="#C9A66B"
            strokeWidth="0.8"
          />
          <path
            d="M16 8 C19 13, 13 17, 16 22 C18 24, 15 26, 16 28"
            stroke="#C9A66B"
            strokeWidth="0.8"
            strokeLinecap="round"
          />
          <path d="M12 15 C14 14, 18 14, 20 15 M11 20 C14 19, 18 19, 21 20" stroke="#C9A66B" strokeWidth="0.8" />
        </>
      );
    }

    if (culturalRegion === 'tay-nguyen') {
      // Gong concentric rings & towering Rông roof (Cồng chiêng & Nhà Rông)
      return (
        <>
          <path d="M16 3 L26 19 H6 Z" stroke="#C9A66B" strokeWidth="0.8" />
          <line x1="10" y1="19" x2="10" y2="28" stroke="#C9A66B" strokeWidth="0.8" />
          <line x1="22" y1="19" x2="22" y2="28" stroke="#C9A66B" strokeWidth="0.8" />
          <circle cx="16" cy="23" r="5" stroke="#C9A66B" strokeWidth="0.8" />
          <circle cx="16" cy="23" r="1.8" stroke="#C9A66B" strokeWidth="0.8" />
        </>
      );
    }

    if (culturalRegion === 'nam-bo') {
      // Blooming lotus & Mekong ripples (Hoa sen & Sóng Cửu Long)
      return (
        <>
          <path d="M16 5 C19 10, 19 16, 16 21 C13 16, 13 10, 16 5 Z" stroke="#C9A66B" strokeWidth="0.8" />
          <path d="M16 21 C10 18, 7 13, 8 8 C12 10, 14 14, 16 21 Z" stroke="#C9A66B" strokeWidth="0.8" />
          <path d="M16 21 C22 18, 25 13, 24 8 C20 10, 18 14, 16 21 Z" stroke="#C9A66B" strokeWidth="0.8" />
          <path d="M4 25 Q10 22 16 25 T28 25 M7 28.5 Q11.5 26.5 16 28.5 T25 28.5" stroke="#C9A66B" strokeWidth="0.8" />
        </>
      );
    }

    if (culturalRegion === 'bien-dao') {
      // Eastern antique nautical compass rose (Hải đồ & La bàn cổ)
      return (
        <>
          <circle cx="16" cy="16" r="12" stroke="#C9A66B" strokeWidth="0.8" />
          <circle cx="16" cy="16" r="8" stroke="#C9A66B" strokeWidth="0.8" strokeDasharray="2 2" />
          <polygon points="16,3 18.2,13.8 29,16 18.2,18.2 16,29 13.8,18.2 3,16 13.8,13.8" stroke="#C9A66B" strokeWidth="0.8" />
          <circle cx="16" cy="16" r="1.4" fill="#8C3B2B" />
        </>
      );
    }

    // Default 'mien-trung': Royal Eight Treasures & Chăm tiered spire (Bát Bửu & Tháp Chàm)
    return (
      <>
        <path d="M16 3 L20 9 H12 Z" stroke="#C9A66B" strokeWidth="0.8" />
        <rect x="10" y="9" width="12" height="5" stroke="#C9A66B" strokeWidth="0.8" />
        <rect x="8" y="14" width="16" height="6" stroke="#C9A66B" strokeWidth="0.8" />
        <rect x="6" y="20" width="20" height="8" stroke="#C9A66B" strokeWidth="0.8" />
        <path d="M13 28 V23 C13 21.5 19 21.5 19 23 V28" stroke="#C9A66B" strokeWidth="0.8" />
      </>
    );
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title}
      className={`shrink-0 select-none ${className}`}
    >
      <title>{title}</title>
      {renderGlyph()}
    </svg>
  );
}
