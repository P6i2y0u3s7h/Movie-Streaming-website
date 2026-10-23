import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import BackToTop from '../components/common/BackToTop';
import PageContainer from '../components/layout/PageContainer';
import MobileBottomNav from '../components/layout/MobileBottomNav';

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
  const location = useLocation();

  // Reset scroll to top on route navigation
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-cv-dark flex flex-col pb-[calc(60px+env(safe-area-inset-bottom,0px))] md:pb-0">
      {/* Fixed header — same height, styling, and z-index on every page */}
      <Header />

      {/* Page content — cleared below the fixed header via PageContainer */}
      <PageContainer hero={hero}>
        {children}
      </PageContainer>

      {!hideFooter && <Footer />}
      <BackToTop />

      {/* Prime Video style Mobile Bottom Navigation Bar */}
      <MobileBottomNav />
    </div>
  );
};

export default MainLayout;
