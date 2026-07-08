import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FiUser, FiMail, FiCalendar, FiEdit2, FiCheck, FiCamera } from 'react-icons/fi';
import MainLayout from '../layouts/MainLayout';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase/config';
import { doc, updateDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { AVATAR_OPTIONS, formatDate } from '../utils';
import toast from 'react-hot-toast';

const ProfilePage: React.FC = () => {
  const { currentUser, userProfile, refreshProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(userProfile?.name || '');
  const [selectedAvatar, setSelectedAvatar] = useState(userProfile?.avatar || '');
  const [updating, setUpdating] = useState(false);

  if (!currentUser) return null;

  const handleUpdate = async () => {
    if (!name.trim()) {
      toast.error('Name cannot be empty');
      return;
    }
    setUpdating(true);
    try {
      // 1. Update Firebase Auth user profile
      await updateProfile(currentUser, {
        displayName: name,
        photoURL: selectedAvatar,
      });

      // 2. Update Firestore user document
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, {
        name,
        avatar: selectedAvatar,
      });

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

  return (
    <MainLayout>
      <div className="pt-24 pb-16 px-4 max-w-xl mx-auto page-enter">
        <h1 className="font-inter font-black text-2xl md:text-3xl mb-8 text-center">My Profile</h1>

        <div className="glass rounded-2xl p-6 md:p-8 space-y-6 relative overflow-hidden">
          {/* Avatar selector & Editing state */}
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="relative group">
              <img
                src={selectedAvatar || 'https://api.dicebear.com/7.x/initials/svg?seed=User'}
                alt="Avatar"
                className="w-24 h-24 rounded-full object-cover border-4 border-cv-red/35 shadow-xl"
              />
              {editing && (
                <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center text-white cursor-pointer">
                  <FiCamera size={20} />
                </div>
              )}
            </div>

            {editing ? (
              <div className="w-full">
                <p className="text-xs text-white/50 mb-3">Choose an Avatar</p>
                <div className="flex justify-center gap-2 flex-wrap mb-4">
                  {AVATAR_OPTIONS.map((url) => (
                    <button
                      key={url}
                      onClick={() => setSelectedAvatar(url)}
                      className={`w-12 h-12 rounded-full overflow-hidden border-2 transition-all ${
                        selectedAvatar === url ? 'border-cv-red scale-110' : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={url} alt="Avatar option" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="input-dark text-center"
                />
                <div className="flex gap-2 justify-center mt-4">
                  <button
                    disabled={updating}
                    onClick={handleUpdate}
                    className="btn-primary !px-4 !py-2 text-sm"
                  >
                    {updating ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    onClick={() => {
                      setEditing(false);
                      setName(userProfile?.name || '');
                      setSelectedAvatar(userProfile?.avatar || '');
                    }}
                    className="btn-secondary !px-4 !py-2 text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-xl">{userProfile?.name || currentUser.displayName}</h2>
                <button
                  onClick={() => setEditing(true)}
                  className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-white/70 hover:text-white transition-all"
                  aria-label="Edit Profile"
                >
                  <FiEdit2 size={14} />
                </button>
              </div>
            )}
            <span className="chip bg-cv-red/20 border-cv-red/30 capitalize text-cv-red font-semibold">
              Premium Subscriber
            </span>
          </div>

          <div className="border-t border-white/5 pt-6 space-y-4">
            <div className="flex items-center gap-3 text-white/70">
              <FiMail className="text-cv-red" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-white/40">Email Address</p>
                <p className="text-sm font-medium truncate">{currentUser.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-white/70">
              <FiCalendar className="text-cv-red" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-white/40">Member Since</p>
                <p className="text-sm font-medium">
                  {userProfile?.createdAt ? formatDate(userProfile.createdAt as string) : 'N/A'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default ProfilePage;
