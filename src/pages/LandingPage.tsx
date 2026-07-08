import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import {
  FiPlay, FiShield, FiDownload, FiSmartphone,
  FiStar, FiTv, FiFilm, FiUsers, FiArrowRight
} from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext';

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
      {/* Navbar */}
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-12 h-16 glass-dark border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-cv-red rounded-lg flex items-center justify-center">
            <span className="text-white font-black text-lg">C</span>
          </div>
          <span className="font-inter font-black text-xl">Cine<span className="text-cv-red">Vault</span></span>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/login')} className="text-sm text-white/80 hover:text-white px-4 py-2 rounded-lg hover:bg-white/10 transition-all">
            Sign In
          </button>
          <button onClick={() => navigate('/signup')} className="btn-primary text-sm !px-5 !py-2">
            Get Started
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section
        className="relative min-h-screen flex items-center justify-center text-center px-4 overflow-hidden"
        style={{
          background: 'radial-gradient(ellipse at 50% 0%, rgba(229,9,20,0.15) 0%, rgba(10,10,15,0) 60%), radial-gradient(ellipse at 80% 80%, rgba(26,26,62,0.4) 0%, transparent 50%)',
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

        <div className="relative z-10 max-w-4xl mx-auto pt-24">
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
            className="font-inter font-black text-5xl md:text-7xl lg:text-8xl leading-tight mb-6"
          >
            Your Universe of{' '}
            <span className="gradient-text">Entertainment</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="text-white/60 text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Stream thousands of movies, TV shows, and originals in stunning quality. 
            Your premium entertainment destination, ad-free.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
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
      </section>

      {/* Stats */}
      <section className="py-16 px-4 md:px-8 max-w-screen-xl mx-auto">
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
      </section>

      {/* Features */}
      <section className="py-16 px-4 md:px-8 max-w-screen-xl mx-auto">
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
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 text-center">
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
      </section>

      {/* Footer */}
      <footer className="text-center py-8 text-white/30 text-sm border-t border-white/5">
        <p>© 2024 CineVault. Powered by TMDB. For educational purposes only.</p>
      </footer>
    </div>
  );
};

export default LandingPage;
