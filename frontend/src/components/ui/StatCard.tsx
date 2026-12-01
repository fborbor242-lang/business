import { ReactNode } from 'react';
import clsx from 'clsx';

interface Props {
  label: string;
  value: string | number;
  sub?: string;
  icon?: ReactNode;
  color?: 'blue' | 'cyan' | 'green' | 'red' | 'yellow' | 'purple';
  trend?: { value: number; positive: boolean };
}

const colors = {
  blue: 'bg-cyan-50 text-cyan-600',
  cyan: 'bg-cyan-50 text-cyan-600',
  green: 'bg-emerald-50 text-emerald-600',
  red: 'bg-red-50 text-red-600',
  yellow: 'bg-amber-50 text-amber-600',
  purple: 'bg-purple-50 text-purple-600',
};

export default function StatCard({ label, value, sub, icon, color = 'blue', trend }: Props) {
  return (
    <div className="stat-card border-l-4 border-cyan-400">
      <div className="flex items-start justify-between">
        <span className="stat-label">{label}</span>
        {icon && (
          <div className={clsx('p-2 rounded-lg', colors[color])}>
            {icon}
          </div>
        )}
      </div>
      <div className="stat-value text-cyan-700">{value}</div>
      {sub && <div className="text-xs text-slate-500">{sub}</div>}
      {trend && (
        <div className={clsx('text-xs font-medium', trend.positive ? 'text-emerald-600' : 'text-red-500')}>
          {trend.positive ? '↑' : '↓'} {Math.abs(trend.value)}%
        </div>
      )}
    </div>
  );
}
