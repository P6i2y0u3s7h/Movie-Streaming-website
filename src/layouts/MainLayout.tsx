import React from 'react';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import BackToTop from '../components/common/BackToTop';
import PageContainer from '../components/layout/PageContainer';

interface MainLayoutProps {
  children: React.ReactNode;
  /** Hide the footer (e.g. on WatchPage) */
  hideFooter?: boolean;
  /**
   * Set to true for pages that open with a full-viewport hero banner
   * (Home, Movies, TV Shows) — the PageContainer will not add top padding
   * so the backdrop image bleeds under the transparent header.
   */
  hero?: boolean;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children, hideFooter, hero }) => {
  return (
    <div className="min-h-screen bg-cv-dark flex flex-col">
      {/* Fixed header — same height, styling, and z-index on every page */}
      <Header />

      {/* Page content — cleared below the fixed header via PageContainer */}
      <PageContainer hero={hero}>
        {children}
      </PageContainer>

      {!hideFooter && <Footer />}
      <BackToTop />
    </div>
  );
};

export default MainLayout;
