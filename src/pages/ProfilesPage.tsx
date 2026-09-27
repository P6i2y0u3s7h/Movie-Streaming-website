import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiPlus, FiEdit2, FiCheck, FiTrash2, FiX, FiSmile } from 'react-icons/fi';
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
    name: 'Frog Orange',
    label: 'FROG ORANGE',
    url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Froggy&backgroundColor=ea580c',
    gradient: 'from-[#f97316] via-[#ea580c] to-[#c2410c]',
    glowColor: 'rgba(234, 88, 12, 0.7)',
    emoji: '🍊 🐸',
  },
  {
    id: '2',
    name: 'Emerald Fox',
    label: 'EMERALD FOX',
    url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Fox&backgroundColor=059669',
    gradient: 'from-[#10b981] via-[#059669] to-[#047857]',
    glowColor: 'rgba(5, 150, 105, 0.7)',
    emoji: '🦊 🌿',
  },
  {
    id: '3',
    name: 'Teal Scout',
    label: 'TEAL SCOUT',
    url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Teal&backgroundColor=0d9488',
    gradient: 'from-[#14b8a6] via-[#0d9488] to-[#0f766e]',
    glowColor: 'rgba(13, 148, 136, 0.7)',
    emoji: '🤖 🌊',
  },
  {
    id: '4',
    name: 'Cyber Rose',
    label: 'CYBER ROSE',
    url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Aura&backgroundColor=db2777',
    gradient: 'from-[#f43f5e] via-[#db2777] to-[#be185d]',
    glowColor: 'rgba(219, 39, 119, 0.7)',
    emoji: '🌸 ✨',
  },
  {
    id: '5',
    name: 'Solar Amber',
    label: 'SOLAR AMBER',
    url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Leo&backgroundColor=d97706',
    gradient: 'from-[#f59e0b] via-[#d97706] to-[#b45309]',
    glowColor: 'rgba(217, 119, 6, 0.7)',
    emoji: '🦁 ☀️',
  },
  {
    id: '6',
    name: 'Ocean Blue',
    label: 'OCEAN BLUE',
    url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Cyber&backgroundColor=0284c7',
    gradient: 'from-[#38bdf8] via-[#0284c7] to-[#0369a1]',
    glowColor: 'rgba(2, 132, 199, 0.7)',
    emoji: '🐬 🌊',
  },
  {
    id: '7',
    name: 'Purple Spark',
    label: 'PURPLE SPARK',
    url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Galaxy&backgroundColor=7c3aed',
    gradient: 'from-[#a855f7] via-[#7c3aed] to-[#6d28d9]',
    glowColor: 'rgba(124, 58, 237, 0.7)',
    emoji: '🔮 ⚡',
  },
  {
    id: '8',
    name: 'Neon Sunset',
    label: 'NEON SUNSET',
    url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Panda&backgroundColor=f43f5e',
    gradient: 'from-[#fb7185] via-[#f43f5e] to-[#e11d48]',
    glowColor: 'rgba(244, 63, 94, 0.7)',
    emoji: '🐼 🌅',
    isKids: true,
  },
  {
    id: '9',
    name: 'Crimson Fury',
    label: 'CRIMSON FURY',
    url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Piyush&backgroundColor=e50914',
    gradient: 'from-[#ef4444] via-[#dc2626] to-[#b91c1c]',
    glowColor: 'rgba(229, 9, 20, 0.7)',
    emoji: '⚡ 🥊',
  },
  {
    id: '10',
    name: 'Cosmic Indigo',
    label: 'COSMIC INDIGO',
    url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Astronaut&backgroundColor=4f46e5',
    gradient: 'from-[#6366f1] via-[#4f46e5] to-[#4338ca]',
    glowColor: 'rgba(79, 70, 229, 0.7)',
    emoji: '🚀 ⭐',
    isKids: true,
  },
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
    <div className="profiles-page">
      {/* Radial ambient glow — sits behind center content */}
      <div className="profiles-page__glow" aria-hidden="true" />

      {/* ── CineVault Logo ── */}
      <div className="profiles-page__logo">
        <button
          type="button"
          onClick={() => navigate('/home')}
          className="profiles-page__logo-btn"
          aria-label="Go to CineVault home"
        >
          <span className="profiles-page__logo-cine">Cine</span>
          <span className="profiles-page__logo-vault">Vault</span>
        </button>
      </div>

      {/* ── Central content wrapper ── */}
      <div className="profiles-page__content">

        {/* Screen heading */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="profiles-page__header"
        >
          <h1 className="profiles-page__heading">
            {isManageMode ? 'Manage Profiles' : "Who's watching?"}
          </h1>
          <p className="profiles-page__subheading">
            {isManageMode
              ? 'Select a profile to edit its settings, avatar, or remove it.'
              : 'Select a profile to start streaming personalized movies and TV shows.'}
          </p>
        </motion.div>

        {/* ── Profile card grid ── */}
        <div className="profiles-page__grid">
          {profiles.map((profile, i) => (
            <motion.div
              key={profile.profileId}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.06, type: 'spring', stiffness: 260, damping: 22 }}
              className="profiles-page__card-wrapper"
              onClick={() => handleProfileClick(profile)}
            >
              {/* Avatar square */}
              <div className="profiles-page__avatar">
                <img
                  src={profile.avatar}
                  alt={profile.name}
                  className="profiles-page__avatar-img"
                />

                {/* Manage overlay */}
                {isManageMode ? (
                  <div className="profiles-page__manage-overlay">
                    <div className="profiles-page__edit-icon">
                      <FiEdit2 size={18} />
                    </div>
                  </div>
                ) : (
                  <div className="profiles-page__hover-tint" />
                )}

                {/* Kids ribbon */}
                {profile.isKidsProfile && (
                  <div className="profiles-page__kids-ribbon">
                    Kids
                  </div>
                )}
              </div>

              {/* Profile name */}
              <span className="profiles-page__name">
                {profile.name}
              </span>
            </motion.div>
          ))}

          {/* Add Profile card */}
          {profiles.length < 5 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: profiles.length * 0.06 }}
              className="profiles-page__card-wrapper"
              onClick={openAddModal}
            >
              <div className="profiles-page__add-card">
                <FiPlus size={40} className="profiles-page__add-icon" />
              </div>
              <span className="profiles-page__add-label">Add Profile</span>
            </motion.div>
          )}
        </div>

        {/* ── Manage Profiles button ── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.32 }}
          className="profiles-page__manage-row"
        >
          <button
            onClick={() => setIsManageMode(!isManageMode)}
            className={`profiles-page__manage-btn ${
              isManageMode ? 'profiles-page__manage-btn--done' : ''
            }`}
          >
            {isManageMode ? (
              <><FiCheck size={15} /><span>Done</span></>
            ) : (
              <><FiEdit2 size={14} /><span>Manage Profiles</span></>
            )}
          </button>
        </motion.div>

      </div>

      {/* ─── ADD / EDIT PROFILE MODAL ─── */}
      <AnimatePresence>
        {modalMode && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm overflow-y-auto">
            {/* centering wrapper */}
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
                  {/* Two-column layout: left = preview + grid, right = form */}
                  <div className="profile-modal__layout">

                    {/* ── LEFT: Avatar Preview + Swatch Grid ── */}
                    <div className="profile-modal__left">

                      {/* Large avatar preview card */}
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

                      {/* 2×5 avatar swatch grid */}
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

                      {/* Heading */}
                      <h2 className="profile-modal__heading">
                        {modalMode === 'add' ? 'Create Profile' : 'Edit Profile'}
                      </h2>

                      {/* Error banner */}
                      {formError && (
                        <div className="profile-modal__error">
                          {formError}
                        </div>
                      )}

                      {/* Profile Name field */}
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

                      {/* Kids Profile row */}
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

                      {/* Divider */}
                      <div className="profile-modal__divider" />

                      {/* Action buttons */}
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

