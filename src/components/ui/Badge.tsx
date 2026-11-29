import React from 'react';

type BadgeVariant = 'priority' | 'status' | 'label';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
}

type ColorMap = Record<string, string>;

const priorityColors: ColorMap = {
  Low: 'bg-slate-100 text-slate-600',
  Medium: 'bg-yellow-100 text-yellow-700',
  High: 'bg-orange-100 text-orange-700',
  Urgent: 'bg-red-100 text-red-700',
};

const statusColors: ColorMap = {
  'To Do': 'bg-slate-100 text-slate-600',
  'In Progress': 'bg-blue-100 text-blue-700',
  Review: 'bg-purple-100 text-purple-700',
  Done: 'bg-green-100 text-green-700',
  // Project statuses
  Active: 'bg-green-100 text-green-700',
  'On Hold': 'bg-yellow-100 text-yellow-700',
  Completed: 'bg-blue-100 text-blue-700',
  Archived: 'bg-slate-100 text-slate-600',
};

const labelColors = 'bg-indigo-100 text-indigo-700';

function getColorClass(label: string, variant?: BadgeVariant): string {
  if (variant === 'priority') {
    return priorityColors[label] ?? 'bg-slate-100 text-slate-600';
  }
  if (variant === 'status') {
    return statusColors[label] ?? 'bg-slate-100 text-slate-600';
  }
  if (variant === 'label') {
    return labelColors;
  }
  // Auto-detect
  if (priorityColors[label]) return priorityColors[label];
  if (statusColors[label]) return statusColors[label];
  return labelColors;
}

const Badge: React.FC<BadgeProps> = ({ label, variant }) => {
  const colorClass = getColorClass(label, variant);
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${colorClass}`}
    >
      {label}
    </span>
  );
};

export default Badge;
