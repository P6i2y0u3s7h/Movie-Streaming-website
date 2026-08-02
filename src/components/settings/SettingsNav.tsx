import React from 'react';

export interface SettingsTab {
  id: string;
  label: string;
  icon: React.ReactNode;
}

interface SettingsNavProps {
  tabs: SettingsTab[];
  activeTab: string;
  onSelectTab: (id: string) => void;
}

export const SettingsNav: React.FC<SettingsNavProps> = ({
  tabs,
  activeTab,
  onSelectTab,
}) => {
  return (
    <div className="sticky top-[72px] z-30 mb-8 py-3 bg-cv-dark/85 backdrop-blur-xl border-y border-white/[0.08] -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-16 lg:px-16 transition-all">
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-cv-red text-white shadow-[0_4px_16px_rgba(229,9,20,0.35)] scale-[1.02]'
                  : 'bg-white/[0.04] text-white/70 hover:bg-white/[0.08] hover:text-white border border-white/[0.06]'
              }`}
            >
              <span className={isActive ? 'text-white' : 'text-white/60'}>
                {tab.icon}
              </span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SettingsNav;
