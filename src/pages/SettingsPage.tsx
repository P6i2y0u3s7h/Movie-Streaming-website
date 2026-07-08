import React, { useState } from 'react';
import MainLayout from '../layouts/MainLayout';
import { useAuth } from '../contexts/AuthContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { logout } from '../firebase/auth';
import { useNavigate } from 'react-router-dom';
import { FiSliders, FiCreditCard, FiTrash2, FiUser, FiInfo } from 'react-icons/fi';
import toast from 'react-hot-toast';

const SettingsPage: React.FC = () => {
  const { currentUser, userProfile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [subType, setSubType] = useState(userProfile?.subscription || 'free');
  const [updating, setUpdating] = useState(false);

  const handleSubscriptionChange = async (plan: 'free' | 'basic' | 'standard' | 'premium') => {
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

  return (
    <MainLayout>
      <div className="pt-24 pb-16 px-4 max-w-4xl mx-auto page-enter">
        <div className="flex items-center gap-3 mb-8">
          <FiSliders size={28} className="text-cv-red" />
          <h1 className="font-inter font-black text-2xl md:text-3xl">Settings</h1>
        </div>

        <div className="space-y-6">
          {/* Subscription Plans */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-lg font-bold flex items-center gap-2 mb-4 border-b border-white/5 pb-3">
              <FiCreditCard size={18} className="text-cv-red" />
              Manage Subscription
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {['free', 'basic', 'standard', 'premium'].map((plan) => (
                <div
                  key={plan}
                  className={`border rounded-xl p-4 flex flex-col justify-between transition-all ${
                    subType === plan
                      ? 'border-cv-red bg-cv-red/5'
                      : 'border-white/10 hover:border-white/20'
                  }`}
                >
                  <div>
                    <h3 className="capitalize font-bold text-base">{plan}</h3>
                    <p className="text-white/40 text-xs mt-1">
                      {plan === 'free' && 'Ad-supported, 480p'}
                      {plan === 'basic' && 'Ad-free, 720p'}
                      {plan === 'standard' && '1080p, 2 devices'}
                      {plan === 'premium' && '4K UHD, 4 devices'}
                    </p>
                  </div>
                  <button
                    disabled={updating || subType === plan}
                    onClick={() => handleSubscriptionChange(plan as 'free' | 'basic' | 'standard' | 'premium')}
                    className={`mt-4 w-full py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      subType === plan
                        ? 'bg-cv-red text-white'
                        : 'bg-white/10 hover:bg-white/20 text-white'
                    }`}
                  >
                    {subType === plan ? 'Current' : 'Select'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Account Settings */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-lg font-bold flex items-center gap-2 mb-4 border-b border-white/5 pb-3">
              <FiUser size={18} className="text-cv-red" />
              Account Settings
            </h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center text-sm py-2">
                <div>
                  <p className="font-semibold">Sign Out</p>
                  <p className="text-xs text-white/40">Log out from this device</p>
                </div>
                <button
                  onClick={async () => {
                    await logout();
                    navigate('/');
                    toast.success('Signed out');
                  }}
                  className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg text-xs font-semibold"
                >
                  Sign Out
                </button>
              </div>

              <div className="flex justify-between items-center text-sm py-2 border-t border-white/5">
                <div>
                  <p className="font-semibold text-red-400">Delete Account</p>
                  <p className="text-xs text-white/40">Permanently delete all storage and metadata</p>
                </div>
                <button
                  onClick={handleDeleteAccount}
                  className="bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 px-4 py-2 rounded-lg text-xs font-semibold text-red-400"
                >
                  Delete Account
                </button>
              </div>
            </div>
          </div>

          {/* App Info */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-lg font-bold flex items-center gap-2 mb-4 border-b border-white/5 pb-3">
              <FiInfo size={18} className="text-cv-red" />
              App Information
            </h2>
            <div className="space-y-2 text-sm text-white/60">
              <div className="flex justify-between">
                <span>Version</span>
                <span>1.0.0 (Production-ready)</span>
              </div>
              <div className="flex justify-between">
                <span>Design System</span>
                <span>CineVault Dark v1.0</span>
              </div>
              <div className="flex justify-between">
                <span>Developer Mode</span>
                <span className="text-green-400">Active</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default SettingsPage;
