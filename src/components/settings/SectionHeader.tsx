import React from 'react';

interface SectionHeaderProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  icon,
  title,
  subtitle,
  action,
}) => {
  return (
    <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-white/[0.08]">
      <div className="flex items-center gap-3.5">
        <div className="w-10 h-10 rounded-2xl bg-cv-red/15 border border-cv-red/30 flex items-center justify-center text-cv-red shadow-md flex-shrink-0">
          {icon}
        </div>
        <div>
          <h2 className="font-inter font-black text-lg md:text-xl tracking-tight text-white">
            {title}
          </h2>
          <p className="text-xs text-white/60 font-medium mt-0.5">{subtitle}</p>
        </div>
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
};

export default SectionHeader;
