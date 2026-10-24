import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import {
  FiPlay, FiShield, FiDownload, FiSmartphone,
  FiStar, FiTv, FiFilm, FiUsers, FiArrowRight,
  FiGithub, FiLinkedin
} from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext';
import Header from '../components/layout/Header';

const FeatureCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  desc: string;
  delay: number;
}> = ({ icon, title, desc, delay }) => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, delay }}
      className="cv-feature-card group"
    >
      <div className="w-12 h-12 rounded-xl bg-[#20090d] border border-[#e50914]/25 flex items-center justify-center text-[#e50914] mb-4 flex-shrink-0 transition-colors duration-200">
        {icon}
      </div>
      <h3 className="font-inter font-bold text-[17px] sm:text-[18px] text-white tracking-tight leading-snug mb-2.5">
        {title}
      </h3>
      <p className="text-zinc-400 text-[15px] sm:text-[16px] leading-[1.5] m-0">
        {desc}
      </p>
    </motion.div>
  );
};

const STATS = [
  { label: 'Movies & Shows', value: '10,000+', icon: FiFilm },
  { label: 'Active Users', value: '2M+', icon: FiUsers },
  { label: 'HD Quality', value: '4K', icon: FiTv },
  { label: 'User Rating', value: '4.9★', icon: FiStar },
];

const FEATURES = [
  { icon: <FiPlay size={22} />, title: 'Unlimited Streaming', desc: 'Watch unlimited movies and TV shows without any ads or interruptions.' },
  { icon: <FiShield size={22} />, title: 'Secure & Private', desc: 'Your data is protected with enterprise-grade security and encryption.' },
  { icon: <FiDownload size={22} />, title: 'Offline Viewing', desc: 'Download your favorite content and watch anywhere, anytime.' },
  { icon: <FiSmartphone size={22} />, title: 'All Devices', desc: 'Stream on your TV, laptop, tablet, or smartphone seamlessly.' },
];

const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) navigate('/home', { replace: true });
  }, [isAuthenticated, navigate]);

  return (
    <div className="min-h-screen bg-cv-dark overflow-x-hidden">
      {/* Unified app header — same as every other page */}
      <Header />

      {/* Hero Section */}
      <section
        className="relative min-h-screen flex items-center overflow-hidden"
        style={{
          background: 'radial-gradient(ellipse at 30% 0%, rgba(229,9,20,0.15) 0%, rgba(10,10,15,0) 60%), radial-gradient(ellipse at 80% 80%, rgba(26,26,62,0.4) 0%, transparent 50%)',
        }}
      >
        {/* Animated background circles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute rounded-full border border-cv-red/10"
              style={{
                width: `${(i + 1) * 200}px`,
                height: `${(i + 1) * 200}px`,
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
              }}
              animate={{ scale: [1, 1.05, 1], opacity: [0.3, 0.1, 0.3] }}
              transition={{ duration: 3 + i, repeat: Infinity, delay: i * 0.5 }}
            />
          ))}
        </div>

        <div className="cv-container relative z-10 pt-[var(--header-height)] pb-12 w-full flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
          {/* Left: Text Content */}
          <div className="flex-1 flex flex-col items-start text-left">
            {/* 1. Badge (20–24px vertical space below, aligned to left edge) */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="hero-badge inline-flex items-center gap-2.5 glass rounded-full px-4 py-2 border border-cv-red/30 select-none"
              style={{ marginBottom: '20px' }}
            >
              <span className="w-2 h-2 bg-cv-red rounded-full animate-pulse flex-shrink-0" />
              <span className="text-xs sm:text-sm font-medium text-white/90 leading-none">
                Now streaming in 4K Ultra HD
              </span>
            </motion.div>

            {/* 2. Main Heading (12–16px space below, line-height 1.08, white + red) */}
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="hero-title font-inter font-black text-4xl sm:text-5xl md:text-6xl lg:text-[68px] text-white tracking-tight"
              style={{ lineHeight: 1.08, marginBottom: '14px' }}
            >
              Your Universe of{' '}
              <span className="text-[#E50914] block">Entertainment</span>
            </motion.h1>

            {/* 3. Description (16–20px space below, line-height 1.5, max-width ~620px) */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25 }}
              className="hero-description text-white/70 text-base sm:text-lg md:text-[19px] max-w-[620px] leading-relaxed"
              style={{ lineHeight: 1.5, marginBottom: '18px' }}
            >
              Stream thousands of movies, TV shows, and originals in stunning quality. 
              Your premium entertainment destination, ad-free.
            </motion.p>

            {/* 4. Action Buttons (16–20px gap, single horizontal line on desktop) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="hero-actions flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-[18px] w-full sm:w-auto"
            >
              <button
                onClick={() => navigate('/signup')}
                className="btn-primary text-base !px-8 !py-4 shadow-lg shadow-cv-red/30 justify-center"
                id="landing-get-started"
              >
                <FiPlay size={20} fill="currentColor" />
                Start Watching Free
              </button>
              <button
                onClick={() => navigate('/login')}
                className="btn-secondary text-base !px-8 !py-4 justify-center"
              >
                <FiArrowRight size={20} />
                Sign In
              </button>
            </motion.div>

            {/* 5. Supporting Text (8–12px below buttons, left-aligned) */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="hero-supporting-text text-zinc-400 text-xs sm:text-[13px] text-left"
              style={{ marginTop: '8px' }}
            >
              No credit card required. Cancel anytime.
            </motion.p>
          </div>

          {/* Right: Movie Poster Collage */}
          <motion.div
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="flex-1 hidden lg:flex items-center justify-center relative"
          >
            <div className="relative w-full max-w-lg">
              {/* Main poster */}
              <div className="relative rounded-2xl overflow-hidden shadow-2xl shadow-black/60 border border-white/10">
                <img
                  src="https://image.tmdb.org/t/p/w780/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg"
                  alt="Featured Movie"
                  className="w-full object-cover"
                  style={{ height: '420px' }}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://image.tmdb.org/t/p/w780/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-cv-dark/80 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="bg-cv-red text-white text-xs font-bold px-2 py-0.5 rounded">4K</span>
                    <span className="text-white/70 text-xs">Now Streaming</span>
                  </div>
                  <p className="text-white font-bold text-lg">The Dark Knight</p>
                </div>
              </div>

              {/* Floating mini-posters */}
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -left-10 top-16 w-28 rounded-xl overflow-hidden shadow-xl border border-white/10"
              >
                <img
                  src="https://image.tmdb.org/t/p/w342/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg"
                  alt="Movie 2"
                  className="w-full h-40 object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.background = '#1a1a3e';
                  }}
                />
              </motion.div>

              <motion.div
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
                className="absolute -right-10 bottom-24 w-28 rounded-xl overflow-hidden shadow-xl border border-white/10"
              >
                <img
                  src="https://image.tmdb.org/t/p/w342/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg"
                  alt="Movie 3"
                  className="w-full h-40 object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.background = '#1a1a3e';
                  }}
                />
              </motion.div>

              {/* Glow effect */}
              <div className="absolute inset-0 rounded-2xl pointer-events-none"
                style={{ boxShadow: '0 0 80px rgba(229,9,20,0.2)' }} />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Statistics, Features & Section Heading */}
      <section
        className="relative pt-12 sm:pt-14 pb-14 sm:pb-16 bg-[#08080D] overflow-hidden"
        style={{
          background: 'radial-gradient(ellipse at 50% 25%, rgba(229,9,20,0.06) 0%, rgba(8,8,13,0) 70%), #08080D',
        }}
      >
        <div className="cv-container px-4 sm:px-6 lg:px-8">
          {/* 2. Statistics Section (4 cards in one row on desktop, 20px radius, 24px padding, 24px gaps, red upper-left icons, centered stat + label) */}
          <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6 mb-8 sm:mb-9 lg:mb-9">
            {STATS.map(({ label, value, icon: Icon }, i) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: i * 0.08 }}
                className="cv-stat-card group"
              >
                <Icon size={24} className="text-[#E50914] absolute top-5 left-5 sm:top-6 sm:left-6 transition-transform duration-200 group-hover:scale-110" />
                <div className="font-inter font-black text-3xl sm:text-[34px] lg:text-[36px] text-white tracking-tight leading-none mb-1.5">
                  {value}
                </div>
                <div className="text-zinc-400 text-xs sm:text-[13.5px] font-medium tracking-normal">
                  {label}
                </div>
              </motion.div>
            ))}
          </div>

          {/* 3. Section Heading (Centered, 28–36px below stats, 8–12px between heading & subtitle, 28–32px above features) */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-7 sm:mb-8 lg:mb-8 w-full flex flex-col items-center justify-center"
          >
            <h2 className="font-inter font-black text-3xl sm:text-4xl md:text-5xl lg:text-[50px] text-white tracking-tight leading-tight mb-2.5 text-center">
              Everything you <span className="text-[#E50914] inline align-baseline">love</span>
            </h2>
            <p className="text-zinc-400 max-w-[700px] mx-auto text-center text-base sm:text-lg lg:text-[19px] leading-relaxed">
              CineVault brings together the best content with the best technology.
            </p>
          </motion.div>

          {/* 4. Feature Cards (4 cards in one row on desktop, 20px radius, 24–28px padding, min-height 240–260px) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
            {FEATURES.map((f, i) => (
              <FeatureCard key={f.title} {...f} delay={i * 0.08} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Footer (Clean footer below feature cards, 20–24px vertical padding, subtle top border) */}
      <footer className="py-6 text-zinc-500 text-xs sm:text-[13.5px] border-t border-white/[0.08] bg-[#08080D]">
        <div className="cv-container px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <p className="m-0 leading-normal">
            © 2024 CineVault. Powered by TMDB. For educational purposes only.
          </p>
          <div className="flex items-center gap-3">
            <a
              href="https://github.com/P6i2y0u3s7h"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub Profile"
              className="w-9 h-9 rounded-full bg-white/[0.04] border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.08] hover:border-[#E50914]/40 transition-all cursor-pointer"
            >
              <FiGithub size={16} />
            </a>
            <a
              href="https://www.linkedin.com/in/piyush-kumar-b3a79a3bb"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn Profile"
              className="w-9 h-9 rounded-full bg-white/[0.04] border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.08] hover:border-[#E50914]/40 transition-all cursor-pointer"
            >
              <FiLinkedin size={16} />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
