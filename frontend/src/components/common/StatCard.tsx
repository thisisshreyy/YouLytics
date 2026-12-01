import React, { ReactNode } from 'react';
import { HelpCircle } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  trend?: {
    value: string;
    isPositive?: boolean;
    label?: string;
  };
  tooltip?: string;
  badge?: {
    text: string;
    variant?: 'violet' | 'amber' | 'emerald' | 'gray';
  };
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  tooltip,
  badge,
}) => {
  const badgeClasses = {
    violet: 'bg-brand-500/10 text-brand-400 border-brand-500/20',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    gray: 'bg-dark-border text-dark-textMuted border-dark-borderLight',
  };

  return (
    <div className="bg-dark-card border border-dark-border rounded-xl p-5 hover:border-dark-borderLight transition-colors">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5 text-xs font-medium text-dark-textMuted uppercase tracking-wider">
          <span>{title}</span>
          {tooltip && (
            <span title={tooltip} className="cursor-help text-dark-textDim hover:text-dark-textMuted">
              <HelpCircle size={13} />
            </span>
          )}
        </div>
        {icon && <div className="p-2 rounded-lg bg-dark-surface border border-dark-border text-brand-400">{icon}</div>}
      </div>

      <div className="flex items-baseline gap-2 mb-1.5">
        <span className="text-2xl font-bold text-white tracking-tight">{value}</span>
        {badge && (
          <span
            className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
              badgeClasses[badge.variant || 'violet']
            }`}
          >
            {badge.text}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-dark-textMuted">
        {subtitle && <span>{subtitle}</span>}
        {trend && (
          <span
            className={`font-medium ${
              trend.isPositive ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {trend.value} {trend.label && <span className="text-dark-textDim">{trend.label}</span>}
          </span>
        )}
      </div>
    </div>
  );
};
