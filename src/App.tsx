import React, { Suspense, useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import { FiWifiOff, FiRefreshCw } from 'react-icons/fi';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { clearTmdbCache } from './services/tmdb';
import { lazyWithRetry, tryRecoverFromChunkError } from './utils/lazyWithRetry';

// Contexts
import { AuthProvider } from './contexts/AuthContext';
import { ProfileProvider } from './contexts/ProfileContext';
import { FavoritesProvider } from './contexts/FavoritesContext';
import { WatchHistoryProvider } from './contexts/WatchHistoryContext';

// Protected Route Wrapper
import ProtectedRoute from './components/common/ProtectedRoute';
import CinematicIntro from './components/common/CinematicIntro';
import ErrorBoundary from './components/common/ErrorBoundary';
import { missingFirebaseEnvVars } from './firebase/config';

// Lazy-loaded Pages for Route Code-Splitting (with automatic stale-chunk recovery)
const LandingPage = lazyWithRetry(() => import('./pages/LandingPage'));
const HomePage = lazyWithRetry(() => import('./pages/HomePage'));
const MoviesPage = lazyWithRetry(() => import('./pages/MoviesPage'));
const TVShowsPage = lazyWithRetry(() => import('./pages/TVShowsPage'));
const SearchPage = lazyWithRetry(() => import('./pages/SearchPage'));
const DetailsPage = lazyWithRetry(() => import('./pages/DetailsPage'));
const WatchPage = lazyWithRetry(() => import('./pages/WatchPage'));
const MyListPage = lazyWithRetry(() => import('./pages/MyListPage'));
const ContinueWatchingPage = lazyWithRetry(() => import('./pages/ContinueWatchingPage'));
const WatchHistoryPage = lazyWithRetry(() => import('./pages/WatchHistoryPage'));
const InsightsPage = lazyWithRetry(() => import('./pages/InsightsPage'));
const ProfilesPage = lazyWithRetry(() => import('./pages/ProfilesPage'));
const AboutPage = lazyWithRetry(() => import('./pages/AboutPage'));
const LoginPage = lazyWithRetry(() => import('./pages/auth/LoginPage'));
const SignupPage = lazyWithRetry(() => import('./pages/auth/SignupPage'));
const ForgotPasswordPage = lazyWithRetry(() => import('./pages/auth/ForgotPasswordPage'));
const NotFoundPage = lazyWithRetry(() => import('./pages/NotFoundPage'));

const PageFallback: React.FC = () => (
  <div className="min-h-screen bg-cv-dark flex items-center justify-center">
    <div className="w-10 h-10 border-4 border-cv-red border-t-transparent rounded-full animate-spin" />
  </div>
);

const App: React.FC = () => {
  const { isOnline, isSlowConnection } = useNetworkStatus();
  const [retrying, setRetrying] = useState(false);

  // Recover automatically when Vite detects a missing chunk after a new Vercel deploy
  useEffect(() => {
    const handlePreloadError = (event: Event) => {
      event.preventDefault();
      tryRecoverFromChunkError((event as CustomEvent)?.detail || 'Failed to fetch dynamically imported module');
    };
    window.addEventListener('vite:preloadError', handlePreloadError);
    return () => window.removeEventListener('vite:preloadError', handlePreloadError);
  }, []);

  const handleRetryConnection = () => {
    setRetrying(true);
    clearTmdbCache();
    window.dispatchEvent(new Event(navigator.onLine ? 'online' : 'offline'));
    setTimeout(() => setRetrying(false), 600);
  };

  return (
    <MotionConfig reducedMotion={isSlowConnection ? 'always' : 'user'}>
    <ErrorBoundary>
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 md:bottom-5 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-[250] bg-[#141420]/95 backdrop-blur-md border border-cv-red/45 text-white rounded-2xl p-3.5 shadow-[0_12px_40px_rgba(0,0,0,0.85)] flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-cv-red/15 text-cv-red flex items-center justify-center flex-shrink-0">
              <FiWifiOff size={16} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">You&apos;re offline</p>
              <p className="text-[11px] text-white/60 truncate">Check your internet connection</p>
            </div>
          </div>
          <button
            onClick={handleRetryConnection}
            disabled={retrying}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cv-red hover:bg-red-700 text-white text-xs font-semibold transition-colors flex-shrink-0 cursor-pointer"
          >
            <FiRefreshCw size={12} className={retrying ? 'animate-spin' : ''} />
            Retry
          </button>
        </div>
      )}
      {missingFirebaseEnvVars.length > 0 && (
        <div
          role="alert"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:max-w-md z-[300] bg-[#1a0b0e]/95 border border-[#E50914]/50 text-white text-xs rounded-xl p-3.5 shadow-2xl"
        >
          <p className="font-bold text-[#ff6b72] mb-1">Missing Firebase Environment Variables</p>
          <p className="text-zinc-300">
            Configure in Vercel Project Settings: {missingFirebaseEnvVars.join(', ')}
          </p>
        </div>
      )}
      <Router>
      {/* Cinematic Netflix-style Logo Intro on first session launch */}
      <CinematicIntro />
      <AuthProvider>
        <ProfileProvider>
          <FavoritesProvider>
            <WatchHistoryProvider>
          {/* Global Toast Notifications */}
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: '#141420',
                color: '#fff',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                fontFamily: 'Outfit, sans-serif',
                fontSize: '14px',
                borderRadius: '12px',
              },
              success: {
                iconTheme: {
                  primary: '#E50914',
                  secondary: '#fff',
                },
              },
            }}
          />

          <Suspense fallback={<PageFallback />}>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Profile selection (post-signup / post-login) */}
            <Route
              path="/profiles"
              element={
                <ProtectedRoute>
                  <ProfilesPage />
                </ProtectedRoute>
              }
            />

            {/* Protected Routes */}
            <Route
              path="/home"
              element={
                <ProtectedRoute>
                  <HomePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/movies"
              element={
                <ProtectedRoute>
                  <MoviesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tv"
              element={
                <ProtectedRoute>
                  <TVShowsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/search"
              element={
                <ProtectedRoute>
                  <SearchPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/:type/:id"
              element={
                <ProtectedRoute>
                  <DetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/watch/:type/:id"
              element={
                <ProtectedRoute>
                  <WatchPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-list"
              element={
                <ProtectedRoute>
                  <MyListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/continue-watching"
              element={
                <ProtectedRoute>
                  <ContinueWatchingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/watch-history"
              element={
                <ProtectedRoute>
                  <WatchHistoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/insights"
              element={
                <ProtectedRoute>
                  <InsightsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/about"
              element={
                <ProtectedRoute>
                  <AboutPage />
                </ProtectedRoute>
              }
            />
            <Route path="/about-verse" element={<Navigate to="/about" replace />} />
            {/* Backward-compatible alias /history -> /watch-history */}
            <Route path="/history" element={<Navigate to="/watch-history" replace />} />
            {/* Legacy Profile & Settings Redirects to /profiles */}
            <Route path="/profile" element={<Navigate to="/profiles" replace />} />
            <Route path="/settings" element={<Navigate to="/profiles" replace />} />

            {/* 404 Route */}
            <Route path="/404" element={<NotFoundPage />} />
            <Route path="*" element={<Navigate to="/404" replace />} />
          </Routes>
          </Suspense>
            </WatchHistoryProvider>
        </FavoritesProvider>
      </ProfileProvider>
    </AuthProvider>
  </Router>
  </ErrorBoundary>
  </MotionConfig>
);
};

export default App;
