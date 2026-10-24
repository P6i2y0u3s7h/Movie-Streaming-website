import React from 'react';
import { Link } from 'react-router-dom';

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  cardClassName?: string;
}

const FALLBACK_POSTERS = [
  '/qJ2tW6WMUDux911r6m7haRef0WH.jpg', // The Dark Knight
  '/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg', // Oppenheimer
  '/fiVW06jE7z9YnO4trhaMEdclSiC.jpg', // Fast X
  '/7WsyChQLEftFiDOVTGkv3hFpyyt.jpg', // Avengers
  '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg', // Interstellar
  '/d5NXSklXo0qyIYkgV94XAgMIckC.jpg', // Dune 2
  '/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg', // Deadpool & Wolverine
  '/bOGkgRGdhrBYJSLpXaxhXVstNsV.jpg', // Endgame
  '/ngl2FKBlU4fhbdsrtdom9LVLBXw.jpg', // Wednesday
  '/ggFHVNu6YYI5L9pCfOacjizRGt.jpg', // Breaking Bad
  '/49WJfeN0moxb9IPfGn8AIqMGskD.jpg', // Stranger Things
  '/velWPhVMQeQKcxggNEU8YmIo52R.jpg', // LOTR
  '/6oom5QYQ2yQTMJIbnvbkBL9cDK6.jpg', // Matrix
  '/r2J02Z2OpNTctetGCSpkmYWlh0n.jpg', // Spider-Verse
  '/vQWk5YBFWF4bZaofAbv0tShwBvQ.jpg', // Batman
  '/sv1xJUazXeYqALzczSZ3O6nkH75.jpg', // Black Panther
];

const AuthLayout: React.FC<AuthLayoutProps> = ({ children, title, subtitle, cardClassName }) => {
  return (
    <div className="relative min-h-screen w-full bg-[#07070a] text-white flex flex-col justify-between overflow-x-hidden selection:bg-cv-red selection:text-white">
      {/* Background Poster Collage with Overlay */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none" aria-hidden="true">
        <div className="absolute -inset-10 grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 sm:gap-3 opacity-[0.24] filter blur-[0.8px] scale-[1.03]">
          {FALLBACK_POSTERS.map((path, idx) => (
            <div key={`${path}-${idx}`} className="relative aspect-[2/3] w-full rounded-md overflow-hidden bg-[#121218]">
              <img
                src={`https://image.tmdb.org/t/p/w500${path}`}
                alt=""
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
        <div className="absolute inset-0 bg-[#07070a]/80" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#07070a]/90 via-transparent to-[#07070a]" />
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[700px] h-[500px] bg-cv-red/[0.10] rounded-full blur-[140px]" />
      </div>

      {/* Header */}
      <header className="relative z-20 w-full pt-6 sm:pt-8 md:pt-10 px-5 sm:px-9 md:px-12 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center select-none group transition-transform duration-200 hover:scale-[1.03]" aria-label="CineVault Home">
          <img
            src="/logo.png"
            alt="CineVault"
            className="h-10 sm:h-12 md:h-[50px] w-auto object-contain drop-shadow-[0_2px_16px_rgba(229,9,20,0.5)]"
          />
        </Link>
      </header>

      {/* Centered Card */}
      <main className="relative z-20 flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
        <div className="w-full max-w-[450px]">
          <div className={`signup-card bg-[#0c0c12]/85 sm:bg-[#0c0c12]/90 backdrop-blur-xl border border-white/[0.08] rounded-xl sm:rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.85)] ${cardClassName || ''}`}>
            <div className="text-left">
              <h1 className="signup-heading font-inter font-black text-2xl sm:text-3xl text-white tracking-tight">{title}</h1>
              {subtitle && <p className="signup-subtitle text-white/60 text-[13.5px] sm:text-[14px] leading-relaxed">{subtitle}</p>}
            </div>
            {children}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-20 w-full py-6 px-6 sm:px-10 md:px-14 border-t border-white/[0.06] bg-[#07070a]/80 backdrop-blur-md">
        <div className="max-w-[1000px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/40">
          <p className="order-2 sm:order-1">
            © {new Date().getFullYear()} CineVault. All rights reserved.
          </p>
          <div className="flex items-center gap-4 sm:gap-6 order-1 sm:order-2">
            <Link to="/about" className="hover:text-white transition-colors">About CineVault</Link>
            <a href="#help" className="hover:text-white transition-colors">Help Center</a>
            <a href="#terms" className="hover:text-white transition-colors">Terms of Use</a>
            <a href="#privacy" className="hover:text-white transition-colors">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default AuthLayout;
