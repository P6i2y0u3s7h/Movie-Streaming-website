import React from 'react';
import { motion } from 'framer-motion';
import { FiCode, FiHeart, FiMail, FiGithub, FiLinkedin, FiTwitter } from 'react-icons/fi';
import MainLayout from '../layouts/MainLayout';

const AboutPage: React.FC = () => {
  return (
    <MainLayout>
      <div className="about-page page-enter">

        {/* Subtle ambient radial glow */}
        <div className="about-page__glow" aria-hidden="true" />

        {/* Page container */}
        <div className="about-page__container">

          {/* Hero heading */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="about-page__hero"
          >
            <h1 className="about-page__heading">
              Meet <span className="text-cv-red">CineVault</span>
            </h1>
            <p className="about-page__subheading">
              A modern streaming discovery platform focused on personalized recommendations,
              immersive UI, and premium user experience.
            </p>
          </motion.div>

          {/* Top two-column cards */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.14, ease: 'easeOut' }}
            className="about-page__cards-grid"
          >
            {/* Card 1: Architecture */}
            <div className="about-card">
              <div className="about-card__icon">
                <FiCode size={22} />
              </div>
              <h2 className="about-card__heading">The Architecture</h2>
              <p className="about-card__body">
                Built with cutting-edge React 19, Vite, and Framer Motion. Featuring a robust
                Firebase backend for secure authentication and high-performance NoSQL data
                persistence. Designed to scale seamlessly across all devices.
              </p>
            </div>

            {/* Card 2: Vision */}
            <div className="about-card">
              <div className="about-card__icon about-card__icon--heart">
                <FiHeart size={22} className="fill-current" />
              </div>
              <h2 className="about-card__heading">The Vision</h2>
              <p className="about-card__body">
                We believe finding what to watch should not be a chore. CineVault leverages smart
                mood discovery and intelligent analytics to bring the perfect story straight to your
                screen, wrapped in a beautiful cinematic interface.
              </p>
            </div>
          </motion.div>

          {/* Author / Developer card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.26, ease: 'easeOut' }}
            className="about-author"
          >
            {/* Icon badge */}
            <div className="about-author__icon">
              <FiCode size={24} className="text-white" />
            </div>

            {/* Name */}
            <h2 className="about-author__heading">Built by Piyush Kumar</h2>

            {/* Role */}
            <p className="about-author__role">
              COMPUTER SCIENCE STUDENT &bull; FULL STACK DEVELOPER
            </p>

            {/* Bio */}
            <p className="about-author__bio">
              Passionate about building scalable web applications, exploring modern technologies,
              and creating user-focused digital experiences.
            </p>

            {/* Social links */}
            <div className="about-author__links">
              <a href="mailto:monupoddar097@gmail.com" className="about-author__link">
                <FiMail size={15} />
                <span>Email</span>
              </a>
              <a
                href="https://github.com/P6i2y0u3s7h"
                target="_blank"
                rel="noopener noreferrer"
                className="about-author__link"
              >
                <FiGithub size={15} />
                <span>GitHub</span>
              </a>
              <a
                href="https://www.linkedin.com/in/piyush-kumar-b3a79a3bb"
                target="_blank"
                rel="noopener noreferrer"
                className="about-author__link"
              >
                <FiLinkedin size={15} />
                <span>LinkedIn</span>
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noopener noreferrer"
                className="about-author__link"
              >
                <FiTwitter size={15} />
                <span>Twitter</span>
              </a>
            </div>
          </motion.div>

        </div>
      </div>
    </MainLayout>
  );
};

export default AboutPage;
