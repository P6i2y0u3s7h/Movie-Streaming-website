import React from 'react';
import { FiMonitor, FiSmartphone, FiTv } from 'react-icons/fi';
import Badge from '../common/Badge';

interface DeviceCardProps {
  deviceName: string;
  deviceType: string;
  lastActive: string;
  isCurrent?: boolean;
  platform?: 'desktop' | 'mobile' | 'tv';
}

export const DeviceCard: React.FC<DeviceCardProps> = ({
  deviceName,
  deviceType,
  lastActive,
  isCurrent = false,
  platform = 'desktop',
}) => {
  const renderIcon = () => {
    switch (platform) {
      case 'mobile':
        return <FiSmartphone size={18} />;
      case 'tv':
        return <FiTv size={18} />;
      default:
        return <FiMonitor size={18} />;
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.06] hover:border-white/[0.12] transition-colors flex items-center justify-between gap-4">
      <div className="flex items-center gap-4 min-w-0">
        <div className="w-10 h-10 rounded-2xl bg-white/[0.06] flex items-center justify-center text-white/70 flex-shrink-0 border border-white/[0.08]">
          {renderIcon()}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-white tracking-wide truncate">{deviceName}</p>
          <p className="text-xs text-white/60 mt-0.5 font-medium truncate">{deviceType}</p>
          <p className="text-[11px] text-white/40 mt-1 font-semibold">{lastActive}</p>
        </div>
      </div>

      <div className="flex-shrink-0">
        {isCurrent ? (
          <Badge variant="success" size="sm">
            Current Device
          </Badge>
        ) : (
          <Badge variant="neutral" size="sm">
            Authorized
          </Badge>
        )}
      </div>
    </div>
  );
};

export default DeviceCard;
