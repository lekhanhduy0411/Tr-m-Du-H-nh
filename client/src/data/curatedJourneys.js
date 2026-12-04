// 4 Curated Vietnamese Heritage Journeys mapped directly to MongoDB `provinces` -> `destinations` slugs
// Default journey for Autopilot documentary mode: `di-san-xuyen-viet` (all 6 verified isFeatured dossiers)

export const DEFAULT_JOURNEY_ID = 'di-san-xuyen-viet';

export const CURATED_JOURNEYS = [
  {
    id: 'di-san-xuyen-viet',
    title: 'Hành trình Di sản Xuyên Việt',
    subtitle: 'Sáu hồ sơ chuyên sâu kết nối mây núi Tây Bắc, vịnh ngọc Đông Bắc, cố đô miền Trung và cổ tự Khmer Nam Bộ',
    totalKm: 2180,
    bestSeason: 'Tháng 2 – Tháng 5 & Tháng 9 – Tháng 11',
    accentColor: '#C9A66B',
    stops: [
      { provinceSlug: 'yen-bai', destinationSlug: 'mu-cang-chai', durationSec: 8.5 },
      { provinceSlug: 'quang-ninh', destinationSlug: 'vinh-ha-long', durationSec: 8.5 },
      { provinceSlug: 'hue', destinationSlug: 'co-do-hue', durationSec: 8.5 },
      { provinceSlug: 'quang-nam', destinationSlug: 'pho-co-hoi-an', durationSec: 8.5 },
      { provinceSlug: 'tra-vinh', destinationSlug: 'ao-ba-om-tra-vinh', durationSec: 8.5 },
      { provinceSlug: 'tra-vinh', destinationSlug: 'chua-hang-tra-vinh', durationSec: 8.5 },
    ],
  },
  {
    id: 'san-may-tay-bac',
    title: 'Cung đường Săn Mây Tây Bắc',
    subtitle: 'Từ thung lũng Mai Châu bảng lảng qua sống lưng Tà Xùa, ruộng bậc thang Mù Cang Chải đến hẻm vực Mã Pí Lèng',
    totalKm: 860,
    bestSeason: 'Tháng 9 – Tháng 11 & Tháng 3 – Tháng 5',
    accentColor: '#C49A45',
    stops: [
      { provinceSlug: 'hoa-binh', destinationSlug: 'thung-lung-mai-chau', durationSec: 8.5 },
      { provinceSlug: 'son-la', destinationSlug: 'song-lung-khung-long-ta-xua', durationSec: 8.5 },
      { provinceSlug: 'yen-bai', destinationSlug: 'mu-cang-chai', durationSec: 8.5 },
      { provinceSlug: 'lao-cai', destinationSlug: 'thung-lung-muong-hoa-sa-pa', durationSec: 8.5 },
      { provinceSlug: 'ha-giang', destinationSlug: 'deo-ma-pi-leng-song-nho-que', durationSec: 8.5 },
    ],
  },
  {
    id: 'con-duong-di-san-mien-trung',
    title: 'Con đường Di sản Miền Trung',
    subtitle: 'Trục di sản đá vôi Tràng An – Phong Nha nối liền kinh thành Huế, đèo Hải Vân, phố cổ Hội An và ghềnh đá Phú Yên',
    totalKm: 1140,
    bestSeason: 'Tháng 2 – Tháng 8',
    accentColor: '#9B2226',
    stops: [
      { provinceSlug: 'ninh-binh', destinationSlug: 'quan-the-danh-thang-trang-an', durationSec: 8.5 },
      { provinceSlug: 'quang-binh', destinationSlug: 'vuon-quoc-gia-phong-nha-ke-bang', durationSec: 8.5 },
      { provinceSlug: 'hue', destinationSlug: 'co-do-hue', durationSec: 8.5 },
      { provinceSlug: 'da-nang', destinationSlug: 'deo-hai-van-ban-dao-son-tra', durationSec: 8.5 },
      { provinceSlug: 'quang-nam', destinationSlug: 'pho-co-hoi-an', durationSec: 8.5 },
      { provinceSlug: 'phu-yen', destinationSlug: 'ganh-da-dia-bazan-luc-giac', durationSec: 8.5 },
    ],
  },
  {
    id: 'phuong-nam-song-nuoc',
    title: 'Ký ức Sông nước & Chùa Khmer',
    subtitle: 'Xuôi dòng Cửu Long qua rạch dừa Bến Tre, bóng cổ thụ Ao Bà Om, chợ nổi Cái Răng, rừng tràm Trà Sư đến cực Nam Đất Mũi',
    totalKm: 620,
    bestSeason: 'Tháng 11 – Tháng 4',
    accentColor: '#2D6A4F',
    stops: [
      {
        provinceSlug: 'tp-ho-chi-minh',
        destinationSlug: 'buu-dien-trung-tam-nha-tho-duc-ba-sai-gon',
        durationSec: 8.5,
      },
      { provinceSlug: 'ben-tre', destinationSlug: 'rach-dua-nuoc-cuu-long-ben-tre', durationSec: 8.5 },
      { provinceSlug: 'tra-vinh', destinationSlug: 'ao-ba-om-tra-vinh', durationSec: 8.5 },
      { provinceSlug: 'can-tho', destinationSlug: 'cho-noi-cai-rang', durationSec: 8.5 },
      { provinceSlug: 'an-giang', destinationSlug: 'rung-tram-tra-su', durationSec: 8.5 },
      { provinceSlug: 'ca-mau', destinationSlug: 'mui-ca-mau-cuc-nam-to-quoc', durationSec: 8.5 },
    ],
  },
];

export function getJourneyById(id) {
  return (
    CURATED_JOURNEYS.find((j) => j.id === id) ||
    CURATED_JOURNEYS.find((j) => j.id === DEFAULT_JOURNEY_ID) ||
    CURATED_JOURNEYS[0]
  );
}
