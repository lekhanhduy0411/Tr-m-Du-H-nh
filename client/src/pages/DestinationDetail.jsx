import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Compass,
  MapPin,
  Sun,
} from 'lucide-react';
import { useDestinations } from '../context/DestinationsContext';
import { useTheme } from '../context/ThemeContext';
import { useJournal } from '../context/JournalContext';
import { useLanguage } from '../context/LanguageContext';
import { useSound } from '../context/SoundContext';
import { useReducedMotionPreference } from '../hooks/useReducedMotionPreference';
import { fetchDestinationBySlug } from '../services/api';
import { FALLBACK_DESTINATIONS } from '../data/fallbackDestinations';
import { CULTURAL_REGION_MAP, inferCulturalRegion } from '../data/vietnam64Regions';
import { toRoman } from '../utils/format';
import { scrollToTarget } from '../utils/scroll';
import { useIntroPhase } from '../utils/intro';
import CurtainTransition from '../components/CurtainTransition';
import SmartImage from '../components/SmartImage';
import DayNightSlider from '../components/DayNightSlider';
import SoundscapePlayer from '../components/SoundscapePlayer';
import GalleryLightbox from '../components/GalleryLightbox';
import PostcardGenerator from '../components/PostcardGenerator';
import SplitTextReveal from '../components/motion/SplitTextReveal';
import HoiVanCornerFrame from '../components/motifs/HoiVanCornerFrame';
import LotusTocIndicator from '../components/motifs/LotusTocIndicator';
import RegionalMotifBadge from '../components/motifs/RegionalMotifBadge';
import ThuyBaDivider from '../components/motifs/ThuyBaDivider';

function SectionHeader({ num, label, hint }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-2 border-b border-[var(--border-brass)] pb-4 sm:flex-row sm:items-end">
      <div className="flex items-center gap-4">
        <span className="tabular-meta text-xs tracking-[0.2em] text-[#C9A66B]">{num}</span>
        <span className="label-mono text-[#EDE8DF]/88">{label}</span>
      </div>
      {hint && <p className="text-xs text-[#968E82]">{hint}</p>}
    </div>
  );
}

function DestinationCoverHero({
  destination,
  culturalRegionId,
  culturalRegionLabel,
  position,
  introReady,
  onBack,
  t,
}) {
  const heroRef = useRef(null);
  const reducedMotion = useReducedMotionPreference();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const parallaxY = useTransform(scrollYProgress, [0, 1], ['0%', reducedMotion ? '0%' : '14%']);

  const isHeroVerified =
    destination.imageStatus === 'verified' && Boolean(String(destination.heroImage || '').trim());

  return (
    <header
      ref={heroRef}
      className="relative flex min-h-[76vh] w-full flex-col justify-between overflow-hidden border-b border-[var(--border-brass)] bg-[#0B0A09] pt-24 pb-12 md:h-[85vh] md:min-h-[600px] md:pb-16"
    >
      {/* Full-bleed 16:9 parallax cover plate blending seamlessly into obsidian */}
      <motion.div
        style={{ y: parallaxY }}
        className="pointer-events-none absolute -inset-y-12 inset-x-0 will-change-transform"
      >
        <SmartImage
          src={isHeroVerified ? destination.heroImage : ''}
          imageStatus={isHeroVerified ? 'verified' : destination.imageStatus || 'missing'}
          coordinates={destination.coordinates}
          alt={destination.name}
          fallbackTitle={destination.name}
          fallbackSubtitle={destination.location}
          aspectClass="h-full w-full"
          priority
        />
      </motion.div>

      {/* Multi-stop Noir gallery vignette melting into #0B0A09 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to top, #0B0A09 0%, rgba(11,10,9,0.72) 38%, rgba(11,10,9,0.34) 72%, rgba(11,10,9,0.68) 100%)',
        }}
      />

      {/* Top row: Back link & Regional emblem */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-6 md:px-12">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2.5 border border-[var(--border-brass)] bg-[#0B0A09]/65 px-4 text-xs tracking-[0.16em] text-[#EDE8DF] uppercase backdrop-blur-md transition-colors hover:border-[#C9A66B] hover:text-[#C9A66B]"
        >
          <ArrowLeft className="h-4 w-4 text-[#C9A66B]" strokeWidth={1.5} />
          <span>{t.detailBack}</span>
        </button>

        <div className="flex items-center gap-3 border border-[var(--border-brass)] bg-[#0B0A09]/65 px-3.5 py-2 backdrop-blur-md">
          <RegionalMotifBadge culturalRegion={culturalRegionId} size={22} />
          <div className="text-right">
            {destination.provinceCode && (
              <p className="tabular-meta text-[11px] tracking-[0.18em] text-[#C9A66B]">
                {destination.provinceCode}
              </p>
            )}
            <p className="text-[11px] text-[#968E82]">{culturalRegionLabel}</p>
          </div>
        </div>
      </div>

      {/* Bottom row: Monumental title, chapter numeral, coordinates & location */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 md:px-12">
        <p className="label-mono mb-4 text-[#C9A66B]">
          {t.chapter} {toRoman(position)} // {culturalRegionLabel}
        </p>

        <SplitTextReveal
          as="h1"
          immediate
          active={introReady}
          delay={0.12}
          stagger={0.055}
          text={destination.name}
          className="font-editorial block max-w-4xl font-normal leading-[1.08] tracking-[-0.02em] text-[#EDE8DF]"
          style={{ fontSize: 'clamp(2.8rem, 6.2vw, 5.6rem)' }}
        />

        <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-2 text-xs text-[#968E82]">
          <span className="tabular-meta tracking-[0.2em] text-[#C9A66B]">
            {destination.coordinates}
          </span>
          <span className="inline-flex items-center gap-2 text-[#EDE8DF]/85">
            <MapPin className="h-3.5 w-3.5 text-[#C9A66B]" strokeWidth={1.5} />
            <span>{destination.location}</span>
          </span>
        </div>
      </div>
    </header>
  );
}

// Noir Heritage 6-Module Destination Dossier:
// 85vh Cover Hero + Sticky LotusTocIndicator Left Rail + 6 Editorial Modules on Right Column.
export default function DestinationDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { destinations, getBySlug } = useDestinations();
  const { setAccentColor, resetAccentColor } = useTheme();
  const { isSaved, toggleSaved } = useJournal();
  const { lang, t } = useLanguage();
  const { playMicroSfx } = useSound();
  const introPhase = useIntroPhase();

  const [fetchedItem, setFetchedItem] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [activeSection, setActiveSection] = useState('cau-chuyen-ngay-dem');

  const tocItems = useMemo(
    () => [
      { id: 'cau-chuyen-ngay-dem', num: '01', label: t.detailToc.storyDayNight },
      { id: 'khoanh-khac-vang', num: '02', label: t.detailToc.goldenMoment },
      { id: 'trai-nghiem', num: '03', label: t.detailToc.experiences },
      { id: 'thu-vien-anh', num: '04', label: t.detailToc.gallery },
      { id: 'buu-thiep', num: '05', label: t.detailToc.postcard },
      { id: 'ket-noi-hanh-trinh', num: '06', label: t.detailToc.nearby },
    ],
    [t]
  );

  const fromContext = getBySlug(slug);
  const fallbackMatch = useMemo(
    () => FALLBACK_DESTINATIONS.find((d) => d.slug === slug) || null,
    [slug]
  );

  const destination = fromContext || fetchedItem || fallbackMatch;

  useEffect(() => {
    let active = true;
    setNotFound(false);

    if (fromContext) {
      setFetchedItem(null);
      return undefined;
    }

    fetchDestinationBySlug(slug, 6000)
      .then((data) => {
        if (active && data) setFetchedItem(data);
      })
      .catch(() => {
        if (active && !fallbackMatch) setNotFound(true);
      });

    return () => {
      active = false;
    };
  }, [slug, fromContext, fallbackMatch]);

  // Synchronize restrained --accent-dynamic (for reading progress bar & Drop Cap)
  useEffect(() => {
    if (destination?.accentColor) {
      setAccentColor(destination.accentColor);
    }
    return () => {
      resetAccentColor();
    };
  }, [destination?.accentColor, setAccentColor, resetAccentColor]);

  // Track active 6-part TOC section via IntersectionObserver
  const hasDestination = Boolean(destination);
  useEffect(() => {
    if (!hasDestination || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: '-28% 0px -56% 0px', threshold: 0 }
    );
    tocItems.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [hasDestination, slug, tocItems]);

  const { prevDest, nextDest, position, total } = useMemo(() => {
    const list = destinations.length ? destinations : FALLBACK_DESTINATIONS;
    const idx = list.findIndex((d) => d.slug === slug);
    if (idx === -1) return { prevDest: null, nextDest: null, position: 1, total: list.length };
    return {
      prevDest: list[(idx - 1 + list.length) % list.length],
      nextDest: list[(idx + 1) % list.length],
      position: idx + 1,
      total: list.length,
    };
  }, [destinations, slug]);

  if (notFound || !destination) {
    return (
      <CurtainTransition>
        <div className="mx-auto flex min-h-[85vh] max-w-2xl flex-col items-center justify-center px-6 pt-28 text-center">
          <p className="label-mono text-[#C9A66B]">{t.detailNotFoundCode}</p>
          <h1 className="font-editorial mt-4 text-4xl font-normal text-[#EDE8DF]">
            {t.detailNotFoundTitle}
          </h1>
          <Link
            to="/"
            className="mt-8 inline-flex min-h-[46px] items-center gap-2.5 border border-[var(--border-brass-strong)] px-6 py-2.5 text-xs tracking-[0.16em] text-[#EDE8DF] uppercase transition-colors hover:border-[#C9A66B] hover:bg-[#C9A66B] hover:text-[#0B0A09]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            <span>{t.detailNotFoundBack}</span>
          </Link>
        </div>
      </CurtainTransition>
    );
  }

  const saved = isSaved(destination.slug);
  const story = destination.story || [];
  const culturalRegionId = inferCulturalRegion(destination);
  const culturalRegionInfo = CULTURAL_REGION_MAP[culturalRegionId];
  const culturalRegionLabel = culturalRegionInfo
    ? lang === 'en'
      ? culturalRegionInfo.labelEn
      : culturalRegionInfo.labelVi
    : t.regions[destination.region] || destination.region;

  // Safe goldenMoment with graceful defaults if an Admin record leaves it blank
  const goldenMoment = {
    time: destination.goldenMoment?.time || '05:30 – 06:30 · 17:15 – 18:10',
    title:
      destination.goldenMoment?.title ||
      (lang === 'en'
        ? 'Twilight transition between mist and lantern glow'
        : 'Khoảnh khắc giao thoa giữa ánh chiều tà và đêm sâu'),
    climateNote:
      destination.goldenMoment?.climateNote ||
      destination.bestSeason ||
      (lang === 'en'
        ? 'Mild breeze and clear horizon visibility during dry months.'
        : 'Không khí dịu nhẹ, ánh sáng trong trẻo và ít mây mù vào mùa đẹp.'),
  };

  // 3 Essential Experiences (with fallback to localTips[0..2] if empty)
  const tips = destination.localTips || [];
  const expRows = [
    {
      num: '01',
      heading: t.detailExp1,
      body:
        destination.threeExperiences?.scenery ||
        (tips[0] ? `${tips[0].title}: ${tips[0].detail}` : destination.summary),
    },
    {
      num: '02',
      heading: t.detailExp2,
      body:
        destination.threeExperiences?.culture ||
        (tips[1] ? `${tips[1].title}: ${tips[1].detail}` : destination.quote),
    },
    {
      num: '03',
      heading: t.detailExp3,
      body:
        destination.threeExperiences?.cuisine ||
        (tips[2]
          ? `${tips[2].title}: ${tips[2].detail}`
          : lang === 'en'
            ? 'Savor seasonal regional dishes prepared by local families after dusk.'
            : 'Thưởng thức hương vị bản địa chế biến theo mùa trong không gian chậm rãi về đêm.'),
    },
  ];

  // Nearby destinations (with fallback to prevDest/nextDest if empty)
  const nearbyList =
    Array.isArray(destination.nearbyDestinations) && destination.nearbyDestinations.length > 0
      ? destination.nearbyDestinations
      : [prevDest, nextDest]
          .filter((d) => d && d.slug !== destination.slug)
          .map((d) => ({
            name: d.name,
            provinceCode: d.provinceCode || '',
            slug: d.slug,
            distanceKm: null,
            travelNote: d.location,
          }));

  const hasNext = nextDest && nextDest.slug !== destination.slug;
  const hasPrev = prevDest && prevDest.slug !== destination.slug;

  const handleToggleSave = () => {
    playMicroSfx('ceramic');
    toggleSaved(destination.slug);
  };

  const handleJumpSection = (sectionId) => {
    playMicroSfx('paper');
    scrollToTarget(`#${sectionId}`, { offset: -108 });
  };

  return (
    <CurtainTransition>
      {/* Keep article free of overflow-hidden so lg:sticky left rail works seamlessly */}
      <article className="relative min-h-screen bg-[#0B0A09] text-[#EDE8DF]">
        {/* 85vh Cover Hero */}
        <DestinationCoverHero
          destination={destination}
          culturalRegionId={culturalRegionId}
          culturalRegionLabel={culturalRegionLabel}
          position={position}
          introReady={introPhase !== 'loading'}
          onBack={() => navigate('/')}
          t={t}
        />

        {/* Main 2-Column Museum Scrollytelling Grid */}
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-12 md:py-24">
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-16">
            {/* LEFT COLUMN: Sticky top-28 Metadata, Bookmark, Web Audio & 6-Part Lotus TOC */}
            <aside className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
              <div className="border border-[var(--border-brass)] bg-[#161412]/80 p-5">
                <div className="flex items-center justify-between gap-3 border-b border-[var(--border-brass)] pb-4">
                  <div className="flex items-center gap-3">
                    <RegionalMotifBadge culturalRegion={culturalRegionId} size={24} />
                    <div>
                      <p className="label-mono text-[#C9A66B]">
                        {destination.provinceCode || `${toRoman(position)} / ${toRoman(total)}`}
                      </p>
                      <p className="text-xs text-[#EDE8DF]/90">{culturalRegionLabel}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5 text-xs text-[#968E82]">
                  <p className="flex items-start gap-2.5 text-[#EDE8DF]/85">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C9A66B]" strokeWidth={1.5} />
                    <span>{destination.location}</span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#C9A66B]" strokeWidth={1.5} />
                    <span>{destination.bestSeason}</span>
                  </p>
                </div>

                {/* Save to Journey Journal */}
                <button
                  type="button"
                  onClick={handleToggleSave}
                  aria-pressed={saved}
                  className={`mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 border px-5 py-2.5 text-xs tracking-[0.14em] uppercase transition-colors duration-500 ${
                    saved
                      ? 'border-[#C9A66B] bg-[#8C3B2B] text-[#EDE8DF]'
                      : 'border-[var(--border-brass-strong)] bg-[#0B0A09] text-[#EDE8DF] hover:border-[#C9A66B] hover:text-[#C9A66B]'
                  }`}
                >
                  {saved ? (
                    <>
                      <BookmarkCheck className="h-4 w-4 text-[#C9A66B]" strokeWidth={1.5} />
                      <span>{t.detailSaved}</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-4 w-4 text-[#C9A66B]" strokeWidth={1.5} />
                      <span>{t.detailSave}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Shared Regional Web Audio Soundscape (fades out on route unmount) */}
              <div className="mt-4">
                <SoundscapePlayer type={destination.soundscapeType} autoCleanup />
              </div>

              {/* Sticky 6-Section Table of Contents with LotusTocIndicator */}
              <nav aria-label={t.detailTocTitle} className="mt-8 hidden lg:block">
                <p className="label-mono mb-4 text-[#968E82]">{t.detailTocTitle}</p>
                <ul className="space-y-1 border-l border-[var(--border-brass)] pl-3">
                  {tocItems.map((item) => {
                    const active = activeSection === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleJumpSection(item.id)}
                          aria-current={active ? 'true' : undefined}
                          className={`flex min-h-[40px] w-full items-center gap-3 px-2 text-left text-xs transition-colors duration-500 ${
                            active ? 'text-[#EDE8DF]' : 'text-[#968E82] hover:text-[#EDE8DF]'
                          }`}
                        >
                          <LotusTocIndicator active={active} />
                          <span
                            className={`tabular-meta text-[11px] ${
                              active ? 'text-[#C9A66B]' : 'text-[#968E82]/70'
                            }`}
                          >
                            {item.num}
                          </span>
                          <span className="truncate">{item.label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </aside>

            {/* RIGHT COLUMN: 6 Curated Noir Heritage Modules */}
            <div className="min-w-0 space-y-24 lg:col-span-8">
              {/* 01 · STORYTELLING ESSAY & DAY-NIGHT COMPARISON */}
              <section id="cau-chuyen-ngay-dem" className="scroll-mt-28">
                <SectionHeader num="01" label={t.detailToc.storyDayNight} />

                <div className="max-w-[65ch] space-y-7 text-base leading-[1.85] font-light text-[#EDE8DF]/85 sm:text-[17px]">
                  {story.slice(0, 1).map((paragraph, idx) => (
                    <p key={idx} className="editorial-dropcap text-[#EDE8DF]">
                      {paragraph}
                    </p>
                  ))}
                </div>

                {destination.quote && (
                  <blockquote className="my-12 border-y border-[var(--border-brass)] py-9 pl-6 sm:pl-10">
                    <p
                      className="font-editorial font-normal leading-[1.32] text-[#EDE8DF] italic"
                      style={{ fontSize: 'clamp(1.5rem, 2.9vw, 2.3rem)' }}
                    >
                      “{destination.quote}”
                    </p>
                    <span aria-hidden="true" className="mt-6 block h-px w-14 bg-[#C9A66B]" />
                  </blockquote>
                )}

                {story.length > 1 && (
                  <div className="max-w-[65ch] space-y-7 text-base leading-[1.85] font-light text-[#968E82] sm:text-[17px]">
                    {story.slice(1).map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
                  </div>
                )}

                {/* Day & Night Comparison Slider (strict 16:9 desktop / 4:3 mobile) */}
                <div className="mt-12">
                  <div className="mb-3 flex items-center justify-between text-xs text-[#968E82]">
                    <span className="label-mono text-[#C9A66B]">{t.mapDayNightLabel}</span>
                    <span className="hidden sm:inline">{t.sliderHint}</span>
                  </div>
                  <DayNightSlider
                    dayImage={destination.imageStatus === 'verified' ? destination.dayImage : ''}
                    nightImage={destination.imageStatus === 'verified' ? destination.nightImage : ''}
                    imageStatus={destination.imageStatus}
                    coordinates={destination.coordinates}
                    name={destination.name}
                  />
                </div>
              </section>

              {/* 02 · CLIMATE & GOLDEN MOMENT */}
              <section id="khoanh-khac-vang" className="scroll-mt-28">
                <SectionHeader num="02" label={t.detailToc.goldenMoment} />

                <HoiVanCornerFrame>
                  <div className="border border-[var(--border-brass)] bg-[#161412] p-6 sm:p-9">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-brass)] pb-6">
                      <div>
                        <p className="label-mono flex items-center gap-2 text-[#C9A66B]">
                          <Sun className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>{t.detailGoldenTimeLabel}</span>
                        </p>
                        <h3 className="font-editorial mt-3 text-2xl leading-[1.25] font-normal text-[#EDE8DF] sm:text-3xl">
                          {goldenMoment.title}
                        </h3>
                      </div>

                      <div className="border border-[var(--border-brass-strong)] bg-[#0B0A09] px-5 py-3">
                        <span className="tabular-meta text-lg tracking-[0.16em] text-[#C9A66B] sm:text-xl">
                          {goldenMoment.time}
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
                      <div>
                        <p className="label-mono text-[#968E82]">{t.detailBestSeasonLabel}</p>
                        <p className="mt-2.5 text-sm leading-[1.8] text-[#EDE8DF]">
                          {destination.bestSeason}
                        </p>
                      </div>
                      <div className="sm:border-l sm:border-[var(--border-brass)] sm:pl-6">
                        <p className="label-mono text-[#968E82]">{t.detailClimateLabel}</p>
                        <p className="mt-2.5 text-sm leading-[1.8] text-[#968E82]">
                          {goldenMoment.climateNote}
                        </p>
                      </div>
                    </div>
                  </div>
                </HoiVanCornerFrame>
              </section>

              {/* 03 · 3 ESSENTIAL EXPERIENCES */}
              <section id="trai-nghiem" className="scroll-mt-28">
                <SectionHeader num="03" label={t.detailToc.experiences} />

                <div className="divide-y divide-[var(--border-brass)] border-b border-[var(--border-brass)]">
                  {expRows.map((item) => (
                    <div
                      key={item.num}
                      className="grid grid-cols-1 gap-4 py-8 sm:grid-cols-12 sm:gap-8"
                    >
                      <div className="flex items-baseline gap-4 sm:col-span-5">
                        <span className="tabular-meta text-xs tracking-[0.2em] text-[#C9A66B]">
                          {item.num}
                        </span>
                        <h3 className="font-editorial text-xl leading-[1.25] font-normal text-[#EDE8DF] sm:text-2xl">
                          {item.heading}
                        </h3>
                      </div>
                      <p className="text-sm leading-[1.85] font-light text-[#968E82] sm:col-span-7 sm:text-[15px]">
                        {item.body}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Preserve curated localTips cleanly when separate from threeExperiences */}
                {destination.threeExperiences?.scenery && tips.length > 0 && (
                  <div className="mt-8 border border-[var(--border-brass)] bg-[#161412]/60 p-5 sm:p-6">
                    <p className="label-mono mb-4 text-[#C9A66B]">
                      {lang === 'en' ? 'Field Notes' : 'Ghi chú bản địa'}
                    </p>
                    <ul className="space-y-3 text-xs leading-[1.8] text-[#968E82]">
                      {tips.map((tip, idx) => (
                        <li key={`${tip.title}-${idx}`} className="flex gap-3">
                          <span className="tabular-meta shrink-0 text-[#C9A66B]">·</span>
                          <span>
                            <strong className="font-normal text-[#EDE8DF]">{tip.title}:</strong>{' '}
                            {tip.detail}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>

              {/* 04 · EXIF GALLERY & DIRECTIONAL LIGHTBOX */}
              <section id="thu-vien-anh" className="scroll-mt-28">
                <SectionHeader
                  num="04"
                  label={t.detailToc.gallery}
                  hint={t.detailGalleryHint}
                />
                <GalleryLightbox
                  items={destination.imageStatus === 'verified' ? destination.gallery || [] : []}
                  imageStatus={destination.imageStatus}
                  destinationName={destination.name}
                  coordinates={destination.coordinates}
                />
              </section>

              {/* 05 · 4:5 LACQUER POSTCARD & VERMILION TRIỆN SEAL */}
              <section id="buu-thiep" className="scroll-mt-28">
                <SectionHeader num="05" label={t.detailToc.postcard} />
                <PostcardGenerator destination={destination} />
              </section>

              {/* 06 · JOURNEY COMPASS (NEARBY DESTINATIONS) */}
              <section id="ket-noi-hanh-trinh" className="scroll-mt-28">
                <SectionHeader
                  num="06"
                  label={t.detailToc.nearby}
                  hint={t.detailNearbyHint}
                />

                <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                  {nearbyList.map((stop, idx) => {
                    const hasFullDossier = Boolean(stop.slug);
                    const targetTo = hasFullDossier
                      ? `/dia-danh/${stop.slug}`
                      : `/?regionCode=${encodeURIComponent(stop.provinceCode || '')}#ban-do-64`;

                    return (
                      <Link
                        key={`${stop.name}-${idx}`}
                        to={targetTo}
                        onClick={() => playMicroSfx('paper')}
                        className="group flex flex-col justify-between border border-[var(--border-brass)] bg-[#161412] p-5 transition-colors duration-500 hover:border-[#C9A66B]"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="tabular-meta text-[11px] tracking-[0.18em] text-[#C9A66B]">
                              {stop.provinceCode || `0${idx + 1}`}
                            </span>
                            {stop.distanceKm ? (
                              <span className="tabular-meta inline-flex items-center gap-1 text-[11px] text-[#968E82]">
                                <Compass className="h-3 w-3 text-[#C9A66B]" strokeWidth={1.5} />
                                ~{stop.distanceKm} km
                              </span>
                            ) : null}
                          </div>

                          <h3 className="font-editorial mt-3 text-xl font-normal text-[#EDE8DF] transition-colors duration-500 group-hover:text-[#C9A66B]">
                            {stop.name}
                          </h3>

                          {stop.travelNote && (
                            <p className="mt-2.5 text-xs leading-[1.75] text-[#968E82]">
                              {stop.travelNote}
                            </p>
                          )}
                        </div>

                        <div className="mt-6 flex items-center justify-between border-t border-[var(--border-brass)] pt-3 text-[11px] tracking-[0.14em] text-[#C9A66B] uppercase">
                          <span>
                            {hasFullDossier ? t.detailOpenDossier : t.detailViewOnMap}
                          </span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            strokeWidth={1.5}
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        </div>

        {/* Quiet Previous / Next Featured Chapter Footer Strip */}
        {(hasNext || hasPrev) && (
          <section className="mx-auto max-w-7xl px-6 pb-20 md:px-12 md:pb-24">
            <ThuyBaDivider className="mb-12" />

            <div className="flex flex-col justify-between gap-6 border border-[var(--border-brass)] bg-[#161412]/70 p-6 sm:flex-row sm:items-center sm:p-8">
              {hasPrev ? (
                <Link
                  to={`/dia-danh/${prevDest.slug}`}
                  className="group inline-flex items-center gap-3 text-left transition-colors"
                >
                  <ArrowLeft
                    className="h-4 w-4 shrink-0 text-[#C9A66B] transition-transform duration-500 group-hover:-translate-x-1"
                    strokeWidth={1.5}
                  />
                  <div>
                    <p className="label-mono text-[#968E82]">
                      {lang === 'en' ? 'Previous dossier' : 'Hồ sơ trước'}
                    </p>
                    <p className="font-editorial mt-1 text-xl text-[#EDE8DF] transition-colors group-hover:text-[#C9A66B]">
                      {prevDest.name}
                    </p>
                  </div>
                </Link>
              ) : (
                <span />
              )}

              {hasNext && (
                <Link
                  to={`/dia-danh/${nextDest.slug}`}
                  className="group inline-flex items-center justify-end gap-3 text-right transition-colors"
                >
                  <div>
                    <p className="label-mono text-[#968E82]">
                      {lang === 'en' ? 'Next dossier' : 'Hồ sơ kế tiếp'}
                    </p>
                    <p className="font-editorial mt-1 text-xl text-[#EDE8DF] transition-colors group-hover:text-[#C9A66B]">
                      {nextDest.name}
                    </p>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-[#C9A66B] transition-transform duration-500 group-hover:translate-x-1"
                    strokeWidth={1.5}
                  />
                </Link>
              )}
            </div>
          </section>
        )}
      </article>
    </CurtainTransition>
  );
}
