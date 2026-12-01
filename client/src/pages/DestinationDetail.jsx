import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Compass,
  MapPin,
} from 'lucide-react';
import { useDestinations } from '../context/DestinationsContext';
import { useTheme } from '../context/ThemeContext';
import { useJournal } from '../context/JournalContext';
import { fetchDestinationBySlug } from '../services/api';
import { FALLBACK_DESTINATIONS } from '../data/fallbackDestinations';
import CurtainTransition from '../components/CurtainTransition';
import MaskedReveal from '../components/MaskedReveal';
import SmartImage from '../components/SmartImage';
import DayNightSlider from '../components/DayNightSlider';
import SoundscapePlayer from '../components/SoundscapePlayer';
import GalleryLightbox from '../components/GalleryLightbox';
import PostcardGenerator from '../components/PostcardGenerator';

const TOC_ITEMS = [
  { id: 'cau-chuyen', num: '01', label: 'Câu chuyện địa danh' },
  { id: 'ngay-va-dem', num: '02', label: 'Ngày & Đêm' },
  { id: 'thu-vien-anh', num: '03', label: 'Thư viện & EXIF' },
  { id: 'kinh-nghiem', num: '04', label: 'Kinh nghiệm bản địa' },
  { id: 'buu-thiep', num: '05', label: 'Bưu thiếp kỷ niệm' },
];

export default function DestinationDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { destinations, getBySlug } = useDestinations();
  const { setAccentColor, resetAccentColor, setCurtainColor } = useTheme();
  const { isSaved, toggleSaved } = useJournal();

  const [fetchedItem, setFetchedItem] = useState(null);
  const [notFound, setNotFound] = useState(false);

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

  // Synchronize global CSS --accent with this destination's signature hue
  useEffect(() => {
    if (destination?.accentColor) {
      setAccentColor(destination.accentColor);
    }
    return () => {
      resetAccentColor();
    };
  }, [destination?.accentColor, setAccentColor, resetAccentColor]);

  // Compute next & previous destinations for smooth editorial continuity
  const { prevDest, nextDest } = useMemo(() => {
    const list = destinations.length ? destinations : FALLBACK_DESTINATIONS;
    const idx = list.findIndex((d) => d.slug === slug);
    if (idx === -1) return { prevDest: null, nextDest: null };
    return {
      prevDest: list[(idx - 1 + list.length) % list.length],
      nextDest: list[(idx + 1) % list.length],
    };
  }, [destinations, slug]);

  if (notFound || !destination) {
    return (
      <CurtainTransition>
        <div className="mx-auto flex min-h-[80vh] max-w-2xl flex-col items-center justify-center px-4 pt-24 text-center">
          <p className="text-xs text-[var(--text-muted)]">404 · Hồ sơ không tồn tại</p>
          <h1 className="font-editorial mt-3 text-4xl font-medium text-[var(--text-primary)]">
            Không tìm thấy địa danh bạn đang tìm
          </h1>
          <Link
            to="/"
            className="mt-8 inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] px-5 py-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            <span>Quay về trang chủ</span>
          </Link>
        </div>
      </CurtainTransition>
    );
  }

  const saved = isSaved(destination.slug);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <CurtainTransition>
      <article className="relative min-h-screen pt-20 pb-28 sm:pt-24">
        {/* Soft ambient light in the destination hue + a hairline rule; never a flat color fill */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[560px]"
          style={{
            background:
              'radial-gradient(ellipse 70% 100% at 50% 0%, rgba(var(--accent-rgb), 0.075), transparent 72%)',
          }}
        />
        <div
          aria-hidden="true"
          className="relative mx-auto mb-8 h-[1px] max-w-[1440px]"
          style={{ backgroundColor: 'rgba(var(--accent-rgb), 0.35)' }}
        />

        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          {/* Desktop 2-Column Editorial Magazine Layout (Sticky left rail + Scrollytelling right column) */}
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
            {/* LEFT COLUMN: Sticky Masthead, Coordinates & TOC */}
            <aside className="lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="mb-8 inline-flex min-h-[44px] items-center gap-2 text-xs text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                <span>Trở về tuyển tập</span>
              </button>

              {/* Region & Coordinates */}
              <div className="mb-4 flex flex-wrap items-center gap-3 text-xs">
                <span
                  className="inline-flex items-center gap-1.5 font-medium"
                  style={{ color: 'var(--accent-ink)' }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: destination.accentColor }}
                  />
                  Miền {destination.region}
                </span>
                <span className="tabular-meta text-[var(--text-muted)]">
                  {destination.coordinates}
                </span>
              </div>

              <MaskedReveal immediate as="div">
                <h1
                  className="font-editorial font-normal tracking-[-0.02em] text-[var(--text-primary)]"
                  style={{
                    fontSize: 'clamp(2.6rem, 4.8vw, 4.4rem)',
                    lineHeight: 0.98,
                  }}
                >
                  {destination.name}
                </h1>
              </MaskedReveal>

              <p className="mt-4 flex items-start gap-2 text-sm text-[var(--text-secondary)]">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]"
                  strokeWidth={1.5}
                />
                <span>{destination.location}</span>
              </p>

              <p className="mt-2.5 flex items-start gap-2 text-xs text-[var(--text-muted)]">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>{destination.bestSeason}</span>
              </p>

              {/* Mood pills */}
              <div className="mt-5 flex flex-wrap gap-1.5">
                {(destination.moods || []).map((mood) => (
                  <span
                    key={mood}
                    className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]"
                  >
                    {mood}
                  </span>
                ))}
              </div>

              {/* Save to Journey Notebook */}
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => toggleSaved(destination.slug)}
                  aria-pressed={saved}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 border px-4 py-2.5 text-xs font-medium transition-colors sm:w-auto"
                  style={
                    saved
                      ? {
                          backgroundColor: destination.accentColor,
                          borderColor: destination.accentColor,
                          color: 'var(--on-accent)',
                        }
                      : {
                          borderColor: 'var(--border-strong)',
                          color: 'var(--text-primary)',
                        }
                  }
                >
                  {saved ? (
                    <>
                      <BookmarkCheck className="h-4 w-4" strokeWidth={1.5} />
                      <span>Đã lưu trong sổ tay</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-4 w-4" strokeWidth={1.5} />
                      <span>Lưu vào sổ tay hành trình</span>
                    </>
                  )}
                </button>
              </div>

              {/* Table of Contents (Desktop) */}
              <nav
                aria-label="Mục lục bài viết"
                className="mt-10 hidden border-t border-[var(--border-hairline)] pt-6 lg:block"
              >
                <p className="mb-3 text-[11px] text-[var(--text-muted)]">Mục lục hồ sơ</p>
                <ul className="space-y-1">
                  {TOC_ITEMS.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => scrollToSection(item.id)}
                        className="group flex min-h-[36px] w-full items-center gap-3 text-left text-xs text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                      >
                        <span className="tabular-meta text-[11px] text-[var(--text-muted)] group-hover:text-[var(--accent)]">
                          {item.num}
                        </span>
                        <span>{item.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </nav>
            </aside>

            {/* RIGHT COLUMN: Visual Storytelling Flow */}
            <div className="space-y-20 lg:col-span-8">
              {/* Lead Hero Plate & Cinematic Quote */}
              <section>
                <SmartImage
                  src={destination.heroImage}
                  alt={destination.name}
                  fallbackTitle={destination.name}
                  fallbackSubtitle={destination.location}
                  accentColor={destination.accentColor}
                  aspectClass="aspect-[16/10]"
                  priority
                  className="border border-[var(--border-hairline)]"
                />

                <blockquote
                  className="mt-8 border-l-2 pl-6"
                  style={{ borderColor: destination.accentColor }}
                >
                  <p className="font-editorial text-2xl leading-snug text-[var(--text-primary)] italic sm:text-3xl">
                    “{destination.quote}”
                  </p>
                </blockquote>
              </section>

              {/* 01 · STORYTELLING ESSAY */}
              <section id="cau-chuyen" className="scroll-mt-24 space-y-6">
                <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] pb-3 text-xs text-[var(--text-muted)]">
                  <span className="tabular-meta" style={{ color: 'var(--accent-ink)' }}>
                    01
                  </span>
                  <span>Câu chuyện địa danh</span>
                </div>

                <div className="max-w-[68ch] space-y-6 text-base leading-[1.85] text-[var(--text-secondary)]">
                  {(destination.story || []).map((paragraph, idx) => (
                    <p key={idx} className={idx === 0 ? 'editorial-dropcap text-[var(--text-primary)]' : ''}>
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>

              {/* 02 · DAY & NIGHT INTERACTIVE COMPARISON SLIDER */}
              <section id="ngay-va-dem" className="scroll-mt-24 space-y-6">
                <div className="flex flex-col justify-between gap-2 border-b border-[var(--border-hairline)] pb-3 sm:flex-row sm:items-end">
                  <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
                    <span className="tabular-meta" style={{ color: 'var(--accent-ink)' }}>
                      02
                    </span>
                    <span>Hai nhịp ánh sáng · Ngày & Đêm</span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    Kéo thanh trượt để cảm nhận chuyển dịch khí sắc
                  </p>
                </div>

                <DayNightSlider
                  dayImage={destination.dayImage}
                  nightImage={destination.nightImage}
                  name={destination.name}
                  accentColor={destination.accentColor}
                />
              </section>

              {/* 03 · PHOTO GALLERY + EXIF LIGHTBOX */}
              <section id="thu-vien-anh" className="scroll-mt-24 space-y-6">
                <div className="flex flex-col justify-between gap-2 border-b border-[var(--border-hairline)] pb-3 sm:flex-row sm:items-end">
                  <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
                    <span className="tabular-meta" style={{ color: 'var(--accent-ink)' }}>
                      03
                    </span>
                    <span>Thư viện khung hình & Ghi chú ống kính</span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    Bấm vào ảnh để phóng to toàn màn hình
                  </p>
                </div>

                <GalleryLightbox
                  items={destination.gallery}
                  destinationName={destination.name}
                  accentColor={destination.accentColor}
                />
              </section>

              {/* 04 · LOCAL TIPS */}
              <section id="kinh-nghiem" className="scroll-mt-24 space-y-6">
                <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] pb-3 text-xs text-[var(--text-muted)]">
                  <span className="tabular-meta" style={{ color: 'var(--accent-ink)' }}>
                    04
                  </span>
                  <span>Kinh nghiệm bản địa</span>
                </div>

                <div className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
                  {(destination.localTips || []).map((tip, idx) => (
                    <div
                      key={`${tip.title}-${idx}`}
                      className="grid grid-cols-1 gap-3 py-6 sm:grid-cols-12 sm:gap-6"
                    >
                      <div className="flex items-baseline gap-3 sm:col-span-5">
                        <span
                          className="tabular-meta text-xs"
                          style={{ color: 'var(--accent-ink)' }}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <h3 className="font-editorial text-xl font-medium text-[var(--text-primary)] sm:text-2xl">
                          {tip.title}
                        </h3>
                      </div>
                      <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:col-span-7">
                        {tip.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* 05 · DIGITAL POSTCARD GENERATOR */}
              <section id="buu-thiep" className="scroll-mt-24 space-y-6">
                <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] pb-3 text-xs text-[var(--text-muted)]">
                  <span className="tabular-meta" style={{ color: 'var(--accent-ink)' }}>
                    05
                  </span>
                  <span>Bưu thiếp số kỷ niệm</span>
                </div>

                <PostcardGenerator destination={destination} />
              </section>

              {/* NEXT / PREVIOUS EDITORIAL CONTINUITY */}
              {(prevDest || nextDest) && (
                <nav
                  aria-label="Chuyển địa danh kế tiếp"
                  className="grid grid-cols-1 gap-4 border-t border-[var(--border-hairline)] pt-10 sm:grid-cols-2"
                >
                  {prevDest && prevDest.slug !== destination.slug && (
                    <Link
                      to={`/dia-danh/${prevDest.slug}`}
                      onClick={() => setCurtainColor(prevDest.accentColor)}
                      className="group border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 transition-colors hover:border-[var(--border-strong)]"
                    >
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
                        Địa danh trước
                      </span>
                      <p className="font-editorial mt-2 text-2xl font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                        {prevDest.name}
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">{prevDest.location}</p>
                    </Link>
                  )}

                  {nextDest && nextDest.slug !== destination.slug && (
                    <Link
                      to={`/dia-danh/${nextDest.slug}`}
                      onClick={() => setCurtainColor(nextDest.accentColor)}
                      className="group border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 text-left transition-colors hover:border-[var(--border-strong)] sm:text-right"
                    >
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] sm:justify-end">
                        Hành trình tiếp theo
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </span>
                      <p className="font-editorial mt-2 text-2xl font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                        {nextDest.name}
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">{nextDest.location}</p>
                    </Link>
                  )}
                </nav>
              )}
            </div>
          </div>
        </div>

        {/* Procedural Web Audio Ambient Soundscape */}
        <SoundscapePlayer
          type={destination.soundscapeType}
          accentColor={destination.accentColor}
        />
      </article>
    </CurtainTransition>
  );
}
