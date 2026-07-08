import React from 'react';
import { Link } from 'react-router-dom';
import { FiTwitter, FiInstagram, FiYoutube, FiGithub } from 'react-icons/fi';

const Footer: React.FC = () => {
  return (
    <footer className="bg-cv-surface border-t border-white/5 py-12 mt-16">
      <div className="max-w-screen-2xl mx-auto px-4 md:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-10">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-cv-red rounded-lg flex items-center justify-center">
                <span className="text-white font-black text-lg">C</span>
              </div>
              <span className="font-inter font-black text-xl">
                Cine<span className="text-cv-red">Vault</span>
              </span>
            </Link>
            <p className="text-white/50 text-sm leading-relaxed mb-4">
              Your premium destination for movies, TV shows, and original content.
            </p>
            <div className="flex gap-3">
              {[FiTwitter, FiInstagram, FiYoutube, FiGithub].map((Icon, i) => (
                <button key={i} className="w-9 h-9 glass rounded-full flex items-center justify-center text-white/50 hover:text-white hover:border-cv-red/50 transition-all">
                  <Icon size={16} />
                </button>
              ))}
            </div>
          </div>

          {/* Links */}
          {[
            {
              title: 'Browse',
              links: [
                { label: 'Home', path: '/home' },
                { label: 'Movies', path: '/movies' },
                { label: 'TV Shows', path: '/tv' },
                { label: 'Search', path: '/search' },
              ],
            },
            {
              title: 'Account',
              links: [
                { label: 'Profile', path: '/profile' },
                { label: 'My List', path: '/my-list' },
                { label: 'Watch History', path: '/history' },
                { label: 'Settings', path: '/settings' },
              ],
            },
            {
              title: 'Legal',
              links: [
                { label: 'Privacy Policy', path: '/' },
                { label: 'Terms of Service', path: '/' },
                { label: 'Cookie Policy', path: '/' },
                { label: 'Contact Us', path: '/' },
              ],
            },
          ].map((section) => (
            <div key={section.title}>
              <h4 className="font-semibold text-sm mb-3 text-white">{section.title}</h4>
              <ul className="space-y-2">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.path}
                      className="text-white/50 hover:text-cv-red text-sm transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-white/5 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-white/30 text-sm">
            © 2024 CineVault. All rights reserved.
          </p>
          <p className="text-white/30 text-xs">
            Powered by{' '}
            <a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer" className="text-cv-gold hover:underline">
              TMDB
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
