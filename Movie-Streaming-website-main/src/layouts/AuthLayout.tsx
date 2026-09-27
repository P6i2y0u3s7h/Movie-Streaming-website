import React from 'react';
import { Link } from 'react-router-dom';

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}

const AuthLayout: React.FC<AuthLayoutProps> = ({ children, title, subtitle }) => {
  return (
    <div
      className="min-h-screen bg-cv-dark flex flex-col"
      style={{
        backgroundImage: 'radial-gradient(ellipse at top, #1a1a3e 0%, #0A0A0F 60%)',
      }}
    >
      {/* Navbar */}
      <header className="p-6">
        <Link to="/" className="flex items-center gap-2 w-fit">
          <div className="w-8 h-8 bg-cv-red rounded-lg flex items-center justify-center">
            <span className="text-white font-black text-lg">C</span>
          </div>
          <span className="font-inter font-black text-xl">
            Cine<span className="text-cv-red">Vault</span>
          </span>
        </Link>
      </header>

      {/* Content */}
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="glass-dark rounded-2xl p-8 shadow-2xl">
            <div className="mb-8 text-center">
              <h1 className="font-inter font-bold text-2xl mb-2">{title}</h1>
              {subtitle && <p className="text-white/50 text-sm">{subtitle}</p>}
            </div>
            {children}
          </div>
        </div>
      </div>

      {/* Footer note */}
      <p className="text-center text-white/30 text-xs pb-8">
        © 2024 CineVault. Powered by TMDB.
      </p>
    </div>
  );
};

export default AuthLayout;
