import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX } from 'react-icons/fi';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  isDestructive = false,
}) => {
  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          onClick={onClose}
          id="confirm-modal-overlay"
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.70)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
          }}
        >
          {/* Modal Container: 560px–580px desktop, max-width calc(100vw - 32px), 24px padding, 22px radius */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full"
            style={{
              width: '100%',
              maxWidth: 'min(580px, calc(100vw - 32px))',
              backgroundColor: '#151521',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: '22px',
              padding: '24px',
              boxSizing: 'border-box',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.05)',
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
            id="confirm-modal-container"
          >
            {/* Close Button: 36px x 36px in top-right */}
            <button
              type="button"
              onClick={onClose}
              className="absolute flex items-center justify-center text-white/60 hover:text-white rounded-full transition-colors cursor-pointer"
              style={{
                top: '20px',
                right: '20px',
                width: '36px',
                height: '36px',
                background: 'transparent',
                border: 'none',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
              aria-label="Close modal"
              id="confirm-modal-close-btn"
            >
              <FiX size={20} />
            </button>

            {/* Title: 20-22px, font-weight 700, pure white, spacing below 8-12px, doesn't collide with close btn */}
            <h2
              className="font-bold text-white tracking-tight"
              style={{
                fontSize: '21px',
                fontWeight: 700,
                lineHeight: '1.25',
                marginBottom: '10px',
                paddingRight: '38px',
              }}
            >
              {title}
            </h2>

            {/* Description: slightly softer gray/white, 15-16px, line-height 1.5, spacing below 20-24px */}
            <p
              style={{
                color: 'rgba(255, 255, 255, 0.75)',
                fontSize: '15.5px',
                lineHeight: 1.5,
                marginTop: '0',
                marginBottom: '24px',
              }}
            >
              {message}
            </p>

            {/* Button Row: right-aligned, display: flex, gap: 12px, responsive, no overflow */}
            <div
              className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end"
              style={{
                gap: '12px',
                width: '100%',
                boxSizing: 'border-box',
              }}
            >
              {/* Cancel Button: 48px height, 14px radius, ~20px horizontal padding, subtle border, hover brighten */}
              <button
                type="button"
                onClick={onClose}
                className="font-semibold text-[15px] cursor-pointer flex items-center justify-center transition-all"
                style={{
                  height: '48px',
                  borderRadius: '14px',
                  paddingLeft: '20px',
                  paddingRight: '20px',
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  color: 'rgba(255, 255, 255, 0.90)',
                  whiteSpace: 'nowrap',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.16)';
                  e.currentTarget.style.color = '#ffffff';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.08)';
                  e.currentTarget.style.color = 'rgba(255, 255, 255, 0.90)';
                }}
                id="confirm-modal-cancel-btn"
              >
                {cancelText}
              </button>

              {/* Remove / Destructive Button: 48px height, 14px radius, 20-24px padding, red, clear text, subtle hover, no overflow */}
              <button
                type="button"
                onClick={() => {
                  onConfirm();
                  onClose();
                }}
                className="font-semibold text-[15px] text-white cursor-pointer flex items-center justify-center transition-all"
                style={{
                  height: '48px',
                  borderRadius: '14px',
                  paddingLeft: '22px',
                  paddingRight: '22px',
                  backgroundColor: isDestructive ? '#E50914' : '#E50914',
                  border: '1px solid transparent',
                  boxShadow: '0 4px 14px rgba(229, 9, 20, 0.35)',
                  whiteSpace: 'nowrap',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#f40b17';
                  e.currentTarget.style.boxShadow = '0 6px 20px rgba(229, 9, 20, 0.5)';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#E50914';
                  e.currentTarget.style.boxShadow = '0 4px 14px rgba(229, 9, 20, 0.35)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
                id="confirm-modal-confirm-btn"
              >
                {confirmText}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ConfirmModal;
