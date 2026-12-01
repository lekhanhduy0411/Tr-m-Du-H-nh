import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  Compass,
  MapPin,
  RefreshCw,
  RotateCcw,
  X,
} from 'lucide-react';
import { useDestinations } from '../context/DestinationsContext';
import { useTheme } from '../context/ThemeContext';
import { useReducedMotionPreference } from '../hooks/useReducedMotionPreference';
import { MOOD_OPTIONS, MONTH_LABELS } from '../data/fallbackDestinations';
import CurtainTransition from '../components/CurtainTransition';
import MaskedReveal from '../components/MaskedReveal';
import SmartImage from '../components/SmartImage';
import DestinationCard from '../components/DestinationCard';
import VietnamAtlas from '../components/VietnamAtlas';

const ALL_MOOD = 'Tất cả';

export default function Home({ onOpenAtlas }) {
  const { destinations, isFallback, notice, dismissNotice, refreshDestinations } = useDestinations();
  const { resetAccentColor, setCurtainColor } = useTheme();
  const reducedMotion = useReducedMotionPreference();
  const navigate = useNavigate();

  const [heroIndex, setHeroIndex] = useState(0);
  const [selectedMood, setSelectedMood] = useState(ALL_MOOD);
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [hoveredSlug, setHoveredSlug] = useState(null);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : false
  );

  const heroSectionRef = useRef(null);
  const currentMonth = useMemo(() => new Date().getMonth() + 1, []);

  useEffect(() => {
    resetAccentColor();
  }, [resetAccentColor]);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  });

  const parallaxY = useTransform(heroScrollProgress, [0, 1], ['0%', '14%']);
  const enableParallax = isDesktop && !reducedMotion;

  const featuredDestination = destinations[heroIndex] || destinations[0] || null;

  const filteredDestinations = useMemo(() => {
    return destinations.filter((item) => {
      const matchMood =
        selectedMood === ALL_MOOD || (item.moods || []).includes(selectedMood);
      const matchMonth =
        selectedMonth === null || (item.bestMonths || []).includes(selectedMonth);
      return matchMood && matchMonth;
    });
  }, [destinations, selectedMood, selectedMonth]);

  const handleThisMonthShortcut = () => {
    setSelectedMonth((prev) => (prev === currentMonth ? null : currentMonth));
  };

  const resetFilters = () => {
    setSelectedMood(ALL_MOOD);
    setSelectedMonth(null);
  };

  const handleSelectFromAtlas = (dest) => {
    setCurtainColor(dest.accentColor);
    navigate(`/dia-danh/${dest.slug}`);
  };

  const getBentoLayoutClass = (idx, total) => {
    if (total === 1) return 'md:col-span-12';
    const pattern = idx % 5;
    if (pattern === 0) return 'md:col-span-7';
    if (pattern === 1) return 'md:col-span-5';
    if (pattern === 2) return 'md:col-span-5';
    if (pattern === 3) return 'md:col-span-7';
    return 'md:col-span-12';
  };

  const getCardVariant = (idx, total) => {
    if (total === 1) return 'wide';
    const pattern = idx % 5;
    if (pattern === 0 || pattern === 3) return 'featured';
    if (pattern === 1) return 'tall';
    if (pattern === 2) return 'standard';
    return 'wide';
  };

  return (
    <CurtainTransition>
      <div className="min-h-screen">
        {/* HERO SECTION */}
        <section
          ref={heroSectionRef}
          className="relative flex min-h-[92vh] w-full flex-col justify-end overflow-hidden bg-[#111315] text-[#F7F5F0] sm:min-h-[96vh]"
        >
          {/* Full-bleed photographic stage with desktop-only subtle Parallax */}
          {featuredDestination && (
            <motion.div
              key={featuredDestination.slug}
              initial={{ opacity: 0.45, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              style={enableParallax ? { y: parallaxY } : undefined}
              className="absolute inset-0 -top-6 -bottom-6"
            >
              <SmartImage
                src={featuredDestination.heroImage}
                alt={featuredDestination.name}
                fallbackTitle={featuredDestination.name}
                fallbackSubtitle={featuredDestination.location}
                accentColor={featuredDestination.accentColor}
                aspectClass="h-full w-full"
                priority
              />
            </motion.div>
          )}

          {/* Editorial dark scrim gradient bottom rgba(0,0,0,0.65) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(to top, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.28) 48%, rgba(0,0,0,0.34) 100%)',
            }}
          />

          {/* Hero Editorial Content */}
          <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 pt-28 pb-10 sm:px-8 sm:pb-14">
            {featuredDestination && (
              <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
                <div className="lg:col-span-8">
                  {/* Coordinates & Best Season Meta */}
                  <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/80">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: featuredDestination.accentColor }}
                      />
                      Miền {featuredDestination.region} · {featuredDestination.location}
                    </span>
                    <span className="tabular-meta text-white/70">
                      {featuredDestination.coordinates}
                    </span>
                  </div>

                  <MaskedReveal immediate as="div">
                    <h1
                      className="font-editorial font-normal tracking-[-0.02em] text-[#F7F5F0]"
                      style={{
                        fontSize: 'clamp(2.85rem, 6.8vw, 6.2rem)',
                        lineHeight: 0.96,
                      }}
                    >
                      {featuredDestination.name}
                    </h1>
                  </MaskedReveal>

                  <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/82 sm:text-base">
                    {featuredDestination.summary}
                  </p>

                  <p className="mt-3 text-xs text-white/70">
                    <span className="text-white/90">Mùa đẹp nhất:</span>{' '}
                    {featuredDestination.bestSeason}
                  </p>

                  {/* One primary + one quiet secondary action */}
                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <Link
                      to={`/dia-danh/${featuredDestination.slug}`}
                      onClick={() => setCurtainColor(featuredDestination.accentColor)}
                      className="inline-flex min-h-[46px] items-center gap-2.5 bg-[#F7F5F0] px-6 py-3 text-xs font-medium text-[#1C1B18] transition-colors hover:bg-white sm:text-sm"
                    >
                      <span>Đọc hồ sơ địa danh</span>
                      <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                    </Link>

                    <button
                      type="button"
                      onClick={onOpenAtlas}
                      className="inline-flex min-h-[46px] items-center gap-2 border border-white/35 px-5 py-3 text-xs font-medium text-[#F7F5F0] backdrop-blur-sm transition-colors hover:border-white hover:bg-white/10 sm:text-sm"
                    >
                      <Compass className="h-4 w-4" strokeWidth={1.5} />
                      <span>Mở bản đồ tọa độ</span>
                    </button>
                  </div>
                </div>

                {/* Quiet plate index switcher */}
                <div className="flex flex-col items-start gap-3 lg:col-span-4 lg:items-end">
                  <span className="text-[11px] text-white/65">
                    Chọn khung hình tiêu điểm
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {destinations.map((dest, idx) => {
                      const active = idx === heroIndex;
                      return (
                        <button
                          key={dest.slug}
                          type="button"
                          onClick={() => setHeroIndex(idx)}
                          aria-label={`Xem tiêu điểm ${dest.name}`}
                          className={`tabular-meta flex h-11 min-w-[44px] items-center justify-center border px-3 text-xs transition-colors ${
                            active
                              ? 'border-[#F7F5F0] bg-[#F7F5F0] text-[#1C1B18]'
                              : 'border-white/25 bg-[#111315]/45 text-white/80 backdrop-blur-sm hover:border-white/60'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Subtle Render Cold-Start / Fallback Notification */}
        {isFallback && notice && (
          <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs text-[var(--text-secondary)] sm:px-8">
              <p>{notice}</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={refreshDestinations}
                  className="inline-flex min-h-[36px] items-center gap-1.5 border border-[var(--border-hairline)] px-3 py-1 text-[11px] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
                >
                  <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Thử đồng bộ lại</span>
                </button>
                <button
                  type="button"
                  onClick={dismissNotice}
                  aria-label="Ẩn thông báo"
                  className="flex h-9 w-9 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* EDITORIAL DISCOVERY SECTION */}
        <section
          id="kham-pha"
          className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 sm:py-24"
        >
          {/* Editorial Section Intro */}
          <div className="grid grid-cols-1 items-end gap-6 border-b border-[var(--border-hairline)] pb-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="mb-3 text-xs text-[var(--text-muted)]">
                Tuyển tập địa danh & di sản Việt Nam
              </p>
              <MaskedReveal as="div">
                <h2
                  className="font-editorial font-normal tracking-[-0.02em] text-[var(--text-primary)]"
                  style={{ fontSize: 'clamp(2.2rem, 4.6vw, 4rem)', lineHeight: 1.04 }}
                >
                  Hành trình qua những tầng ánh sáng, kiến trúc và ký ức bản địa
                </h2>
              </MaskedReveal>
            </div>
            <div className="lg:col-span-5 lg:pl-8">
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Lọc theo rung cảm không gian hoặc theo mười hai tháng trong năm để chọn những miền
                đất đang bước vào mùa đẹp nhất. Không giá vé, không thương mại hóa — chỉ có câu
                chuyện của đất và người.
              </p>
            </div>
          </div>

          {/* FILTERS BAR: Mood Filter + 12-Month Seasonal Timeline */}
          <div className="space-y-6 border-b border-[var(--border-hairline)] py-8">
            {/* Mood Filter with Framer Motion layoutId */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs text-[var(--text-muted)]">Cảm xúc không gian</span>
              <div
                role="tablist"
                aria-label="Lọc theo cảm xúc"
                className="flex flex-wrap items-center gap-2"
              >
                {[ALL_MOOD, ...MOOD_OPTIONS].map((mood) => {
                  const active = selectedMood === mood;
                  return (
                    <button
                      key={mood}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedMood(mood)}
                      className={`relative min-h-[44px] px-4 py-2 text-xs font-medium transition-colors sm:text-sm ${
                        active
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="active-mood-pill"
                          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                          className="absolute inset-0 border border-[var(--accent)] bg-[var(--bg-surface)]"
                        />
                      )}
                      <span className="relative z-10">{mood}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Seasonal 12-Month Timeline */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                  <Calendar className="h-4 w-4" strokeWidth={1.5} />
                  <span>Nhịp mùa 12 tháng</span>
                </span>

                <button
                  type="button"
                  onClick={handleThisMonthShortcut}
                  className={`inline-flex min-h-[44px] items-center gap-2 border px-4 py-2 text-xs font-medium transition-colors ${
                    selectedMonth === currentMonth
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[#FAF9F5]'
                      : 'border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                  }`}
                >
                  <span>Tháng này đi đâu đẹp? (Tháng {currentMonth})</span>
                </button>
              </div>

              {/* 12 Month Timeline Buttons */}
              <div className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0">
                {MONTH_LABELS.map((m) => {
                  const active = selectedMonth === m.num;
                  const isNow = m.num === currentMonth;
                  return (
                    <button
                      key={m.num}
                      type="button"
                      onClick={() =>
                        setSelectedMonth((prev) => (prev === m.num ? null : m.num))
                      }
                      aria-pressed={active}
                      aria-label={`Lọc địa danh đẹp vào ${m.full}`}
                      className={`tabular-meta relative flex h-11 min-w-[44px] shrink-0 items-center justify-center border text-xs transition-colors ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[#FAF9F5]'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {m.short}
                      {isNow && !active && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-1 h-1 w-1 rounded-full bg-[var(--accent)]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Filter Summary */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <span className="tabular-meta">
                Hiển thị {filteredDestinations.length} / {destinations.length} hồ sơ địa danh
                {selectedMonth ? ` · Mùa đẹp Tháng ${selectedMonth}` : ''}
                {selectedMood !== ALL_MOOD ? ` · ${selectedMood}` : ''}
              </span>

              {(selectedMood !== ALL_MOOD || selectedMonth !== null) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex min-h-[36px] items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Đặt lại bộ lọc</span>
                </button>
              )}
            </div>
          </div>

          {/* MAIN EDITORIAL GRID + STICKY INTERACTIVE VIETNAM ATLAS */}
          <div className="mt-12 grid grid-cols-1 items-start gap-10 xl:grid-cols-12">
            {/* Asymmetric Bento Grid (8 columns on xl) */}
            <div className="xl:col-span-8">
              {filteredDestinations.length === 0 ? (
                <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-16 text-center">
                  <p className="font-editorial text-3xl text-[var(--text-primary)]">
                    Chưa có địa danh trùng khớp bộ lọc hiện tại
                  </p>
                  <p className="mt-2 text-sm text-[var(--text-muted)]">
                    Hãy thử chọn tháng khác hoặc mở rộng cảm xúc khám phá để xem toàn bộ tuyển tập.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-6 inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] px-5 py-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Xem tất cả địa danh</span>
                  </button>
                </div>
              ) : (
                <motion.div
                  layout
                  className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-start md:gap-8"
                >
                  <AnimatePresence mode="popLayout">
                    {filteredDestinations.map((dest, idx) => (
                      <motion.div
                        key={dest.slug}
                        layout
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                        className={getBentoLayoutClass(idx, filteredDestinations.length)}
                      >
                        <DestinationCard
                          destination={dest}
                          index={idx}
                          variant={getCardVariant(idx, filteredDestinations.length)}
                          isAtlasHighlighted={hoveredSlug === dest.slug}
                          onHoverChange={setHoveredSlug}
                        />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </motion.div>
              )}
            </div>

            {/* Interactive SVG Atlas Sidebar (Sticky on xl, stacked cleanly below on mobile/tablet) */}
            <aside className="xl:sticky xl:top-24 xl:col-span-4">
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6">
                <div className="mb-5 flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
                  <div>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Bản đồ tọa độ tối giản
                    </p>
                    <h3 className="font-editorial mt-1 text-2xl font-medium text-[var(--text-primary)]">
                      Dọc dải đất hình chữ S
                    </h3>
                  </div>
                  <MapPin className="mt-1 h-4 w-4 text-[var(--accent)]" strokeWidth={1.5} />
                </div>

                <VietnamAtlas
                  destinations={filteredDestinations.length ? filteredDestinations : destinations}
                  hoveredSlug={hoveredSlug}
                  onHoverSlug={setHoveredSlug}
                  onSelectDestination={handleSelectFromAtlas}
                />
              </div>
            </aside>
          </div>
        </section>

        {/* QUIET EDITORIAL COLOPHON FOOTER */}
        <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-6 px-4 py-12 sm:px-8 md:flex-row md:items-end">
            <div>
              <p className="font-editorial text-3xl font-medium text-[var(--text-primary)]">
                Dải Đất
              </p>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                Ấn bản điện ảnh tương tác tôn vinh di sản văn hóa, kiến trúc truyền thống và cảnh
                quan thiên nhiên Việt Nam. Phi thương mại, dành trọn cho trải nghiệm cảm thụ.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-6 text-xs text-[var(--text-muted)]">
              <span className="tabular-meta">8°30&apos;N – 23°23&apos;N · 102°09&apos;E – 109°24&apos;E</span>
              <Link to="/admin" className="hover:text-[var(--text-primary)]">
                Phòng biên tập
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </CurtainTransition>
  );
}
