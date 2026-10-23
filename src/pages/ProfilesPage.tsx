import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiPlus, FiEdit2, FiTrash2, FiX, FiSmile } from 'react-icons/fi';
import { useProfile } from '../contexts/ProfileContext';
import { useAuth } from '../contexts/AuthContext';
import ConfirmModal from '../components/common/ConfirmModal';
import ToggleSwitch from '../components/common/ToggleSwitch';
import type { Profile } from '../types';
import toast from 'react-hot-toast';

// Curated 10 avatar presets (2x5 grid)
const AVATAR_PRESETS = [
  {
    id: '1',
    name: 'Frog Thinking',
    label: 'FROG THINKING',
    url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=FrogThinking&backgroundColor=059669',
    gradient: 'from-[#10b981] via-[#059669] to-[#047857]',
    glowColor: 'rgba(5, 150, 105, 0.7)',
    emoji: '🤔 🐸',
  },
  {
    id: '2',
    name: 'Frog Orange',
    label: 'FROG ORANGE',
    url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Froggy&backgroundColor=ea580c',
    gradient: 'from-[#f97316] via-[#ea580c] to-[#c2410c]',
    glowColor: 'rgba(234, 88, 12, 0.7)',
    emoji: '🍊 🐸',
  },
  {
    id: '3',
    name: 'Emerald Fox',
    label: 'EMERALD FOX',
    url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Fox&backgroundColor=059669',
    gradient: 'from-[#10b981] via-[#059669] to-[#047857]',
    glowColor: 'rgba(5, 150, 105, 0.7)',
    emoji: '🦊 🌿',
  },
  {
    id: '4',
    name: 'Teal Scout',
    label: 'TEAL SCOUT',
    url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Teal&backgroundColor=0d9488',
    gradient: 'from-[#14b8a6] via-[#0d9488] to-[#0f766e]',
    glowColor: 'rgba(13, 148, 136, 0.7)',
    emoji: '🤖 🌊',
  },
  {
    id: '5',
    name: 'Cyber Rose',
    label: 'CYBER ROSE',
    url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Aura&backgroundColor=db2777',
    gradient: 'from-[#f43f5e] via-[#db2777] to-[#be185d]',
    glowColor: 'rgba(219, 39, 119, 0.7)',
    emoji: '🌸 ✨',
  },
  {
    id: '6',
    name: 'Solar Amber',
    label: 'SOLAR AMBER',
    url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Leo&backgroundColor=d97706',
    gradient: 'from-[#f59e0b] via-[#d97706] to-[#b45309]',
    glowColor: 'rgba(217, 119, 6, 0.7)',
    emoji: '🦁 ☀️',
  },
  {
    id: '7',
    name: 'Ocean Blue',
    label: 'OCEAN BLUE',
    url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Cyber&backgroundColor=0284c7',
    gradient: 'from-[#38bdf8] via-[#0284c7] to-[#0369a1]',
    glowColor: 'rgba(2, 132, 199, 0.7)',
    emoji: '🐬 🌊',
  },
  {
    id: '8',
    name: 'Purple Spark',
    label: 'PURPLE SPARK',
    url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Galaxy&backgroundColor=7c3aed',
    gradient: 'from-[#a855f7] via-[#7c3aed] to-[#6d28d9]',
    glowColor: 'rgba(124, 58, 237, 0.7)',
    emoji: '🔮 ⚡',
  },
  {
    id: '9',
    name: 'Neon Sunset',
    label: 'NEON SUNSET',
    url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Panda&backgroundColor=f43f5e',
    gradient: 'from-[#fb7185] via-[#f43f5e] to-[#e11d48]',
    glowColor: 'rgba(244, 63, 94, 0.7)',
    emoji: '🐼 🌅',
    isKids: true,
  },
  {
    id: '10',
    name: 'Crimson Fury',
    label: 'CRIMSON FURY',
    url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Piyush&backgroundColor=e50914',
    gradient: 'from-[#ef4444] via-[#dc2626] to-[#b91c1c]',
    glowColor: 'rgba(229, 9, 20, 0.7)',
    emoji: '⚡ 🥊',
  },
];

const getPresetForProfile = (profile: Profile, index: number) => {
  const found = AVATAR_PRESETS.find((p) => p.url === profile.avatar);
  if (found) return found;
  return AVATAR_PRESETS[index % AVATAR_PRESETS.length];
};

const getDisplayName = (name: string, index: number) => {
  if (index === 0 && (!name || name === 'P' || name === 'Default Profile')) {
    return 'Player 1';
  }
  return name;
};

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

  // Active selected preset object
  const currentPreset =
    AVATAR_PRESETS.find((p) => p.url === formAvatar) || AVATAR_PRESETS[0];

  const openAddModal = React.useCallback(() => {
    if (profiles.length >= 5) {
      toast.error('Maximum limit of 5 profiles reached.');
      return;
    }
    setModalMode('add');
    setEditingProfile(null);
    setFormName('');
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
      <div className="min-h-[100dvh] bg-[#070709] flex items-center justify-center font-inter">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-cv-red border-t-transparent rounded-full animate-spin" />
          <p className="text-white/50 text-sm">Loading Profiles…</p>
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
    <div className="min-h-[100dvh] w-full bg-[#070709] flex flex-col justify-between items-center px-6 pt-7 sm:pt-9 pb-8 sm:pb-10 relative overflow-x-hidden font-inter select-none box-border">
      {/* Ambient subtle glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-red-600/[0.035] rounded-full blur-[100px] pointer-events-none"
        aria-hidden="true"
      />

      {/* ── Top Header Bar ── */}
      <header className="w-full max-w-[340px] flex items-center justify-between z-10 flex-shrink-0">
        {/* Verse Red Logo */}
        <button
          type="button"
          onClick={() => navigate('/home')}
          className="font-extrabold text-[28px] sm:text-[30px] text-[#E50914] tracking-tight hover:opacity-90 transition-opacity cursor-pointer leading-none"
          aria-label="Verse home"
        >
          Verse
        </button>

        {/* Right Status Pill with Green Dot and Mini Avatar */}
        <div className="flex items-center gap-2.5 h-[36px] px-3.5 rounded-full bg-[#111217] border border-white/[0.14] shadow-sm select-none">
          <span className="w-[7px] h-[7px] rounded-full bg-[#22c55e] shadow-[0_0_8px_#22c55e]" />
          <div className="w-[22px] h-[22px] rounded-full bg-[#059669] flex items-center justify-center text-[10px] overflow-hidden select-none">
            <span>🐸</span>
          </div>
        </div>
      </header>

      {/* ── Central Content Area ── */}
      <main className="w-full max-w-[340px] flex flex-col items-center z-10 my-auto py-6">

        {/* Heading: Choose Your Universe */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="text-center mb-9"
        >
          <h1 className="font-extrabold text-[34px] sm:text-[38px] text-white tracking-tight leading-[1.12]">
            {isManageMode ? (
              <>
                Manage Your
                <br />
                Universe
              </>
            ) : (
              <>
                Choose Your
                <br />
                Universe
              </>
            )}
          </h1>
          <p className="text-zinc-400 text-[14.5px] font-normal mt-3 max-w-[270px] mx-auto leading-relaxed">
            {isManageMode
              ? 'Select a profile to edit its settings, avatar, or remove it.'
              : (
                <>
                  Continue your personalized streaming
                  <br />
                  experience.
                </>
              )}
          </p>
        </motion.div>

        {/* ── Profile Cards 2-Column Grid ── */}
        <div className="grid grid-cols-2 gap-5 w-full">
          {profiles.map((profile, i) => {
            const preset = getPresetForProfile(profile, i);
            const displayName = getDisplayName(profile.name, i);
            return (
              <motion.div
                key={profile.profileId}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05, type: 'spring', stiffness: 280, damping: 24 }}
                className="flex flex-col items-center group cursor-pointer"
                onClick={() => handleProfileClick(profile)}
              >
                {/* Square Card Container */}
                <div
                  className={`relative w-full aspect-square rounded-[22px] p-3 pb-2.5 flex flex-col justify-between items-center transition-all duration-200 group-hover:scale-105 select-none overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.45)] bg-gradient-to-br ${preset.gradient}`}
                >
                  {/* Top space with optional Kids badge */}
                  <div className="w-full flex justify-end h-3.5">
                    {profile.isKidsProfile && (
                      <span className="text-[8.5px] font-black uppercase tracking-wider bg-black/40 text-white px-2 py-0.5 rounded-full backdrop-blur-sm">
                        Kids
                      </span>
                    )}
                  </div>

                  {/* Centered Emoji icon */}
                  <div className="flex-1 flex items-center justify-center text-3xl sm:text-[34px] select-none drop-shadow-md">
                    {preset.emoji}
                  </div>

                  {/* Bottom uppercase label inside card */}
                  <span className="text-[8.5px] font-extrabold uppercase tracking-widest text-white/95 select-none pb-0.5 text-center truncate max-w-full leading-none">
                    {preset.label}
                  </span>

                  {/* Manage mode overlay */}
                  {isManageMode && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full border-2 border-white/90 bg-black/50 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                        <FiEdit2 size={16} />
                      </div>
                    </div>
                  )}
                </div>

                {/* Profile Name underneath card */}
                <span className="mt-3.5 text-[15px] font-medium text-zinc-300 group-hover:text-white transition-colors text-center truncate max-w-full">
                  {displayName}
                </span>
              </motion.div>
            );
          })}

          {/* Add Profile Card */}
          {profiles.length < 5 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: profiles.length * 0.05 }}
              className="flex flex-col items-center group cursor-pointer"
              onClick={openAddModal}
            >
              <div className="w-full aspect-square rounded-[22px] bg-[#101116] border border-white/[0.12] flex flex-col items-center justify-center transition-all duration-200 group-hover:border-white/30 group-hover:bg-[#15161d] shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
                <div className="w-12 h-12 rounded-full border border-white/30 flex items-center justify-center text-white/60 group-hover:text-white group-hover:border-white/50 transition-colors">
                  <FiPlus size={22} strokeWidth={2.2} />
                </div>
              </div>
              <span className="mt-3.5 text-[15px] font-medium text-zinc-400 group-hover:text-zinc-300 transition-colors text-center">
                Add Profile
              </span>
            </motion.div>
          )}
        </div>

      </main>

      {/* ── Bottom Controls Row ── */}
      <footer className="w-full max-w-[340px] flex items-center justify-center relative z-10 flex-shrink-0 mt-4">
        {/* Bottom Left Device Icon Button: ( [ ] ) */}
        <button
          type="button"
          onClick={() => toast('Device connected: Mobile')}
          className="absolute left-0 w-12 h-12 rounded-full bg-[#111217] border border-white/[0.18] flex items-center justify-center text-zinc-300 hover:text-white hover:border-white/30 hover:bg-white/10 transition-all shadow-md active:scale-95 cursor-pointer"
          aria-label="Device information"
          title="Device: Mobile"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 9.5c-.6.8-.6 2.2 0 3" />
            <rect x="7" y="6" width="10" height="12" rx="2" />
            <line x1="10.5" y1="15" x2="13.5" y2="15" />
            <path d="M20 9.5c.6.8.6 2.2 0 3" />
          </svg>
        </button>

        {/* Centered Manage Profiles Pill Button */}
        <button
          type="button"
          onClick={() => setIsManageMode(!isManageMode)}
          className={`h-[48px] px-8 rounded-full border text-[14.5px] font-medium transition-all active:scale-95 cursor-pointer select-none ${
            isManageMode
              ? 'bg-white text-black border-white hover:bg-white/90 shadow-[0_0_20px_rgba(255,255,255,0.3)]'
              : 'bg-[#111217] text-zinc-300 border-white/[0.18] hover:bg-white/10 hover:border-white/30 hover:text-white'
          }`}
        >
          {isManageMode ? 'Done' : 'Manage Profiles'}
        </button>
      </footer>

      {/* ─── ADD / EDIT PROFILE MODAL ─── */}
      <AnimatePresence>
        {modalMode && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4 sm:p-6">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 16 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="profile-modal"
              >
                {/* ── Close Button ── */}
                <button
                  type="button"
                  onClick={closeModal}
                  className="profile-modal__close"
                  aria-label="Close"
                >
                  <FiX size={18} />
                </button>

                <form onSubmit={handleSave} className="w-full">
                  <div className="profile-modal__layout">

                    {/* ── LEFT: Avatar Preview + Swatch Grid ── */}
                    <div className="profile-modal__left">
                      <div
                        className={`profile-modal__preview bg-gradient-to-br ${currentPreset.gradient}`}
                      >
                        <div className="profile-modal__preview-emoji">
                          {currentPreset.emoji}
                        </div>
                        <span className="profile-modal__preview-label">
                          {formName.trim() || currentPreset.label}
                        </span>
                      </div>

                      <div className="profile-modal__swatch-grid">
                        {AVATAR_PRESETS.map((preset) => {
                          const isSelected = formAvatar === preset.url;
                          return (
                            <div key={preset.id} className="profile-modal__swatch-cell">
                              <button
                                type="button"
                                onClick={() => {
                                  setFormAvatar(preset.url);
                                  if (preset.isKids && !formIsKids) setFormIsKids(true);
                                }}
                                className={`profile-modal__swatch bg-gradient-to-br ${preset.gradient} ${
                                  isSelected ? 'profile-modal__swatch--selected' : ''
                                }`}
                                title={preset.name}
                              >
                                <span className="pointer-events-none select-none leading-none">
                                  {preset.emoji.split(' ')[0]}
                                </span>
                              </button>
                              {isSelected && (
                                <motion.div
                                  layoutId="activePresetIndicator"
                                  className="profile-modal__swatch-dot"
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* ── RIGHT: Form ── */}
                    <div className="profile-modal__right">
                      <h2 className="profile-modal__heading">
                        {modalMode === 'add' ? 'Create Profile' : 'Edit Profile'}
                      </h2>

                      {formError && (
                        <div className="profile-modal__error">
                          {formError}
                        </div>
                      )}

                      <div className="profile-modal__field">
                        <label className="profile-modal__label">
                          Profile Name
                        </label>
                        <input
                          type="text"
                          maxLength={20}
                          value={formName}
                          onChange={(e) => setFormName(e.target.value)}
                          placeholder="Enter a name…"
                          autoFocus
                          required
                          className="profile-modal__input"
                        />
                      </div>

                      <div className="profile-modal__kids-card">
                        <div className="profile-modal__kids-icon">
                          <FiSmile size={17} className="text-[#22C1E8]" />
                        </div>
                        <div className="profile-modal__kids-text">
                          <p className="profile-modal__kids-title">Kids Profile</p>
                          <p className="profile-modal__kids-sub">Only show family-friendly content</p>
                        </div>
                        <div className="flex-shrink-0 ml-auto">
                          <ToggleSwitch
                            active={formIsKids}
                            onToggle={() => setFormIsKids(!formIsKids)}
                            ariaLabel="Toggle kids profile"
                          />
                        </div>
                      </div>

                      <div className="profile-modal__divider" />

                      <div className="profile-modal__actions">
                        <button
                          type="submit"
                          disabled={saving || !formName.trim()}
                          className="modal-btn-save"
                        >
                          {saving ? 'Saving…' : 'Save Profile'}
                        </button>

                        <button
                          type="button"
                          onClick={closeModal}
                          className="modal-btn-cancel"
                        >
                          Cancel
                        </button>

                        {modalMode === 'edit' && editingProfile && profiles.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(editingProfile.profileId)}
                            className="profile-modal__delete-btn"
                            title="Delete Profile"
                          >
                            <FiTrash2 size={14} />
                            Delete
                          </button>
                        )}
                      </div>

                    </div>
                  </div>
                </form>
              </motion.div>
            </div>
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
