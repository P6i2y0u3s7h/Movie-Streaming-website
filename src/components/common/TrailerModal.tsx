import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX } from 'react-icons/fi';

interface TrailerModalProps {
  isOpen: boolean;
  trailerKey: string | null;
  onClose: () => void;
}

/**
 * Full-screen capable trailer modal using ReactPlayer (YouTube).
 * react-player v3 API: use `src` (not `url`) and `autoPlay` (not `playing`).
 * Press Escape or click the backdrop to close.
 */
const TrailerModal: React.FC<TrailerModalProps> = ({ isOpen, trailerKey, onClose }) => {
  // Lock body scroll & mark modal active while open so card hover previews cannot overlap
  React.useEffect(() => {
    if (isOpen && trailerKey) {
      document.body.style.overflow = 'hidden';
      document.body.dataset.trailerOpen = 'true';
    } else {
      document.body.style.overflow = '';
      delete document.body.dataset.trailerOpen;
    }
    return () => {
      document.body.style.overflow = '';
      delete document.body.dataset.trailerOpen;
    };
  }, [isOpen, trailerKey]);

  // Escape key to close
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && trailerKey && (
        <motion.div
          className="fixed inset-0 flex items-center justify-center"
          style={{ zIndex: 200, padding: '20px' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/90 backdrop-blur-md" />

          {/* Player container */}
          <motion.div
            className="relative z-10 w-full max-w-5xl"
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 24 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute -top-11 right-0 flex items-center gap-2 text-white/80 hover:text-white transition-colors text-sm font-semibold cursor-pointer"
              aria-label="Close trailer"
              style={{ padding: '6px 10px' }}
            >
              <FiX size={20} />
              Close
            </button>

            {/* 16:9 responsive wrapper */}
            <div
              className="relative w-full rounded-2xl overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.8)]"
              style={{ paddingTop: '56.25%' }}
            >
              <div className="absolute inset-0">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${trailerKey}?autoplay=1&rel=0&modestbranding=1&origin=${encodeURIComponent(typeof window !== 'undefined' ? window.location.origin : '')}`}
                  title="Trailer"
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default TrailerModal;

