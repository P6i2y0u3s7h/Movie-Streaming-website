import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiMail, FiCalendar, FiEdit2, FiCamera,
  FiCheck, FiX, FiStar, FiShield, FiTrendingUp,
} from 'react-icons/fi';
import MainLayout from '../layouts/MainLayout';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase/config';
import { doc, updateDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { AVATAR_OPTIONS, formatDate } from '../utils';
import toast from 'react-hot-toast';

const PLAN_COLORS: Record<string, string> = {
  free: '#6b7280',
  basic: '#3b82f6',
  standard: '#8b5cf6',
  premium: 'var(--color-cv-gold)',
};

const ProfilePage: React.FC = () => {
  const { currentUser, userProfile, refreshProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(userProfile?.name || '');
  const [selectedAvatar, setSelectedAvatar] = useState(userProfile?.avatar || '');
  const [updating, setUpdating] = useState(false);

  if (!currentUser) return null;

  const plan = userProfile?.subscription || 'free';
  const planColor = PLAN_COLORS[plan] || '#E50914';

  const handleUpdate = async () => {
    if (!name.trim()) { toast.error('Name cannot be empty'); return; }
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
      <div className="pt-24 pb-16 page-enter">

        {/* ── Hero Banner ── */}
        <div className="relative h-52 md:h-64 overflow-hidden">
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(135deg, #0A0A0F 0%, ${planColor}22 50%, #E5091422 100%)`,
            }}
          />
          {/* Animated orbs */}
          <div
            className="absolute -top-16 -right-16 w-64 h-64 rounded-full opacity-20 blur-3xl"
            style={{ background: planColor }}
          />
          <div
            className="absolute -bottom-8 left-1/4 w-48 h-48 rounded-full opacity-15 blur-3xl"
            style={{ background: '#E50914' }}
          />
          <div className="absolute inset-0" style={{
            background: 'linear-gradient(to bottom, transparent 40%, #0A0A0F 100%)',
          }} />
        </div>

        <div className="max-w-3xl mx-auto px-4 -mt-28 md:-mt-32 relative z-10">

          {/* ── Avatar + Name Card ── */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="glass rounded-3xl p-6 md:p-8 mb-5"
            style={{ border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 8px 40px rgba(0,0,0,0.5)' }}
          >
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
              {/* Avatar ring */}
              <div className="relative flex-shrink-0">
                <div
                  className="absolute -inset-1.5 rounded-full opacity-70 blur-sm"
                  style={{ background: `conic-gradient(from 0deg, ${planColor}, #E50914, ${planColor})` }}
                />
                <div className="relative">
                  <img
                    src={selectedAvatar || 'https://api.dicebear.com/7.x/initials/svg?seed=User'}
                    alt="Avatar"
                    className="w-24 h-24 md:w-28 md:h-28 rounded-full object-cover border-4 border-cv-dark"
                  />
                  {editing && (
                    <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center cursor-pointer text-white">
                      <FiCamera size={22} />
                    </div>
                  )}
                </div>
              </div>

              {/* Name / info */}
              <div className="flex-1 text-center sm:text-left w-full">
                <AnimatePresence mode="wait">
                  {editing ? (
                    <motion.div
                      key="edit"
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="space-y-4"
                    >
                      {/* Avatar picker */}
                      <div>
                        <p className="text-xs text-white/40 mb-2 uppercase tracking-widest">Choose Avatar</p>
                        <div className="flex flex-wrap gap-2">
                          {AVATAR_OPTIONS.map((url) => (
                            <button
                              key={url}
                              onClick={() => setSelectedAvatar(url)}
                              className="relative w-11 h-11 rounded-full overflow-hidden transition-all"
                              style={{
                                outline: selectedAvatar === url ? `2px solid #E50914` : '2px solid transparent',
                                outlineOffset: '2px',
                                transform: selectedAvatar === url ? 'scale(1.12)' : 'scale(1)',
                                opacity: selectedAvatar === url ? 1 : 0.55,
                              }}
                            >
                              <img src={url} alt="Avatar option" className="w-full h-full object-cover" />
                              {selectedAvatar === url && (
                                <div className="absolute inset-0 bg-cv-red/30 flex items-center justify-center">
                                  <FiCheck size={12} className="text-white" />
                                </div>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>

                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Display Name"
                        className="input-dark text-lg font-semibold"
                      />

                      <div className="flex gap-3">
                        <button
                          disabled={updating}
                          onClick={handleUpdate}
                          className="btn-primary !py-2 !px-5 text-sm !rounded-xl flex items-center gap-2"
                        >
                          <FiCheck size={14} />
                          {updating ? 'Saving…' : 'Save Changes'}
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="btn-secondary !py-2 !px-5 text-sm !rounded-xl flex items-center gap-2"
                        >
                          <FiX size={14} />
                          Cancel
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="view"
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                    >
                      <div className="flex items-center gap-2 justify-center sm:justify-start mb-1">
                        <h1 className="font-inter font-black text-2xl md:text-3xl">
                          {userProfile?.name || currentUser.displayName || 'User'}
                        </h1>
                        <button
                          onClick={() => setEditing(true)}
                          className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-all"
                          aria-label="Edit Profile"
                        >
                          <FiEdit2 size={14} />
                        </button>
                      </div>

                      <p className="text-white/50 text-sm mb-3">{currentUser.email}</p>

                      <span
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
                        style={{
                          background: `${planColor}22`,
                          border: `1px solid ${planColor}55`,
                          color: planColor,
                        }}
                      >
                        <FiStar size={10} />
                        {plan} Plan
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>

          {/* ── Info Cards ── */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5"
          >
            {/* Email */}
            <InfoCard
              icon={<FiMail />}
              label="Email Address"
              value={currentUser.email || '—'}
              accent="#E50914"
            />
            {/* Member Since */}
            <InfoCard
              icon={<FiCalendar />}
              label="Member Since"
              value={userProfile?.createdAt ? formatDate(userProfile.createdAt as string) : 'N/A'}
              accent="#8b5cf6"
            />
          </motion.div>

          {/* ── Activity Stats ── */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="glass rounded-3xl p-6 mb-5"
            style={{ border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <h2 className="font-bold text-base text-white/60 uppercase tracking-widest mb-5 flex items-center gap-2">
              <FiTrendingUp size={16} className="text-cv-red" />
              Activity Overview
            </h2>
            <div className="grid grid-cols-3 gap-4">
              <StatBlock icon="🍿" label="Watchlist" value="—" />
              <StatBlock icon="⏱️" label="Hours" value="—" />
              <StatBlock icon="❤️" label="Favorites" value="—" />
            </div>
          </motion.div>

          {/* ── Security Chip ── */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex items-center gap-3 px-5 py-3.5 rounded-2xl"
            style={{ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)' }}
          >
            <FiShield size={18} className="text-green-400 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-green-400">Account Secured</p>
              <p className="text-xs text-white/40">Your account is protected with Firebase Authentication</p>
            </div>
          </motion.div>

        </div>
      </div>
    </MainLayout>
  );
};

/* ─── Sub-components ─────────────────────────────── */

const InfoCard: React.FC<{ icon: React.ReactNode; label: string; value: string; accent: string }> = ({
  icon, label, value, accent,
}) => (
  <div
    className="glass rounded-2xl p-5 flex items-center gap-4"
    style={{ border: '1px solid rgba(255,255,255,0.08)' }}
  >
    <div
      className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
      style={{ background: `${accent}1a`, color: accent }}
    >
      {icon}
    </div>
    <div className="min-w-0">
      <p className="text-xs text-white/40 uppercase tracking-wider mb-0.5">{label}</p>
      <p className="text-sm font-semibold truncate">{value}</p>
    </div>
  </div>
);

const StatBlock: React.FC<{ icon: string; label: string; value: string }> = ({
  icon, label, value,
}) => (
  <div className="flex flex-col items-center text-center gap-1">
    <div className="text-3xl mb-1">{icon}</div>
    <p className="text-xl font-black">{value}</p>
    <p className="text-xs text-white/40">{label}</p>
  </div>
);

export default ProfilePage;
