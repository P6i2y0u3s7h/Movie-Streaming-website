import React, { useState } from 'react';
import { motion } from 'framer-motion';
import MainLayout from '../layouts/MainLayout';
import { useAuth } from '../contexts/AuthContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { logout } from '../firebase/auth';
import { useNavigate } from 'react-router-dom';
import {
  FiSliders, FiCreditCard, FiTrash2, FiUser, FiInfo,
  FiLogOut, FiZap, FiCheck, FiShield, FiMonitor,
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import ConfirmModal from '../components/common/ConfirmModal';

/* ─── Plan definitions ───────────────────────────── */
const PLANS = [
  {
    id: 'free',
    label: 'Free',
    price: '$0',
    period: '/mo',
    description: 'Ad-supported · 480p · 1 device',
    color: '#6b7280',
    borderColor: 'rgba(107,114,128,0.53)',
    shadowColor: 'rgba(107,114,128,0.18)',
    badgeBg: '#6b7280',
    iconColor: '#6b7280',
    iconBg: 'rgba(107,114,128,0.13)',
    btnBg: 'rgba(107,114,128,0.13)',
    btnBorder: 'rgba(107,114,128,0.26)',
    gradient: 'linear-gradient(135deg, #374151, #1f2937)',
    features: ['Ad-supported', '480p quality', '1 device', 'Limited library'],
  },
  {
    id: 'basic',
    label: 'Basic',
    price: '$6.99',
    period: '/mo',
    description: 'Ad-free · 720p · 1 device',
    color: '#3b82f6',
    borderColor: 'rgba(59,130,246,0.53)',
    shadowColor: 'rgba(59,130,246,0.18)',
    badgeBg: '#3b82f6',
    iconColor: '#3b82f6',
    iconBg: 'rgba(59,130,246,0.13)',
    btnBg: 'rgba(59,130,246,0.13)',
    btnBorder: 'rgba(59,130,246,0.26)',
    gradient: 'linear-gradient(135deg, #1d4ed8, #1e3a8a)',
    features: ['Ad-free', '720p HD', '1 device', 'Full library'],
  },
  {
    id: 'standard',
    label: 'Standard',
    price: '$13.99',
    period: '/mo',
    description: '1080p Full HD · 2 devices',
    color: '#8b5cf6',
    borderColor: 'rgba(139,92,246,0.53)',
    shadowColor: 'rgba(139,92,246,0.18)',
    badgeBg: '#8b5cf6',
    iconColor: '#8b5cf6',
    iconBg: 'rgba(139,92,246,0.13)',
    btnBg: 'rgba(139,92,246,0.13)',
    btnBorder: 'rgba(139,92,246,0.26)',
    gradient: 'linear-gradient(135deg, #7c3aed, #4c1d95)',
    features: ['Ad-free', '1080p Full HD', '2 devices', 'Downloads'],
  },
  {
    id: 'premium',
    label: 'Premium',
    price: '$19.99',
    period: '/mo',
    description: '4K UHD + HDR · 4 devices',
    color: 'var(--color-cv-gold)',
    borderColor: 'rgba(245,197,24,0.53)',
    shadowColor: 'rgba(245,197,24,0.18)',
    badgeBg: 'var(--color-cv-gold)',
    iconColor: 'var(--color-cv-gold)',
    iconBg: 'rgba(245,197,24,0.13)',
    btnBg: 'rgba(245,197,24,0.13)',
    btnBorder: 'rgba(245,197,24,0.26)',
    gradient: 'linear-gradient(135deg, #d97706, #78350f)',
    badge: 'Best Value',
    features: ['Ad-free', '4K UHD + HDR', '4 devices', 'Dolby Atmos'],
  },
] as const;

type PlanId = typeof PLANS[number]['id'];

/* ─── Component ──────────────────────────────────── */
const SettingsPage: React.FC = () => {
  const { currentUser, userProfile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [subType, setSubType] = useState<PlanId>((userProfile?.subscription as PlanId) || 'free');
  const [updating, setUpdating] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const handleSubscriptionChange = async (plan: PlanId) => {
    if (!currentUser) return;
    setUpdating(true);
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, { subscription: plan });
      setSubType(plan);
      await refreshProfile();
      toast.success(`Plan updated to ${plan.toUpperCase()}`);
    } catch {
      toast.error('Failed to update subscription');
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteAccount = () => {
    toast.error('Account deletion is disabled for educational safety.');
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/');
    toast.success('Signed out successfully');
  };

  return (
    <MainLayout>
      <div className="pt-24 pb-16 px-4 page-enter">
        <div className="max-w-4xl mx-auto space-y-6">

          {/* ── Page Header ── */}
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-4 mb-8"
          >
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{ background: 'rgba(229,9,20,0.15)', border: '1px solid rgba(229,9,20,0.3)' }}
            >
              <FiSliders size={22} className="text-cv-red" />
            </div>
            <div>
              <h1 className="font-inter font-black text-2xl md:text-3xl">Settings</h1>
              <p className="text-white/40 text-sm">Manage your account and preferences</p>
            </div>
          </motion.div>

          {/* ── Subscription Plans ── */}
          <Section
            icon={<FiCreditCard size={17} />}
            title="Subscription Plan"
            subtitle="Choose the plan that fits your needs"
            delay={0}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {PLANS.map((plan) => {
                const isActive = subType === plan.id;
                return (
                  <motion.div
                    key={plan.id}
                    whileHover={{ y: -4, scale: 1.02 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    className="relative flex flex-col rounded-2xl overflow-hidden cursor-pointer"
                    style={{
                      background: isActive ? plan.gradient : 'rgba(255,255,255,0.04)',
                      border: `1px solid ${isActive ? plan.borderColor : 'rgba(255,255,255,0.08)'}`,
                      boxShadow: isActive ? `0 8px 32px ${plan.shadowColor}` : 'none',
                    }}
                    onClick={() => !updating && !isActive && handleSubscriptionChange(plan.id)}
                  >
                    {/* Badge */}
                    {'badge' in plan && plan.badge && (
                      <div
                        className="absolute top-3 right-3 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider"
                        style={{ background: plan.badgeBg, color: '#000' }}
                      >
                        {plan.badge}
                      </div>
                    )}

                    <div className="p-5 flex-1 flex flex-col">
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center mb-3"
                        style={{ background: plan.iconBg, color: plan.iconColor }}
                      >
                        <FiZap size={14} />
                      </div>

                      <h3 className="font-black text-lg mb-0.5">{plan.label}</h3>
                      <div className="flex items-baseline gap-0.5 mb-2">
                        <span className="text-2xl font-black" style={{ color: plan.color }}>
                          {plan.price}
                        </span>
                        <span className="text-xs text-white/40">{plan.period}</span>
                      </div>
                      <p className="text-xs text-white/50 mb-4 leading-relaxed">{plan.description}</p>

                      <ul className="space-y-1.5 mt-auto mb-4">
                        {plan.features.map((f) => (
                          <li key={f} className="flex items-center gap-2 text-xs text-white/70">
                            <FiCheck size={11} style={{ color: plan.color }} className="flex-shrink-0" />
                            {f}
                          </li>
                        ))}
                      </ul>

                      <button
                        disabled={updating || isActive}
                        className="w-full py-2 rounded-xl text-xs font-bold transition-all"
                        style={{
                          background: isActive ? plan.btnBg : 'rgba(255,255,255,0.04)',
                          color: isActive ? plan.color : 'rgba(255,255,255,0.7)',
                          border: `1px solid ${isActive ? plan.btnBorder : 'rgba(255,255,255,0.1)'}`,
                          cursor: isActive ? 'default' : 'pointer',
                        }}
                      >
                        {isActive ? '✓ Current Plan' : 'Select Plan'}
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </Section>

          {/* ── Playback Preferences (static info) ── */}
          <Section
            icon={<FiMonitor size={17} />}
            title="Playback Preferences"
            subtitle="Display & streaming quality"
            delay={0.1}
          >
            <div className="space-y-3">
              <PreferenceRow
                label="Autoplay next episode"
                description="Automatically start the next episode"
                value="Enabled"
                valueClass="text-green-400 bg-green-500/10 border border-green-500/20"
              />
              <PreferenceRow
                label="Video quality"
                description="Based on your current subscription"
                value={subType === 'free' ? '480p' : subType === 'basic' ? '720p' : subType === 'standard' ? '1080p' : '4K UHD'}
                valueClass="text-cv-gold bg-cv-gold/10 border border-cv-gold/20"
              />
              <PreferenceRow
                label="Downloads"
                description="Download content for offline viewing"
                value={subType === 'free' || subType === 'basic' ? 'Unavailable' : 'Available'}
                valueClass={subType === 'free' || subType === 'basic' ? 'text-gray-400 bg-gray-500/10 border border-gray-500/20' : 'text-green-400 bg-green-500/10 border border-green-500/20'}
              />
            </div>
          </Section>

          {/* ── Account Settings ── */}
          <Section
            icon={<FiUser size={17} />}
            title="Account Settings"
            subtitle="Manage your account access"
            delay={0.2}
          >
            <div className="space-y-3">
              {/* Sign Out */}
              <div
                className="flex justify-between items-center p-4 rounded-2xl group transition-all"
                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.07)' }}>
                    <FiLogOut size={16} className="text-white/60" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Sign Out</p>
                    <p className="text-xs text-white/40">Log out from this device</p>
                  </div>
                </div>
                <button
                  onClick={handleSignOut}
                  className="px-4 py-2 rounded-xl text-xs font-bold transition-all hover:bg-white/15"
                  style={{ background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.8)' }}
                >
                  Sign Out
                </button>
              </div>

              {/* Delete Account */}
              <div
                className="flex justify-between items-center p-4 rounded-2xl transition-all bg-red-500/5 border border-red-500/15"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-red-500/10">
                    <FiTrash2 size={16} className="text-red-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-red-400">Delete Account</p>
                    <p className="text-xs text-white/40">Permanently remove all data</p>
                  </div>
                </div>
                <button
                  onClick={() => setDeleteConfirmOpen(true)}
                  className="px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400"
                >
                  Delete
                </button>
              </div>
            </div>
          </Section>

          {/* ── App Info ── */}
          <Section
            icon={<FiInfo size={17} />}
            title="App Information"
            subtitle="CineVault platform details"
            delay={0.3}
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <AppInfoCard label="Version" value="1.0.0" sub="Production-ready" />
              <AppInfoCard label="Design System" value="CineVault" sub="Dark v1.0" />
              <AppInfoCard label="Developer Mode" value="Active" sub="Firebase enabled" valueColor="#22c55e" />
            </div>

            {/* Security note */}
            <div
              className="flex items-center gap-3 mt-4 px-4 py-3 rounded-2xl"
              style={{ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)' }}
            >
              <FiShield size={16} className="text-green-400 flex-shrink-0" />
              <p className="text-xs text-white/50">
                Your data is securely stored with Firebase. We never share personal information with third parties.
              </p>
            </div>
          </Section>

        </div>
      </div>
      <ConfirmModal
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={handleDeleteAccount}
        title="Delete Account"
        message="Are you sure you want to permanently delete your account? This action is irreversible and will erase all your history and preferences."
        confirmText="Delete Account"
        isDestructive
      />
    </MainLayout>
  );
};

/* ─── Section wrapper ────────────────────────────── */
const Section: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  delay?: number;
  children: React.ReactNode;
}> = ({ icon, title, subtitle, delay = 0, children }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.45, delay }}
    className="glass rounded-3xl p-6"
    style={{ border: '1px solid rgba(255,255,255,0.08)' }}
  >
    <div className="flex items-center gap-3 mb-5 pb-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center"
        style={{ background: 'rgba(229,9,20,0.15)', color: '#E50914' }}
      >
        {icon}
      </div>
      <div>
        <h2 className="font-bold text-base">{title}</h2>
        <p className="text-xs text-white/40">{subtitle}</p>
      </div>
    </div>
    {children}
  </motion.div>
);

/* ─── Preference row ─────────────────────────────── */
const PreferenceRow: React.FC<{
  label: string;
  description: string;
  value: string;
  valueClass?: string;
}> = ({ label, description, value, valueClass = 'text-white/60 bg-white/5 border border-white/5' }) => (
  <div
    className="flex items-center justify-between p-4 rounded-2xl"
    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
  >
    <div>
      <p className="text-sm font-semibold">{label}</p>
      <p className="text-xs text-white/40">{description}</p>
    </div>
    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${valueClass}`}>
      {value}
    </span>
  </div>
);

/* ─── App info card ──────────────────────────────── */
const AppInfoCard: React.FC<{
  label: string;
  value: string;
  sub: string;
  valueColor?: string;
}> = ({ label, value, sub, valueColor = 'white' }) => (
  <div
    className="p-4 rounded-2xl text-center"
    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
  >
    <p className="text-xs text-white/40 mb-1 uppercase tracking-wider">{label}</p>
    <p className="font-black text-base" style={{ color: valueColor }}>{value}</p>
    <p className="text-xs text-white/30 mt-0.5">{sub}</p>
  </div>
);

export default SettingsPage;
