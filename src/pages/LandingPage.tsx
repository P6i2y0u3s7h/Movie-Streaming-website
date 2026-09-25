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
      initial={{ opacity: 0, y: 40 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, delay }}
      className="glass rounded-2xl p-6 hover:border-cv-red/30 transition-all group"
    >
      <div className="w-12 h-12 bg-cv-red/10 rounded-xl flex items-center justify-center mb-4 text-cv-red group-hover:bg-cv-red group-hover:text-white transition-all">
        {icon}
      </div>
      <h3 className="font-inter font-bold text-lg mb-2">{title}</h3>
      <p className="text-white/60 text-sm leading-relaxed">{desc}</p>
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
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="inline-flex items-center gap-2 glass rounded-full px-4 py-2 mb-8 border border-cv-red/30"
            >
              <span className="w-2 h-2 bg-cv-red rounded-full animate-pulse" />
              <span className="text-sm font-medium text-white/80">Now streaming in 4K Ultra HD</span>
            </motion.div>

            {/* Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="font-inter font-black text-5xl md:text-6xl lg:text-7xl leading-tight mb-6"
            >
              Your Universe of{' '}
              <span className="gradient-text">Entertainment</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25 }}
              className="text-white/60 text-lg md:text-xl max-w-xl mb-10 leading-relaxed"
            >
              Stream thousands of movies, TV shows, and originals in stunning quality. 
              Your premium entertainment destination, ad-free.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="flex flex-col sm:flex-row items-start gap-4"
            >
              <button
                onClick={() => navigate('/signup')}
                className="btn-primary text-base !px-8 !py-4 shadow-lg shadow-cv-red/30"
                id="landing-get-started"
              >
                <FiPlay size={20} fill="currentColor" />
                Start Watching Free
              </button>
              <button
                onClick={() => navigate('/login')}
                className="btn-secondary text-base !px-8 !py-4"
              >
                <FiArrowRight size={20} />
                Sign In
              </button>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="text-white/30 text-xs mt-6"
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

      {/* Stats */}
      <section className="py-16">
        <div className="cv-container">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {STATS.map(({ label, value, icon: Icon }, i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="glass rounded-2xl p-6 text-center"
            >
              <Icon size={24} className="text-cv-red mx-auto mb-2" />
              <div className="font-inter font-black text-3xl text-white">{value}</div>
              <div className="text-white/50 text-sm mt-1">{label}</div>
            </motion.div>
          ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16">
        <div className="cv-container">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="font-inter font-black text-3xl md:text-4xl mb-4">
            Everything you <span className="gradient-text">love</span>
          </h2>
          <p className="text-white/50 max-w-xl mx-auto">
            CineVault brings together the best content with the best technology.
          </p>
        </motion.div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((f, i) => (
            <FeatureCard key={f.title} {...f} delay={i * 0.1} />
          ))}
        </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 text-center">
        <div className="cv-container">
        <div className="max-w-2xl mx-auto">
          <div
            className="rounded-3xl p-12"
            style={{ background: 'linear-gradient(135deg, rgba(229,9,20,0.2), rgba(26,26,62,0.5))' }}
          >
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="font-inter font-black text-3xl md:text-4xl mb-4"
            >
              Ready to watch?
            </motion.h2>
            <p className="text-white/60 mb-8">
              Join millions of viewers streaming their favorite content every day.
            </p>
            <button
              onClick={() => navigate('/signup')}
              className="btn-primary text-lg !px-10 !py-4 shadow-xl shadow-cv-red/30 mx-auto"
            >
              Get Started Free
            </button>
          </div>
        </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 text-white/30 text-sm border-t border-white/5">
        <div className="cv-container flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2024 CineVault. Powered by TMDB. For educational purposes only.</p>
          <div className="flex items-center gap-3">
            <a
              href="https://github.com/P6i2y0u3s7h"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub Profile"
              className="w-9 h-9 glass rounded-full flex items-center justify-center text-white/50 hover:text-white hover:border-cv-red/50 transition-all cursor-pointer"
            >
              <FiGithub size={16} />
            </a>
            <a
              href="https://www.linkedin.com/in/piyush-kumar-b3a79a3bb"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn Profile"
              className="w-9 h-9 glass rounded-full flex items-center justify-center text-white/50 hover:text-white hover:border-cv-red/50 transition-all cursor-pointer"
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
