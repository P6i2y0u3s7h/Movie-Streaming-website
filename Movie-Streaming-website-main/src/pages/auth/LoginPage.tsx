import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiMail, FiLock, FiEye, FiEyeOff } from 'react-icons/fi';
import { FcGoogle } from 'react-icons/fc';
import AuthLayout from '../../layouts/AuthLayout';
import { useAuth } from '../../contexts/AuthContext';
import { loginWithEmail, loginWithGoogle, getAuthErrorMessage } from '../../firebase/auth';
import toast from 'react-hot-toast';

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { toast.error('Please fill in all fields'); return; }
    setLoading(true);
    try {
      await loginWithEmail(email, password);
      toast.success('Welcome back! 🎬');
      navigate(from, { replace: true });
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/user-not-found') toast.error('No account found with this email');
      else if (code === 'auth/wrong-password') toast.error('Incorrect password');
      else if (code === 'auth/invalid-credential') toast.error('Invalid email or password');
      else toast.error('Failed to sign in. Please try again.');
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
      // If res is null, loginWithGoogle initiated redirect to Google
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
    <AuthLayout title="Welcome back" subtitle="Sign in to continue watching">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Email */}
        <div className="relative">
          <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" size={16} />
          <input
            id="login-email"
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-dark !pl-10"
            autoComplete="email"
            required
          />
        </div>

        {/* Password */}
        <div className="relative">
          <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" size={16} />
          <input
            id="login-password"
            type={showPass ? 'text' : 'password'}
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-dark !pl-10 !pr-10"
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            onClick={() => setShowPass(!showPass)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
          >
            {showPass ? <FiEyeOff size={16} /> : <FiEye size={16} />}
          </button>
        </div>

        {/* Forgot Password */}
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm text-cv-red hover:text-red-400 transition-colors">
            Forgot password?
          </Link>
        </div>

        {/* Submit */}
        <motion.button
          type="submit"
          disabled={loading}
          className="btn-primary w-full justify-center !py-3.5"
          whileTap={{ scale: 0.98 }}
          id="login-submit"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : 'Sign In'}
        </motion.button>

        {/* Divider */}
        <div className="flex items-center gap-3 my-2">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-white/40 text-xs">or continue with</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        {/* Google */}
        <motion.button
          type="button"
          onClick={handleGoogle}
          disabled={googleLoading}
          className="w-full flex items-center justify-center gap-3 py-3 rounded-lg border border-white/10 hover:bg-white/5 transition-all text-white/80 hover:text-white"
          whileTap={{ scale: 0.98 }}
          id="google-login-btn"
        >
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
        Don't have an account?{' '}
        <Link to="/signup" className="text-cv-red hover:text-red-400 font-medium transition-colors">
          Sign up free
        </Link>
      </p>
    </AuthLayout>
  );
};

export default LoginPage;
