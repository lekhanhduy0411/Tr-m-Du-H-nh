import { useEffect } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { useDestinations } from '../context/DestinationsContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import CurtainTransition from '../components/CurtainTransition';
import NoirHero from '../components/home/NoirHero';
import EditorialIntro from '../components/home/EditorialIntro';
import HeritageCinemaSection from '../components/home/HeritageCinemaSection';
import Vietnam64AtlasSection from '../components/home/Vietnam64AtlasSection';
import HorizontalChapterGallery from '../components/home/HorizontalChapterGallery';
import NoirFooter from '../components/home/NoirFooter';

// 5-Chapter Noir Heritage Scrollytelling Homepage (2-Tier 64 Provinces -> Landmarks synced with MongoDB Atlas)
export default function Home() {
  const {
    provinces,
    destinations,
    featuredDestinations,
    isFallback,
    notice,
    dismissNotice,
    refreshDestinations,
  } = useDestinations();
  const { resetAccentColor } = useTheme();
  const { t } = useLanguage();

  useEffect(() => {
    resetAccentColor();
  }, [resetAccentColor]);

  return (
    <CurtainTransition>
      <div className="min-h-screen bg-[#0B0A09]">
        {/* Section 1: The Threshold (100svh — curated isFeatured dossiers) */}
        <NoirHero destinations={featuredDestinations} />

        {/* Subtle Render Cold-Start / Fallback Notice */}
        {isFallback && notice && (
          <div className="border-y border-[var(--border-brass)] bg-[#161412]">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-3 text-xs text-[#968E82] md:px-12">
              <p>{notice}</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={refreshDestinations}
                  className="inline-flex min-h-[36px] items-center gap-1.5 border border-[var(--border-brass)] px-3 py-1 text-[11px] text-[#EDE8DF] transition-colors hover:border-[#C9A66B]"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#C9A66B]" strokeWidth={1.5} />
                  <span>{t.fallbackRetry}</span>
                </button>
                <button
                  type="button"
                  onClick={dismissNotice}
                  aria-label={t.fallbackDismiss}
                  className="flex h-9 w-9 items-center justify-center text-[#968E82] hover:text-[#EDE8DF]"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Section 2: Prologue & Wanderlust Reflection */}
        <EditorialIntro destinations={featuredDestinations} />

        {/* Section 2.5: 3D Heritage Globe, 4 Curated Journeys & Autopilot Documentary Cinema */}
        <HeritageCinemaSection provinces={provinces} destinations={destinations} />

        {/* Section 3: 64 Heritage Lands & Sea Islands Interactive Atlas (2-Tier Province -> 3-4 Landmarks) */}
        <Vietnam64AtlasSection provinces={provinces} destinations={destinations} />

        {/* Section 4: Mood & 12-Month Collection (defaults to Featured, filterable by Province or All) */}
        <HorizontalChapterGallery
          provinces={provinces}
          destinations={destinations}
          featuredDestinations={featuredDestinations}
        />

        {/* Section 5: Resonance & Epilogue */}
        <NoirFooter destinations={featuredDestinations} />
      </div>
    </CurtainTransition>
  );
}
