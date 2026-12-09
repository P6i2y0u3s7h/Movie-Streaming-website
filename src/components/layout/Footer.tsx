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
    ],
  },
];

const Footer: React.FC = () => {
  return (
    <footer className="cinevault-footer">
      {/* ── Centered Responsive Footer Container matching .cv-container gutters ── */}
      <div className="cinevault-footer__container">
        
        {/* ── Main Footer Grid ── */}
        <div className="cinevault-footer__grid">
          
          {/* ── 1. Brand Section ── */}
          <div className="flex flex-col items-start text-left w-full min-w-0">
            {/* Logo & Brand Name */}
            <Link
              to="/"
              className="cinevault-footer__logo-link group select-none"
              aria-label="CineVault Home"
            >
              <img
                src="/logo.png"
                alt="CineVault"
                className="h-9 sm:h-11 md:h-12 w-auto object-contain transition-transform duration-200 group-hover:scale-105 drop-shadow-[0_2px_14px_rgba(229,9,20,0.4)] block"
              />
            </Link>

            {/* Brand Description */}
            <p className="cinevault-footer__desc text-[14px] sm:text-[15px] leading-relaxed text-white/55 max-w-[340px] sm:max-w-[420px] text-left">
              Your premium destination for movies, TV shows, and original content. Stream unlimited entertainment anywhere, anytime.
            </p>

            {/* Social Media Icons: 40px circles, 10px spacing, neat horizontal row */}
            <div className="flex items-center gap-2.5 flex-wrap justify-start">
              {SOCIAL_LINKS.map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="cinevault-footer__social-btn"
                  title={label}
                >
                  <Icon size={18} />
                </a>
              ))}
            </div>
          </div>

          {/* ── 2, 3, 4. Browse, Account, Legal Sections ── */}
          {FOOTER_SECTIONS.map((section) => (
            <div key={section.title} className="flex flex-col items-start text-left w-full min-w-0">
              {/* Heading */}
              <h4 className="cinevault-footer__heading text-white text-[15px] sm:text-base font-bold tracking-wider uppercase select-none text-left">
                {section.title}
              </h4>
              {/* Links list: 10px vertical spacing, aligned to same left edge */}
              <ul className="cinevault-footer__list">
                {section.links.map((link) => (
                  <li key={link.label} className="w-full text-left">
                    <Link
                      to={link.path}
                      className="cinevault-footer__link"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* ── Bottom Bar: Left-aligned on mobile, responsive split on tablet/desktop ── */}
        <div className="cinevault-footer__bottom border-t border-white/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between text-left gap-2 sm:gap-4">
          <p className="text-white/45 text-[13px] sm:text-[14px]">
            © {new Date().getFullYear()} CineVault. All rights reserved.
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
