import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiLoader } from 'react-icons/fi';
import ReactPlayer from 'react-player';

interface TrailerModalProps {
  isOpen: boolean;
  trailerKey: string | null;
  onClose: () => void;
}

/**
 * Full-screen capable trailer modal using ReactPlayer (YouTube).
 * Autoplays when opened, supports native browser fullscreen via controls.
 * Press Escape or click the backdrop to close.
 */
const TrailerModal: React.FC<TrailerModalProps> = ({ isOpen, trailerKey, onClose }) => {
  const Player = ReactPlayer as any;
  // Lock body scroll while open
  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // Escape key to close
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <AnimatePresence>
      {isOpen && trailerKey && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4"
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
              className="absolute -top-12 right-0 flex items-center gap-2 text-white/70 hover:text-white transition-colors text-sm font-semibold"
              aria-label="Close trailer"
            >
              <FiX size={20} />
              Close
            </button>

            {/* 16:9 responsive wrapper */}
            <div
              className="relative w-full rounded-2xl overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.8)]"
              style={{ paddingTop: '56.25%' }}
            >
              <div className="absolute inset-0 bg-black flex items-center justify-center">
                <FiLoader size={32} className="text-white/30 animate-spin" />
              </div>
              <div className="absolute inset-0">
                {Player ? (
                  <Player
                    url={`https://www.youtube.com/watch?v=${trailerKey}`}
                    width="100%"
                    height="100%"
                    playing={isOpen}
                    controls
                    config={{
                      youtube: {
                        playerVars: {
                          rel: 0,
                          modestbranding: 1,
                          fs: 1,
                        },
                      } as any,
                    }}
                  />
                ) : null}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default TrailerModal;
