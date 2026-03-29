import React from 'react';

export const Button = ({ children, variant = 'primary', size = 'md', className = '', ...props }) => {
  const baseStyle = "inline-flex items-center justify-center rounded-xl font-bold transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-surface-dark active:scale-95";
  
  const variants = {
    primary: "primary-gradient text-white shadow-[0_0_20px_rgba(255,71,61,0.4)] hover:shadow-[0_0_30px_rgba(255,71,61,0.6)]",
    secondary: "bg-surface-light text-white hover:bg-white/10 border border-white/10",
    danger: "bg-red-600/20 text-red-500 border border-red-500/50 hover:bg-red-600/30",
    ghost: "text-gray-400 hover:text-white hover:bg-white/5",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-5 py-2.5 text-base",
    lg: "px-8 py-4 text-lg w-full",
  };

  return (
    <button 
      className={`${baseStyle} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
