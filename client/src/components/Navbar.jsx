import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bookmark, Compass, Menu, Moon, SlidersHorizontal, Sun, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useJournal } from '../context/JournalContext';

export default function Navbar({ onOpenAtlas }) {
  const { isDark, toggleTheme } = useTheme();
  const { savedCount, setDrawerOpen } = useJournal();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isHomeTop = location.pathname === '/' && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <header
      className={`fixed top-0 right-0 left-0 z-50 transition-[background-color,border-color,color] duration-300 ${
        isHomeTop
          ? 'border-b border-white/12 bg-gradient-to-b from-[#111315]/55 to-transparent text-[#F7F5F0]'
          : 'border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/92 text-[var(--text-primary)] backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-8">
        {/* Editorial Wordmark */}
        <Link
          to="/"
          className="flex min-h-[44px] items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <span className="font-editorial text-2xl font-medium tracking-[-0.01em]">
            Dải Đất
          </span>
          <span
            aria-hidden="true"
            className={`hidden h-4 w-[1px] sm:block ${
              isHomeTop ? 'bg-white/30' : 'bg-[var(--border-strong)]'
            }`}
          />
          <span
            className={`hidden text-xs sm:inline ${
              isHomeTop ? 'text-white/75' : 'text-[var(--text-muted)]'
            }`}
          >
            Biên niên cảnh sắc Việt Nam
          </span>
        </Link>

        {/* Desktop Quiet Controls */}
        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
          <Link
            to="/"
            className={`flex min-h-[44px] items-center px-3 text-xs font-medium transition-colors ${
              isHomeTop
                ? 'text-white/85 hover:text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Khám phá
          </Link>

          <button
            type="button"
            onClick={onOpenAtlas}
            className={`flex min-h-[44px] items-center gap-1.5 px-3 text-xs font-medium transition-colors ${
              isHomeTop
                ? 'text-white/85 hover:text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Compass className="h-4 w-4" strokeWidth={1.5} />
            <span>Bản đồ tọa độ</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={`flex min-h-[44px] items-center gap-1.5 px-3 text-xs font-medium transition-colors ${
              isHomeTop
                ? 'text-white/85 hover:text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Bookmark className="h-4 w-4" strokeWidth={1.5} />
            <span>Sổ tay</span>
            <span
              className={`tabular-meta text-[11px] ${
                isHomeTop ? 'text-white/70' : 'text-[var(--text-muted)]'
              }`}
            >
              ({savedCount})
            </span>
          </button>

          <Link
            to="/admin"
            className={`flex min-h-[44px] items-center gap-1.5 px-3 text-xs transition-colors ${
              isHomeTop
                ? 'text-white/70 hover:text-white'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Biên tập</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            className={`ml-2 flex h-11 w-11 items-center justify-center border transition-colors ${
              isHomeTop
                ? 'border-white/25 text-white hover:border-white/60'
                : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
            }`}
          >
            {isDark ? (
              <Sun className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </nav>

        {/* Mobile Actions (>= 44x44 touch targets) */}
        <div className="flex items-center gap-1 md:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Mở sổ tay hành trình"
            className="relative flex h-11 w-11 items-center justify-center"
          >
            <Bookmark className="h-4 w-4" strokeWidth={1.5} />
            {savedCount > 0 && (
              <span
                className="tabular-meta absolute top-2 right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] text-[#FAF9F5]"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                {savedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            className="flex h-11 w-11 items-center justify-center"
          >
            {isDark ? (
              <Sun className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Mở trình đơn"
            aria-expanded={mobileMenuOpen}
            className="flex h-11 w-11 items-center justify-center"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" strokeWidth={1.5} />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-4 text-[var(--text-primary)] md:hidden">
          <div className="flex flex-col divide-y divide-[var(--border-hairline)]">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-[48px] items-center text-sm font-medium"
            >
              Khám phá địa danh
            </Link>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAtlas?.();
              }}
              className="flex min-h-[48px] items-center gap-2 text-left text-sm font-medium"
            >
              <Compass className="h-4 w-4" strokeWidth={1.5} />
              <span>Bản đồ tọa độ Việt Nam</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setDrawerOpen(true);
              }}
              className="flex min-h-[48px] items-center justify-between text-left text-sm font-medium"
            >
              <span>Sổ tay hành trình</span>
              <span className="tabular-meta text-xs text-[var(--text-muted)]">{savedCount}</span>
            </button>
            <Link
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-[48px] items-center gap-2 text-sm text-[var(--text-secondary)]"
            >
              <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} />
              <span>Quản trị biên tập</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
