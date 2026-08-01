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
  FiBell, FiSmartphone, FiLock, FiCalendar, FiMail,
  FiRefreshCw
} from 'react-icons/fi';
import { formatDate } from '../utils';
import toast from 'react-hot-toast';
import ConfirmModal from '../components/common/ConfirmModal';

/* ─── Subscription Plan Definitions ──────────────── */
const PLANS = [
  {
    id: 'free',
    label: 'Free',
    price: '$0',
    period: '/mo',
    description: 'Ad-supported · 480p SD · 1 device stream',
    color: '#9ca3af',
    borderColor: 'rgba(156, 163, 175, 0.4)',
    shadowColor: 'rgba(156, 163, 175, 0.15)',
    badgeBg: '#6b7280',
    iconColor: '#9ca3af',
    iconBg: 'rgba(156, 163, 175, 0.12)',
    gradient: 'linear-gradient(135deg, rgba(55, 65, 81, 0.6), rgba(31, 41, 55, 0.8))',
    features: ['Ad-supported movies', '480p SD resolution', '1 active screen', 'Standard library access'],
  },
  {
    id: 'basic',
    label: 'Basic',
    price: '$6.99',
    period: '/mo',
    description: 'Ad-free · 720p HD · 1 device stream',
    color: '#60a5fa',
    borderColor: 'rgba(59, 130, 246, 0.4)',
    shadowColor: 'rgba(59, 130, 246, 0.2)',
    badgeBg: '#3b82f6',
    iconColor: '#60a5fa',
    iconBg: 'rgba(59, 130, 246, 0.15)',
    gradient: 'linear-gradient(135deg, rgba(29, 78, 216, 0.4), rgba(30, 58, 138, 0.6))',
    features: ['100% Ad-free streaming', '720p HD resolution', '1 active screen', 'Full movie & TV catalog'],
  },
  {
    id: 'standard',
    label: 'Standard',
    price: '$13.99',
    period: '/mo',
    description: '1080p Full HD · 2 devices · Offline downloads',
    color: '#a78bfa',
    borderColor: 'rgba(139, 92, 246, 0.4)',
    shadowColor: 'rgba(139, 92, 246, 0.2)',
    badgeBg: '#8b5cf6',
    iconColor: '#a78bfa',
    iconBg: 'rgba(139, 92, 246, 0.15)',
    gradient: 'linear-gradient(135deg, rgba(124, 58, 237, 0.4), rgba(76, 29, 149, 0.6))',
    features: ['Ad-free streaming', '1080p Full HD quality', '2 simultaneous screens', 'Offline mobile downloads'],
  },
  {
    id: 'premium',
    label: 'Premium',
    price: '$19.99',
    period: '/mo',
    description: '4K UHD + HDR · 4 devices · Spatial Audio',
    color: '#F5C518',
    borderColor: 'rgba(245, 197, 24, 0.6)',
    shadowColor: 'rgba(245, 197, 24, 0.3)',
    badgeBg: '#F5C518',
    iconColor: '#F5C518',
    iconBg: 'rgba(245, 197, 24, 0.15)',
    gradient: 'linear-gradient(135deg, rgba(217, 119, 6, 0.5), rgba(120, 53, 15, 0.7))',
    badge: 'BEST EXPERIENCE',
    features: ['Ultra HD 4K + HDR', 'Dolby Atmos & Spatial Audio', '4 simultaneous screens', 'Unlimited offline downloads'],
  },
] as const;

type PlanId = typeof PLANS[number]['id'];

const SettingsPage: React.FC = () => {
  const { currentUser, userProfile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [subType, setSubType] = useState<PlanId>((userProfile?.subscription as PlanId) || 'free');
  const [updating, setUpdating] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // Preference Toggles State
  const [autoplay, setAutoplay] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [releaseAlerts, setReleaseAlerts] = useState(true);

  const handleSubscriptionChange = async (plan: PlanId) => {
    if (!currentUser) return;
    setUpdating(true);
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, { subscription: plan });
      setSubType(plan);
      await refreshProfile();
      toast.success(`Subscription updated to ${plan.toUpperCase()}`);
    } catch {
      toast.error('Failed to update subscription');
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteAccount = () => {
    toast.error('Account deletion is restricted in educational demo environment.');
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/');
    toast.success('Signed out successfully');
  };

  return (
    <MainLayout>
      <div className="cv-container pt-28 pb-20 page-enter relative">
        {/* Ambient Subtle Radial Backdrop */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-radial from-cv-red/10 via-transparent to-transparent pointer-events-none -z-10 blur-3xl" />

        {/* ── Page Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4 mb-8"
        >
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg"
            style={{ background: 'rgba(229,9,20,0.15)', border: '1px solid rgba(229,9,20,0.3)' }}
          >
            <FiSliders size={24} className="text-cv-red" />
          </div>
          <div>
            <h1 className="font-inter font-black text-2xl md:text-4xl tracking-tight">Platform Settings</h1>
            <p className="text-white/40 text-sm">Manage subscription, playback, security & device preferences</p>
          </div>
        </motion.div>

        {/* ── Premium Profile Header Summary ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="glass rounded-3xl p-6 md:p-8 mb-8 border border-white/8 relative overflow-hidden shadow-2xl"
        >
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6 relative z-10">
            {/* Avatar */}
            <div className="relative">
              <div className="w-24 h-24 md:w-28 md:h-28 rounded-full overflow-hidden border-4 border-cv-dark shadow-2xl">
                <img
                  src={userProfile?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${userProfile?.name || 'User'}`}
                  alt="User Avatar"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="absolute bottom-0 right-0 w-6 h-6 bg-green-500 border-2 border-cv-dark rounded-full shadow-md" title="Active Session" />
            </div>

            {/* Profile Meta Info */}
            <div className="flex-1 text-center md:text-left">
              <div className="flex items-center gap-3 justify-center md:justify-start mb-1 flex-wrap">
                <h2 className="font-inter font-black text-2xl md:text-3xl">
                  {userProfile?.name || currentUser?.displayName || 'CineVault User'}
                </h2>
                <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-widest bg-cv-gold/15 text-cv-gold border border-cv-gold/40 flex items-center gap-1">
                  <FiZap size={11} fill="currentColor" />
                  {subType.toUpperCase()} MEMBER
                </span>
              </div>

              <p className="text-white/50 text-sm mb-3 flex items-center justify-center md:justify-start gap-2">
                <FiMail size={14} className="text-white/30" />
                {currentUser?.email}
              </p>

              <div className="flex items-center gap-4 text-xs text-white/40 justify-center md:justify-start flex-wrap">
                <span className="flex items-center gap-1.5">
                  <FiCalendar size={14} className="text-white/30" />
                  Member since {userProfile?.createdAt ? formatDate(userProfile.createdAt as string) : 'Recently'}
                </span>
                <span className="flex items-center gap-1.5 text-green-400">
                  <FiShield size={14} />
                  Firebase Verified
                </span>
              </div>
            </div>

            {/* Quick Action */}
            <button
              onClick={() => navigate('/profile')}
              className="btn-secondary !py-2.5 !px-5 text-xs font-bold rounded-xl flex items-center gap-2"
            >
              <FiUser size={15} />
              Edit Profile
            </button>
          </div>
        </motion.div>

        {/* ── 8 Main Settings Sections ── */}
        <div className="space-y-8">

          {/* 1. SECTION: Profile & Account Summary */}
          <Section
            icon={<FiUser size={18} />}
            title="1. Profile & Account Overview"
            subtitle="Your primary identity and account details"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SettingCard
                title="Account Owner"
                subtitle={userProfile?.name || currentUser?.displayName || 'User'}
                badge="Active Profile"
                badgeType="active"
              />
              <SettingCard
                title="Primary Email"
                subtitle={currentUser?.email || 'N/A'}
                badge="Verified"
                badgeType="enabled"
              />
            </div>
          </Section>

          {/* 2. SECTION: Subscription Plan */}
          <Section
            icon={<FiCreditCard size={18} />}
            title="2. Subscription Plan"
            subtitle="Choose or upgrade your streaming membership plan"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {PLANS.map((plan) => {
                const isActive = subType === plan.id;
                const isPremium = plan.id === 'premium';
                return (
                  <motion.div
                    key={plan.id}
                    whileHover={{ y: -6, scale: 1.02 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                    className={`relative flex flex-col rounded-3xl p-6 transition-all h-full ${
                      isPremium && isActive ? 'animate-pulse-slow' : ''
                    }`}
                    style={{
                      background: isActive ? plan.gradient : 'rgba(255,255,255,0.03)',
                      border: `1px solid ${isActive ? plan.borderColor : 'rgba(255,255,255,0.08)'}`,
                      boxShadow: isActive
                        ? `0 12px 36px ${plan.shadowColor}`
                        : '0 4px 20px rgba(0,0,0,0.2)',
                    }}
                  >
                    {/* Active or Special Badge */}
                    {isActive ? (
                      <div className="absolute top-4 right-4 bg-green-500 text-black text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-md">
                        Current Plan
                      </div>
                    ) : 'badge' in plan && plan.badge ? (
                      <div
                        className="absolute top-4 right-4 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-md"
                        style={{ background: plan.badgeBg, color: '#000' }}
                      >
                        {plan.badge}
                      </div>
                    ) : null}

                    <div className="w-10 h-10 rounded-2xl flex items-center justify-center mb-4" style={{ background: plan.iconBg, color: plan.iconColor }}>
                      <FiZap size={18} />
                    </div>

                    <h3 className="font-black text-xl mb-1">{plan.label}</h3>
                    <div className="flex items-baseline gap-1 mb-2">
                      <span className="text-3xl font-black" style={{ color: plan.color }}>
                        {plan.price}
                      </span>
                      <span className="text-xs text-white/40 font-medium">{plan.period}</span>
                    </div>

                    <p className="text-xs text-white/50 mb-5 leading-relaxed">{plan.description}</p>

                    <ul className="space-y-2 mb-6 mt-auto">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-center gap-2 text-xs text-white/75 font-medium">
                          <FiCheck size={14} style={{ color: plan.color }} className="flex-shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>

                    <button
                      disabled={updating || isActive}
                      onClick={() => handleSubscriptionChange(plan.id)}
                      className="w-full py-3 rounded-2xl text-xs font-extrabold transition-all duration-300 cursor-pointer flex items-center justify-center gap-2"
                      style={{
                        background: isActive
                          ? 'rgba(255,255,255,0.15)'
                          : 'linear-gradient(135deg, #E50914, #ff3b47)',
                        color: '#fff',
                        boxShadow: isActive ? 'none' : '0 4px 15px rgba(229,9,20,0.3)',
                        opacity: isActive ? 0.9 : 1,
                      }}
                    >
                      {updating ? (
                        <FiRefreshCw className="animate-spin" size={14} />
                      ) : isActive ? (
                        '✓ Active Subscription'
                      ) : (
                        `Upgrade to ${plan.label}`
                      )}
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </Section>

          {/* 3. SECTION: Playback Preferences */}
          <Section
            icon={<FiMonitor size={18} />}
            title="3. Playback Preferences"
            subtitle="Configure streaming quality, player controls and offline options"
          >
            <div className="space-y-3">
              <PreferenceToggleRow
                label="Autoplay next episode"
                description="Automatically start playing the next episode in a series"
                active={autoplay}
                onToggle={() => setAutoplay(!autoplay)}
              />
              <PreferenceRow
                label="Streaming Resolution"
                description="Maximum supported quality based on your current tier"
                badgeText={subType === 'free' ? '480p SD' : subType === 'basic' ? '720p HD' : subType === 'standard' ? '1080p Full HD' : '4K Ultra HD + HDR'}
                badgeType="premium"
              />
              <PreferenceRow
                label="Offline Downloads"
                description="Download movies and episodes for offline viewing"
                badgeText={subType === 'free' || subType === 'basic' ? 'Unavailable' : 'Available'}
                badgeType={subType === 'free' || subType === 'basic' ? 'disabled' : 'enabled'}
              />
            </div>
          </Section>

          {/* 4. SECTION: Notifications */}
          <Section
            icon={<FiBell size={18} />}
            title="4. Notifications & Alerts"
            subtitle="Manage email digests, new release alerts and recommendations"
          >
            <div className="space-y-3">
              <PreferenceToggleRow
                label="New Release Alerts"
                description="Get notified when new trending movies or TV seasons are added"
                active={releaseAlerts}
                onToggle={() => setReleaseAlerts(!releaseAlerts)}
              />
              <PreferenceToggleRow
                label="Weekly Email Digest"
                description="Receive weekly personalized movie recommendations via email"
                active={emailAlerts}
                onToggle={() => setEmailAlerts(!emailAlerts)}
              />
            </div>
          </Section>

          {/* 5. SECTION: Devices & Sessions */}
          <Section
            icon={<FiSmartphone size={18} />}
            title="5. Devices & Connected Sessions"
            subtitle="Active streaming devices authorized on your account"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DeviceCard
                deviceName="Current Web Browser"
                deviceType="Windows Desktop · Chrome"
                lastActive="Active Now"
                isCurrent
              />
              <DeviceCard
                deviceName="Mobile App"
                deviceType="Android / iOS App"
                lastActive="Connected 2h ago"
              />
            </div>
          </Section>

          {/* 6. SECTION: Privacy & Security */}
          <Section
            icon={<FiLock size={18} />}
            title="6. Privacy & Security"
            subtitle="Data protection policies, password updates and security status"
          >
            <div className="space-y-3">
              <PreferenceRow
                label="Firebase Security Protocol"
                description="Your auth credentials and data are encrypted via Firebase HTTPS SSL"
                badgeText="Active"
                badgeType="enabled"
              />
              <PreferenceRow
                label="Third-Party Data Sharing"
                description="CineVault strictly avoids selling or sharing personal user data"
                badgeText="Disabled"
                badgeType="disabled"
              />
            </div>
          </Section>

          {/* 7. SECTION: Account Management */}
          <Section
            icon={<FiUser size={18} />}
            title="7. Account Management"
            subtitle="Sign out from current session or delete account data"
          >
            <div className="space-y-4">
              {/* Sign Out */}
              <div className="flex justify-between items-center p-4 md:p-5 rounded-2xl glass border border-white/6 hover:border-white/12 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/8 flex items-center justify-center text-white/70">
                    <FiLogOut size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Sign Out</p>
                    <p className="text-xs text-white/40">Log out from your account on this device</p>
                  </div>
                </div>
                <button
                  onClick={handleSignOut}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold transition-all bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  Sign Out
                </button>
              </div>

              {/* Delete Account */}
              <div className="flex justify-between items-center p-4 md:p-5 rounded-2xl bg-red-500/5 border border-red-500/15">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-red-500/15 flex items-center justify-center text-red-400">
                    <FiTrash2 size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-red-400">Delete Account</p>
                    <p className="text-xs text-white/40">Permanently erase profile and watch records</p>
                  </div>
                </div>
                <button
                  onClick={() => setDeleteConfirmOpen(true)}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold transition-all bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          </Section>

          {/* 8. SECTION: App Information */}
          <Section
            icon={<FiInfo size={18} />}
            title="8. App Information"
            subtitle="System specifications and build diagnostics"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <AppInfoCard label="App Version" value="v1.0.0" sub="Production Release" />
              <AppInfoCard label="Design Token Version" value="CineVault v2.0" sub="Netflix + Apple TV Glass" />
              <AppInfoCard label="Database Status" value="Online" sub="Firebase Firestore" valueColor="#22c55e" />
            </div>
          </Section>

        </div>
      </div>

      <ConfirmModal
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={handleDeleteAccount}
        title="Delete Account"
        message="Are you sure you want to permanently delete your account? This action is irreversible and will erase all your saved content."
        confirmText="Delete Account"
        isDestructive
      />
    </MainLayout>
  );
};

/* ─── Reusable Section Component ─────────────────── */
const Section: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ icon, title, subtitle, children }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-50px' }}
    transition={{ duration: 0.4 }}
    className="glass rounded-3xl p-6 md:p-8 border border-white/8 shadow-xl"
  >
    <div className="flex items-center gap-3.5 mb-6 pb-4 border-b border-white/6">
      <div className="w-10 h-10 rounded-2xl bg-cv-red/15 border border-cv-red/30 flex items-center justify-center text-cv-red shadow-md">
        {icon}
      </div>
      <div>
        <h2 className="font-inter font-black text-lg md:text-xl tracking-tight">{title}</h2>
        <p className="text-xs text-white/40">{subtitle}</p>
      </div>
    </div>
    {children}
  </motion.div>
);

/* ─── Reusable Preference Row Component ─────────── */
const PreferenceRow: React.FC<{
  label: string;
  description: string;
  badgeText: string;
  badgeType?: 'enabled' | 'disabled' | 'active' | 'available' | 'premium';
}> = ({ label, description, badgeText, badgeType = 'enabled' }) => {
  const BADGE_STYLES = {
    enabled: 'bg-green-500/15 text-green-400 border-green-500/30',
    active: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    available: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
    disabled: 'bg-gray-500/15 text-gray-400 border-gray-500/30',
    premium: 'bg-cv-gold/15 text-cv-gold border-cv-gold/40',
  };

  return (
    <div className="flex items-center justify-between p-4 rounded-2xl bg-white/3 border border-white/6 flex-wrap gap-3">
      <div>
        <p className="text-sm font-bold">{label}</p>
        <p className="text-xs text-white/40 mt-0.5">{description}</p>
      </div>
      <span className={`text-xs font-extrabold px-3 py-1 rounded-full border ${BADGE_STYLES[badgeType]}`}>
        {badgeText}
      </span>
    </div>
  );
};

/* ─── Interactive Toggle Row Component ──────────── */
const PreferenceToggleRow: React.FC<{
  label: string;
  description: string;
  active: boolean;
  onToggle: () => void;
}> = ({ label, description, active, onToggle }) => (
  <div className="flex items-center justify-between p-4 rounded-2xl bg-white/3 border border-white/6 flex-wrap gap-3">
    <div>
      <p className="text-sm font-bold">{label}</p>
      <p className="text-xs text-white/40 mt-0.5">{description}</p>
    </div>
    <button
      onClick={onToggle}
      className={`w-12 h-6 rounded-full transition-colors p-1 cursor-pointer flex items-center ${
        active ? 'bg-cv-red justify-end' : 'bg-white/20 justify-start'
      }`}
    >
      <motion.div
        layout
        className="w-4 h-4 rounded-full bg-white shadow-md"
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      />
    </button>
  </div>
);

/* ─── Setting Card Component ─────────────────────── */
const SettingCard: React.FC<{
  title: string;
  subtitle: string;
  badge: string;
  badgeType?: 'enabled' | 'active' | 'premium';
}> = ({ title, subtitle, badge, badgeType = 'enabled' }) => (
  <div className="p-4 md:p-5 rounded-2xl bg-white/3 border border-white/6 flex items-center justify-between">
    <div>
      <p className="text-xs text-white/40 font-bold uppercase tracking-wider mb-1">{title}</p>
      <p className="text-sm font-extrabold truncate">{subtitle}</p>
    </div>
    <span className={`text-xs font-extrabold px-3 py-1 rounded-full border ${
      badgeType === 'active' ? 'bg-blue-500/15 text-blue-400 border-blue-500/30' : 'bg-green-500/15 text-green-400 border-green-500/30'
    }`}>
      {badge}
    </span>
  </div>
);

/* ─── Device Card Component ─────────────────────── */
const DeviceCard: React.FC<{
  deviceName: string;
  deviceType: string;
  lastActive: string;
  isCurrent?: boolean;
}> = ({ deviceName, deviceType, lastActive, isCurrent }) => (
  <div className="p-4 rounded-2xl bg-white/3 border border-white/6 flex items-center justify-between">
    <div>
      <p className="text-sm font-bold">{deviceName}</p>
      <p className="text-xs text-white/40 mt-0.5">{deviceType}</p>
      <p className="text-[11px] text-white/30 mt-1">{lastActive}</p>
    </div>
    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
      isCurrent ? 'bg-green-500/15 text-green-400 border border-green-500/30' : 'bg-white/10 text-white/50'
    }`}>
      {isCurrent ? 'Current Device' : 'Authorized'}
    </span>
  </div>
);

/* ─── App Info Card Component ───────────────────── */
const AppInfoCard: React.FC<{
  label: string;
  value: string;
  sub: string;
  valueColor?: string;
}> = ({ label, value, sub, valueColor = 'white' }) => (
  <div className="p-4 rounded-2xl bg-white/3 border border-white/6 text-center">
    <p className="text-xs text-white/40 mb-1 font-bold uppercase tracking-wider">{label}</p>
    <p className="font-black text-lg" style={{ color: valueColor }}>{value}</p>
    <p className="text-xs text-white/30 mt-0.5">{sub}</p>
  </div>
);

export default SettingsPage;

