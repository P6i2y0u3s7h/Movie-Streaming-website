import React from 'react';
import Badge, { BadgeVariant } from '../common/Badge';
import ToggleSwitch from '../common/ToggleSwitch';

interface SettingRowProps {
  label: string;
  description: string;
  badgeText: string;
  badgeVariant?: BadgeVariant;
  icon?: React.ReactNode;
}

export const SettingRow: React.FC<SettingRowProps> = ({
  label,
  description,
  badgeText,
  badgeVariant = 'neutral',
  icon,
}) => {
  return (
    <div className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.03] border border-white/[0.06] hover:border-white/[0.12] transition-colors gap-4">
      <div className="flex items-center gap-3.5 min-w-0">
        {icon && (
          <div className="w-9 h-9 rounded-xl bg-white/[0.06] flex items-center justify-center text-white/70 flex-shrink-0">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm font-bold text-white tracking-wide truncate">{label}</p>
          <p className="text-xs text-white/60 mt-0.5 font-medium leading-normal">{description}</p>
        </div>
      </div>

      <div className="flex-shrink-0">
        <Badge variant={badgeVariant}>{badgeText}</Badge>
      </div>
    </div>
  );
};

interface SettingToggleRowProps {
  label: string;
  description: string;
  active: boolean;
  onToggle: () => void;
  icon?: React.ReactNode;
  id?: string;
}

export const SettingToggleRow: React.FC<SettingToggleRowProps> = ({
  label,
  description,
  active,
  onToggle,
  icon,
  id,
}) => {
  return (
    <div className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.03] border border-white/[0.06] hover:border-white/[0.12] transition-colors gap-4">
      <div className="flex items-center gap-3.5 min-w-0">
        {icon && (
          <div className="w-9 h-9 rounded-xl bg-white/[0.06] flex items-center justify-center text-white/70 flex-shrink-0">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <label htmlFor={id} className="text-sm font-bold text-white tracking-wide cursor-pointer block truncate">
            {label}
          </label>
          <p className="text-xs text-white/60 mt-0.5 font-medium leading-normal">{description}</p>
        </div>
      </div>

      <div className="flex-shrink-0">
        <ToggleSwitch id={id} active={active} onToggle={onToggle} ariaLabel={label} />
      </div>
    </div>
  );
};
