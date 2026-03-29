import React from 'react';

export const Card = ({ children, className = '', glass = true }) => {
  return (
    <div className={`rounded-2xl p-6 ${glass ? 'glass' : 'bg-surface-light border border-white/5'} ${className}`}>
      {children}
    </div>
  );
};
