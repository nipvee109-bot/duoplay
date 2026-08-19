import React from 'react';

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular' | 'card';
  width?: string | number;
  height?: string | number;
}

export function Skeleton({
  className = '',
  variant = 'rectangular',
  width,
  height,
}: SkeletonProps) {
  const getVariantStyles = () => {
    switch (variant) {
      case 'circular':
        return 'rounded-full';
      case 'text':
        return 'rounded-md h-4 my-1';
      case 'card':
        return 'rounded-3xl h-36';
      case 'rectangular':
      default:
        return 'rounded-2xl';
    }
  };

  const style: React.CSSProperties = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height,
  };

  return (
    <div
      style={style}
      aria-hidden="true"
      className={`animate-pulse bg-slate-200/80 dark:bg-slate-700/50 ${getVariantStyles()} ${className}`}
    />
  );
}

export function GameCardSkeleton() {
  return (
    <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex flex-col justify-between h-44 animate-pulse">
      <div className="flex items-center gap-3.5">
        <Skeleton variant="circular" width={48} height={48} />
        <div className="flex-1 space-y-2">
          <Skeleton variant="text" width="65%" height={16} />
          <Skeleton variant="text" width="40%" height={12} />
        </div>
      </div>
      <div className="flex items-center justify-between pt-3 border-t border-slate-50">
        <div className="flex gap-2">
          <Skeleton variant="rectangular" width={55} height={22} className="rounded-full" />
          <Skeleton variant="rectangular" width={55} height={22} className="rounded-full" />
        </div>
        <Skeleton variant="rectangular" width={75} height={32} className="rounded-xl" />
      </div>
    </div>
  );
}
