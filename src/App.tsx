import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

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

// Lazy-loaded Pages for Route Code-Splitting
const LandingPage = lazy(() => import('./pages/LandingPage'));
const HomePage = lazy(() => import('./pages/HomePage'));
const MoviesPage = lazy(() => import('./pages/MoviesPage'));
const TVShowsPage = lazy(() => import('./pages/TVShowsPage'));
const SearchPage = lazy(() => import('./pages/SearchPage'));
const DetailsPage = lazy(() => import('./pages/DetailsPage'));
const WatchPage = lazy(() => import('./pages/WatchPage'));
const MyListPage = lazy(() => import('./pages/MyListPage'));
const ContinueWatchingPage = lazy(() => import('./pages/ContinueWatchingPage'));
const WatchHistoryPage = lazy(() => import('./pages/WatchHistoryPage'));
const InsightsPage = lazy(() => import('./pages/InsightsPage'));
const ProfilesPage = lazy(() => import('./pages/ProfilesPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const SignupPage = lazy(() => import('./pages/auth/SignupPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

const PageFallback: React.FC = () => (
  <div className="min-h-screen bg-cv-dark flex items-center justify-center">
    <div className="w-10 h-10 border-4 border-cv-red border-t-transparent rounded-full animate-spin" />
  </div>
);

const App: React.FC = () => {
  return (
    <ErrorBoundary>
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
);
};

export default App;
