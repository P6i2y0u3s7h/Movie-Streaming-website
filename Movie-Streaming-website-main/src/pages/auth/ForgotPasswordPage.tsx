import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiMail, FiArrowLeft, FiCheck } from 'react-icons/fi';
import AuthLayout from '../../layouts/AuthLayout';
import { resetPassword } from '../../firebase/auth';
import toast from 'react-hot-toast';

const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) { toast.error('Please enter your email'); return; }
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/user-not-found') toast.error('No account found with this email');
      else toast.error('Failed to send reset email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthLayout title="Check your email" subtitle="We sent you a password reset link">
        <div className="text-center">
          <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <FiCheck size={32} className="text-green-400" />
          </div>
          <p className="text-white/70 text-sm mb-2">
            We sent a reset link to <span className="text-white font-medium">{email}</span>
          </p>
          <p className="text-white/40 text-xs mb-8">Check your inbox and spam folder</p>
          <Link to="/login" className="btn-primary inline-flex">
            Back to Sign In
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Reset password" subtitle="Enter your email to receive a reset link">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative">
          <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" size={16} />
          <input id="forgot-email" type="email" placeholder="Email address" value={email}
            onChange={(e) => setEmail(e.target.value)} className="input-dark !pl-10" required />
        </div>
        <motion.button type="submit" disabled={loading}
          className="btn-primary w-full justify-center !py-3.5" whileTap={{ scale: 0.98 }}>
          {loading
            ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            : 'Send Reset Link'}
        </motion.button>
      </form>
      <p className="text-center mt-6">
        <Link to="/login" className="flex items-center justify-center gap-2 text-sm text-white/50 hover:text-white transition-colors">
          <FiArrowLeft size={14} /> Back to Sign In
        </Link>
      </p>
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
