import { useEffect } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { useDestinations } from '../context/DestinationsContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import CurtainTransition from '../components/CurtainTransition';
import NoirHero from '../components/home/NoirHero';
import EditorialIntro from '../components/home/EditorialIntro';
import Vietnam64AtlasSection from '../components/home/Vietnam64AtlasSection';
import HorizontalChapterGallery from '../components/home/HorizontalChapterGallery';
import NoirFooter from '../components/home/NoirFooter';

// 5-Chapter Noir Heritage Scrollytelling Homepage (64 Regions of Vietnam)
export default function Home() {
  const { destinations, isFallback, notice, dismissNotice, refreshDestinations } = useDestinations();
  const { resetAccentColor } = useTheme();
  const { t } = useLanguage();

  useEffect(() => {
    resetAccentColor();
  }, [resetAccentColor]);

  return (
    <CurtainTransition>
      <div className="min-h-screen bg-[#0B0A09]">
        {/* Section 1: The Threshold (100svh) */}
        <NoirHero destinations={destinations} />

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

        {/* Section 2: Prologue & Wanderlust Reflection (ThuyBa + CoTu + Trien + HoiVan + Dual Parallax) */}
        <EditorialIntro destinations={destinations} />

        {/* Section 3: 64-Region Interactive Heritage Atlas + Local Contribution Modal */}
        <Vietnam64AtlasSection destinations={destinations} />

        {/* Section 4: Mood & 12-Month Collection (Pinned Horizontal Scroll on Desktop) */}
        <HorizontalChapterGallery destinations={destinations} />

        {/* Section 5: Resonance & Epilogue */}
        <NoirFooter destinations={destinations} />
      </div>
    </CurtainTransition>
  );
}
