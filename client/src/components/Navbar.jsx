import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSound } from '../context/SoundContext';

// 3-Anchor Minimalist Noir Heritage Navbar (h-20, z-40):
// Left: VI / EN switcher + quiet Web Audio waveform toggle (OFF by default)
// Center: TRẠM DU HÀNH wordmark | Right: MỤC LỤC / INDEX + 2 antique-brass lines.
export default function Navbar({ menuOpen, onToggleMenu }) {
  const { lang, setLang, t } = useLanguage();
  const { enabled: soundEnabled, toggleSound, playMicroSfx } = useSound();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  const solid = scrolled || menuOpen || location.pathname !== '/';

  const handleToggleMenu = () => {
    playMicroSfx('paper');
    onToggleMenu(!menuOpen);
  };

  return (
    <header
      className={`fixed top-0 right-0 left-0 z-40 h-20 transition-[background-color,border-color,backdrop-filter] duration-500 ${
        solid
          ? 'border-b border-[rgba(212,175,118,0.14)] bg-[#0B0A09]/85 backdrop-blur-md'
          : 'border-b border-transparent bg-gradient-to-b from-[#0B0A09]/75 to-transparent'
      }`}
    >
      <div className="mx-auto grid h-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 sm:px-6 md:px-12">
        {/* Left Anchor: VI / EN + Subtle Sound Waveform Toggle */}
        <div className="flex items-center gap-3 sm:gap-5">
          <div
            role="group"
            aria-label="Language switcher"
            className="label-mono inline-flex items-center gap-0.5"
          >
            <button
              type="button"
              onClick={() => setLang('vi')}
              aria-pressed={lang === 'vi'}
              className={`min-h-[44px] min-w-[32px] px-1 transition-colors duration-300 ${
                lang === 'vi' ? 'text-[#C9A66B]' : 'text-[#968E82] hover:text-[#EDE8DF]'
              }`}
            >
              VI
            </button>
            <span aria-hidden="true" className="text-[#968E82]/35">
              /
            </span>
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`min-h-[44px] min-w-[32px] px-1 transition-colors duration-300 ${
                lang === 'en' ? 'text-[#C9A66B]' : 'text-[#968E82] hover:text-[#EDE8DF]'
              }`}
            >
              EN
            </button>
          </div>

          <span aria-hidden="true" className="hidden h-3.5 w-px bg-[var(--border-brass)] sm:block" />

          {/* Minimalist Sound Waveform Button (Default OFF) */}
          <button
            type="button"
            onClick={() => toggleSound()}
            aria-label={t.soundNavToggle}
            aria-pressed={soundEnabled}
            className="group flex h-11 min-w-[44px] items-center justify-center gap-[3px] px-2 transition-colors"
            title={soundEnabled ? t.soundPlaying : t.soundIdle}
          >
            {[0.45, 0.95, 0.65, 0.8].map((h, i) => (
              <span
                key={i}
                aria-hidden="true"
                className="w-[1.5px] transition-all duration-500"
                style={{
                  height: soundEnabled ? `${Math.round(h * 14)}px` : '4px',
                  backgroundColor: soundEnabled ? '#C9A66B' : '#968E82',
                  animation: soundEnabled
                    ? `pulse ${0.9 + i * 0.22}s ease-in-out infinite alternate`
                    : 'none',
                }}
              />
            ))}
          </button>
        </div>

        {/* Center Anchor: TRẠM DU HÀNH Wordmark */}
        <div className="flex justify-center">
          <Link
            to="/"
            onClick={() => {
              if (menuOpen) onToggleMenu(false);
            }}
            className="font-editorial inline-flex min-h-[44px] items-center whitespace-nowrap text-xs font-normal tracking-[0.18em] text-[#EDE8DF] uppercase transition-colors hover:text-[#C9A66B] sm:text-base sm:tracking-[0.22em] md:text-lg"
          >
            {t.brand}
          </Link>
        </div>

        {/* Right Anchor: MỤC LỤC / INDEX + 2 fine brass lines */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleToggleMenu}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? t.menuClose : t.menuOpen}
            className="group inline-flex min-h-[44px] items-center gap-3.5 pl-3 text-[#EDE8DF] transition-colors hover:text-[#C9A66B]"
          >
            <span className="label-mono hidden sm:inline">
              {menuOpen ? t.menuClose : t.menuOpen}
            </span>
            <span aria-hidden="true" className="relative flex h-4 w-7 flex-col justify-center gap-1.5">
              <span
                className={`block h-px w-full bg-[#C9A66B] transition-transform duration-500 ease-[var(--ease-noir)] ${
                  menuOpen ? 'translate-y-[3.5px] rotate-45' : 'group-hover:scale-x-90'
                }`}
              />
              <span
                className={`block h-px w-full bg-[#C9A66B] transition-transform duration-500 ease-[var(--ease-noir)] ${
                  menuOpen
                    ? '-translate-y-[3.5px] -rotate-45'
                    : 'origin-right scale-x-75 group-hover:scale-x-100'
                }`}
              />
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
