import React from 'react';
import { motion } from 'framer-motion';
import { FiZap, FiCheck, FiRefreshCw } from 'react-icons/fi';
import { SubscriptionPlan } from '../../styles/designTokens';
import Badge from '../common/Badge';

interface PlanCardProps {
  plan: SubscriptionPlan;
  isActive: boolean;
  isUpdating: boolean;
  onSelect: (planId: SubscriptionPlan['id']) => void;
}

export const PlanCard: React.FC<PlanCardProps> = ({
  plan,
  isActive,
  isUpdating,
  onSelect,
}) => {
  const isPremium = plan.id === 'premium';

  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 350, damping: 25 }}
      className={`relative flex flex-col rounded-3xl p-6 transition-all duration-300 h-full ${
        isActive
          ? 'ring-2 ring-white/20'
          : 'hover:border-white/20'
      }`}
      style={{
        background: isActive
          ? plan.gradient
          : 'rgba(255, 255, 255, 0.03)',
        border: `1px solid ${isActive ? plan.borderColor : 'rgba(255, 255, 255, 0.08)'}`,
        boxShadow: isActive
          ? `0 12px 32px ${plan.shadowColor}`
          : '0 4px 20px rgba(0, 0, 0, 0.25)',
      }}
    >
      {/* Top Accent Gradient Line for Premium */}
      {isPremium && !isActive && (
        <div className="absolute top-0 left-6 right-6 h-[2px] bg-gradient-to-r from-transparent via-cv-gold to-transparent opacity-80" />
      )}

      {/* Badge Banner */}
      <div className="absolute top-5 right-5">
        {isActive ? (
          <Badge variant="success" size="sm">
            Current Plan
          </Badge>
        ) : plan.badge ? (
          <Badge variant="premium" size="sm">
            {plan.badge}
          </Badge>
        ) : null}
      </div>

      {/* Icon */}
      <div
        className="w-10 h-10 rounded-2xl flex items-center justify-center mb-4 flex-shrink-0"
        style={{ background: plan.iconBg, color: plan.iconColor }}
      >
        <FiZap size={18} />
      </div>

      {/* Title & Price */}
      <h3 className="font-black text-xl mb-1 text-white">{plan.label}</h3>
      <div className="flex items-baseline gap-1 mb-2">
        <span
          className="text-3xl font-black tracking-tight"
          style={{ color: plan.color }}
        >
          {plan.price}
        </span>
        <span className="text-xs text-white/50 font-semibold">{plan.period}</span>
      </div>

      <p className="text-xs text-white/60 mb-6 leading-relaxed min-h-[36px]">
        {plan.description}
      </p>

      {/* Features List */}
      <div className="border-t border-white/[0.08] pt-4 mb-6 mt-auto">
        <ul className="space-y-2.5">
          {plan.features.map((feature) => (
            <li
              key={feature}
              className="flex items-center gap-2 text-xs text-white/80 font-medium"
            >
              <FiCheck
                size={14}
                style={{ color: plan.color }}
                className="flex-shrink-0"
              />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Select / Active Button */}
      <button
        disabled={isUpdating || isActive}
        onClick={() => onSelect(plan.id)}
        className="w-full py-3 rounded-2xl text-xs font-extrabold transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-cv-red"
        style={{
          background: isActive
            ? 'rgba(255, 255, 255, 0.15)'
            : 'linear-gradient(135deg, #E50914, #ff3b47)',
          color: '#ffffff',
          boxShadow: isActive ? 'none' : '0 4px 16px rgba(229, 9, 20, 0.35)',
          opacity: isActive ? 0.9 : 1,
        }}
      >
        {isUpdating ? (
          <FiRefreshCw className="animate-spin" size={14} />
        ) : isActive ? (
          '✓ Active Plan'
        ) : (
          `Upgrade to ${plan.label}`
        )}
      </button>
    </motion.div>
  );
};

export default PlanCard;
