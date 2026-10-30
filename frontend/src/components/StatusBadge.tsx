import React from 'react';
import { IssueStatus } from '../types';
import { useLanguage } from '../hooks/useLanguage';

interface StatusBadgeProps {
  status: IssueStatus;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const { t } = useLanguage();

  const getStyle = (st: IssueStatus) => {
    switch (st) {
      case 'SUBMITTED':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'UNDER_REVIEW':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'VERIFIED':
        return 'bg-teal-50 text-teal-800 border-teal-200';
      case 'PARTNER_MATCHING':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'IN_PROGRESS':
        return 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-1 ring-emerald-400';
      case 'ON_HOLD':
        return 'bg-orange-50 text-orange-800 border-orange-200';
      case 'RESOLVED':
        return 'bg-forest-light/10 text-forest border-forest/30 font-semibold';
      case 'REJECTED':
        return 'bg-rose-50 text-rose-800 border-rose-200';
      case 'DUPLICATE':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getLabel = (st: IssueStatus) => {
    const key = `status${st}` as any;
    return t(key) || st;
  };

  const sizeClasses = size === 'sm' ? 'text-xs px-2.5 py-0.5' : 'text-sm px-3 py-1';

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border ${getStyle(
        status
      )} ${sizeClasses} shadow-sm transition-all`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-80" />
      {getLabel(status)}
    </span>
  );
};

