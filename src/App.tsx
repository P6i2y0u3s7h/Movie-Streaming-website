import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Contexts
import { AuthProvider } from './contexts/AuthContext';
import { ProfileProvider } from './contexts/ProfileContext';
import { FavoritesProvider } from './contexts/FavoritesContext';
import { WatchHistoryProvider } from './contexts/WatchHistoryContext';

// Protected Route Wrapper
import ProtectedRoute from './components/common/ProtectedRoute';

// Pages
import LandingPage from './pages/LandingPage';
import HomePage from './pages/HomePage';
import MoviesPage from './pages/MoviesPage';
import TVShowsPage from './pages/TVShowsPage';
import SearchPage from './pages/SearchPage';
import DetailsPage from './pages/DetailsPage';
import WatchPage from './pages/WatchPage';
import MyListPage from './pages/MyListPage';
import ContinueWatchingPage from './pages/ContinueWatchingPage';
import WatchHistoryPage from './pages/WatchHistoryPage';
import ProfilesPage from './pages/ProfilesPage';
import LoginPage from './pages/auth/LoginPage';
import SignupPage from './pages/auth/SignupPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import NotFoundPage from './pages/NotFoundPage';

const App: React.FC = () => {
  return (
    <Router>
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
            {/* Backward-compatible alias /history -> /watch-history */}
            <Route path="/history" element={<Navigate to="/watch-history" replace />} />
            {/* Legacy Profile & Settings Redirects to /profiles */}
            <Route path="/profile" element={<Navigate to="/profiles" replace />} />
            <Route path="/settings" element={<Navigate to="/profiles" replace />} />

            {/* 404 Route */}
            <Route path="/404" element={<NotFoundPage />} />
            <Route path="*" element={<Navigate to="/404" replace />} />
          </Routes>
            </WatchHistoryProvider>
        </FavoritesProvider>
      </ProfileProvider>
    </AuthProvider>
  </Router>
);
};

export default App;
