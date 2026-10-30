import React from 'react';
import { IssuePriority } from '../types';
import { useLanguage } from '../hooks/useLanguage';

interface PriorityBadgeProps {
  priority: IssuePriority;
}

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({ priority }) => {
  const { t } = useLanguage();

  const getStyle = (pr: IssuePriority) => {
    switch (pr) {
      case 'URGENT':
        return 'bg-red-100 text-red-800 border-red-300 font-bold';
      case 'HIGH':
        return 'bg-amber-100 text-amber-800 border-amber-300 font-medium';
      case 'MEDIUM':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'LOW':
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getLabel = (pr: IssuePriority) => {
    const key = `priority${pr}` as any;
    return t(key) || pr;
  };

  return (
    <span className={`inline-flex items-center text-xs px-2 py-0.5 rounded border ${getStyle(priority)}`}>
      {getLabel(priority)}
    </span>
  );
};

