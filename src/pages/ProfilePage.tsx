import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiUser, FiMail, FiCalendar, FiEdit2, FiCamera,
  FiCheck, FiX, FiStar, FiShield, FiTrendingUp,
  FiBookmark, FiClock, FiZap, FiCreditCard
} from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import { useAuth } from '../contexts/AuthContext';
import { useFavorites } from '../contexts/FavoritesContext';
import { db } from '../firebase/config';
import { doc, updateDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { subscribeWatchHistory } from '../firebase/firestore';
import { AVATAR_OPTIONS, formatDate } from '../utils';
import toast from 'react-hot-toast';

const PLAN_COLORS: Record<string, { bg: string; border: string; text: string; label: string }> = {
  free: { bg: 'rgba(107, 114, 128, 0.15)', border: 'rgba(107, 114, 128, 0.4)', text: '#9ca3af', label: 'Free Plan' },
  basic: { bg: 'rgba(59, 130, 246, 0.15)', border: 'rgba(59, 130, 246, 0.4)', text: '#60a5fa', label: 'Basic Plan' },
  standard: { bg: 'rgba(139, 92, 246, 0.15)', border: 'rgba(139, 92, 246, 0.4)', text: '#a78bfa', label: 'Standard Plan' },
  premium: { bg: 'rgba(245, 197, 24, 0.15)', border: 'rgba(245, 197, 24, 0.5)', text: '#F5C518', label: 'Premium 4K Plan' },
};

const ProfilePage: React.FC = () => {
  const { currentUser, userProfile, refreshProfile } = useAuth();
  const { favorites } = useFavorites();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(userProfile?.name || '');
  const [selectedAvatar, setSelectedAvatar] = useState(userProfile?.avatar || '');
  const [updating, setUpdating] = useState(false);
  const [historyCount, setHistoryCount] = useState(0);

  useEffect(() => {
    if (userProfile) {
      setName(userProfile.name || '');
      setSelectedAvatar(userProfile.avatar || '');
    }
  }, [userProfile]);

  useEffect(() => {
    if (!currentUser) return;
    const unsub = subscribeWatchHistory(currentUser.uid, (items) => {
      setHistoryCount(items.length);
    });
    return unsub;
  }, [currentUser]);

  if (!currentUser) return null;

  const planKey = userProfile?.subscription || 'free';
  const planInfo = PLAN_COLORS[planKey] || PLAN_COLORS.free;

  const handleUpdate = async () => {
    if (!name.trim()) {
      toast.error('Name cannot be empty');
      return;
    }
    setUpdating(true);
    try {
      await updateProfile(currentUser, { displayName: name, photoURL: selectedAvatar });
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, { name, avatar: selectedAvatar });
      await refreshProfile();
      setEditing(false);
      toast.success('Profile updated successfully');
    } catch (err) {
      console.error(err);
      toast.error('Failed to update profile');
    } finally {
      setUpdating(false);
    }
  };

  const cancelEdit = () => {
    setEditing(false);
    setName(userProfile?.name || '');
    setSelectedAvatar(userProfile?.avatar || '');
  };

  return (
    <MainLayout>
      <div className="cv-container pt-28 pb-20 page-enter">
        {/* ── Page Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8 flex-wrap gap-4"
        >
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg"
              style={{ background: 'rgba(229,9,20,0.15)', border: '1px solid rgba(229,9,20,0.3)' }}
            >
              <FiUser size={24} className="text-cv-red" />
            </div>
            <div>
              <h1 className="font-inter font-black text-2xl md:text-3xl tracking-tight">Account Profile</h1>
              <p className="text-white/40 text-sm">Manage your personal info and subscription settings</p>
            </div>
          </div>
          <button
            onClick={() => navigate('/settings')}
            className="flex items-center gap-2 glass px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-white/10 transition-all border border-white/10"
          >
            <FiCreditCard size={15} className="text-cv-gold" />
            Manage Settings
          </button>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ── Left Column: Profile Card & Avatars ── */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header Glass Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="glass rounded-3xl p-6 md:p-8 relative overflow-hidden"
              style={{ border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 12px 40px rgba(0,0,0,0.4)' }}
            >
              {/* Background gradient orb */}
              <div
                className="absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-20 blur-3xl pointer-events-none"
                style={{ background: planInfo.text }}
              />

              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10">
                {/* Avatar with Glow Ring */}
                <div className="relative flex-shrink-0">
                  <div
                    className="absolute -inset-1.5 rounded-full opacity-80 blur-md transition-all"
                    style={{ background: `conic-gradient(from 0deg, ${planInfo.text}, #E50914, ${planInfo.text})` }}
                  />
                  <div className="relative">
                    <img
                      src={selectedAvatar || `https://api.dicebear.com/7.x/initials/svg?seed=${userProfile?.name || 'User'}`}
                      alt="Avatar"
                      className="w-28 h-28 md:w-32 md:h-32 rounded-full object-cover border-4 border-cv-dark shadow-2xl"
                    />
                    {editing && (
                      <div
                        onClick={() => setEditing(true)}
                        className="absolute inset-0 bg-black/60 rounded-full flex flex-col items-center justify-center cursor-pointer text-white text-xs font-semibold backdrop-blur-xs"
                      >
                        <FiCamera size={22} className="mb-1 text-cv-red" />
                        <span>Change</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Profile Details or Edit Form */}
                <div className="flex-1 text-center sm:text-left w-full">
                  <AnimatePresence mode="wait">
                    {editing ? (
                      <motion.div
                        key="edit-mode"
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="space-y-4"
                      >
                        <div>
                          <label className="block text-xs font-bold text-white/50 mb-1.5 uppercase tracking-wider">
                            Display Name
                          </label>
                          <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Enter your name"
                            className="input-dark text-base font-semibold py-2.5 px-4 rounded-xl"
                          />
                        </div>

                        {/* Avatar Grid */}
                        <div>
                          <label className="block text-xs font-bold text-white/50 mb-2 uppercase tracking-wider">
                            Select Avatar
                          </label>
                          <div className="flex flex-wrap gap-2.5 justify-center sm:justify-start">
                            {AVATAR_OPTIONS.map((url) => (
                              <button
                                key={url}
                                type="button"
                                onClick={() => setSelectedAvatar(url)}
                                className="relative w-12 h-12 rounded-full overflow-hidden transition-all cursor-pointer"
                                style={{
                                  outline: selectedAvatar === url ? '3px solid #E50914' : '2px solid transparent',
                                  outlineOffset: '2px',
                                  transform: selectedAvatar === url ? 'scale(1.1)' : 'scale(1)',
                                  opacity: selectedAvatar === url ? 1 : 0.6,
                                }}
                              >
                                <img src={url} alt="Avatar option" className="w-full h-full object-cover" />
                                {selectedAvatar === url && (
                                  <div className="absolute inset-0 bg-cv-red/40 flex items-center justify-center">
                                    <FiCheck size={14} className="text-white font-bold" />
                                  </div>
                                )}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-3 pt-2 justify-center sm:justify-start">
                          <button
                            disabled={updating}
                            onClick={handleUpdate}
                            className="btn-primary !py-2.5 !px-6 text-xs font-bold rounded-xl flex items-center gap-2"
                          >
                            <FiCheck size={15} />
                            {updating ? 'Saving…' : 'Save Profile'}
                          </button>
                          <button
                            onClick={cancelEdit}
                            className="btn-secondary !py-2.5 !px-6 text-xs font-bold rounded-xl flex items-center gap-2"
                          >
                            <FiX size={15} />
                            Cancel
                          </button>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="view-mode"
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                      >
                        <div className="flex items-center gap-3 justify-center sm:justify-start mb-1 flex-wrap">
                          <h2 className="font-inter font-black text-2xl md:text-3xl tracking-tight">
                            {userProfile?.name || currentUser.displayName || 'CineVault Member'}
                          </h2>
                          <button
                            onClick={() => setEditing(true)}
                            className="p-2 rounded-xl glass hover:bg-white/15 transition-all text-white/70 hover:text-white"
                            title="Edit Profile"
                          >
                            <FiEdit2 size={15} />
                          </button>
                        </div>

                        <p className="text-white/50 text-sm mb-4 flex items-center gap-2 justify-center sm:justify-start">
                          <FiMail size={14} className="text-white/30" />
                          {currentUser.email}
                        </p>

                        <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-start">
                          <span
                            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider shadow-sm"
                            style={{
                              background: planInfo.bg,
                              border: `1px solid ${planInfo.border}`,
                              color: planInfo.text,
                            }}
                          >
                            <FiZap size={12} fill="currentColor" />
                            {planInfo.label}
                          </span>
                          <span className="text-xs text-white/40 flex items-center gap-1">
                            <FiCalendar size={13} />
                            Joined {userProfile?.createdAt ? formatDate(userProfile.createdAt as string) : 'Recently'}
                          </span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>

            {/* Account Info Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="glass rounded-2xl p-5 border border-white/8 flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-cv-red/15 border border-cv-red/30 flex items-center justify-center text-cv-red">
                  <FiMail size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-white/40 uppercase tracking-wider mb-0.5 font-bold">Email Address</p>
                  <p className="text-sm font-bold truncate">{currentUser.email || 'N/A'}</p>
                </div>
              </div>

              <div className="glass rounded-2xl p-5 border border-white/8 flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
                  <FiCalendar size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-white/40 uppercase tracking-wider mb-0.5 font-bold">Member Since</p>
                  <p className="text-sm font-bold truncate">
                    {userProfile?.createdAt ? formatDate(userProfile.createdAt as string) : 'Recent'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ── Right Column: Live Stats & Security ── */}
          <div className="space-y-6">
            {/* Live Activity Overview */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="glass rounded-3xl p-6 border border-white/8"
            >
              <h3 className="font-bold text-sm text-white/70 uppercase tracking-wider mb-5 flex items-center gap-2">
                <FiTrendingUp size={16} className="text-cv-red" />
                Activity Statistics
              </h3>

              <div className="grid grid-cols-2 gap-4">
                {/* Watchlist */}
                <div
                  onClick={() => navigate('/my-list')}
                  className="p-4 rounded-2xl bg-white/3 border border-white/6 hover:border-cv-red/40 hover:bg-white/6 transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <FiBookmark size={18} className="text-cv-red group-hover:scale-110 transition-transform" />
                    <span className="text-xs text-white/40 group-hover:text-white transition-colors">View →</span>
                  </div>
                  <p className="text-2xl font-black text-white mb-0.5">{favorites.length}</p>
                  <p className="text-xs text-white/50">My List Items</p>
                </div>

                {/* Watch History */}
                <div
                  onClick={() => navigate('/history')}
                  className="p-4 rounded-2xl bg-white/3 border border-white/6 hover:border-blue-500/40 hover:bg-white/6 transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <FiClock size={18} className="text-blue-400 group-hover:scale-110 transition-transform" />
                    <span className="text-xs text-white/40 group-hover:text-white transition-colors">View →</span>
                  </div>
                  <p className="text-2xl font-black text-white mb-0.5">{historyCount}</p>
                  <p className="text-xs text-white/50">Titles Watched</p>
                </div>
              </div>
            </motion.div>

            {/* Current Subscription Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 }}
              className="glass rounded-3xl p-6 border border-white/8 relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <FiStar size={18} style={{ color: planInfo.text }} fill="currentColor" />
                  <h3 className="font-bold text-base">Subscription Tier</h3>
                </div>
                <span
                  className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full tracking-widest"
                  style={{ background: planInfo.bg, color: planInfo.text, border: `1px solid ${planInfo.border}` }}
                >
                  {planKey}
                </span>
              </div>
              <p className="text-xs text-white/60 mb-5 leading-relaxed">
                Enjoy unlimited access to movies and TV shows based on your plan specifications.
              </p>
              <button
                onClick={() => navigate('/settings')}
                className="w-full py-2.5 rounded-xl text-xs font-bold transition-all btn-secondary justify-center"
              >
                Change Plan
              </button>
            </motion.div>

            {/* Security Badge */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.3 }}
              className="flex items-center gap-3.5 px-5 py-4 rounded-2xl bg-green-500/8 border border-green-500/20"
            >
              <FiShield size={20} className="text-green-400 flex-shrink-0" />
              <div>
                <p className="text-xs font-bold text-green-400">Account Protection Active</p>
                <p className="text-[11px] text-white/40 mt-0.5">Encrypted authentication powered by Firebase Security</p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default ProfilePage;

