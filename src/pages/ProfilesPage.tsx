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
    name: 'Frog Pink',
    label: 'FROG PINK',
    url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=FrogPink&backgroundColor=db2777',
    gradient: 'from-[#ec4899] via-[#db2777] to-[#be185d]',
    glowColor: 'rgba(219, 39, 119, 0.7)',
    emoji: '🌸 🐸',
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
  if (index === 1 && (!name || name === 'Hhh' || name === 'Profile 2')) {
    return 'Player 2';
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
      <div className="profiles-page-container flex items-center justify-center">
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
    <div className="profiles-page-container">
      {/* Ambient subtle glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-red-600/[0.035] rounded-full blur-[100px] pointer-events-none"
        aria-hidden="true"
      />

      {/* ── Top Header Bar (Safe from clock & battery) ── */}
      <header className="profiles-page-header">
        {/* CineVault Brand Logo (Mobile: icon only, Desktop: icon + name) */}
        <button
          type="button"
          onClick={() => navigate('/home')}
          className="flex items-center gap-2.5 hover:opacity-90 transition-opacity cursor-pointer leading-none"
          aria-label="CineVault home"
        >
          <div className="w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] bg-cv-red rounded-xl sm:rounded-2xl flex items-center justify-center shadow-[0_0_18px_rgba(229,9,20,0.65)] flex-shrink-0">
            <span className="text-white font-black text-xl sm:text-2xl leading-none">C</span>
          </div>
          <span className="font-inter font-black text-[22px] sm:text-[24px] tracking-tight text-white leading-none hidden sm:inline-block">
            Cine<span className="text-cv-red">Vault</span>
          </span>
        </button>
      </header>

      {/* ── Central Content Area ── */}
      <main className="profiles-page-main">

        {/* Heading: Choose Your Universe */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="text-center mb-6 sm:mb-8"
        >
          <h1 className="font-extrabold text-[30px] sm:text-[40px] md:text-[46px] text-white tracking-tight leading-[1.12]">
            {isManageMode ? (
              <>
                <span className="sm:hidden">
                  Manage Your
                  <br />
                  Universe
                </span>
                <span className="hidden sm:inline">Manage Your Universe</span>
              </>
            ) : (
              <>
                <span className="sm:hidden">
                  Choose Your
                  <br />
                  Universe
                </span>
                <span className="hidden sm:inline">Choose Your Universe</span>
              </>
            )}
          </h1>
          <p className="text-zinc-400 text-[13.5px] sm:text-[15px] font-normal mt-2 sm:mt-2.5 max-w-[270px] sm:max-w-none mx-auto leading-relaxed">
            {isManageMode ? (
              'Select a profile to edit its settings, avatar, or remove it.'
            ) : (
              <>
                <span className="sm:hidden">
                  Continue your personalized streaming
                  <br />
                  experience.
                </span>
                <span className="hidden sm:inline">Continue your personalized streaming experience.</span>
              </>
            )}
          </p>
        </motion.div>

        {/* ── Profile Cards Flexible Layout ── */}
        <div className="profiles-page-grid">
          {profiles.map((profile, i) => {
            const preset = getPresetForProfile(profile, i);
            const displayName = getDisplayName(profile.name, i);
            return (
              <motion.div
                key={profile.profileId}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05, type: 'spring', stiffness: 280, damping: 24 }}
                className="profiles-card-item group"
                onClick={() => handleProfileClick(profile)}
              >
                {/* Square Card Container */}
                <div
                  className={`profiles-card-box bg-gradient-to-br ${preset.gradient}`}
                >
                  {/* Top space with optional Kids badge */}
                  <div className="w-full flex justify-end h-3">
                    {profile.isKidsProfile && (
                      <span className="text-[8px] font-black uppercase tracking-wider bg-black/40 text-white px-1.5 py-0.5 rounded-full backdrop-blur-sm">
                        Kids
                      </span>
                    )}
                  </div>

                  {/* Centered Emoji icon */}
                  <div className="flex-1 flex items-center justify-center text-3xl select-none drop-shadow-md">
                    {preset.emoji}
                  </div>

                  {/* Bottom uppercase label inside card */}
                  <span className="text-[8.5px] font-extrabold uppercase tracking-widest text-white/95 select-none pb-0.5 text-center truncate max-w-full leading-none">
                    {preset.label}
                  </span>

                  {/* Manage mode overlay */}
                  {isManageMode && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex items-center justify-center">
                      <div className="w-9 h-9 rounded-full border-2 border-white/90 bg-black/50 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                        <FiEdit2 size={15} />
                      </div>
                    </div>
                  )}
                </div>

                {/* Profile Name underneath card */}
                <span className="mt-3 text-[14.5px] font-medium text-zinc-300 group-hover:text-white transition-colors text-center truncate max-w-full">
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
              className="profiles-card-item group"
              onClick={openAddModal}
            >
              <div className="profiles-add-box">
                <div className="w-11 h-11 rounded-full border border-white/30 flex items-center justify-center text-white/60 group-hover:text-white group-hover:border-white/50 transition-colors">
                  <FiPlus size={20} strokeWidth={2.2} />
                </div>
              </div>
              <span className="mt-3 text-[14.5px] font-medium text-zinc-400 group-hover:text-zinc-300 transition-colors text-center">
                Add Profile
              </span>
            </motion.div>
          )}
        </div>

      </main>

      {/* ── Bottom Controls Row (Pinned at bottom) ── */}
      <footer className="profiles-page-footer">
        {/* Centered Manage Profiles Pill Button */}
        <button
          type="button"
          onClick={() => setIsManageMode(!isManageMode)}
          className={`profiles-manage-btn ${
            isManageMode ? 'profiles-manage-btn--active' : ''
          }`}
          style={{
            minWidth: isManageMode ? '180px' : '240px',
            paddingLeft: '44px',
            paddingRight: '44px',
            height: '52px',
            borderRadius: '9999px',
            boxSizing: 'border-box',
            whiteSpace: 'nowrap',
          }}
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
