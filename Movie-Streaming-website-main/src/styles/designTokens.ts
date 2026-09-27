/* ─── CineVault Design Tokens & Subscription Definitions ──────────────── */

export const DESIGN_TOKENS = {
  colors: {
    bgDark: '#0A0A0F',
    surfaceDark: '#141420',
    cardGlass: 'rgba(255, 255, 255, 0.03)',
    cardGlassHover: 'rgba(255, 255, 255, 0.06)',
    borderSubtle: 'rgba(255, 255, 255, 0.08)',
    borderHover: 'rgba(255, 255, 255, 0.16)',
    primaryRed: '#E50914',
    primaryRedGlow: 'rgba(229, 9, 20, 0.25)',
    accentGold: '#F5C518',
    accentGoldGlow: 'rgba(245, 197, 24, 0.2)',
    successGreen: '#22C55E',
    warningGold: '#F59E0B',
    dangerRed: '#EF4444',
    textPrimary: '#FFFFFF',
    textSecondary: 'rgba(255, 255, 255, 0.70)',
    textMuted: 'rgba(255, 255, 255, 0.50)',
  },
  spacing: {
    xs: '8px',   // 0.5rem
    sm: '16px',  // 1.0rem
    md: '24px',  // 1.5rem
    lg: '32px',  // 2.0rem
    xl: '48px',  // 3.0rem
    xxl: '64px', // 4.0rem
  },
  radii: {
    sm: '12px',
    md: '16px',
    lg: '24px',
    full: '9999px',
  },
} as const;

export interface SubscriptionPlan {
  id: 'free' | 'basic' | 'standard' | 'premium';
  label: string;
  price: string;
  period: string;
  description: string;
  badge?: string;
  color: string;
  borderColor: string;
  shadowColor: string;
  badgeBg: string;
  badgeTextColor?: string;
  iconColor: string;
  iconBg: string;
  gradient: string;
  features: string[];
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'free',
    label: 'Free',
    price: '$0',
    period: '/mo',
    description: 'Ad-supported SD streaming for lightweight viewing on 1 device screen',
    color: '#9CA3AF',
    borderColor: 'rgba(156, 163, 175, 0.3)',
    shadowColor: 'rgba(156, 163, 175, 0.12)',
    badgeBg: 'rgba(156, 163, 175, 0.15)',
    iconColor: '#9CA3AF',
    iconBg: 'rgba(156, 163, 175, 0.12)',
    gradient: 'linear-gradient(135deg, rgba(55, 65, 81, 0.4), rgba(31, 41, 55, 0.6))',
    features: ['Ad-supported movies', '480p SD resolution', '1 active screen', 'Standard library access'],
  },
  {
    id: 'basic',
    label: 'Basic',
    price: '$6.99',
    period: '/mo',
    description: '100% Ad-free HD viewing on a single screen with full catalog access',
    color: '#60A5FA',
    borderColor: 'rgba(59, 130, 246, 0.35)',
    shadowColor: 'rgba(59, 130, 246, 0.15)',
    badgeBg: 'rgba(59, 130, 246, 0.15)',
    iconColor: '#60A5FA',
    iconBg: 'rgba(59, 130, 246, 0.15)',
    gradient: 'linear-gradient(135deg, rgba(29, 78, 216, 0.35), rgba(30, 58, 138, 0.5))',
    features: ['100% Ad-free streaming', '720p HD resolution', '1 active screen', 'Full movie & TV catalog'],
  },
  {
    id: 'standard',
    label: 'Standard',
    price: '$13.99',
    period: '/mo',
    description: 'Full HD 1080p quality, 2 simultaneous screens, and offline mobile downloads',
    color: '#A78BFA',
    borderColor: 'rgba(139, 92, 246, 0.35)',
    shadowColor: 'rgba(139, 92, 246, 0.15)',
    badgeBg: 'rgba(139, 92, 246, 0.15)',
    iconColor: '#A78BFA',
    iconBg: 'rgba(139, 92, 246, 0.15)',
    gradient: 'linear-gradient(135deg, rgba(124, 58, 237, 0.35), rgba(76, 29, 149, 0.5))',
    features: ['Ad-free streaming', '1080p Full HD quality', '2 simultaneous screens', 'Offline mobile downloads'],
  },
  {
    id: 'premium',
    label: 'Premium',
    price: '$19.99',
    period: '/mo',
    description: 'Ultra HD 4K + HDR, Dolby Atmos spatial audio, and 4 concurrent device screens',
    badge: 'MOST POPULAR',
    color: '#F5C518',
    borderColor: 'rgba(245, 197, 24, 0.5)',
    shadowColor: 'rgba(245, 197, 24, 0.22)',
    badgeBg: '#F5C518',
    badgeTextColor: '#000000',
    iconColor: '#F5C518',
    iconBg: 'rgba(245, 197, 24, 0.15)',
    gradient: 'linear-gradient(135deg, rgba(217, 119, 6, 0.45), rgba(120, 53, 15, 0.6))',
    features: ['Ultra HD 4K + HDR', 'Dolby Atmos & Spatial Audio', '4 simultaneous screens', 'Unlimited offline downloads'],
  },
];
