import React from 'react';
import { motion } from 'framer-motion';
import { FiUser, FiZap, FiMail, FiCalendar, FiShield } from 'react-icons/fi';
import { formatDate } from '../../utils';
import Badge from '../common/Badge';

interface ProfileHeaderCardProps {
  userName?: string;
  email?: string;
  avatarUrl?: string;
  createdAt?: string | Date;
  subscriptionTier: string;
  onEditProfile: () => void;
}

export const ProfileHeaderCard: React.FC<ProfileHeaderCardProps> = ({
  userName = 'CineVault User',
  email = 'user@example.com',
  avatarUrl,
  createdAt,
  subscriptionTier,
  onEditProfile,
}) => {
  const isPremium = subscriptionTier === 'premium';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="glass rounded-3xl p-6 md:p-8 mb-8 border border-white/[0.08] relative overflow-hidden shadow-2xl bg-gradient-to-r from-white/[0.04] via-white/[0.02] to-transparent"
    >
      {/* Background Subtle Accent Glow */}
      <div
        className="absolute -top-24 -right-24 w-72 h-72 rounded-full pointer-events-none blur-3xl opacity-30"
        style={{
          background: isPremium
            ? 'radial-gradient(circle, rgba(245,197,24,0.4) 0%, transparent 70%)'
            : 'radial-gradient(circle, rgba(229,9,20,0.4) 0%, transparent 70%)',
        }}
      />

      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10">
        {/* Avatar Container with Proportional Active Ring */}
        <div className="relative flex-shrink-0">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-2 border-white/20 shadow-xl bg-cv-surface">
            <img
              src={
                avatarUrl ||
                `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                  userName
                )}`
              }
              alt="User Avatar"
              className="w-full h-full object-cover"
            />
          </div>
          <span
            className="absolute bottom-1 right-1 w-4 h-4 bg-green-500 border-2 border-cv-dark rounded-full shadow-md"
            title="Active Session"
          />
        </div>

        {/* Profile Details */}
        <div className="flex-1 text-center sm:text-left min-w-0">
          <div className="flex items-center justify-center sm:justify-start gap-3 mb-1 flex-wrap">
            <h2 className="font-inter font-black text-2xl sm:text-3xl tracking-tight text-white truncate">
              {userName}
            </h2>

            <Badge
              variant={isPremium ? 'premium' : 'info'}
              icon={<FiZap size={11} className="fill-current" />}
            >
              {subscriptionTier.toUpperCase()} MEMBER
            </Badge>
          </div>

          <p className="text-white/60 text-sm mb-3 flex items-center justify-center sm:justify-start gap-2">
            <FiMail size={14} className="text-white/40 flex-shrink-0" />
            <span className="truncate">{email}</span>
          </p>

          <div className="flex items-center gap-4 text-xs text-white/50 justify-center sm:justify-start flex-wrap">
            <span className="flex items-center gap-1.5 font-medium">
              <FiCalendar size={14} className="text-white/40" />
              Member since {createdAt ? formatDate(createdAt as string) : 'Recently'}
            </span>

            <span className="flex items-center gap-1.5 font-bold text-green-400">
              <FiShield size={14} />
              Firebase Verified
            </span>
          </div>
        </div>

        {/* Quick Action Button */}
        <button
          onClick={onEditProfile}
          className="btn-secondary !py-2.5 !px-5 text-xs font-bold rounded-xl flex items-center gap-2 self-center sm:self-start hover:scale-[1.02] transition-transform cursor-pointer"
        >
          <FiUser size={15} />
          Edit Profile
        </button>
      </div>
    </motion.div>
  );
};

export default ProfileHeaderCard;
