import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { LanguageProvider } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import { SoundProvider } from './context/SoundContext';
import { JournalProvider } from './context/JournalContext';
import { DestinationsProvider } from './context/DestinationsContext';
import { useSmoothScroll } from './hooks/useSmoothScroll';
import { navState } from './utils/motion';
import { scrollToTop } from './utils/scroll';
import AmbientSpotlight from './components/AmbientSpotlight';
import FilmGrain from './components/FilmGrain';
import ReadingProgressBar from './components/ReadingProgressBar';
import Preloader from './components/Preloader';
import Navbar from './components/Navbar';
import FullscreenMenu from './components/FullscreenMenu';
import JournalDrawer from './components/JournalDrawer';
import Home from './pages/Home';
import DestinationDetail from './pages/DestinationDetail';
import Admin from './pages/Admin';

function AppShell() {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const prevPathRef = useRef(location.pathname);

  useSmoothScroll();

  useEffect(() => {
    if (prevPathRef.current !== location.pathname) {
      prevPathRef.current = location.pathname;
      navState.navigated = true;
      setMenuOpen(false);
    }
  }, [location.pathname]);

  const handleExitComplete = () => {
    scrollToTop(true);
  };

  return (
    <>
      <AmbientSpotlight />
      <FilmGrain />
      <ReadingProgressBar />
      <Preloader />

      <Navbar menuOpen={menuOpen} onToggleMenu={setMenuOpen} />
      <FullscreenMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
      <JournalDrawer />

      <main>
        <AnimatePresence mode="wait" onExitComplete={handleExitComplete}>
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<Home />} />
            <Route path="/destination/:slug" element={<DestinationDetail />} />
            <Route path="/dia-danh/:slug" element={<DestinationDetail />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </AnimatePresence>
      </main>
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <ThemeProvider>
          <SoundProvider>
            <DestinationsProvider>
              <JournalProvider>
                <BrowserRouter>
                  <AppShell />
                </BrowserRouter>
              </JournalProvider>
            </DestinationsProvider>
          </SoundProvider>
        </ThemeProvider>
      </LanguageProvider>
    </MotionConfig>
  );
}
