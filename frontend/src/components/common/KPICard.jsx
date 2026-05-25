import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '../../utils/cn';

export default function KPICard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconColor = 'text-primary-600',
  iconBg = 'bg-primary-50 dark:bg-primary-900/30',
  trend,
  trendValue,
  loading = false,
}) {
  const renderTrend = () => {
    if (trend === undefined || trend === null) return null;
    if (trend > 0) {
      return (
        <span className="inline-flex items-center gap-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          <TrendingUp size={12} />
          +{trendValue || trend}%
        </span>
      );
    }
    if (trend < 0) {
      return (
        <span className="inline-flex items-center gap-0.5 text-xs font-medium text-red-500 dark:text-red-400">
          <TrendingDown size={12} />
          {trendValue || trend}%
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-medium text-gray-500">
        <Minus size={12} />
        No change
      </span>
    );
  };

  if (loading) {
    return (
      <div className="card p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-2 flex-1">
            <div className="skeleton h-4 w-24 rounded" />
            <div className="skeleton h-8 w-16 rounded" />
            <div className="skeleton h-3 w-32 rounded" />
          </div>
          <div className="skeleton w-12 h-12 rounded-xl flex-shrink-0" />
        </div>
      </div>
    );
  }

  return (
    <div className="card p-5 hover:shadow-card-hover transition-shadow duration-200">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">{title}</p>
          <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 truncate">{subtitle}</p>
          )}
          {trend !== undefined && (
            <div className="mt-2 flex items-center gap-1.5">
              {renderTrend()}
              <span className="text-xs text-gray-400">vs last year</span>
            </div>
          )}
        </div>

        {Icon && (
          <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0', iconBg)}>
            <Icon className={cn('w-6 h-6', iconColor)} />
          </div>
        )}
      </div>
    </div>
  );
}
