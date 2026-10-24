import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiMail, FiLock, FiEye, FiEyeOff, FiAlertCircle } from 'react-icons/fi';
import { FcGoogle } from 'react-icons/fc';
import { useAuth } from '../../contexts/AuthContext';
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
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const from = (location.state as { from?: Location })?.from?.pathname || '/home';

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
      await loginWithEmail(email.trim(), password);
      toast.success('Welcome back to CineVault! 🎬');
      navigate(from, { replace: true });
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/user-not-found') {
        setEmailError('No account found with this email.');
      } else if (code === 'auth/wrong-password') {
        setPasswordError('Incorrect password.');
      } else if (code === 'auth/invalid-credential') {
        setPasswordError('Invalid email or password.');
      } else {
        toast.error('Failed to sign in. Please try again.');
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
    <div className="relative min-h-screen w-full bg-[#050508] text-white flex flex-col justify-between overflow-x-hidden selection:bg-[#E50914] selection:text-white">
      {/* ── 1. Cinematic Tilted Poster Collage Background ── */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none" aria-hidden="true">
        {/* Tilted Grid Container: -6deg angle from reference design */}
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

        {/* 55–65% dark overlay — posters remain richly visible and cinematic */}
        <div className="absolute inset-0 bg-black/60" />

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

      {/* ── 2. Header and Logo (Top-Left corner with generous spacing) ── */}
      <header className="relative z-20 w-full pt-6 sm:pt-8 md:pt-9 px-6 sm:px-10 md:px-12 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center select-none group transition-transform duration-200 hover:scale-[1.02]"
          aria-label="CineVault Home"
        >
          <img
            src="/logo.png"
            alt="CineVault"
            className="h-9 sm:h-10 md:h-[42px] w-auto object-contain drop-shadow-[0_2px_12px_rgba(229,9,20,0.4)]"
          />
        </Link>
      </header>

      {/* ── 3. Centered Login Card with max-width ~500-550px on desktop and 20-24px padding ── */}
      <main className="relative z-20 flex-1 flex items-center justify-center px-4 sm:px-6 py-6 sm:py-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          style={{
            width: 'calc(100% - 32px)',
            maxWidth: '520px',
            boxSizing: 'border-box',
          }}
          className="w-full bg-[#0c0c10]/92 backdrop-blur-2xl border border-white/[0.08] rounded-[14px] px-5 sm:px-6 py-7 sm:py-8 shadow-[0_25px_60px_rgba(0,0,0,0.92)] text-center"
        >
          {/* 1. Sign In Heading */}
          <h1
            className="login-heading font-inter font-black text-2xl sm:text-[30px] text-white tracking-tight"
            style={{ marginBottom: '10px' }}
          >
            Sign In
          </h1>

          {/* 2. Welcome Message (Subtitle: 6-8px between lines, 18px bottom spacing to email) */}
          <div
            className="login-subtitle text-zinc-400 text-[13.5px] sm:text-[14px] flex flex-col gap-[6px]"
            style={{ marginBottom: '18px', lineHeight: '1.5' }}
          >
            <span>Welcome back to CineVault.</span>
            <span>Your next favorite movie awaits.</span>
          </div>

          {/* Form with Flex Column to guarantee precise gaps */}
          <form onSubmit={handleSubmit} noValidate className="login-form text-left flex flex-col">
            {/* 3. Email Input: Exactly 14px space below to password */}
            <div style={{ marginBottom: '14px' }}>
              <div className="relative w-full">
                {/* Dedicated Left Icon Container centered at left: 16px */}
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
                  placeholder="Email or phone number"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError('');
                  }}
                  style={{
                    width: '100%',
                    height: '52px',
                    paddingLeft: '48px',
                    paddingRight: '16px',
                    boxSizing: 'border-box',
                    backgroundColor: '#16161a',
                    border: emailError ? '1px solid #E50914' : '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '8px',
                    outline: 'none',
                  }}
                  className="text-white text-[14.5px] placeholder:text-zinc-500 focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914]/50 focus:shadow-[0_0_12px_rgba(229,9,20,0.22)] transition-all"
                  autoComplete="username"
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

            {/* 4. Password Input: Exactly 10px space below before Forgot Password link */}
            <div style={{ marginBottom: '10px' }}>
              <div className="relative w-full">
                {/* Dedicated Lock Icon Container centered at left: 16px */}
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
                  style={{
                    width: '100%',
                    height: '52px',
                    paddingLeft: '48px',
                    paddingRight: '48px',
                    boxSizing: 'border-box',
                    backgroundColor: '#16161a',
                    border: passwordError ? '1px solid #E50914' : '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '8px',
                    outline: 'none',
                  }}
                  className="text-white text-[14.5px] placeholder:text-zinc-500 focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914]/50 focus:shadow-[0_0_12px_rgba(229,9,20,0.22)] transition-all"
                  autoComplete="current-password"
                  required
                />

                {/* Dedicated Show/Hide Password Button centered at right: 16px */}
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
                  {showPass ? <FiEye size={18} /> : <FiEyeOff size={18} />}
                </button>
              </div>

              {passwordError && (
                <div className="flex items-center gap-1.5 text-[#E50914] text-xs pt-1.5 pl-1">
                  <FiAlertCircle size={14} className="flex-shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}
            </div>

            {/* 5. Forgot Password Link: Right-Aligned, 10px below Password field, 14px above Sign In button */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                marginTop: '0px',
                marginBottom: '14px',
              }}
            >
              <Link
                to="/forgot-password"
                className="text-xs sm:text-[13px] text-[#E50914] hover:underline font-medium transition-colors"
              >
                Forgot password?
              </Link>
            </div>

            {/* 6. Red Sign In Button (52-54px height, CineVault Red, Full Width) */}
            <button
              type="submit"
              disabled={loading}
              id="login-submit"
              style={{
                width: '100%',
                height: '52px',
                boxSizing: 'border-box',
              }}
              className="bg-[#E50914] hover:bg-[#f40612] active:bg-[#c90711] hover:shadow-[0_4px_16px_rgba(229,9,20,0.35)] text-white font-bold text-[15.5px] rounded-lg transition-all flex items-center justify-center cursor-pointer disabled:opacity-70 shadow-sm"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                'Sign In'
              )}
            </button>

            {/* 7. OR Divider (Separate element between buttons, 10-14px vertical space, Centered OR) */}
            <div className="flex items-center gap-3 my-3 sm:my-3.5 w-full select-none" aria-hidden="true">
              <div className="flex-1 h-px bg-white/12" />
              <span className="text-zinc-400 text-xs font-semibold tracking-wider uppercase">OR</span>
              <div className="flex-1 h-px bg-white/12" />
            </div>

            {/* 8. Continue with Google Button (52-54px height matching Sign In, Dark bg, Subtle border, Full width) */}
            <button
              type="button"
              onClick={handleGoogle}
              disabled={googleLoading}
              id="google-login-btn"
              style={{
                width: '100%',
                height: '52px',
                boxSizing: 'border-box',
                backgroundColor: '#16161a',
                border: '1px solid rgba(255, 255, 255, 0.12)',
              }}
              className="hover:bg-[#202028] active:bg-[#262632] hover:border-white/20 rounded-lg text-white font-medium text-[14.5px] flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-70"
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

          {/* 9. Sign-Up Prompt (Centered, Red 'Sign up now') */}
          <div className="mt-5 sm:mt-6 text-center text-zinc-400 text-[13.5px] sm:text-[14px]">
            <span>New to CineVault? </span>
            <Link
              to="/signup"
              className="text-[#E50914] hover:underline font-semibold ml-0.5"
            >
              Sign up now
            </Link>
          </div>
        </motion.div>
      </main>

      {/* ── 10. Minimalist Centered Footer ── */}
      <footer className="relative z-20 w-full py-5 text-center text-xs text-zinc-500 select-none">
        <p>© 2024 CineVault. Powered by TMDB.</p>
      </footer>
    </div>
  );
};

export default LoginPage;
