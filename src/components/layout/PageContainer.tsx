import React from 'react';

interface PageContainerProps {
  children: React.ReactNode;
  /** Extra CSS classes to add to the wrapper (e.g. 'pb-24') */
  className?: string;
  /**
   * When `hero` is true the container does NOT add top padding — the hero
   * section itself extends under the transparent header (intended for Home,
   * Movies, TV Shows). For all other pages keep the default `false`.
   */
  hero?: boolean;
}

/**
 * PageContainer
 * ─────────────
 * The single source of truth for vertical layout offset below the fixed header.
 *
 * Usage:
 *   <PageContainer>               ← standard page (Search, Profile, Settings…)
 *   <PageContainer hero>          ← page starting with a hero banner
 */
const PageContainer: React.FC<PageContainerProps> = ({
  children,
  className = '',
  hero = false,
}) => {
  return (
    <div
      className={[
        'flex-1 flex flex-col',
        !hero ? 'page-container' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  );
};

export default PageContainer;
