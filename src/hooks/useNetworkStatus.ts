import { useEffect, useState } from 'react';
import {
  getNetworkConnection,
  getNetworkProfile,
  type NetworkProfile,
} from '../utils/network';

export const useNetworkStatus = (): NetworkProfile => {
  const [profile, setProfile] = useState<NetworkProfile>(() => getNetworkProfile());

  useEffect(() => {
    const update = () => setProfile(getNetworkProfile());

    window.addEventListener('online', update);
    window.addEventListener('offline', update);

    const conn = getNetworkConnection();
    conn?.addEventListener?.('change', update);

    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
      conn?.removeEventListener?.('change', update);
    };
  }, []);

  return profile;
};

export default useNetworkStatus;
