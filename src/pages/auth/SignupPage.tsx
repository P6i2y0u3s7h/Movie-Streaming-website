import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiUser, FiMail, FiLock, FiEye, FiEyeOff, FiAlertCircle } from 'react-icons/fi';
import { FcGoogle } from 'react-icons/fc';
import { useAuth } from '../../contexts/AuthContext';
import { registerWithEmail, loginWithGoogle, getAuthErrorMessage } from '../../firebase/auth';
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

const SignupPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPassError, setConfirmPassError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [exiting, setExiting] = useState(false);
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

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
      navigate('/profiles', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const validate = (): boolean => {
    let valid = true;
    setNameError('');
    setEmailError('');
    setPasswordError('');
    setConfirmPassError('');

    if (!name.trim()) {
      setNameError('Please enter your full name.');
      valid = false;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setEmailError('Please enter your email address.');
      valid = false;
    } else if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setEmailError('Please enter a valid email address.');
      valid = false;
    }

    if (!password) {
      setPasswordError('Please enter a password.');
      valid = false;
    } else if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      valid = false;
    }

    if (!confirmPass) {
      setConfirmPassError('Please confirm your password.');
      valid = false;
    } else if (password !== confirmPass) {
      setConfirmPassError('Passwords do not match.');
      valid = false;
    }

    return valid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      await registerWithEmail(name.trim(), email.trim(), password);
      toast.success('Account created! Welcome to CineVault 🎬');
      navigate('/profiles');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      const message = (err as { message?: string })?.message;
      console.error('Signup error:', code, message, err);
      if (code === 'auth/email-already-in-use') {
        setEmailError('Email is already registered. Try signing in.');
        toast.error('Email is already registered. Try signing in.');
      } else if (code === 'auth/weak-password') {
        setPasswordError('Password is too weak. Use at least 6 characters.');
        toast.error('Password is too weak. Use at least 6 characters.');
      } else if (code === 'auth/invalid-email') {
        setEmailError('Invalid email address.');
        toast.error('Invalid email address.');
      } else if (code === 'auth/operation-not-allowed') {
        toast.error('Email sign-up is not enabled. Please contact support.');
      } else if (code === 'auth/network-request-failed') {
        toast.error('Network error. Check your internet connection.');
      } else if (code === 'permission-denied' || message?.includes('Missing or insufficient permissions')) {
        toast.error('Database permission denied. Please update your Firestore security rules.');
      } else {
        toast.error(`Error: ${code || message || 'Unknown error. Check console.'}`);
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
        navigate('/profiles');
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user') {
        console.error('[SignupPage] Google sign-in error:', err);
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
      {/* ── 1. Cinematic Tilted Poster Collage Background (Matches Sign In) ── */}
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

      {/* ── 3. Centered Semi-Transparent Registration Container ── */}
      <main className="cv-login-main cv-signup-main relative z-20">
        <div className={`cv-login-panel cv-signup-panel ${exiting ? 'cv-login-panel--exiting' : ''}`}>
          {/* Heading & Subtitle */}
          <h1
            className="cv-login-title cv-signup-title font-inter cv-auth-stagger"
            style={{ '--cv-stagger-index': 0 } as React.CSSProperties}
          >
            Create your account
          </h1>
          <p
            className="cv-signup-subtitle cv-auth-stagger"
            style={{ '--cv-stagger-index': 1 } as React.CSSProperties}
          >
            Start streaming in minutes
          </p>

          {/* Registration Form */}
          <form onSubmit={handleSubmit} noValidate className="cv-login-form cv-signup-form">
            {/* 1. Full Name Input */}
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
                  <FiUser size={18} />
                </div>
                <input
                  id="signup-name"
                  type="text"
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (nameError) setNameError('');
                  }}
                  className={`cv-login-input cv-signup-input ${nameError ? 'cv-login-input--error' : ''}`}
                  autoComplete="name"
                  required
                />
              </div>
              {nameError && (
                <div className="cv-login-field-error">
                  <FiAlertCircle size={14} className="flex-shrink-0" />
                  <span>{nameError}</span>
                </div>
              )}
            </div>

            {/* 2. Email Address Input */}
            <div
              className="cv-auth-stagger"
              style={{ '--cv-stagger-index': 3 } as React.CSSProperties}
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
                  id="signup-email"
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError('');
                  }}
                  className={`cv-login-input cv-signup-input ${emailError ? 'cv-login-input--error' : ''}`}
                  autoComplete="email"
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

            {/* 3. Password Input */}
            <div
              className="cv-auth-stagger"
              style={{ '--cv-stagger-index': 4 } as React.CSSProperties}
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
                  id="signup-password"
                  type={showPass ? 'text' : 'password'}
                  placeholder="Password (min 6 chars)"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError('');
                  }}
                  className={`cv-login-input cv-signup-input cv-login-input--password ${passwordError ? 'cv-login-input--error' : ''}`}
                  autoComplete="new-password"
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
                  {showPass ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
              {passwordError && (
                <div className="cv-login-field-error">
                  <FiAlertCircle size={14} className="flex-shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}
            </div>

            {/* 4. Confirm Password Input */}
            <div
              className="cv-auth-stagger"
              style={{ '--cv-stagger-index': 5 } as React.CSSProperties}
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
                  id="signup-confirm"
                  type={showConfirmPass ? 'text' : 'password'}
                  placeholder="Confirm password"
                  value={confirmPass}
                  onChange={(e) => {
                    setConfirmPass(e.target.value);
                    if (confirmPassError) setConfirmPassError('');
                  }}
                  className={`cv-login-input cv-signup-input cv-login-input--password ${confirmPassError ? 'cv-login-input--error' : ''}`}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPass(!showConfirmPass)}
                  className="absolute text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center z-10"
                  style={{
                    right: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '26px',
                    height: '26px',
                  }}
                  aria-label={showConfirmPass ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPass ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
              {confirmPassError && (
                <div className="cv-login-field-error">
                  <FiAlertCircle size={14} className="flex-shrink-0" />
                  <span>{confirmPassError}</span>
                </div>
              )}
            </div>

            {/* Password strength indicator */}
            {password && (
              <div className="space-y-1.5">
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4].map((level) => (
                    <div
                      key={level}
                      className={`flex-1 h-1 rounded-full transition-colors ${
                        password.length >= level * 2
                          ? level <= 2
                            ? 'bg-[#E50914]'
                            : level === 3
                            ? 'bg-[#F5C518]'
                            : 'bg-green-500'
                          : 'bg-white/10'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs text-zinc-400">
                  {password.length < 6
                    ? 'Too short'
                    : password.length < 10
                    ? 'Fair'
                    : password.length < 14
                    ? 'Good'
                    : 'Strong'}
                </p>
              </div>
            )}

            {/* 5. Create Account Button */}
            <button
              type="submit"
              disabled={loading || googleLoading}
              id="signup-submit"
              className="cv-login-submit cv-signup-submit cv-auth-stagger"
              style={{ '--cv-stagger-index': 6 } as React.CSSProperties}
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                'Create Account'
              )}
            </button>

            {/* 6. OR Divider */}
            <div
              className="cv-login-divider cv-auth-stagger select-none"
              style={{ '--cv-stagger-index': 7 } as React.CSSProperties}
              aria-hidden="true"
            >
              <div className="flex-1 h-px bg-white/15" />
              <span className="text-zinc-400 text-xs font-semibold tracking-wider uppercase">OR</span>
              <div className="flex-1 h-px bg-white/15" />
            </div>

            {/* 7. Continue with Google Button */}
            <button
              type="button"
              onClick={handleGoogle}
              disabled={googleLoading || loading}
              id="google-signup-btn"
              className="cv-login-google-btn cv-auth-stagger"
              style={{ '--cv-stagger-index': 8 } as React.CSSProperties}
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
          </form>

          {/* 8. Sign In Link */}
          <div
            className="cv-login-signup-prompt cv-signup-prompt cv-auth-stagger"
            style={{ '--cv-stagger-index': 9 } as React.CSSProperties}
          >
            <span>Already have an account? </span>
            <Link
              to="/login"
              onClick={(e) => handleNavigateAuth(e, '/login')}
              className="text-[#E50914] hover:underline font-semibold"
            >
              Sign in
            </Link>
          </div>
        </div>
      </main>

      {/* ── 9. Minimalist Centered Footer ── */}
      <footer className="cv-login-footer relative z-20 w-full text-xs text-zinc-500 select-none flex-shrink-0">
        <p>© {new Date().getFullYear()} CineVault. Powered by TMDB.</p>
      </footer>
    </div>
  );
};

export default SignupPage;
