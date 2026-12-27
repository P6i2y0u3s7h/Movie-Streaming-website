export type EffectiveConnectionType = 'slow-2g' | '2g' | '3g' | '4g' | 'unknown';

export interface NetworkInformationLike extends EventTarget {
  effectiveType?: EffectiveConnectionType;
  saveData?: boolean;
  downlink?: number;
  rtt?: number;
}

export interface NetworkProfile {
  isOnline: boolean;
  isSlowConnection: boolean;
  effectiveType: EffectiveConnectionType;
  saveData: boolean;
  posterSize: 'w185' | 'w342' | 'w500';
  backdropSize: 'w300' | 'w780' | 'w1280';
  initialRowCards: number;
}

export const getNetworkConnection = (): NetworkInformationLike | null => {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & {
    connection?: NetworkInformationLike;
    mozConnection?: NetworkInformationLike;
    webkitConnection?: NetworkInformationLike;
  };
  return nav.connection || nav.mozConnection || nav.webkitConnection || null;
};

export const getNetworkProfile = (): NetworkProfile => {
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  const conn = getNetworkConnection();
  const effectiveType: EffectiveConnectionType = conn?.effectiveType || 'unknown';
  const saveData = Boolean(conn?.saveData);
  const downlink = typeof conn?.downlink === 'number' ? conn.downlink : undefined;

  const isVerySlow =
    saveData || effectiveType === 'slow-2g' || effectiveType === '2g';
  const isModerateSlow =
    effectiveType === '3g' || (downlink !== undefined && downlink > 0 && downlink < 1.5);

  const isSlowConnection = isVerySlow || isModerateSlow;

  const posterSize: NetworkProfile['posterSize'] = isVerySlow
    ? 'w185'
    : isModerateSlow
      ? 'w342'
      : 'w500';

  const backdropSize: NetworkProfile['backdropSize'] = isVerySlow
    ? 'w300'
    : isModerateSlow
      ? 'w780'
      : 'w1280';

  return {
    isOnline,
    isSlowConnection,
    effectiveType,
    saveData,
    posterSize,
    backdropSize,
    initialRowCards: isSlowConnection ? 8 : 20,
  };
};
