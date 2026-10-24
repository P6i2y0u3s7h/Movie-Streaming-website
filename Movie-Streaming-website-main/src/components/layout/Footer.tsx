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
    <footer className="cinevault-footer mt-12 sm:mt-16 pb-24 sm:pb-8">
      {/* ── Centered Responsive Footer Container with 18px mobile padding ── */}
      <div className="cinevault-footer__container">
        
        {/* ── Main Footer Grid ──
            Mobile: 1 column (Brand, Browse, Account, Legal stacked with ~28px gap)
            Tablet (sm/md): 2 columns
            Desktop (lg/xl): 4 columns (1.5fr for Brand, 1fr each for sections)
        ── */}
        <div className="pt-10 sm:pt-12 pb-8 sm:pb-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] gap-7 sm:gap-8 md:gap-10 lg:gap-12 xl:gap-16">
          
          {/* ── 1. Brand Section ── */}
          <div className="flex flex-col items-start text-left w-full">
            {/* Logo & Brand Name */}
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 mb-3 group"
              aria-label="CineVault Home"
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 bg-cv-red rounded-lg flex items-center justify-center shadow-[0_0_14px_rgba(229,9,20,0.4)] transition-transform duration-200 group-hover:scale-105 shrink-0">
                <span className="text-white font-black text-lg sm:text-xl leading-none">C</span>
              </div>
              <span className="font-inter font-black text-xl sm:text-2xl tracking-wide text-white">
                Cine<span className="text-cv-red">Vault</span>
              </span>
            </Link>

            {/* Brand Description */}
            <p className="text-[14px] sm:text-[15px] leading-relaxed text-white/55 max-w-[340px] sm:max-w-[420px] mb-5 sm:mb-6 text-left">
              Your premium destination for movies, TV shows, and original content. Stream unlimited entertainment anywhere, anytime.
            </p>

            {/* Social Media Icons: 40px circles, 10px spacing (8-12px range), neat horizontal row */}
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
            <div key={section.title} className="flex flex-col items-start text-left w-full">
              {/* Heading */}
              <h4 className="text-white text-[15px] sm:text-base font-bold tracking-wider uppercase mb-3 sm:mb-4 select-none text-left">
                {section.title}
              </h4>
              {/* Links list: 10px spacing (between 8-12px), aligning to same left edge */}
              <ul className="flex flex-col items-start space-y-2.5 w-full text-left p-0 m-0 list-none">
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
        <div className="border-t border-white/[0.08] pt-5 sm:pt-6 pb-2 flex flex-col sm:flex-row items-start sm:items-center justify-between text-left gap-2 sm:gap-4">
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
