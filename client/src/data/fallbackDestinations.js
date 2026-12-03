export const REGION_OPTIONS = ['Bắc', 'Trung', 'Nam'];

export const CATEGORY_OPTIONS = ['Di sản', 'Thiên nhiên', 'Văn hóa', 'Biển đảo'];

export const MOOD_OPTIONS = [
  'Kiến trúc cổ kính',
  'Sông nước & Thiên nhiên',
  'Tìm sự tĩnh lặng',
  'Săn hoàng hôn',
];

export const SOUNDSCAPE_LABELS = {
  waves: {
    label: 'Sóng biển & Nước vỗ',
    detail: 'Nhịp sóng êm và gió biển sâu tổng hợp bằng Web Audio',
  },
  wind: {
    label: 'Gió núi & Sáo Mèo',
    detail: 'Làn gió qua triền núi cao pha âm hưởng ngũ cung Tây Bắc',
  },
  temple: {
    label: 'Mưa mái ngói & Chuông chùa',
    detail: 'Hạt mưa nhẹ điểm xuyết âm chuông đồng ngân dài trầm ấm',
  },
  forest: {
    label: 'Sông nước & Đàn bầu trầm',
    detail: 'Tiếng nước chảy róc rách hòa cùng cộng hưởng phương Nam',
  },
  mountain: {
    label: 'Gió núi & Sáo Mèo',
    detail: 'Làn gió cao nguyên pha âm hưởng ngũ cung Tây Bắc',
  },
  heritage: {
    label: 'Mưa mái ngói & Chuông chùa',
    detail: 'Hạt mưa nhẹ trên ngói cổ điểm âm chuông chùa trầm ấm',
  },
  island: {
    label: 'Sóng biển & Gió khơi',
    detail: 'Nhịp sóng vỗ dập dìu và gió biển Đông sâu lắng',
  },
  river: {
    label: 'Sông nước & Đàn bầu trầm',
    detail: 'Tiếng nước chảy mềm mại gợi nhớ vùng sông nước Cửu Long',
  },
};

export const MONTH_LABELS = [
  { num: 1, short: 'Th.1', full: 'Tháng 1' },
  { num: 2, short: 'Th.2', full: 'Tháng 2' },
  { num: 3, short: 'Th.3', full: 'Tháng 3' },
  { num: 4, short: 'Th.4', full: 'Tháng 4' },
  { num: 5, short: 'Th.5', full: 'Tháng 5' },
  { num: 6, short: 'Th.6', full: 'Tháng 6' },
  { num: 7, short: 'Th.7', full: 'Tháng 7' },
  { num: 8, short: 'Th.8', full: 'Tháng 8' },
  { num: 9, short: 'Th.9', full: 'Tháng 9' },
  { num: 10, short: 'Th.10', full: 'Tháng 10' },
  { num: 11, short: 'Th.11', full: 'Tháng 11' },
  { num: 12, short: 'Th.12', full: 'Tháng 12' },
];

export const FALLBACK_DESTINATIONS = [
  {
    _id: 'fallback-1',
    slug: 'ao-ba-om-tra-vinh',
    name: 'Ao Bà Om',
    location: 'Phường 8, Thành phố Trà Vinh',
    region: 'Nam',
    provinceCode: '54/64',
    provinceSlug: 'tra-vinh',
    provinceName: 'Trà Vinh',
    category: 'Di sản',
    culturalRegion: 'nam-bo',
    isFeatured: true,
    imageStatus: 'verified',
    imageSourceNote: 'Bộ ảnh gốc 18 tư liệu chuẩn Trạm Du Hành',
    coordinates: '9°55\'27"N 106°18\'12"E',
    mapPosition: { x: 35.2, y: 84.2 },
    accentColor: '#2D6A4F',
    bestSeason: 'Mùa khô & Lễ hội Ok Om Bok (Tháng 10 – Tháng 3)',
    bestMonths: [1, 2, 3, 10, 11, 12],
    moods: ['Sông nước & Thiên nhiên', 'Tìm sự tĩnh lặng'],
    soundscapeType: 'forest',
    heroImage: '/images/ao-ba-om-day.jpg',
    dayImage: '/images/ao-ba-om-day.jpg',
    nightImage: '/images/ao-ba-om-night.jpg',
    quote: 'Dưới tán dầu cổ thụ trăm năm, mặt nước phẳng lặng giữ lại cả một miền ký ức Khmer Nam Bộ.',
    summary:
      'Thắng cảnh hình vuông độc đáo giữa lòng Trà Vinh, nơi mặt ao sen soi bóng những gốc cây dầu, cây sao hàng trăm tuổi với bộ rễ uốn lượn trồi lên khỏi triền cát như những tác phẩm điêu khắc tự nhiên.',
    story: [
      'Cách trung tâm thành phố Trà Vinh chừng bảy cây số về hướng Tây Nam, Ao Bà Om hiện ra không giống bất kỳ hồ nước nào khác ở đồng bằng sông Cửu Long. Mặt ao gần như vuông vức — người dân địa phương gọi là Ao Vuông — được bao bọc bởi những gò cát cổ xưa và hàng trăm gốc dầu, gốc sao có tuổi đời tính bằng thế kỷ.',
      'Điều làm nên linh hồn thị giác của nơi đây là những bộ rễ cổ thụ khổng lồ. Qua nhiều mùa mưa nắng bào mòn triền đất cát, rễ cây trồi lên mặt đất, đan cài vào nhau thành những hình thù kỳ vĩ như bàn tay thời gian đang ôm lấy mặt nước. Buổi sớm tinh mơ, khi sương mỏng còn vương trên cánh sen hồng, ánh nắng xuyên qua vòm lá xanh thẫm vẽ nên những vệt sáng dịu dàng lên từng thớ vỏ xù xì.',
      'Trong tâm thức cộng đồng người Khmer Nam Bộ, Ao Bà Om gắn liền với truyền thuyết cuộc thi đào ao giữa phái nam và phái nữ thuở khai hoang, nơi sự khéo léo và bền bỉ của bà Om đã để lại nguồn nước ngọt quý giá cho cả phum sóc. Đêm rằm tháng Mười âm lịch hằng năm, trong lễ hội Ok Om Bok cúng trăng, hàng nghìn chiếc đèn gió và hoa đăng được thả xuống mặt ao, biến không gian tĩnh mịch thường ngày thành một dải ngân hà lặng lẽ trôi trên mặt nước.',
      'Đến Ao Bà Om không phải để đi qua vội vã, mà để ngồi trên một gốc rễ cổ thụ đã nhẵn bóng theo năm tháng, lắng nghe gió thổi rì rào qua tán cây cao vút và cảm nhận nhịp thời gian chầm chậm tan vào sắc xanh thăm thẳm của miền Tây Nam Bộ.',
    ],
    goldenMoment: {
      time: '06:00 AM — 07:30 AM',
      title: 'Nắng xiên tán dầu cổ thụ & sương sớm đọng trên sen hồng',
      climateNote:
        'Khí hậu nhiệt đới ôn hòa quanh năm; tháng 10–3 trời hanh khô, mặt ao tĩnh như gương và ít mưa chiều.',
    },
    threeExperiences: {
      scenery:
        'Ngồi tựa bộ rễ cổ thụ phía triền cát Tây nhìn ánh nắng sớm lọc qua tầng lá dầu trăm tuổi đổ xuống mặt ao vuông.',
      culture:
        'Tản bộ sang Chùa Âng cổ kính và Bảo tàng Văn hóa Dân tộc Khmer ngay đối diện; dự đêm thả hoa đăng Ok Om Bok vào rằm tháng 10 âm lịch.',
      cuisine:
        'Thưởng thức bún nước lèo Trà Vinh đậm hương mắm bò hóc, bánh tét Trà Cuôn và dừa sáp Cầu Kè béo ngậy ở quán nhỏ ven đường Nguyễn Đáng.',
    },
    nearbyDestinations: [
      {
        name: 'Chùa Hang',
        slug: 'chua-hang-tra-vinh',
        provinceCode: '54/64',
        distanceKm: 6,
        travelNote: '15 phút theo Quốc lộ 54 về thị trấn Châu Thành',
      },
      {
        name: 'Bến Tre (Xứ dừa Cửu Long)',
        slug: '',
        provinceCode: '53/64',
        distanceKm: 52,
        travelNote: 'Qua cầu Cổ Chiên hướng Đông Bắc dọc sông Tiền',
      },
      {
        name: 'Cần Thơ (Bến Ninh Kiều)',
        slug: '',
        provinceCode: '59/64',
        distanceKm: 85,
        travelNote: 'Theo Quốc lộ 54 kết nối trung tâm Tây Đô',
      },
    ],
    gallery: [
      {
        url: '/images/ao-ba-om-day.jpg',
        caption: 'Mặt ao vuông phẳng lặng phản chiếu tán rừng dầu cổ thụ trong nắng sớm Trà Vinh.',
        cameraSpec: '28mm f/4.0 · 1/250s · ISO 100 — Bờ Bắc Ao Bà Om',
      },
      {
        url: '/images/ao-ba-om-detail.jpg',
        caption: 'Những bộ rễ cổ thụ hàng trăm năm tuổi trồi lên khỏi triền cát như điêu khắc tự nhiên.',
        cameraSpec: '50mm f/2.0 · 1/500s · ISO 160 — Triền cát phía Tây',
      },
      {
        url: '/images/ao-ba-om-night.jpg',
        caption: 'Ánh chạng vạng xanh thẫm và sắc đèn ấm phản chiếu trên mặt nước tĩnh lặng.',
        cameraSpec: '35mm f/1.8 · 1/15s · ISO 800 — Góc nhìn từ chùa Âng',
      },
    ],
    localTips: [
      {
        title: 'Khoảnh khắc ánh sáng đẹp nhất',
        detail:
          'Từ 6:00 đến 8:00 sáng, sương mỏng còn đọng trên lá sen và nắng xiên qua tán dầu tạo các dải sáng rõ nét. Chiều muộn từ 16:30 thích hợp tản bộ quanh bờ cát râm mát.',
      },
      {
        title: 'Kết nối không gian văn hóa liền kề',
        detail:
          'Ngay đối diện Ao Bà Om là Chùa Âng cổ kính và Bảo tàng Văn hóa Dân tộc Khmer Trà Vinh — nên đi bộ ghé thăm trong cùng một buổi sáng để hiểu trọn câu chuyện địa phương.',
      },
      {
        title: 'Lưu ý gìn giữ di sản',
        detail:
          'Không khắc chữ hay leo trèo lên các nhánh rễ cổ thụ yếu; giữ yên tĩnh khi đi gần khu vực khuôn viên chùa liền kề.',
      },
    ],
  },
  {
    _id: 'fallback-2',
    slug: 'chua-hang-tra-vinh',
    name: 'Chùa Hang',
    location: 'Thị trấn Châu Thành, Tỉnh Trà Vinh',
    region: 'Nam',
    provinceCode: '54/64',
    provinceSlug: 'tra-vinh',
    provinceName: 'Trà Vinh',
    category: 'Di sản',
    culturalRegion: 'nam-bo',
    isFeatured: true,
    imageStatus: 'verified',
    imageSourceNote: 'Bộ ảnh gốc 18 tư liệu chuẩn Trạm Du Hành',
    coordinates: '9°53\'10"N 106°20\'38"E',
    mapPosition: { x: 37.0, y: 86.6 },
    accentColor: '#B85A3A',
    bestSeason: 'Mùa khô & Lễ Chol Chnam Thmay (Tháng 12 – Tháng 4)',
    bestMonths: [1, 2, 3, 4, 11, 12],
    moods: ['Kiến trúc cổ kính', 'Tìm sự tĩnh lặng'],
    soundscapeType: 'temple',
    heroImage: '/images/chua-hang-day.jpg',
    dayImage: '/images/chua-hang-day.jpg',
    nightImage: '/images/chua-hang-night.jpg',
    quote: 'Bước qua vòm cổng đá rêu phong như cửa hang cổ, mọi ồn ã ngoài kia bỗng lùi lại thành tiếng chim rừng.',
    summary:
      'Ngôi chùa Phật giáo Nam tông Khmer hơn ba thế kỷ tuổi nổi tiếng với cổng vòm kiên cố hình hang động, khuôn viên rừng sao cổ thụ làm tổ cho hàng nghìn loài chim và xưởng điêu khắc gỗ truyền thống của các nghệ nhân.',
    story: [
      'Tên chính thức là Kompông Chrây, Chùa Hang tọa lạc trầm mặc giữa thị trấn Châu Thành, tỉnh Trà Vinh. Ngay từ lối vào phụ hướng ra dòng sông Long Bình, du khách đã ấn tượng mạnh với cổng chùa được xây bằng tường dày hàng thước, tạo thành ba vòm cuốn nối tiếp sâu hun hút tựa một hang đá cổ — nguồn gốc của tên gọi mộc mạc mà giàu sức gợi: Chùa Hang.',
      'Qua khỏi vòm cổng trầm màu đất nung và vàng son phai nắng là một thế giới hoàn toàn khác biệt. Hơn mười héc-ta khuôn viên được che phủ bởi những hàng cây sao, cây dầu vươn thẳng tắp lên trời xanh. Trên những tầng tán cao ấy là nơi trú ngụ tự nhiên của hàng nghìn cánh cò, vạc và chim trời, khiến ngôi cổ tự mang vẻ thanh tịnh hiếm có giữa đồng bằng.',
      'Chính điện Chùa Hang kết tinh tinh hoa mỹ thuật Khmer Nam Bộ với tầng mái cong vút vươn cao, đầu đao chạm hình thần điểu Krud, rắn thần Naga và những phù điêu kể lại tiền thân Đức Phật. Dưới bóng mát phía sau khuôn viên là xưởng điêu khắc gỗ mộc mạc, nơi các nghệ nhân địa phương kiên nhẫn thổi hồn vào từng gốc sao, gốc dầu thành tượng chim muông và linh vật mang đậm hơi thở phương Nam.',
      'Khi nắng chiều ngả màu hổ phách trượt dọc theo mái ngói cổ và tiếng chuông chùa ngân vang hòa vào tiếng cánh chim gọi đàn trở về tổ, Chùa Hang hiện lên như một bức tranh thiền họa sống động về sự giao hòa giữa đức tin, thủ công mỹ nghệ và thiên nhiên bản địa.',
    ],
    goldenMoment: {
      time: '04:30 PM — 05:50 PM',
      title: 'Nắng hổ phách trượt mái chính điện & hàng nghìn cánh chim về tổ',
      climateNote:
        'Tháng 12 đến tháng 4 nắng nhẹ, nền trời trong và khuôn viên rừng sao cổ thụ luôn mát mẻ hơn bên ngoài 3–4°C.',
    },
    threeExperiences: {
      scenery:
        'Đứng trước ba vòm cuốn sâu hun hút phía cổng sông Long Bình ngắm luồng sáng xiên rọi xuống sân cát trắng tĩnh mịch.',
      culture:
        'Ghé xưởng điêu khắc gỗ phía sau chính điện trò chuyện cùng các nghệ nhân chạm gốc sao, gốc dầu thành chim muông Nam Bộ.',
      cuisine:
        'Thử chù ụ rang me, bánh canh Bến Có nóng hổi và ly nước thốt nốt mát lành sau buổi chiều dạo chùa.',
    },
    nearbyDestinations: [
      {
        name: 'Ao Bà Om',
        slug: 'ao-ba-om-tra-vinh',
        provinceCode: '54/64',
        distanceKm: 6,
        travelNote: 'Kết nối cùng tuyến văn hóa Khmer trong nửa ngày',
      },
      {
        name: 'Sóc Trăng (Chùa Dơi & Chùa Chén Kiểu)',
        slug: '',
        provinceCode: '61/64',
        distanceKm: 64,
        travelNote: 'Xuôi về hướng Tây Nam qua phà Đại Ngãi',
      },
      {
        name: 'Vĩnh Long (Cù lao An Bình)',
        slug: '',
        provinceCode: '55/64',
        distanceKm: 68,
        travelNote: 'Theo Quốc lộ 53 qua vùng vườn cây ăn trái',
      },
    ],
    gallery: [
      {
        url: '/images/chua-hang-day.jpg',
        caption: 'Vòm cổng hình hang động đặc trưng phủ sắc thời gian dưới tán rừng sao xanh thẫm.',
        cameraSpec: '24mm f/4.0 · 1/320s · ISO 100 — Cổng phụ hướng sông Long Bình',
      },
      {
        url: '/images/chua-hang-detail.jpg',
        caption: 'Nghệ thuật chạm khắc gỗ và hoa văn mái chùa Nam tông Khmer dưới ánh nắng xiên.',
        cameraSpec: '85mm f/2.8 · 1/400s · ISO 125 — Mái hiên chính điện',
      },
      {
        url: '/images/chua-hang-night.jpg',
        caption: 'Ngôi cổ tự chìm vào sắc lam hoàng hôn khi ánh đèn vàng bắt đầu thắp sáng chính điện.',
        cameraSpec: '35mm f/2.0 · 1/10s · ISO 1000 — Sân cát trung tâm',
      },
    ],
    localTips: [
      {
        title: 'Ứng xử văn hóa nơi tôn nghiêm',
        detail:
          'Mặc trang phục lịch sự qua gối, che vai; tháo giày dép trước khi bước vào chính điện và xin phép nhẹ nhàng trước khi chụp ảnh các vị sư hay nghệ nhân đang làm việc.',
      },
      {
        title: 'Ghé thăm xưởng điêu khắc gỗ',
        detail:
          'Khu xưởng nằm sâu trong khuôn viên phía sau chính điện, mở cửa tự do vào ban ngày. Nên đi vào buổi sáng để thấy ánh nắng lọt qua bụi gỗ rất giàu chất điện ảnh.',
      },
      {
        title: 'Đường đi thuận tiện',
        detail:
          'Từ thành phố Trà Vinh đi theo Quốc lộ 54 về hướng Châu Thành khoảng 5km. Có thể kết hợp cùng tuyến Ao Bà Om – Chùa Hang trong một ngày thong thả.',
      },
    ],
  },
  {
    _id: 'fallback-3',
    slug: 'co-do-hue',
    name: 'Cố đô Huế',
    location: 'Thành phố Huế',
    region: 'Trung',
    provinceCode: '31/64',
    provinceSlug: 'hue',
    provinceName: 'Thành phố Huế',
    category: 'Di sản',
    culturalRegion: 'mien-trung',
    isFeatured: true,
    imageStatus: 'verified',
    imageSourceNote: 'Bộ ảnh gốc 18 tư liệu chuẩn Trạm Du Hành',
    coordinates: '16°28\'10"N 107°34\'40"E',
    mapPosition: { x: 44.2, y: 45.6 },
    accentColor: '#9B2226',
    bestSeason: 'Mùa xuân trong trẻo & Đầu hạ (Tháng 2 – Tháng 5)',
    bestMonths: [2, 3, 4, 5, 8],
    moods: ['Kiến trúc cổ kính', 'Tìm sự tĩnh lặng', 'Săn hoàng hôn'],
    soundscapeType: 'temple',
    heroImage: '/images/co-do-hue-day.jpg',
    dayImage: '/images/co-do-hue-day.jpg',
    nightImage: '/images/co-do-hue-night.jpg',
    quote: 'Ở Huế, ngay cả lớp rêu phong trên tường thành cũng biết kể chuyện bằng giọng trầm mặc của hai thế kỷ.',
    summary:
      'Quần thể di tích kinh thành triều Nguyễn bên dòng sông Hương thơ mộng, nơi kiến trúc cung đình sơn son thếp vàng hòa quyện cùng thiên nhiên sông núi và nhịp sống chậm rãi trầm tư.',
    story: [
      'Nằm uy nghiêm bên bờ Bắc sông Hương, Cố đô Huế là bản giao hưởng giữa quy hoạch phong thủy phương Đông và mỹ học kiến trúc gỗ truyền thống Việt Nam. Từ Ngọ Môn năm cửa tráng lệ đến Điện Thái Hòa, Tử Cấm Thành và hệ thống lăng tẩm ẩn mình giữa đồi thông vùng Tây Nam, mọi công trình đều nương theo thế đất, thế nước như thể tự nhiên sinh ra cùng núi Ngự Bình.',
      'Huế đẹp nhất khi không vội vàng. Trong ánh sớm mai mù sương, tường gạch vồ bám rêu xanh dọc hào nước Kinh Thành phản chiếu dáng mái ngói hoàng lưu ly mềm mại. Bước qua những hành lang sơn đỏ kéo dài hun hút, tiếng bước chân khẽ vang giữa không gian vắng lặng khiến khoảng cách hàng trăm năm như thu hẹp lại trong gang tấc.',
      'Chiều xuống trên dòng Hương Giang là một bản phối màu hiếm gặp: bầu trời chuyển từ xanh ngọc sang tím thẫm, còn mặt sông lặng lờ phản chiếu bóng tháp Phước Duyên chùa Thiên Mụ và những nhịp cầu Tràng Tiền. Đêm đến, khi hệ thống chiếu sáng mỹ thuật nâng niu từng đường cong mái cổ của Ngọ Môn, Huế không rực rỡ ồn ào mà tỏa ra khí chất trầm lắng, đài các của một kinh đô xưa.',
      'Hơn cả một quần thể di sản thế giới, Huế là một trạng thái cảm xúc — nơi văn hóa ẩm thực tinh tế, nhã nhạc cung đình và nếp sống khoan thai dạy người lữ hành cách lắng nghe sự im lặng.',
    ],
    goldenMoment: {
      time: '05:30 PM — 06:30 PM',
      title: 'Hoàng hôn tím thẫm trên sông Hương & Đại Nội lên đèn vàng',
      climateNote:
        'Tháng 2–5 trời trong dịu mát; riêng tháng 10–11 mưa phùn giăng phủ tường rêu tạo sắc phim cổ điển rất riêng của Cố đô.',
    },
    threeExperiences: {
      scenery:
        'Đón nắng sớm lúc 7:00 bên hào nước Ngọ Môn khi mặt sen phẳng lặng, rồi ngắm hoàng hôn từ đồi Vọng Cảnh nhìn xuống khúc uốn sông Hương.',
      culture:
        'Lắng nghe Nhã nhạc cung đình tại Duyệt Thị Đường và tản bộ qua những khu nhà vườn Kim Long còn giữ nếp gỗ xưa.',
      cuisine:
        'Khởi đầu ngày bằng tô bún bò Huế đậm sả ruốc, chiều nhấp chén trà sen Tịnh Tâm cùng bánh bèo – nậm – lọc và cà phê muối cổ truyền.',
    },
    nearbyDestinations: [
      {
        name: 'Phố cổ Hội An',
        slug: 'pho-co-hoi-an',
        provinceCode: '33/64',
        distanceKm: 122,
        travelNote: 'Vượt đèo Hải Vân huyền thoại nối liền hai kinh đô di sản',
      },
      {
        name: 'Đà Nẵng (Đèo Hải Vân & Sơn Trà)',
        slug: '',
        provinceCode: '32/64',
        distanceKm: 94,
        travelNote: '2 giờ đi tàu hỏa ven biển ngắm vịnh Lăng Cô',
      },
      {
        name: 'Quảng Trị (Thành cổ & Cửa Tùng)',
        slug: '',
        provinceCode: '30/64',
        distanceKm: 62,
        travelNote: 'Ngược Quốc lộ 1A về vùng đất lịch sử phía Bắc',
      },
    ],
    gallery: [
      {
        url: '/images/co-do-hue-day.jpg',
        caption: 'Ngọ Môn soi bóng xuống hào nước tĩnh lặng trong buổi sớm mai cố đô.',
        cameraSpec: '24mm f/5.6 · 1/320s · ISO 100 — Quảng trường Ngọ Môn',
      },
      {
        url: '/images/co-do-hue-detail.jpg',
        caption: 'Hành lang gỗ sơn son và tường gạch rêu phong dưới tia nắng cuối chiều.',
        cameraSpec: '50mm f/2.0 · 1/200s · ISO 200 — Khu vực Trường Lang Đại Nội',
      },
      {
        url: '/images/co-do-hue-night.jpg',
        caption: 'Vẻ uy nghi trầm mặc của lầu Ngũ Phụng khi ánh đèn đêm thắp sáng Hoàng thành.',
        cameraSpec: '28mm f/2.8 · 1/8s · ISO 1250 — Mặt trong Ngọ Môn',
      },
    ],
    localTips: [
      {
        title: 'Khởi hành sớm vào Đại Nội',
        detail:
          'Nên vào cổng Ngọ Môn ngay lúc 7:00 sáng khi khuôn viên còn vắng bóng người, nắng dịu chiếu xiên vào các hành lang gỗ và mặt hồ sen còn phẳng như gương.',
      },
      {
        title: 'Chiều muộn bên sông Hương',
        detail:
          'Từ 17:00 đến 18:15 là thời điểm ngắm hoàng hôn đẹp nhất tại đồi Vọng Cảnh hoặc bến thuyền gần chùa Thiên Mụ, trước khi quay lại ngắm Đại Nội lên đèn.',
      },
      {
        title: 'Mùa mưa Huế mang nét đẹp riêng',
        detail:
          'Nếu ghé vào tháng 10–11, hãy chuẩn bị áo mưa mỏng tối màu; mưa phùn Huế phủ lên lớp rêu xanh và mái ngói sẫm màu một chất phim nhựa rất đặc trưng.',
      },
    ],
  },
  {
    _id: 'fallback-4',
    slug: 'vinh-ha-long',
    name: 'Vịnh Hạ Long',
    location: 'Thành phố Hạ Long, Tỉnh Quảng Ninh',
    region: 'Bắc',
    provinceCode: '14/64',
    provinceSlug: 'quang-ninh',
    provinceName: 'Quảng Ninh',
    category: 'Biển đảo',
    culturalRegion: 'dong-bac',
    isFeatured: true,
    imageStatus: 'verified',
    imageSourceNote: 'Bộ ảnh gốc 18 tư liệu chuẩn Trạm Du Hành',
    coordinates: '20°54\'36"N 107°11\'02"E',
    mapPosition: { x: 41.8, y: 18.8 },
    accentColor: '#1D4E89',
    bestSeason: 'Thu trong xanh & Xuân bảng lảng sương (Tháng 3 – Tháng 5, Tháng 9 – Tháng 11)',
    bestMonths: [3, 4, 5, 9, 10, 11],
    moods: ['Sông nước & Thiên nhiên', 'Săn hoàng hôn'],
    soundscapeType: 'waves',
    heroImage: '/images/vinh-ha-long-day.jpg',
    dayImage: '/images/vinh-ha-long-day.jpg',
    nightImage: '/images/vinh-ha-long-night.jpg',
    quote: 'Hàng nghìn khối đá vôi nhô lên giữa biển ngọc như những nét bút thủy mặc vẽ chậm giữa trời mây.',
    summary:
      'Kỳ quan địa chất biển đảo với gần hai nghìn hòn đảo đá vôi muôn hình vạn trạng, các hang động karst kỳ vĩ và làn nước xanh ngọc bích tĩnh lặng giữa vịnh Bắc Bộ.',
    story: [
      'Được kiến tạo qua hơn năm trăm triệu năm biến thiên địa chất, Vịnh Hạ Long là một bảo tàng karst khổng lồ lộ thiên giữa biển trời Đông Bắc. Gần hai nghìn hòn đảo đá vôi lớn nhỏ phủ thảm thực vật nhiệt đới nhô lên từ làn nước xanh lục bảo, xếp lớp nối tiếp nhau đến tận chân trời như một bức tranh sơn thủy thủy mặc dài vô tận.',
      'Vẻ đẹp của Hạ Long biến hóa theo từng giờ ánh sáng. Buổi bình minh mùa xuân, làn sương bạc bảng lảng ôm lấy chân núi đá, khiến những ngọn đảo xa mờ đi thành nhiều tầng lam nhạt. Khi mặt trời lên cao, nước biển chuyển sang sắc ngọc trong vắt, để lộ nhịp chèo khoan thai của con thuyền gỗ len lỏi qua những tùng, áng kín gió nơi chỉ còn tiếng mái chèo khua nước và tiếng sóng vỗ khẽ vào chân vách đá.',
      'Chiều tà là khoảnh khắc ngoạn mục nhất trên vịnh. Ánh nắng cuối ngày rót sắc đồng ấm áp dọc theo sườn núi dựng đứng trước khi nhường chỗ cho bầu trời chàm thẫm. Khi đêm xuống hoàn toàn giữa vùng vịnh tĩnh lặng, không còn ánh đèn phố thị, chỉ còn bóng núi đen trầm mặc nổi lên trên nền sao và vài đốm sáng nhỏ ấm áp từ mũi thuyền neo đậu xa xa.',
      'Hạ Long không chỉ gây choáng ngợp bởi quy mô thiên nhiên, mà còn chạm tới chiều sâu cảm xúc bởi sự tĩnh tại kỳ diệu của vùng biển kín — nơi nước, đá và mây trời cùng giữ chung một nhịp thở chậm.',
    ],
    goldenMoment: {
      time: '05:20 AM — 06:45 AM',
      title: 'Sương bạc thủy mặc ôm chân núi đá vôi vùng vịnh tĩnh',
      climateNote:
        'Tháng 9–11 trời cao, nước ngọc trong sâu nhất; tháng 3–4 sương mù xuân phủ nhẹ tạo chiều sâu nhiều tầng lam mờ ảo.',
    },
    threeExperiences: {
      scenery:
        'Chèo kayak chậm qua các tùng, áng kín gió tại vịnh Bái Tử Long hoặc Lan Hạ khi mặt nước phẳng lặng không một gợn sóng.',
      culture:
        'Ghé làng chài nổi Cửa Vạn lắng nghe câu hát giao duyên trên biển và tìm hiểu nếp sinh hoạt trăm năm của ngư dân vùng vịnh.',
      cuisine:
        'Thưởng thức chả mực giã tay Hạ Long nóng giòn, sam biển nướng và tô bún bề bề đậm vị biển sớm ven bến Hòn Gai.',
    },
    nearbyDestinations: [
      {
        name: 'Hải Phòng (Quần đảo Cát Bà)',
        slug: '',
        provinceCode: '24/64',
        distanceKm: 42,
        travelNote: 'Qua vịnh Lan Hạ nối liền rừng quốc gia trên đảo đá vôi',
      },
      {
        name: 'Ninh Bình (Tràng An — Hạ Long trên cạn)',
        slug: '',
        provinceCode: '25/64',
        distanceKm: 165,
        travelNote: 'Cung đường di sản karst biển – sông tiêu biểu miền Bắc',
      },
      {
        name: 'Quần đảo Hoàng Sa & Trường Sa',
        slug: '',
        provinceCode: '64/64',
        distanceKm: 580,
        travelNote: 'Hải trình biển đảo thiêng liêng ngoài khơi Biển Đông',
      },
    ],
    gallery: [
      {
        url: '/images/vinh-ha-long-day.jpg',
        caption: 'Thuyền gỗ lướt chậm qua mê cung đảo đá vôi phủ sương sớm trên làn nước ngọc.',
        cameraSpec: '35mm f/5.6 · 1/500s · ISO 100 — Khu vực vùng lõi vịnh Hạ Long',
      },
      {
        url: '/images/vinh-ha-long-detail.jpg',
        caption: 'Góc nhìn từ đỉnh đảo đá nhìn xuống hệ thống tùng, áng xanh thẫm đan xen.',
        cameraSpec: '24mm f/8.0 · 1/400s · ISO 100 — Đỉnh quan sát trên cao',
      },
      {
        url: '/images/vinh-ha-long-night.jpg',
        caption: 'Hoàng hôn chàm thẫm buông xuống những bóng núi đá vôi trập trùng giữa vịnh.',
        cameraSpec: '50mm f/2.0 · 1/20s · ISO 800 — Vùng vịnh Bái Tử Long giáp ranh',
      },
    ],
    localTips: [
      {
        title: 'Lựa chọn mùa để thấy hai sắc thái vịnh',
        detail:
          'Tháng 9 đến tháng 11 trời cao, nắng trong và nước xanh sâu nhất. Tháng 3 đến tháng 4 có sương mù sáng sớm rất giàu chất thơ thủy mặc.',
      },
      {
        title: 'Ngắm vịnh từ những tuyến yên tĩnh',
        detail:
          'Ưu tiên các tuyến khám phá vùng vịnh Bái Tử Long hoặc Lan Hạ liền kề để tận hưởng không gian hoang sơ, ít tàu thuyền và nghe rõ tiếng sóng vỗ vách đá.',
      },
      {
        title: 'Bảo vệ hệ sinh thái biển đảo',
        detail:
          'Không mang chai nhựa dùng một lần ra vịnh, giữ khoảng cách an toàn với hệ thực vật đặc hữu mọc trên vách đá vôi.',
      },
    ],
  },
  {
    _id: 'fallback-5',
    slug: 'mu-cang-chai',
    name: 'Mù Cang Chải',
    location: 'Huyện Mù Cang Chải, Tỉnh Yên Bái',
    region: 'Bắc',
    provinceCode: '06/64',
    provinceSlug: 'yen-bai',
    provinceName: 'Yên Bái',
    category: 'Thiên nhiên',
    culturalRegion: 'tay-bac',
    isFeatured: true,
    imageStatus: 'verified',
    imageSourceNote: 'Bộ ảnh gốc 18 tư liệu chuẩn Trạm Du Hành',
    coordinates: '21°51\'04"N 104°05\'18"E',
    mapPosition: { x: 22.4, y: 13.0 },
    accentColor: '#C49A45',
    bestSeason: 'Mùa nước đổ (Tháng 5 – 6) & Mùa lúa chín vàng (Tháng 9 – 10)',
    bestMonths: [5, 6, 9, 10],
    moods: ['Sông nước & Thiên nhiên', 'Săn hoàng hôn', 'Tìm sự tĩnh lặng'],
    soundscapeType: 'wind',
    heroImage: '/images/mu-cang-chai-day.jpg',
    dayImage: '/images/mu-cang-chai-day.jpg',
    nightImage: '/images/mu-cang-chai-night.jpg',
    quote: 'Trên triền núi Hoàng Liên Sơn, bàn tay người Mông đã tạc nên những đường cong vàng óng chạm tới chân mây.',
    summary:
      'Kiệt tác ruộng bậc thang danh thắng quốc gia đặc biệt nằm ở chân dãy Hoàng Liên Sơn, nơi những đường đồng mức canh tác của đồng bào Mông uốn lượn tầng tầng lớp lớp giữa biển mây Tây Bắc.',
    story: [
      'Vượt qua đèo Khau Phạ — một trong tứ đại đỉnh đèo hiểm trở bậc nhất miền Bắc — thung lũng Mù Cang Chải mở ra như một sân khấu địa hình tráng lệ. Qua nhiều thế hệ sinh sống ở độ cao hơn một nghìn mét, đồng bào dân tộc Mông đã kiên nhẫn san gạt từng sườn dốc đứng để tạo nên hơn hai nghìn héc-ta ruộng bậc thang ở La Pán Tẩn, Chế Cu Nha và Dế Xu Phình.',
      'Mỗi năm Mù Cang Chải khoác lên mình hai tấm áo ngoạn mục nhất. Vào tháng Năm, tháng Sáu là mùa nước đổ: khi những cơn mưa đầu hạ trút xuống, nước dẫn từ khe núi tràn đầy từng thửa ruộng, biến cả sườn đồi thành hàng nghìn mảnh gương nhỏ phản chiếu mây trời và ánh mặt trời lấp lánh. Đến tháng Chín, tháng Mười, toàn bộ không gian chuyển sang sắc vàng mật ong rực rỡ của mùa lúa chín, hương lúa mới theo gió núi lan tỏa khắp các bản làng.',
      'Đứng trên đồi Mâm Xôi hay dọc triền Chế Cu Nha lúc hoàng hôn, ta thấy rõ sự giao thoa kỳ diệu giữa sức lao động bền bỉ của con người và quy mô hùng vĩ của thiên nhiên. Khi mặt trời lặn sau đỉnh núi phía Tây, từng tầng ruộng chìm dần vào sắc lam khói, vài ánh lửa bếp nhen nhóm lên từ những ngôi nhà gỗ pơ-mu lợp mái đơn sơ nằm rải rác trên sườn đồi.',
      'Mù Cang Chải để lại trong lòng người lữ hành không chỉ những khung hình rực rỡ, mà còn sự kính trọng sâu sắc trước tri thức canh tác bản địa đã biến núi đá khắc nghiệt thành nguồn sống và kiệt tác nghệ thuật.',
    ],
    goldenMoment: {
      time: '05:15 AM — 06:30 AM',
      title: 'Sương mù phủ thung lũng Lìm Mông & nắng sớm rọi tầng lúa vàng',
      climateNote:
        'Độ cao trên 1.000m khiến sáng sớm và chiều tối se lạnh quanh năm (14–20°C đầu thu); đỉnh đèo Khau Phạ thường có biển mây dày sau cơn mưa nhẹ.',
    },
    threeExperiences: {
      scenery:
        'Đón bình minh trên triền Chế Cu Nha và La Pán Tẩn khi từng dải mây luồn qua ruộng bậc thang như sóng biển chạm vào sườn núi.',
      culture:
        'Thăm bản Lìm Mông, xem phụ nữ Mông vẽ sáp ong trên vải lanh thổ cẩm và lắng nghe tiếng khèn Mông vang lên bên hiên nhà gỗ pơ-mu.',
      cuisine:
        'Nếm cốm nếp Tú Lệ thơm dẻo gói lá dong, xôi ngũ sắc, gà đồi nướng mắc khén và chén trà Shan Tuyết cổ thụ Suối Giàng ấm nóng.',
    },
    nearbyDestinations: [
      {
        name: 'Lào Cai (Sa Pa & Đỉnh Fansipan)',
        slug: '',
        provinceCode: '02/64',
        distanceKm: 138,
        travelNote: 'Vượt đèo Ô Quy Hồ qua dãy Hoàng Liên Sơn',
      },
      {
        name: 'Sơn La (Cao nguyên Mộc Châu)',
        slug: '',
        provinceCode: '04/64',
        distanceKm: 185,
        travelNote: 'Nối trục Tây Bắc qua thung lũng Tà Xùa săn mây',
      },
      {
        name: 'Lai Châu (Đỉnh đèo Ô Quy Hồ)',
        slug: '',
        provinceCode: '03/64',
        distanceKm: 92,
        travelNote: 'Đường núi uốn lượn theo Quốc lộ 32 về phía Tây Bắc',
      },
    ],
    gallery: [
      {
        url: '/images/mu-cang-chai-day.jpg',
        caption: 'Những dải ruộng bậc thang vàng óng uốn lượn tầng lớp tại La Pán Tẩn mùa lúa chín.',
        cameraSpec: '24mm f/8.0 · 1/500s · ISO 100 — Sườn đồi La Pán Tẩn',
      },
      {
        url: '/images/mu-cang-chai-detail.jpg',
        caption: 'Sương sớm bảng lảng trôi qua các đường đồng mức ruộng bậc thang Chế Cu Nha.',
        cameraSpec: '70mm f/4.0 · 1/320s · ISO 125 — Thung lũng Chế Cu Nha',
      },
      {
        url: '/images/mu-cang-chai-night.jpg',
        caption: 'Ánh chạng vạng cuối ngày nhuộm bạc những thửa ruộng bậc thang giữa trời núi Tây Bắc.',
        cameraSpec: '35mm f/2.0 · 1/15s · ISO 1000 — Góc nhìn từ bản Lìm Mông',
      },
    ],
    localTips: [
      {
        title: 'Theo dõi nhịp mùa lúa chín',
        detail:
          'Lúa ở vùng thấp Tú Lệ thường chín sớm hơn từ đầu tháng 9, sau đó mới lan lên La Pán Tẩn và Chế Cu Nha vào cuối tháng 9 đến giữa tháng 10.',
      },
      {
        title: 'Tôn trọng nương ruộng của bà con',
        detail:
          'Tuyệt đối không giẫm vào bờ ruộng hay bẻ lúa khi chụp ảnh; luôn đi theo lối mòn nhỏ đã định sẵn và hỏi ý kiến người dân khi ghé vào các bản làng.',
      },
      {
        title: 'Chuẩn bị cho khí hậu vùng cao',
        detail:
          'Nhiệt độ sáng sớm và tối muộn trên đèo Khau Phạ xuống thấp khá nhanh kể cả đầu thu; nên mang áo khoác cản gió và giày có độ bám tốt cho đường đất dốc.',
      },
    ],
  },
  {
    _id: 'fallback-6',
    slug: 'pho-co-hoi-an',
    name: 'Phố cổ Hội An',
    location: 'Thành phố Hội An, Tỉnh Quảng Nam',
    region: 'Trung',
    provinceCode: '33/64',
    provinceSlug: 'quang-nam',
    provinceName: 'Quảng Nam',
    category: 'Di sản',
    culturalRegion: 'mien-trung',
    isFeatured: true,
    imageStatus: 'verified',
    imageSourceNote: 'Bộ ảnh gốc 18 tư liệu chuẩn Trạm Du Hành',
    coordinates: '15°52\'48"N 108°19\'41"E',
    mapPosition: { x: 48.9, y: 49.2 },
    accentColor: '#D97706',
    bestSeason: 'Mùa khô nắng vàng & Đêm rằm phố cổ (Tháng 2 – Tháng 8)',
    bestMonths: [2, 3, 4, 5, 6, 7, 8],
    moods: ['Kiến trúc cổ kính', 'Săn hoàng hôn', 'Sông nước & Thiên nhiên'],
    soundscapeType: 'waves',
    heroImage: '/images/pho-co-hoi-an-night.jpg',
    dayImage: '/images/pho-co-hoi-an-day.jpg',
    nightImage: '/images/pho-co-hoi-an-night.jpg',
    quote: 'Giữa tường vàng rêu cũ và ánh đèn lồng soi bóng sông Hoài, Hội An lưu giữ nhịp thở của một thương cảng trăm năm.',
    summary:
      'Thương cảng cổ quốc tế thế kỷ XVI – XVII được bảo tồn nguyên vẹn bên hạ lưu sông Thu Bồn, nổi bật với những dãy nhà ống gỗ lợp ngói âm dương, tường vàng nghệ và đêm hội đèn lồng rực rỡ trầm ấm.',
    story: [
      'Nằm bình yên bên hạ lưu dòng Thu Bồn, Phố cổ Hội An từng là thương cảng Faifo sầm uất bậc nhất Đông Nam Á suốt thế kỷ XVI đến XVIII, nơi tàu buôn Việt Nam, Nhật Bản, Trung Hoa và phương Tây gặp gỡ. Trải qua bao biến thiên lịch sử, hơn một nghìn di tích kiến trúc gồm nhà cổ, hội quán, đình chùa và giếng cổ vẫn được giữ gìn gần như nguyên vẹn trong một tổng thể đô thị sống động.',
      'Ban ngày, Hội An quyến rũ bằng bảng màu trầm ấm của vật liệu truyền thống: những bức tường vôi vàng nghệ nhuốm vệt rêu mưa, mái ngói âm dương xô nghiêng san sát, cánh cửa gỗ lim lên nước nâu bóng và giàn hoa giấy rủ mềm trước hiên nhà. Buổi sáng sớm trước bảy giờ, khi phố đi bộ còn vắng bước chân, hương cà phê rang và mùi gỗ ẩm hòa quyện thành ký ức khó quên.',
      'Khi mặt trời khuất dần sau những mái ngói cổ bên kia cầu An Hội, cả khu phố bước vào màn chuyển cảnh huyền diệu nhất. Hàng nghìn chiếc đèn lồng lụa thủ công đồng loạt bừng sáng trên từng hiên nhà, đổ xuống mặt sông Hoài những vệt màu hổ phách, đỏ thẫm và vàng nghệ lung linh. Từng con thuyền gỗ chèo tay lặng lẽ trôi giữa dòng nước điểm xuyết hoa đăng, gợi nhớ bóng dáng một phố thị Á Đông thanh tao thuở xưa.',
      'Vẻ đẹp bền bỉ của Hội An không nằm ở sự phô trương, mà ở cách người phố Hội vẫn ngày ngày sống, làm nghề thủ công và gìn giữ nếp nhà xưa trong từng chi tiết nhỏ bé nhất.',
    ],
    goldenMoment: {
      time: '05:45 PM — 06:50 PM',
      title: 'Bầu trời xanh thẫm giờ chạng vạng & đèn lồng lụa bừng sáng sông Hoài',
      climateNote:
        'Tháng 2–8 trời khô ráo, nắng vàng dịu; đặc biệt tối 14 âm lịch hằng tháng phố cổ tắt đèn điện để giữ nguyên ánh đèn lồng.',
    },
    threeExperiences: {
      scenery:
        'Tản bộ dọc đường Trần Phú và Nguyễn Thái Học lúc 6:00 sáng ngắm nắng xiên tường vàng rêu cũ, rồi đón ánh đèn lồng bên cầu An Hội lúc chập tối.',
      culture:
        'Ghé xưởng làm đèn lồng thủ công, thăm làng gốm Thanh Hà ven sông Thu Bồn và lắng nghe hát Bài Chòi vào đêm rằm.',
      cuisine:
        'Thưởng thức bát cao lầu sợi mì tro Cù Lao Chàm, mì Quảng tôm thịt, bánh mì Phượng và ly nước Mót thảo mộc thơm hương sả chanh.',
    },
    nearbyDestinations: [
      {
        name: 'Cố đô Huế',
        slug: 'co-do-hue',
        provinceCode: '31/64',
        distanceKm: 122,
        travelNote: 'Kết nối con đường di sản miền Trung qua đèo Hải Vân',
      },
      {
        name: 'Thánh địa Mỹ Sơn & Cù Lao Chàm',
        slug: '',
        provinceCode: '33/64',
        distanceKm: 38,
        travelNote: '45 phút về phía Tây thăm quần thể tháp Chăm cổ kính',
      },
      {
        name: 'Đà Nẵng (Ngũ Hành Sơn)',
        slug: '',
        provinceCode: '32/64',
        distanceKm: 28,
        travelNote: 'Dọc cung đường ven biển Sơn Trà – Điện Ngọc',
      },
    ],
    gallery: [
      {
        url: '/images/pho-co-hoi-an-day.jpg',
        caption: 'Nắng sớm trải dịu lên những bức tường vàng vôi cũ và mái ngói âm dương phố cổ.',
        cameraSpec: '35mm f/4.0 · 1/400s · ISO 100 — Đường Trần Phú, sáng sớm',
      },
      {
        url: '/images/pho-co-hoi-an-detail.jpg',
        caption: 'Chùa Cầu — biểu tượng giao thoa kiến trúc Việt – Nhật bên dòng lạch nhỏ.',
        cameraSpec: '50mm f/2.8 · 1/250s · ISO 160 — Góc nhìn bờ Tây Chùa Cầu',
      },
      {
        url: '/images/pho-co-hoi-an-night.jpg',
        caption: 'Ánh đèn lồng lụa và hoa đăng soi bóng lấp lánh trên dòng sông Hoài về đêm.',
        cameraSpec: '28mm f/1.8 · 1/25s · ISO 1000 — Bờ sông đường Bạch Đằng',
      },
    ],
    localTips: [
      {
        title: 'Hai khung giờ đẹp nhất trong ngày',
        detail:
          'Từ 5:45 đến 7:15 sáng để cảm nhận một Hội An tĩnh lặng không tiếng xe và ánh nắng xiên rất đẹp trên tường vàng; từ 17:45 đến 19:00 để đón khoảnh khắc bầu trời xanh thẫm hòa cùng đèn lồng mới lên.',
      },
      {
        title: 'Đêm rằm 14 âm lịch hằng tháng',
        detail:
          'Vào tối 14 âm lịch, khu phố cổ tắt toàn bộ đèn điện quảng cáo để giữ lại duy nhất ánh đèn lồng và tiếng hát bài chòi, cờ người dân gian.',
      },
      {
        title: 'Khám phá vùng ven bằng xe đạp',
        detail:
          'Đạp xe khoảng 15 phút ra làng rau Trà Quế, làng gốm Thanh Hà hoặc cánh đồng lúa Cẩm Châu vào buổi chiều để cảm nhận trọn vẹn sinh thái đồng bằng ven sông Thu Bồn.',
      },
    ],
  },
];
