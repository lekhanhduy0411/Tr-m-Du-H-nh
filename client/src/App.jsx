import { useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { ThemeProvider } from './context/ThemeContext';
import { JournalProvider } from './context/JournalContext';
import { CursorProvider } from './context/CursorContext';
import { DestinationsProvider } from './context/DestinationsContext';
import { useSmoothScroll } from './hooks/useSmoothScroll';
import FilmGrain from './components/FilmGrain';
import ReadingProgressBar from './components/ReadingProgressBar';
import EditorialCursor from './components/EditorialCursor';
import Preloader from './components/Preloader';
import Navbar from './components/Navbar';
import JournalDrawer from './components/JournalDrawer';
import AtlasDrawer from './components/AtlasDrawer';
import Home from './pages/Home';
import DestinationDetail from './pages/DestinationDetail';
import Admin from './pages/Admin';

function AppShell() {
  const location = useLocation();
  const [atlasOpen, setAtlasOpen] = useState(false);

  const lenisRef = useSmoothScroll();

  // Reset scroll only after the exit curtain has fully covered the old page (no visible jump)
  const handleExitComplete = () => {
    if (lenisRef.current) lenisRef.current.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <>
      <FilmGrain />
      <ReadingProgressBar />
      <EditorialCursor />
      <Preloader />

      <Navbar onOpenAtlas={() => setAtlasOpen(true)} />
      <JournalDrawer />
      <AtlasDrawer open={atlasOpen} onClose={() => setAtlasOpen(false)} />

      <main>
        <AnimatePresence mode="wait" onExitComplete={handleExitComplete}>
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<Home onOpenAtlas={() => setAtlasOpen(true)} />} />
            <Route path="/dia-danh/:slug" element={<DestinationDetail />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<Home onOpenAtlas={() => setAtlasOpen(true)} />} />
          </Routes>
        </AnimatePresence>
      </main>
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <DestinationsProvider>
          <JournalProvider>
            <CursorProvider>
              <BrowserRouter>
                <AppShell />
              </BrowserRouter>
            </CursorProvider>
          </JournalProvider>
        </DestinationsProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
