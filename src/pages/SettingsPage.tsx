import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import MainLayout from '../layouts/MainLayout';
import { useAuth } from '../contexts/AuthContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { logout } from '../firebase/auth';
import { useNavigate } from 'react-router-dom';
import {
  FiSliders, FiCreditCard, FiTrash2, FiUser, FiInfo,
  FiLogOut, FiMonitor, FiBell, FiSmartphone, FiLock,
  FiPlayCircle, FiShield, FiCheckCircle
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import ConfirmModal from '../components/common/ConfirmModal';
import BackToTop from '../components/common/BackToTop';

// Custom Settings Components
import SettingsNav, { SettingsTab } from '../components/settings/SettingsNav';
import ProfileHeaderCard from '../components/settings/ProfileHeaderCard';
import SubscriptionSection from '../components/settings/SubscriptionSection';
import SectionHeader from '../components/settings/SectionHeader';
import { SettingRow, SettingToggleRow } from '../components/settings/SettingRow';
import DeviceCard from '../components/settings/DeviceCard';
import { SubscriptionPlan } from '../styles/designTokens';

const SETTINGS_TABS: SettingsTab[] = [
  { id: 'all', label: 'All Settings', icon: <FiSliders size={15} /> },
  { id: 'subscription', label: 'Subscription Plan', icon: <FiCreditCard size={15} /> },
  { id: 'playback', label: 'Playback', icon: <FiPlayCircle size={15} /> },
  { id: 'notifications', label: 'Notifications', icon: <FiBell size={15} /> },
  { id: 'devices', label: 'Devices', icon: <FiSmartphone size={15} /> },
  { id: 'security', label: 'Security', icon: <FiLock size={15} /> },
  { id: 'account', label: 'Account & App', icon: <FiUser size={15} /> },
];

const SettingsPage: React.FC = () => {
  const { currentUser, userProfile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [subType, setSubType] = useState<SubscriptionPlan['id']>(
    (userProfile?.subscription as SubscriptionPlan['id']) || 'free'
  );
  const [updating, setUpdating] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all');

  // Preference Toggles State
  const [autoplay, setAutoplay] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [releaseAlerts, setReleaseAlerts] = useState(true);

  // Section Refs for Auto Scroll Navigation
  const subscriptionRef = useRef<HTMLDivElement>(null);
  const playbackRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const devicesRef = useRef<HTMLDivElement>(null);
  const securityRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  const handleSelectTab = (tabId: string) => {
    setActiveTab(tabId);
    if (tabId === 'all') return;

    const refMap: Record<string, React.RefObject<HTMLDivElement | null>> = {
      subscription: subscriptionRef,
      playback: playbackRef,
      notifications: notificationsRef,
      devices: devicesRef,
      security: securityRef,
      account: accountRef,
    };

    const targetRef = refMap[tabId];
    if (targetRef && targetRef.current) {
      const yOffset = -140; // Space for sticky nav & fixed header
      const y = targetRef.current.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const handleSubscriptionChange = async (plan: SubscriptionPlan['id']) => {
    if (!currentUser) return;
    setUpdating(true);
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, { subscription: plan });
      setSubType(plan);
      await refreshProfile();
      toast.success(`Subscription upgraded to ${plan.toUpperCase()}`);
    } catch {
      toast.error('Failed to update subscription');
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteAccount = () => {
    toast.error('Account deletion is restricted in educational demo environment.');
    setDeleteConfirmOpen(false);
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/');
    toast.success('Signed out successfully');
  };

  const isTabVisible = (tabId: string) => activeTab === 'all' || activeTab === tabId;

  return (
    <MainLayout>
      <div className="cv-container pt-8 pb-24 page-enter relative min-h-screen">
        {/* Ambient Subtle Radial Backdrop */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-radial from-cv-red/10 via-transparent to-transparent pointer-events-none -z-10 blur-3xl" />

        {/* Page Header */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4 mb-8"
        >
          <div className="w-12 h-12 rounded-2xl bg-cv-red/15 border border-cv-red/30 flex items-center justify-center text-cv-red shadow-lg flex-shrink-0">
            <FiSliders size={24} />
          </div>
          <div>
            <h1 className="font-inter font-black text-2xl md:text-4xl tracking-tight text-white">
               Settings
            </h1>
            <p className="text-white/60 text-xs sm:text-sm font-medium mt-0.5">
              Manage membership, playback preferences, security protocols & active devices
            </p>
          </div>
        </motion.div>

        {/* Profile Hero Header Card */}
        <ProfileHeaderCard
          userName={userProfile?.name || currentUser?.displayName || 'CineVault User'}
          email={currentUser?.email || 'monupoddar@gmail.com'}
          avatarUrl={userProfile?.avatar}
          createdAt={userProfile?.createdAt as string}
          subscriptionTier={subType}
          onEditProfile={() => navigate('/profile')}
        />

        {/* Category Sticky Navigation Bar */}
        <SettingsNav
          tabs={SETTINGS_TABS}
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
        />

        {/* Main Settings Sections */}
        <div className="space-y-8">
          {/* SECTION: Subscription Plan */}
          {isTabVisible('subscription') && (
            <div ref={subscriptionRef}>
              <SubscriptionSection
                currentPlanId={subType}
                isUpdating={updating}
                onSelectPlan={handleSubscriptionChange}
              />
            </div>
          )}

          {/* SECTION: Playback Preferences */}
          {isTabVisible('playback') && (
            <div ref={playbackRef}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.4 }}
                className="glass rounded-3xl p-6 md:p-8 border border-white/[0.08] shadow-xl"
              >
                <SectionHeader
                  icon={<FiMonitor size={20} />}
                  title="Playback Preferences"
                  subtitle="Configure streaming resolution, player controls and offline mobile viewing"
                />

                <div className="space-y-3">
                  <SettingToggleRow
                    id="toggle-autoplay"
                    label="Autoplay next episode"
                    description="Automatically start playing the next episode in a series seamlessly"
                    active={autoplay}
                    onToggle={() => setAutoplay(!autoplay)}
                    icon={<FiPlayCircle size={18} />}
                  />

                  <SettingRow
                    label="Streaming Resolution Limit"
                    description="Maximum supported streaming quality based on your active membership tier"
                    badgeText={
                      subType === 'free'
                        ? '480p SD'
                        : subType === 'basic'
                        ? '720p HD'
                        : subType === 'standard'
                        ? '1080p Full HD'
                        : '4K Ultra HD + HDR'
                    }
                    badgeVariant="premium"
                    icon={<FiMonitor size={18} />}
                  />

                  <SettingRow
                    label="Offline Downloads"
                    description="Download movies and series to mobile device storage for offline access"
                    badgeText={
                      subType === 'free' || subType === 'basic'
                        ? 'Unavailable'
                        : 'Available'
                    }
                    badgeVariant={
                      subType === 'free' || subType === 'basic'
                        ? 'neutral'
                        : 'success'
                    }
                    icon={<FiCheckCircle size={18} />}
                  />
                </div>
              </motion.div>
            </div>
          )}

          {/* SECTION: Notifications & Alerts */}
          {isTabVisible('notifications') && (
            <div ref={notificationsRef}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.4 }}
                className="glass rounded-3xl p-6 md:p-8 border border-white/[0.08] shadow-xl"
              >
                <SectionHeader
                  icon={<FiBell size={20} />}
                  title="Notifications & Alerts"
                  subtitle="Manage email digests, new release notifications and personalized recommendations"
                />

                <div className="space-y-3">
                  <SettingToggleRow
                    id="toggle-release-alerts"
                    label="New Release Alerts"
                    description="Get notified instantly when new blockbusters or fresh seasons land"
                    active={releaseAlerts}
                    onToggle={() => setReleaseAlerts(!releaseAlerts)}
                    icon={<FiBell size={18} />}
                  />

                  <SettingToggleRow
                    id="toggle-email-alerts"
                    label="Weekly Email Digest"
                    description="Receive weekly curated movie recommendations directly to your inbox"
                    active={emailAlerts}
                    onToggle={() => setEmailAlerts(!emailAlerts)}
                    icon={<FiBell size={18} />}
                  />
                </div>
              </motion.div>
            </div>
          )}

          {/* SECTION: Connected Devices */}
          {isTabVisible('devices') && (
            <div ref={devicesRef}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.4 }}
                className="glass rounded-3xl p-6 md:p-8 border border-white/[0.08] shadow-xl"
              >
                <SectionHeader
                  icon={<FiSmartphone size={20} />}
                  title="Devices & Connected Sessions"
                  subtitle="Active streaming devices currently authorized on your CineVault account"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <DeviceCard
                    deviceName="Current Web Browser"
                    deviceType="Windows Desktop · Chrome"
                    lastActive="Active Now"
                    isCurrent
                    platform="desktop"
                  />
                  <DeviceCard
                    deviceName="Mobile App"
                    deviceType="Android / iOS Application"
                    lastActive="Connected 2h ago"
                    platform="mobile"
                  />
                </div>
              </motion.div>
            </div>
          )}

          {/* SECTION: Privacy & Security */}
          {isTabVisible('security') && (
            <div ref={securityRef}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.4 }}
                className="glass rounded-3xl p-6 md:p-8 border border-white/[0.08] shadow-xl"
              >
                <SectionHeader
                  icon={<FiLock size={20} />}
                  title="Privacy & Security Protocols"
                  subtitle="Data protection standards, SSL encryption, and privacy compliance"
                />

                <div className="space-y-3">
                  <SettingRow
                    label="Firebase SSL Encryption Protocol"
                    description="User authentication tokens and session payloads are encrypted via HTTPS TLS 1.3"
                    badgeText="Active"
                    badgeVariant="success"
                    icon={<FiShield size={18} />}
                  />

                  <SettingRow
                    label="Third-Party Commercial Data Sharing"
                    description="CineVault strictly guarantees zero selling or monetization of user activity data"
                    badgeText="Disabled"
                    badgeVariant="danger"
                    icon={<FiLock size={18} />}
                  />
                </div>
              </motion.div>
            </div>
          )}

          {/* SECTION: Account Management & App Diagnostics */}
          {isTabVisible('account') && (
            <div ref={accountRef} className="space-y-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.4 }}
                className="glass rounded-3xl p-6 md:p-8 border border-white/[0.08] shadow-xl"
              >
                <SectionHeader
                  icon={<FiUser size={20} />}
                  title="Account Management"
                  subtitle="Sign out from your active session or permanently erase user profile data"
                />

                <div className="space-y-4">
                  {/* Sign Out Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 rounded-2xl bg-white/[0.03] border border-white/[0.06] hover:border-white/[0.12] transition-colors gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-2xl bg-white/[0.06] flex items-center justify-center text-white/70 flex-shrink-0">
                        <FiLogOut size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">Sign Out</p>
                        <p className="text-xs text-white/60 mt-0.5">
                          Terminate active user session on this web browser
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleSignOut}
                      className="px-5 py-2.5 rounded-xl text-xs font-bold transition-all bg-white/10 hover:bg-white/20 text-white cursor-pointer self-start sm:self-center"
                    >
                      Sign Out
                    </button>
                  </div>

                  {/* Delete Account Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 rounded-2xl bg-red-500/5 border border-red-500/15 hover:border-red-500/30 transition-colors gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-2xl bg-red-500/15 flex items-center justify-center text-red-400 flex-shrink-0">
                        <FiTrash2 size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-red-400">Delete Account</p>
                        <p className="text-xs text-white/60 mt-0.5">
                          Permanently remove user profile, favorites and watch records
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setDeleteConfirmOpen(true)}
                      className="px-5 py-2.5 rounded-xl text-xs font-bold transition-all bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 cursor-pointer self-start sm:self-center"
                    >
                      Delete Account
                    </button>
                  </div>
                </div>
              </motion.div>

              {/* App Information & Diagnostics */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.4 }}
                className="glass rounded-3xl p-6 md:p-8 border border-white/[0.08] shadow-xl"
              >
                <SectionHeader
                  icon={<FiInfo size={20} />}
                  title="App Information & System Status"
                  subtitle="Platform release versioning and system infrastructure specs"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.06] text-center">
                    <p className="text-[11px] text-white/50 mb-1 font-bold uppercase tracking-wider">
                      App Version
                    </p>
                    <p className="font-black text-lg text-white">v2.4.0</p>
                    <p className="text-xs text-white/40 mt-0.5 font-medium">Production Release</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.06] text-center">
                    <p className="text-[11px] text-white/50 mb-1 font-bold uppercase tracking-wider">
                      Design System
                    </p>
                    <p className="font-black text-lg text-white">CineVault v3.0</p>
                    <p className="text-xs text-white/40 mt-0.5 font-medium">Netflix + Apple Dark Glass</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.06] text-center">
                    <p className="text-[11px] text-white/50 mb-1 font-bold uppercase tracking-wider">
                      Database Status
                    </p>
                    <p className="font-black text-lg text-green-400">Operational</p>
                    <p className="text-xs text-white/40 mt-0.5 font-medium">Firebase Firestore TLS</p>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </div>

        {/* Back To Top Button */}
        <BackToTop />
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

export default SettingsPage;
