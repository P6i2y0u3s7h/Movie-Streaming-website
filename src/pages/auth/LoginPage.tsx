import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  setPersistence,
} from 'firebase/auth';
import { FiMail, FiLock, FiEye, FiEyeOff, FiAlertCircle } from 'react-icons/fi';
import { FcGoogle } from 'react-icons/fc';
import { useAuth } from '../../contexts/AuthContext';
import { auth } from '../../firebase/config';
import { loginWithEmail, loginWithGoogle, getAuthErrorMessage } from '../../firebase/auth';
import { IMAGE_BASE } from '../../services/tmdb';
import toast from 'react-hot-toast';

// Curated 6-column cinematic blockbuster poster wall matching Reference Screenshot
const POSTER_COLUMNS = [
  [
    '/ggFHVNu6YYI5L9pCfOacjizRGt.jpg', // Breaking Bad
    '/kuf6dutpsT0vSVehic3EZIqkOBt.jpg', // Pulp Fiction
    '/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg', // Fight Club
    '/6oom5QYQ2yQTMJIbnvbkBL9cDK6.jpg', // The Matrix
  ],
  [
    '/dmo6TYuuJgaYinXBPjrgG9mB5od.jpg', // The Last of Us
    '/49WJfeN0moxb9IPfGn8AIqMGskD.jpg', // Stranger Things
    '/in1R2dDc421JxsoRWaIIAqVI2KE.jpg', // The Boys
    '/d5NXSklXo0qyIYkgV94XAgMIckC.jpg', // Dune: Part Two
  ],
  [
    '/qJ2tW6WMUDux911r6m7haRef0WH.jpg', // The Dark Knight
    '/ngl2FKBlU4fhbdsrtdom9LVLBXw.jpg', // Wednesday
    '/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg', // Oppenheimer
    '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg', // Interstellar
  ],
  [
    '/reEMJA1uzscCbkpeRJeTT2bjqUp.jpg', // Money Heist
    '/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg', // Deadpool & Wolverine
    '/bOGkgRGdhrBYJSLpXaxhXVstNsV.jpg', // Avengers: Endgame
    '/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg', // Avatar: The Way of Water
  ],
  [
    '/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg', // Spider-Man
    '/wXqWR7dHncNRbxoEGybEy7QTe9h.jpg', // John Wick
    '/u3bZgnGQ9T01sWNhyveQz0wH0Hl.jpg', // Game of Thrones
    '/vQWk5YBFWF4bZaofAbv0tShwBvQ.jpg', // The Batman
  ],
  [
    '/vUUqzWa2LnHIVqkaKVlVGkVcZIW.jpg', // Peaky Blinders
    '/h6Z2oogE4mJk2uffdtIlLhb0EHx.jpg', // Lupin
    '/sv1xJUazXeYqALzczSZ3O6nkH75.jpg', // Black Panther
    '/fiVW06jE7z9YnO4trhaMEdclSiC.jpg', // Fast X
  ],
];

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    try {
      return localStorage.getItem('cinevault_remember_me') !== 'false';
    } catch {
      return true;
    }
  });
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [exiting, setExiting] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const from = (location.state as { from?: Location })?.from?.pathname || '/home';

  const handleNavigateAuth = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    if (exiting) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      navigate(path);
      return;
    }
    setExiting(true);
    window.setTimeout(() => {
      navigate(path);
    }, 260);
  };

  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  const validate = (): boolean => {
    let valid = true;
    setEmailError('');
    setPasswordError('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setEmailError('Please enter a valid email or phone number.');
      valid = false;
    } else if (!cleanEmail.includes('@') && !/^\+?[0-9]{7,15}$/.test(cleanEmail)) {
      setEmailError('Please enter a valid email address.');
      valid = false;
    }

    if (!password) {
      setPasswordError('Your password must contain between 4 and 60 characters.');
      valid = false;
    } else if (password.length < 4) {
      setPasswordError('Your password must contain at least 4 characters.');
      valid = false;
    }

    return valid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      try {
        localStorage.setItem('cinevault_remember_me', String(rememberMe));
        await setPersistence(
          auth,
          rememberMe ? browserLocalPersistence : browserSessionPersistence
        );
      } catch {
        // Ignore persistence fallback errors
      }
      await loginWithEmail(email.trim(), password);
      toast.success('Welcome back to CineVault! 🎬');
      navigate(from, { replace: true });
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      console.error('[LoginPage] Email sign-in error:', code, err);
      if (code === 'auth/user-not-found') {
        setEmailError('No account found with this email.');
      } else if (code === 'auth/invalid-email') {
        setEmailError('Please enter a valid email address.');
      } else if (code === 'auth/wrong-password') {
        setPasswordError('Incorrect password.');
      } else if (code === 'auth/invalid-credential') {
        setPasswordError('Invalid email or password.');
      } else if (code === 'auth/too-many-requests') {
        toast.error('Too many failed login attempts. Please try again later.');
      } else {
        toast.error(getAuthErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async (e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (googleLoading || loading) return;

    setGoogleLoading(true);
    try {
      const res = await loginWithGoogle();
      if (res) {
        toast.success('Welcome to CineVault! 🎬');
        navigate(from, { replace: true });
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user') {
        console.error('[LoginPage] Google sign-in error:', err);
        toast.error(getAuthErrorMessage(err));
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div
      className="relative min-h-screen min-h-[100dvh] w-full bg-[#050508] text-white flex flex-col justify-between overflow-x-hidden overflow-y-auto selection:bg-[#E50914] selection:text-white"
    >
      {/* ── 1. Cinematic Tilted Poster Collage Background ── */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none" aria-hidden="true">
        <div
          className="cv-login-bg-grid absolute -top-[25%] -left-[20%] -right-[20%] -bottom-[25%] grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3.5 sm:gap-4"
          style={{
            transformOrigin: 'center center',
          }}
        >
          {POSTER_COLUMNS.map((col, colIdx) => (
            <div
              key={`col-${colIdx}`}
              className="flex flex-col gap-3.5 sm:gap-4"
              style={{
                transform: `translateY(${colIdx % 2 === 0 ? '-20px' : '30px'})`,
              }}
            >
              {col.map((path, rowIdx) => (
                <div
                  key={`${path}-${rowIdx}`}
                  className="relative aspect-[2/3] w-full rounded-md sm:rounded-lg overflow-hidden bg-[#101016] shadow-lg border border-white/[0.04]"
                >
                  <img
                    src={`${IMAGE_BASE}/w500${path}`}
                    alt=""
                    loading="eager"
                    className="w-full h-full object-cover filter brightness-[0.98] contrast-[1.08]"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Cinematic gradient overlay — brighter outer posters, slightly darker center behind form */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(0,0,0,0.56) 0%, rgba(0,0,0,0.34) 55%, rgba(0,0,0,0.22) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.12) 35%, rgba(0,0,0,0.14) 68%, rgba(0,0,0,0.72) 100%)',
          }}
        />
      </div>

      {/* ── 2. Top-Left CineVault Branding ── */}
      <header className="auth-header">
        <div className="auth-header-container">
          <Link
            to="/"
            className="auth-logo-link cv-auth-logo-enter"
            aria-label="CineVault Home"
          >
            <img
              src="/logo.png"
              alt="CineVault"
              className="auth-logo-img"
            />
          </Link>
        </div>
      </header>

      {/* ── 3. Centered Minimal Semi-Transparent Login Container ── */}
      <main className="cv-login-main relative z-20">
        <div className={`cv-login-panel ${exiting ? 'cv-login-panel--exiting' : ''}`}>
          <h1
            className="cv-login-title font-inter cv-auth-stagger"
            style={{ '--cv-stagger-index': 0 } as React.CSSProperties}
          >
            Sign In
          </h1>

          <form onSubmit={handleSubmit} noValidate className="cv-login-form">
            {/* Email or Mobile Number Input */}
            <div
              className="cv-auth-stagger"
              style={{ '--cv-stagger-index': 1 } as React.CSSProperties}
            >
              <div className="relative w-full">
                <div
                  className="absolute text-zinc-400 flex items-center justify-center pointer-events-none"
                  style={{
                    left: '16px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '20px',
                    height: '20px',
                  }}
                  aria-hidden="true"
                >
                  <FiMail size={18} />
                </div>

                <input
                  id="login-email"
                  type="text"
                  placeholder="Email or mobile number"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError('');
                  }}
                  className={`cv-login-input ${emailError ? 'cv-login-input--error' : ''}`}
                  autoComplete="username"
                  required
                />
              </div>

              {emailError && (
                <div className="cv-login-field-error">
                  <FiAlertCircle size={14} className="flex-shrink-0" />
                  <span>{emailError}</span>
                </div>
              )}
            </div>

            {/* Password Input + Visibility Toggle */}
            <div
              className="cv-auth-stagger"
              style={{ '--cv-stagger-index': 2 } as React.CSSProperties}
            >
              <div className="relative w-full">
                <div
                  className="absolute text-zinc-400 flex items-center justify-center pointer-events-none"
                  style={{
                    left: '16px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '20px',
                    height: '20px',
                  }}
                  aria-hidden="true"
                >
                  <FiLock size={18} />
                </div>

                <input
                  id="login-password"
                  type={showPass ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError('');
                  }}
                  className={`cv-login-input cv-login-input--password ${passwordError ? 'cv-login-input--error' : ''}`}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center z-10"
                  style={{
                    right: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '26px',
                    height: '26px',
                  }}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <FiEye size={18} /> : <FiEyeOff size={18} />}
                </button>
              </div>

              {passwordError && (
                <div className="cv-login-field-error">
                  <FiAlertCircle size={14} className="flex-shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}
            </div>

            {/* Large Red Sign In Button */}
            <button
              type="submit"
              disabled={loading}
              id="login-submit"
              className="cv-login-submit cv-auth-stagger"
              style={{ '--cv-stagger-index': 3 } as React.CSSProperties}
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                'Sign In'
              )}
            </button>

            {/* OR Divider */}
            <div
              className="cv-login-divider cv-auth-stagger select-none"
              style={{ '--cv-stagger-index': 4 } as React.CSSProperties}
              aria-hidden="true"
            >
              <div className="flex-1 h-px bg-white/15" />
              <span className="text-zinc-400 text-xs font-semibold tracking-wider uppercase">OR</span>
              <div className="flex-1 h-px bg-white/15" />
            </div>

            {/* Continue with Google Button */}
            <button
              type="button"
              onClick={handleGoogle}
              disabled={googleLoading}
              id="google-login-btn"
              className="cv-login-google-btn cv-auth-stagger"
              style={{ '--cv-stagger-index': 5 } as React.CSSProperties}
            >
              {googleLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <FcGoogle size={20} className="flex-shrink-0" />
                  <span>Continue with Google</span>
                </>
              )}
            </button>

            {/* Remember Me Checkbox & Forgot Password Link */}
            <div
              className="cv-login-aux-row cv-auth-stagger"
              style={{ '--cv-stagger-index': 6 } as React.CSSProperties}
            >
              <label className="cv-login-remember">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>

              <Link
                to="/forgot-password"
                className="text-zinc-300 hover:text-white hover:underline font-medium transition-colors"
              >
                Forgot password?
              </Link>
            </div>
          </form>

          {/* Sign-Up Prompt */}
          <div
            className="cv-login-signup-prompt cv-auth-stagger"
            style={{ '--cv-stagger-index': 7 } as React.CSSProperties}
          >
            <span>New to CineVault? </span>
            <Link
              to="/signup"
              onClick={(e) => handleNavigateAuth(e, '/signup')}
              className="text-white hover:text-[#E50914] hover:underline font-semibold transition-colors"
            >
              Sign up now
            </Link>
          </div>
        </div>
      </main>

      {/* ── 4. Minimalist Footer ── */}
      <footer className="cv-login-footer relative z-20 w-full text-xs text-zinc-500 select-none flex-shrink-0">
        <p>© {new Date().getFullYear()} CineVault. Powered by TMDB.</p>
      </footer>
    </div>
  );
};

export default LoginPage;
