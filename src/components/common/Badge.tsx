import React from 'react';

export type BadgeVariant = 'success' | 'warning' | 'info' | 'neutral' | 'premium' | 'danger';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  className?: string;
}

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  success: 'bg-green-500/15 text-green-400 border-green-500/30',
  warning: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  info: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  neutral: 'bg-white/10 text-white/60 border-white/15',
  premium: 'bg-cv-gold/15 text-cv-gold border-cv-gold/40',
  danger: 'bg-red-500/15 text-red-400 border-red-500/30',
};

const SIZE_STYLES = {
  sm: 'text-[10px] px-2 py-0.5 tracking-wider',
  md: 'text-xs px-2.5 py-1 tracking-wide',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  icon,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-extrabold uppercase rounded-full border ${VARIANT_STYLES[variant]} ${SIZE_STYLES[size]} ${className}`}
    >
      {icon && <span className="flex-shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};

export default Badge;
