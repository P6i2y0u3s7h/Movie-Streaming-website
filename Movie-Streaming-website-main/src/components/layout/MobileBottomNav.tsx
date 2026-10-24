import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

interface TabItem {
  name: string;
  label: string;
  path: string;
  icon: (active: boolean) => React.ReactNode;
}

const MobileBottomNav: React.FC = () => {
  const location = useLocation();

  // If user is watching a video (WatchPage), hide the bottom bar for full immersion
  if (location.pathname.startsWith('/watch/')) {
    return null;
  }

  const isTabActive = (tab: TabItem): boolean => {
    if (tab.name === 'home') {
      return location.pathname === '/home' || location.pathname === '/';
    }
    return location.pathname.startsWith(tab.path);
  };

  const TABS: TabItem[] = [
    {
      name: 'home',
      label: 'Home',
      path: '/home',
      icon: (active) => (
        <svg
          viewBox="0 0 24 24"
          className="w-[22px] h-[22px]"
          fill={active ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth={active ? '2.3' : '2.1'}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Rounded outline house with inner door cutout; filled when active */}
          <path d="M3 10.5L12 3l9 7.5v9a2 2 0 0 1-2 2h-3v-6a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v6H5a2 2 0 0 1-2-2v-9z" />
        </svg>
      ),
    },
    {
      name: 'search',
      label: 'Search',
      path: '/search',
      icon: (active) =>
        active ? (
          <div className="w-[23px] h-[23px] rounded-full bg-white flex items-center justify-center shadow-[0_0_10px_rgba(255,255,255,0.4)]">
            <svg
              viewBox="0 0 24 24"
              className="w-[14px] h-[14px]"
              fill="none"
              stroke="#0a0a0f"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="10.5" cy="10.5" r="6" />
              <line x1="15" y1="15" x2="20" y2="20" />
            </svg>
          </div>
        ) : (
          <svg
            viewBox="0 0 24 24"
            className="w-[22px] h-[22px]"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <line x1="16.5" y1="16.5" x2="21" y2="21" />
          </svg>
        ),
    },
    {
      name: 'tv',
      label: 'TV Shows',
      path: '/tv',
      icon: (active) => (
        <svg
          viewBox="0 0 24 24"
          className="w-[22px] h-[22px]"
          fill={active ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth={active ? '2.3' : '2.1'}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* TV with rabbit ears antenna; filled body with screen line when active */}
          <rect
            x="2.5"
            y="7.5"
            width="19"
            height="13"
            rx="3"
            fill={active ? 'currentColor' : 'none'}
          />
          <polyline points="8 3.5 12 7.5 16 3.5" fill="none" />
          {active && (
            <line
              x1="7"
              y1="14"
              x2="17"
              y2="14"
              stroke="#0a0a0f"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          )}
        </svg>
      ),
    },
    {
      name: 'movies',
      label: 'Movies',
      path: '/movies',
      icon: (active) => (
        <svg
          viewBox="0 0 24 24"
          className="w-[22px] h-[22px]"
          fill={active ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth={active ? '2.3' : '2.1'}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Film frame; filled with crisp dark sprockets when active */}
          <rect
            x="4"
            y="3.5"
            width="16"
            height="17"
            rx="2.5"
            fill={active ? 'currentColor' : 'none'}
          />
          <line
            x1="4"
            y1="9"
            x2="20"
            y2="9"
            stroke={active ? '#0a0a0f' : 'currentColor'}
            strokeWidth="1.8"
          />
          <line
            x1="4"
            y1="15"
            x2="20"
            y2="15"
            stroke={active ? '#0a0a0f' : 'currentColor'}
            strokeWidth="1.8"
          />
          <line
            x1="8.5"
            y1="3.5"
            x2="8.5"
            y2="9"
            stroke={active ? '#0a0a0f' : 'currentColor'}
            strokeWidth="1.8"
          />
          <line
            x1="8.5"
            y1="15"
            x2="8.5"
            y2="20.5"
            stroke={active ? '#0a0a0f' : 'currentColor'}
            strokeWidth="1.8"
          />
          <line
            x1="15.5"
            y1="3.5"
            x2="15.5"
            y2="9"
            stroke={active ? '#0a0a0f' : 'currentColor'}
            strokeWidth="1.8"
          />
          <line
            x1="15.5"
            y1="15"
            x2="15.5"
            y2="20.5"
            stroke={active ? '#0a0a0f' : 'currentColor'}
            strokeWidth="1.8"
          />
        </svg>
      ),
    },
    {
      name: 'my-list',
      label: 'My List',
      path: '/my-list',
      icon: (active) =>
        active ? (
          <div className="w-[23px] h-[23px] rounded-full bg-cv-red flex items-center justify-center shadow-[0_0_10px_rgba(229,9,20,0.6)]">
            <svg
              viewBox="0 0 24 24"
              className="w-[14px] h-[14px] text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </div>
        ) : (
          <svg
            viewBox="0 0 24 24"
            className="w-[22px] h-[22px]"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        ),
    },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-[#070709]/95 backdrop-blur-md border-t border-[#181a20] select-none shadow-[0_-4px_20px_rgba(0,0,0,0.9)]"
      style={{
        paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 6px)',
      }}
    >
      <div className="flex items-center justify-around h-[56px] px-1 max-w-lg mx-auto">
        {TABS.map((tab) => {
          const isActive = isTabActive(tab);

          return (
            <NavLink
              key={tab.name}
              to={tab.path}
              onClick={() => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex-1 h-full flex flex-col items-center justify-center gap-1 transition-all duration-150 active:scale-95 ${
                isActive ? 'text-white' : 'text-[#808797] hover:text-white/80'
              }`}
              aria-label={tab.label}
              aria-current={isActive ? 'page' : undefined}
            >
              <div className="flex items-center justify-center h-[24px]">
                {tab.icon(isActive)}
              </div>
              <span
                className={`text-[10.5px] xs:text-[11px] leading-tight tracking-tight transition-colors ${
                  isActive
                    ? 'font-bold text-white'
                    : 'font-medium text-[#808797]'
                }`}
              >
                {tab.label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
