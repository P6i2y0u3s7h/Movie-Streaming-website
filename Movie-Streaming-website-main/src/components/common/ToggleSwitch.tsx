import React from 'react';
import { motion } from 'framer-motion';

interface ToggleSwitchProps {
  active: boolean;
  onToggle: () => void;
  ariaLabel?: string;
  disabled?: boolean;
  id?: string;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  active,
  onToggle,
  ariaLabel = 'Toggle setting',
  disabled = false,
  id,
}) => {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onToggle}
      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-cv-dark ${
        disabled
          ? 'opacity-40 cursor-not-allowed bg-white/10'
          : active
          ? 'bg-[#22C1E8] shadow-[0_0_14px_rgba(34,193,232,0.50)] focus-visible:ring-[#22C1E8]'
          : 'bg-white/20 hover:bg-white/30 focus-visible:ring-white'
      }`}
    >
      <motion.span
        aria-hidden="true"
        animate={{ x: active ? 20 : 0 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className="pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md ring-0"
      />
    </button>
  );
};

export default ToggleSwitch;
