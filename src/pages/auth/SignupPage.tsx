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
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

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
      {/* ── 1. Cinematic Tilted Poster Collage Background ── */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none" aria-hidden="true">
        {/* Tilted Grid Container: -6deg angle matching Netflix style reference */}
        <div
          className="absolute -top-[25%] -left-[20%] -right-[20%] -bottom-[25%] grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3.5 sm:gap-4.5"
          style={{
            transform: 'rotate(-6deg) scale(1.14)',
            transformOrigin: 'center center',
          }}
        >
          {POSTER_COLUMNS.map((col, colIdx) => (
            <div
              key={`col-${colIdx}`}
              className="flex flex-col gap-3.5 sm:gap-4.5"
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
                    className="w-full h-full object-cover filter brightness-[0.92] contrast-[1.06]"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* 50–55% dark overlay — posters remain clearly visible while form is readable */}
        <div className="absolute inset-0 bg-black/55" />

        {/* Soft radial vignette to preserve card readability without muting outer posters */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(8,8,12,0.45) 0%, rgba(5,5,8,0.65) 65%, rgba(5,5,8,0.85) 100%)',
          }}
        />

        {/* Subtle CineVault Ambient Red Glow */}
        <div className="absolute top-[20%] left-1/2 -translate-x-1/2 w-[650px] h-[450px] bg-[#E50914]/[0.08] rounded-full blur-[140px]" />
      </div>

      {/* ── 2. Header and Logo (Matching website header spacing: desktop ~28px left, ~20px top; tablet ~24px left, ~18px top; mobile ~16px left, ~14px top) ── */}
      <header className="auth-header">
        <div className="auth-header-container">
          <Link
            to="/"
            className="auth-logo-link"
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

      {/* ── 3. Centered Registration Card (Width: ~500–520px, Rounded: 16px, Padding: 28–32px) ── */}
      <main className="relative z-20 flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-10 w-full my-auto">
        <div
          className="w-full bg-[#0c0c10]/92 backdrop-blur-2xl border border-white/[0.08] rounded-[16px] px-6 sm:px-8 py-7 sm:py-8 shadow-[0_25px_60px_rgba(0,0,0,0.92)] text-left relative z-20"
          style={{
            width: 'calc(100% - 32px)',
            maxWidth: '520px',
            boxSizing: 'border-box',
            opacity: 1,
            visibility: 'visible',
            display: 'block',
          }}
        >
          {/* Heading & Subtitle */}
          <h1 className="font-inter font-black text-2xl sm:text-[30px] text-white tracking-tight mb-2">
            Create your account
          </h1>
          <p className="text-zinc-400 text-[13.5px] sm:text-[14px] mb-5 sm:mb-6">
            Start streaming in minutes
          </p>

          {/* Registration Form with 12-16px (14px) vertical spacing */}
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
            {/* 1. Full Name Input */}
            <div>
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
                  style={{
                    width: '100%',
                    height: '56px',
                    paddingLeft: '48px',
                    paddingRight: '16px',
                    boxSizing: 'border-box',
                    backgroundColor: '#16161a',
                    border: nameError ? '1px solid #E50914' : '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '8px',
                    outline: 'none',
                  }}
                  className="text-white text-[14.5px] placeholder:text-zinc-500 focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914]/50 focus:shadow-[0_0_12px_rgba(229,9,20,0.22)] transition-all"
                  autoComplete="name"
                  required
                />
              </div>
              {nameError && (
                <div className="flex items-center gap-1.5 text-[#E50914] text-xs pt-1.5 pl-1">
                  <FiAlertCircle size={14} className="flex-shrink-0" />
                  <span>{nameError}</span>
                </div>
              )}
            </div>

            {/* 2. Email Address Input */}
            <div>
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
                  style={{
                    width: '100%',
                    height: '56px',
                    paddingLeft: '48px',
                    paddingRight: '16px',
                    boxSizing: 'border-box',
                    backgroundColor: '#16161a',
                    border: emailError ? '1px solid #E50914' : '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '8px',
                    outline: 'none',
                  }}
                  className="text-white text-[14.5px] placeholder:text-zinc-500 focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914]/50 focus:shadow-[0_0_12px_rgba(229,9,20,0.22)] transition-all"
                  autoComplete="email"
                  required
                />
              </div>
              {emailError && (
                <div className="flex items-center gap-1.5 text-[#E50914] text-xs pt-1.5 pl-1">
                  <FiAlertCircle size={14} className="flex-shrink-0" />
                  <span>{emailError}</span>
                </div>
              )}
            </div>

            {/* 3. Password Input */}
            <div>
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
                  style={{
                    width: '100%',
                    height: '56px',
                    paddingLeft: '48px',
                    paddingRight: '48px',
                    boxSizing: 'border-box',
                    backgroundColor: '#16161a',
                    border: passwordError ? '1px solid #E50914' : '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '8px',
                    outline: 'none',
                  }}
                  className="text-white text-[14.5px] placeholder:text-zinc-500 focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914]/50 focus:shadow-[0_0_12px_rgba(229,9,20,0.22)] transition-all"
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center z-10"
                  style={{
                    right: '16px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '24px',
                    height: '24px',
                  }}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
              {passwordError && (
                <div className="flex items-center gap-1.5 text-[#E50914] text-xs pt-1.5 pl-1">
                  <FiAlertCircle size={14} className="flex-shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}
            </div>

            {/* 4. Confirm Password Input */}
            <div>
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
                  style={{
                    width: '100%',
                    height: '56px',
                    paddingLeft: '48px',
                    paddingRight: '48px',
                    boxSizing: 'border-box',
                    backgroundColor: '#16161a',
                    border: confirmPassError ? '1px solid #E50914' : '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '8px',
                    outline: 'none',
                  }}
                  className="text-white text-[14.5px] placeholder:text-zinc-500 focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914]/50 focus:shadow-[0_0_12px_rgba(229,9,20,0.22)] transition-all"
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPass(!showConfirmPass)}
                  className="absolute text-zinc-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center z-10"
                  style={{
                    right: '16px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '24px',
                    height: '24px',
                  }}
                  aria-label={showConfirmPass ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPass ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
              {confirmPassError && (
                <div className="flex items-center gap-1.5 text-[#E50914] text-xs pt-1.5 pl-1">
                  <FiAlertCircle size={14} className="flex-shrink-0" />
                  <span>{confirmPassError}</span>
                </div>
              )}
            </div>

            {/* Password strength indicator */}
            {password && (
              <div className="space-y-1.5 pt-0.5">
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
              disabled={loading}
              id="signup-submit"
              style={{
                width: '100%',
                height: '56px',
                boxSizing: 'border-box',
              }}
              className="bg-[#E50914] hover:bg-[#f40612] active:bg-[#c90711] hover:shadow-[0_4px_16px_rgba(229,9,20,0.35)] text-white font-bold text-[15.5px] rounded-[10px] transition-all flex items-center justify-center cursor-pointer disabled:opacity-70 shadow-sm mt-1"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                'Create Account'
              )}
            </button>

            {/* 6. OR Divider */}
            <div className="flex items-center gap-3 my-2 w-full select-none" aria-hidden="true">
              <div className="flex-1 h-px bg-white/12" />
              <span className="text-zinc-400 text-xs font-semibold lowercase">or</span>
              <div className="flex-1 h-px bg-white/12" />
            </div>

            {/* 7. Continue with Google Button */}
            <button
              type="button"
              onClick={handleGoogle}
              disabled={googleLoading}
              id="google-signup-btn"
              style={{
                width: '100%',
                height: '54px',
                boxSizing: 'border-box',
                backgroundColor: '#16161a',
                border: '1px solid rgba(255, 255, 255, 0.12)',
              }}
              className="hover:bg-[#202028] active:bg-[#262632] hover:border-white/20 rounded-[10px] text-white font-medium text-[14.5px] flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-70"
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
          <div className="mt-4 sm:mt-5 text-center text-zinc-400 text-[13.5px] sm:text-[14px]">
            <span>Already have an account? </span>
            <Link
              to="/login"
              className="text-[#E50914] hover:underline font-semibold ml-0.5"
            >
              Sign in
            </Link>
          </div>
        </div>
      </main>

      {/* ── 9. Minimalist Centered Footer ── */}
      <footer className="relative z-20 w-full py-4 text-center text-xs text-zinc-500 select-none flex-shrink-0">
        <p>© 2024 CineVault. Powered by TMDB.</p>
      </footer>
    </div>
  );
};

export default SignupPage;
