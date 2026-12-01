import React from 'react';

export const LoadingSkeleton: React.FC<{ rows?: number; height?: string }> = ({
  rows = 4,
  height = 'h-32',
}) => {
  return (
    <div className="space-y-4 animate-pulse">
      <div className={`w-full bg-dark-card/60 rounded-xl border border-dark-border/50 ${height}`} />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-28 bg-dark-card/60 rounded-xl border border-dark-border/50" />
        ))}
      </div>
    </div>
  );
};
