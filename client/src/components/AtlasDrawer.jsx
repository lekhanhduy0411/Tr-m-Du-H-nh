import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import VietnamAtlas from './VietnamAtlas';
import { useDestinations } from '../context/DestinationsContext';
import { useTheme } from '../context/ThemeContext';

export default function AtlasDrawer({ open, onClose }) {
  const { destinations } = useDestinations();
  const { setCurtainColor } = useTheme();
  const navigate = useNavigate();
  const [hoveredSlug, setHoveredSlug] = useState(null);

  const handleSelect = (dest) => {
    setCurtainColor(dest.accentColor);
    onClose();
    navigate(`/dia-danh/${dest.slug}`);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="atlas-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 z-[60] bg-[#111315]/60 backdrop-blur-[2px]"
          />

          <motion.aside
            key="atlas-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Bản đồ tọa độ Việt Nam"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            data-lenis-prevent
            className="fixed top-0 bottom-0 left-0 z-[65] flex w-full max-w-lg flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-6 py-5">
              <div>
                <h2 className="font-editorial text-2xl font-medium">Bản đồ tọa độ Việt Nam</h2>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  Đất liền, quần đảo Hoàng Sa & quần đảo Trường Sa
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng bản đồ tọa độ"
                className="flex h-11 w-11 items-center justify-center border border-[var(--border-hairline)] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">
              <VietnamAtlas
                destinations={destinations}
                hoveredSlug={hoveredSlug}
                onHoverSlug={setHoveredSlug}
                onSelectDestination={handleSelect}
              />

              <div className="mt-6 border-t border-[var(--border-hairline)] pt-5">
                <p className="mb-3 text-xs text-[var(--text-muted)]">
                  Danh mục tọa độ trong ấn bản ({destinations.length})
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {destinations.map((dest) => (
                    <button
                      key={dest.slug}
                      type="button"
                      onMouseEnter={() => setHoveredSlug(dest.slug)}
                      onMouseLeave={() => setHoveredSlug(null)}
                      onClick={() => handleSelect(dest)}
                      className={`flex min-h-[44px] items-center justify-between border px-3 py-2 text-left text-xs transition-colors ${
                        hoveredSlug === dest.slug
                          ? 'border-[var(--accent)] bg-[var(--bg-surface)]'
                          : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: dest.accentColor }}
                        />
                        {dest.name}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">{dest.region}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
