import React from 'react';

type ProgressBarSize = 'sm' | 'md';

interface ProgressBarProps {
  value: number; // 0-100
  color?: string;
  size?: ProgressBarSize;
  showLabel?: boolean;
}

const heightClasses: Record<ProgressBarSize, string> = {
  sm: 'h-1.5',
  md: 'h-2.5',
};

const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  color = 'bg-blue-600',
  size = 'md',
  showLabel = true,
}) => {
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between items-center mb-1">
          <span className="text-xs text-slate-500">Progress</span>
          <span className="text-xs font-medium text-slate-700">{clamped}%</span>
        </div>
      )}
      <div
        className={`w-full bg-slate-100 rounded-full overflow-hidden ${heightClasses[size]}`}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`${color} ${heightClasses[size]} rounded-full transition-all duration-300`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
};

export default ProgressBar;
