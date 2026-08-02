import React from 'react';
import { motion } from 'framer-motion';
import { FiCreditCard } from 'react-icons/fi';
import SectionHeader from './SectionHeader';
import PlanCard from './PlanCard';
import { SUBSCRIPTION_PLANS, SubscriptionPlan } from '../../styles/designTokens';

interface SubscriptionSectionProps {
  currentPlanId: SubscriptionPlan['id'];
  isUpdating: boolean;
  onSelectPlan: (planId: SubscriptionPlan['id']) => void;
}

export const SubscriptionSection: React.FC<SubscriptionSectionProps> = ({
  currentPlanId,
  isUpdating,
  onSelectPlan,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.4 }}
      className="glass rounded-3xl p-6 md:p-8 border border-white/[0.08] shadow-xl"
    >
      <SectionHeader
        icon={<FiCreditCard size={20} />}
        title="Subscription Plan"
        subtitle="Choose or upgrade your streaming membership plan"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
        {SUBSCRIPTION_PLANS.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            isActive={currentPlanId === plan.id}
            isUpdating={isUpdating}
            onSelect={onSelectPlan}
          />
        ))}
      </div>
    </motion.div>
  );
};

export default SubscriptionSection;
