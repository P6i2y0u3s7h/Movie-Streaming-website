import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiPlus, FiEdit2, FiCheck, FiTrash2, FiX, FiShield } from 'react-icons/fi';
import { useProfile } from '../contexts/ProfileContext';
import { useAuth } from '../contexts/AuthContext';
import ConfirmModal from '../components/common/ConfirmModal';
import ToggleSwitch from '../components/common/ToggleSwitch';
import type { Profile } from '../types';
import toast from 'react-hot-toast';

// Curated avatar library for Netflix-style selection
const AVATAR_PRESETS = [
  { id: '1', name: 'Cyber Hero', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Piyush&backgroundColor=e50914' },
  { id: '2', name: 'Shadow Scout', url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Shadow&backgroundColor=1f2937' },
  { id: '3', name: 'Sci-Fi Synth', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Cyber&backgroundColor=0284c7' },
  { id: '4', name: 'Cosmic Wizard', url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Galaxy&backgroundColor=7c3aed' },
  { id: '5', name: 'Anime Star', url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Aura&backgroundColor=db2777' },
  { id: '6', name: 'Golden Blaze', url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Leo&backgroundColor=f59e0b' },
  { id: '7', name: 'Emerald Titan', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Titan&backgroundColor=059669' },
  { id: '8', name: 'Valkyrie Red', url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Valkyrie&backgroundColor=dc2626' },
  { id: '9', name: 'Happy Monster (Kids)', url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Sparky&backgroundColor=3b82f6', isKids: true },
  { id: '10', name: 'Robo Buddy (Kids)', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=RoboKid&backgroundColor=10b981', isKids: true },
  { id: '11', name: 'Magic Star (Kids)', url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Panda&backgroundColor=ec4899', isKids: true },
  { id: '12', name: 'Space Explorer (Kids)', url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Astronaut&backgroundColor=6366f1', isKids: true },
];

const LANGUAGES = [
  'English',
  'Spanish',
  'Hindi',
  'French',
  'German',
  'Japanese',
  'Korean',
  'Italian',
];

const ProfilesPage: React.FC = () => {
  const { loading: authLoading } = useAuth();
  const {
    profiles,
    loading: profilesLoading,
    selectProfile,
    addProfile,
    updateProfile,
    deleteProfile,
  } = useProfile();

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [isManageMode, setIsManageMode] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit' | null>(null);
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formAvatar, setFormAvatar] = useState(AVATAR_PRESETS[0].url);
  const [formIsKids, setFormIsKids] = useState(false);
  const [formLanguage, setFormLanguage] = useState('English');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openAddModal = React.useCallback(() => {
    if (profiles.length >= 5) {
      toast.error('Maximum limit of 5 profiles reached.');
      return;
    }
    setModalMode('add');
    setEditingProfile(null);
    setFormName('');
    // Pick an avatar that isn't already used if possible
    const unusedAvatar =
      AVATAR_PRESETS.find((a) => !profiles.some((p) => p.avatar === a.url))?.url ||
      AVATAR_PRESETS[profiles.length % AVATAR_PRESETS.length].url;
    setFormAvatar(unusedAvatar);
    setFormIsKids(false);
    setFormLanguage('English');
    setFormError('');
  }, [profiles]);

  // Handle URL query parameters (?manage=true or ?action=add)
  useEffect(() => {
    if (searchParams.get('manage') === 'true') {
      setIsManageMode(true);
    }
    if (searchParams.get('action') === 'add') {
      openAddModal();
    }
  }, [searchParams, openAddModal]);

  const handleProfileClick = (profile: Profile) => {
    if (isManageMode) {
      openEditModal(profile);
    } else {
      selectProfile(profile);
      navigate('/home');
    }
  };

  if (authLoading || profilesLoading) {
    return (
      <div className="min-h-screen bg-cv-dark flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-cv-red border-t-transparent rounded-full animate-spin" />
          <p className="text-white/50 text-sm">Loading CineVault Profiles…</p>
        </div>
      </div>
    );
  }

  const openEditModal = (profile: Profile) => {
    setModalMode('edit');
    setEditingProfile(profile);
    setFormName(profile.name);
    setFormAvatar(profile.avatar);
    setFormIsKids(profile.isKidsProfile);
    setFormLanguage(profile.language || 'English');
    setFormError('');
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingProfile(null);
    setFormError('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = formName.trim();

    if (!trimmed) {
      setFormError('Profile name is required.');
      return;
    }

    // Duplicate check
    const duplicate = profiles.some(
      (p) =>
        (!editingProfile || p.profileId !== editingProfile.profileId) &&
        p.name.toLowerCase() === trimmed.toLowerCase()
    );

    if (duplicate) {
      setFormError(`A profile named "${trimmed}" already exists.`);
      return;
    }

    try {
      setSaving(true);
      setFormError('');

      if (modalMode === 'add') {
        await addProfile({
          name: trimmed,
          avatar: formAvatar,
          isKidsProfile: formIsKids,
          language: formLanguage,
        });
      } else if (modalMode === 'edit' && editingProfile) {
        await updateProfile(editingProfile.profileId, {
          name: trimmed,
          avatar: formAvatar,
          isKidsProfile: formIsKids,
          language: formLanguage,
        });
      }

      closeModal();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProfile = async () => {
    if (!confirmDeleteId) return;
    try {
      setDeleting(true);
      await deleteProfile(confirmDeleteId);
      setConfirmDeleteId(null);
      closeModal();
    } catch (err: any) {
      toast.error(err.message || 'Could not delete profile');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-cv-dark flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden select-none">
      {/* Background Ambient Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cv-red/5 rounded-full blur-[140px] pointer-events-none" />

      {/* Header Logo */}
      <div className="absolute top-8 left-8 flex items-center gap-2">
        <span className="font-inter font-black text-2xl tracking-wider text-cv-red">
          CINEVAULT
        </span>
      </div>

      {/* Screen Title */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-10 z-10"
      >
        <h1 className="font-inter font-black text-3xl sm:text-5xl md:text-6xl text-white tracking-tight mb-3">
          {isManageMode ? 'Manage Profiles' : "Who's watching?"}
        </h1>
        <p className="text-white/50 text-sm md:text-base">
          {isManageMode
            ? 'Select a profile to edit its settings, avatar, or remove it.'
            : 'Select a profile to start streaming personalized movies and TV shows.'}
        </p>
      </motion.div>

      {/* Profiles Grid */}
      <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-8 md:gap-10 max-w-5xl z-10">
        {profiles.map((profile, i) => (
          <motion.div
            key={profile.profileId}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.06, type: 'spring', stiffness: 260, damping: 20 }}
            className="flex flex-col items-center group cursor-pointer"
            onClick={() => handleProfileClick(profile)}
          >
            <div className="relative w-28 h-28 sm:w-36 sm:h-36 md:w-40 md:h-40 rounded-2xl overflow-hidden border-2 transition-all duration-300 shadow-xl group-hover:scale-105 group-hover:shadow-cv-red/30 border-transparent group-hover:border-white">
              {/* Profile Avatar Image */}
              <img
                src={profile.avatar}
                alt={profile.name}
                className="w-full h-full object-cover bg-cv-card"
              />

              {/* Manage Mode Overlay */}
              {isManageMode ? (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center transition-colors hover:bg-black/40">
                  <div className="w-10 h-10 rounded-full border-2 border-white flex items-center justify-center bg-black/50 text-white shadow-lg">
                    <FiEdit2 size={18} />
                  </div>
                </div>
              ) : (
                <div className="absolute inset-0 bg-cv-red/0 group-hover:bg-cv-red/10 transition-colors" />
              )}

              {/* Kids Profile Ribbon Indicator */}
              {profile.isKidsProfile && (
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-blue-600/90 to-blue-500/80 text-[11px] font-black uppercase tracking-wider text-white text-center py-1 shadow-md">
                  Kids
                </div>
              )}
            </div>

            {/* Profile Name */}
            <span className="mt-3.5 text-sm sm:text-base font-medium text-white/70 group-hover:text-white transition-colors text-center truncate max-w-[120px] sm:max-w-[150px]">
              {profile.name}
            </span>
          </motion.div>
        ))}

        {/* Add Profile Card (+), up to 5 profiles */}
        {profiles.length < 5 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: profiles.length * 0.06 }}
            className="flex flex-col items-center group cursor-pointer"
            onClick={openAddModal}
          >
            <div className="w-28 h-28 sm:w-36 sm:h-36 md:w-40 md:h-40 rounded-2xl border-2 border-dashed border-white/25 group-hover:border-cv-red flex items-center justify-center transition-all duration-300 bg-white/[0.03] group-hover:bg-cv-red/10 group-hover:scale-105 shadow-xl">
              <FiPlus
                size={44}
                className="text-white/40 group-hover:text-cv-red transition-colors"
              />
            </div>
            <span className="mt-3.5 text-sm sm:text-base font-medium text-white/50 group-hover:text-white transition-colors">
              Add Profile
            </span>
          </motion.div>
        )}
      </div>

      {/* Bottom Action Button (Manage Profiles / Done) */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="mt-14 z-10 flex items-center gap-4"
      >
        <button
          onClick={() => setIsManageMode(!isManageMode)}
          className={`px-8 py-2.5 rounded-lg font-semibold text-sm tracking-wider uppercase transition-all duration-200 cursor-pointer flex items-center gap-2 border ${
            isManageMode
              ? 'bg-white text-black border-white hover:bg-white/90 shadow-lg'
              : 'border-white/40 text-white/70 hover:text-white hover:border-white bg-transparent hover:bg-white/5'
          }`}
        >
          {isManageMode ? (
            <>
              <FiCheck size={16} /> Done
            </>
          ) : (
            <>
              <FiEdit2 size={15} /> Manage Profiles
            </>
          )}
        </button>
      </motion.div>

      {/* ─── ADD / EDIT PROFILE MODAL ─── */}
      <AnimatePresence>
        {modalMode && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ duration: 0.2 }}
              className="glass-dark border border-white/10 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl relative"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-white/10">
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  {modalMode === 'add' ? 'Add Profile' : 'Edit Profile'}
                </h2>
                <button
                  onClick={closeModal}
                  className="p-1.5 text-white/50 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
                >
                  <FiX size={20} />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSave} className="p-6 space-y-6">
                {formError && (
                  <div className="p-3 bg-red-500/15 border border-red-500/30 rounded-xl text-red-300 text-sm">
                    {formError}
                  </div>
                )}

                {/* Profile Name & Live Avatar Preview */}
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <div className="relative w-24 h-24 rounded-2xl overflow-hidden border-2 border-cv-red flex-shrink-0 shadow-lg">
                    <img
                      src={formAvatar}
                      alt="Preview"
                      className="w-full h-full object-cover bg-cv-card"
                    />
                    {formIsKids && (
                      <div className="absolute bottom-0 inset-x-0 bg-blue-600 text-[9px] font-black uppercase text-center text-white py-0.5">
                        Kids
                      </div>
                    )}
                  </div>

                  <div className="flex-1 w-full">
                    <label className="block text-xs uppercase tracking-wider text-white/60 font-semibold mb-2">
                      Profile Name *
                    </label>
                    <input
                      type="text"
                      maxLength={20}
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="e.g. Piyush, Kids, Family"
                      required
                      className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 text-white placeholder-white/30 focus:outline-none focus:border-cv-red text-sm transition-all"
                    />
                    <p className="text-[11px] text-white/40 mt-1">
                      Max 20 characters. Must be unique for this account.
                    </p>
                  </div>
                </div>

                {/* Avatar Selection Picker */}
                <div>
                  <label className="block text-xs uppercase tracking-wider text-white/60 font-semibold mb-2">
                    Choose Avatar
                  </label>
                  <div className="grid grid-cols-6 sm:grid-cols-6 gap-2.5 max-h-40 overflow-y-auto pr-1">
                    {AVATAR_PRESETS.map((preset) => {
                      const selected = formAvatar === preset.url;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setFormAvatar(preset.url);
                            if (preset.isKids && !formIsKids) {
                              setFormIsKids(true);
                            }
                          }}
                          className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all p-0.5 ${
                            selected
                              ? 'border-cv-red ring-2 ring-cv-red/40 scale-105'
                              : 'border-transparent hover:border-white/40 opacity-70 hover:opacity-100'
                          }`}
                          title={preset.name}
                        >
                          <img
                            src={preset.url}
                            alt={preset.name}
                            className="w-full h-full object-cover rounded-lg bg-cv-card"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Language Preference */}
                <div>
                  <label className="block text-xs uppercase tracking-wider text-white/60 font-semibold mb-2">
                    Language Preference
                  </label>
                  <select
                    value={formLanguage}
                    onChange={(e) => setFormLanguage(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 text-white focus:outline-none focus:border-cv-red text-sm cursor-pointer"
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang} value={lang} className="bg-cv-card text-white">
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Kids Profile Toggle */}
                <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="space-y-0.5 pr-4">
                    <div className="flex items-center gap-2">
                      <FiShield className="text-blue-400" size={16} />
                      <span className="text-sm font-semibold text-white">
                        Kids Profile?
                      </span>
                    </div>
                    <p className="text-xs text-white/50">
                      Only displays family-friendly movies and animated TV shows suitable for all ages.
                    </p>
                  </div>
                  <ToggleSwitch
                    active={formIsKids}
                    onToggle={() => setFormIsKids(!formIsKids)}
                    ariaLabel="Toggle kids profile"
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between pt-4 border-t border-white/10 gap-3">
                  {modalMode === 'edit' && editingProfile ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(editingProfile.profileId)}
                      disabled={profiles.length <= 1}
                      className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors ${
                        profiles.length <= 1
                          ? 'opacity-30 cursor-not-allowed text-white/40 border border-white/10'
                          : 'text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20'
                      }`}
                      title={profiles.length <= 1 ? 'Cannot delete the only profile' : 'Delete this profile'}
                    >
                      <FiTrash2 size={15} />
                      Delete Profile
                    </button>
                  ) : (
                    <div />
                  )}

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn-primary text-sm !px-6 !py-2.5 disabled:opacity-50"
                    >
                      {saving ? 'Saving…' : 'Save Profile'}
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(confirmDeleteId)}
        title="Delete Profile?"
        message="This profile's personalized watchlist, viewing history, and preferences will be permanently deleted. This action cannot be undone."
        confirmText={deleting ? 'Deleting…' : 'Delete'}
        isDestructive={true}
        onConfirm={handleDeleteProfile}
        onClose={() => setConfirmDeleteId(null)}
      />
    </div>
  );
};

export default ProfilesPage;
