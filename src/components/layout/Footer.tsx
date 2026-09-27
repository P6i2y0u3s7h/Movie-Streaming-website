import React from 'react';
import { Link } from 'react-router-dom';
import { FiTwitter, FiInstagram, FiYoutube, FiGithub, FiLinkedin } from 'react-icons/fi';

const SOCIAL_LINKS = [
  {
    icon: FiGithub,
    href: 'https://github.com/P6i2y0u3s7h',
    label: 'GitHub Profile',
  },
  {
    icon: FiLinkedin,
    href: 'https://www.linkedin.com/in/piyush-kumar-b3a79a3bb',
    label: 'LinkedIn Profile',
  },
  {
    icon: FiTwitter,
    href: 'https://twitter.com',
    label: 'Twitter',
  },
  {
    icon: FiInstagram,
    href: 'https://www.instagram.com/the_piyushpoddar/',
    label: 'Instagram',
  },
  {
    icon: FiYoutube,
    href: 'https://youtube.com',
    label: 'YouTube',
  },
];

const FOOTER_SECTIONS = [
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
      { label: 'Manage Profiles', path: '/profiles' },
      { label: 'My List', path: '/my-list' },
      { label: 'Watch History', path: '/watch-history' },
      { label: 'My Insights', path: '/insights' },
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
];

const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-[#11111a] border-t border-white/[0.08] mt-10 sm:mt-12 text-white/60">
      {/* ── Centered Responsive Footer Container ── */}
      <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-16">
        
        {/* ── Main Footer Grid: 32-40px vertical padding, 48-64px desktop gap ── */}
        <div className="py-8 sm:py-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] gap-8 md:gap-10 lg:gap-12 xl:gap-16">
          
          {/* ── 1. Brand Section ── */}
          <div className="flex flex-col">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 mb-3 group w-fit"
              aria-label="CineVault Home"
            >
              <div className="w-8 h-8 bg-cv-red rounded-lg flex items-center justify-center shadow-[0_0_12px_rgba(229,9,20,0.35)] transition-transform duration-200 group-hover:scale-105">
                <span className="text-white font-black text-lg leading-none">C</span>
              </div>
              <span className="font-inter font-black text-xl tracking-wide text-white">
                Cine<span className="text-cv-red">Vault</span>
              </span>
            </Link>

            <p className="text-[15px] sm:text-base leading-relaxed text-white/50 max-w-[380px] sm:max-w-[420px] mb-5 sm:mb-6">
              Your premium destination for movies, TV shows, and original content.
            </p>

            {/* Social Icons (identical 42x42 circles with subtle border & dark bg) */}
            <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
              {SOCIAL_LINKS.map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="w-[42px] h-[42px] rounded-full bg-white/[0.04] border border-white/10 flex items-center justify-center text-white/60 hover:text-white hover:bg-cv-red/15 hover:border-cv-red/40 transition-all duration-200 cursor-pointer"
                >
                  <Icon size={18} />
                </a>
              ))}
            </div>
          </div>

          {/* ── 2, 3, 4. Browse, Account, Legal Sections ── */}
          {FOOTER_SECTIONS.map((section) => (
            <div key={section.title} className="flex flex-col">
              <h4 className="text-white text-[16px] font-bold tracking-wide mb-3 sm:mb-3.5">
                {section.title}
              </h4>
              <ul className="space-y-2.5">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.path}
                      className="text-[15px] text-white/60 hover:text-cv-red transition-colors duration-150 inline-block"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* ── Bottom Bar ── */}
        <div className="border-t border-white/[0.08] py-3.5 sm:py-4 flex flex-col sm:flex-row items-center justify-between text-center sm:text-left gap-2.5 sm:gap-4">
          <p className="text-white/45 text-[13px] sm:text-[14px]">
            © 2024 CineVault. All rights reserved.
          </p>
          <p className="text-white/45 text-[13px] sm:text-[14px]">
            Powered by{' '}
            <a
              href="https://www.themoviedb.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cv-gold hover:text-amber-300 font-medium hover:underline transition-colors"
            >
              TMDB
            </a>
          </p>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
