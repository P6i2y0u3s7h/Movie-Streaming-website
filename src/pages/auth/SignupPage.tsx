import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiUser, FiMail, FiLock, FiEye, FiEyeOff } from 'react-icons/fi';
import { FcGoogle } from 'react-icons/fc';
import AuthLayout from '../../layouts/AuthLayout';
import { useAuth } from '../../contexts/AuthContext';
import { registerWithEmail, loginWithGoogle, getAuthErrorMessage } from '../../firebase/auth';
import toast from 'react-hot-toast';

const SignupPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/profiles', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password || !confirmPass) { toast.error('Please fill in all fields'); return; }
    if (password !== confirmPass) { toast.error('Passwords do not match'); return; }
    if (password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      await registerWithEmail(name, email, password);
      toast.success('Account created! Welcome to CineVault 🎬');
      navigate('/profiles');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      const message = (err as { message?: string })?.message;
      console.error('Signup error:', code, message, err);
      if (code === 'auth/email-already-in-use') toast.error('Email is already registered. Try signing in.');
      else if (code === 'auth/weak-password') toast.error('Password is too weak. Use at least 6 characters.');
      else if (code === 'auth/invalid-email') toast.error('Invalid email address.');
      else if (code === 'auth/operation-not-allowed') toast.error('Email sign-up is not enabled. Please contact support.');
      else if (code === 'auth/network-request-failed') toast.error('Network error. Check your internet connection.');
      else if (code === 'permission-denied' || message?.includes('Missing or insufficient permissions'))
        toast.error('Database permission denied. Please update your Firestore security rules.');
      else toast.error(`Error: ${code || message || 'Unknown error. Check console.'}`);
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
      // If res is null, loginWithGoogle initiated redirect to Google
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
    <AuthLayout title="Create your account" subtitle="Start streaming in minutes">
      <form onSubmit={handleSubmit} className="signup-form">
        <div className="signup-input-wrapper">
          <div className="signup-input-icon">
            <FiUser size={18} />
          </div>
          <input
            id="signup-name"
            type="text"
            placeholder="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="signup-input"
            required
          />
        </div>

        <div className="signup-input-wrapper">
          <div className="signup-input-icon">
            <FiMail size={18} />
          </div>
          <input
            id="signup-email"
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="signup-input"
            required
          />
        </div>

        <div className="signup-input-wrapper">
          <div className="signup-input-icon">
            <FiLock size={18} />
          </div>
          <input
            id="signup-password"
            type={showPass ? 'text' : 'password'}
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="signup-input signup-input-password"
            required
          />
          <button
            type="button"
            onClick={() => setShowPass(!showPass)}
            className="signup-password-toggle"
            aria-label={showPass ? 'Hide password' : 'Show password'}
          >
            {showPass ? <FiEyeOff size={18} /> : <FiEye size={18} />}
          </button>
        </div>

        <div className="signup-input-wrapper">
          <div className="signup-input-icon">
            <FiLock size={18} />
          </div>
          <input
            id="signup-confirm"
            type={showPass ? 'text' : 'password'}
            placeholder="Confirm password"
            value={confirmPass}
            onChange={(e) => setConfirmPass(e.target.value)}
            className="signup-input signup-input-password"
            required
          />
        </div>

        {/* Password strength */}
        {password && (
          <div className="space-y-1 -mt-1 mb-0.5">
            <div className="flex gap-1">
              {[1,2,3,4].map((level) => (
                <div key={level} className={`flex-1 h-1 rounded-full transition-colors ${
                  password.length >= level * 2
                    ? level <= 2 ? 'bg-cv-red' : level === 3 ? 'bg-cv-gold' : 'bg-green-500'
                    : 'bg-white/10'
                }`} />
              ))}
            </div>
            <p className="text-xs text-white/40">
              {password.length < 6 ? 'Too short' : password.length < 10 ? 'Fair' : password.length < 14 ? 'Good' : 'Strong'}
            </p>
          </div>
        )}

        <motion.button type="submit" disabled={loading}
          className="btn-primary w-full justify-center !min-h-[52px] !py-3.5 mt-1" whileTap={{ scale: 0.98 }} id="signup-submit">
          {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Create Account'}
        </motion.button>

        <div className="flex items-center gap-3 my-1">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-white/40 text-xs">or</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        <motion.button type="button" onClick={handleGoogle} disabled={googleLoading}
          className="w-full flex items-center justify-center gap-3 min-h-[50px] py-3 rounded-lg border border-white/10 hover:bg-white/5 transition-all text-white/80 hover:text-white"
          whileTap={{ scale: 0.98 }} id="google-signup-btn">
          {googleLoading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <FcGoogle size={20} />
              <span className="text-sm font-medium">Continue with Google</span>
            </>
          )}
        </motion.button>
      </form>

      <p className="text-center text-white/50 text-sm mt-6">
        Already have an account?{' '}
        <Link to="/login" className="text-cv-red hover:text-red-400 font-medium transition-colors">Sign in</Link>
      </p>
    </AuthLayout>
  );
};

export default SignupPage;
