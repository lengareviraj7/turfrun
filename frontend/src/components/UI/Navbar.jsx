import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { Map, Trophy, User, Activity } from 'lucide-react';
import { motion } from 'framer-motion';

export const Navbar = ({ onMenuClick }) => {
  const { isAuthenticated } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated) return null;

  const navItems = [
    { path: '/', icon: Map, label: 'Map', isDrawer: false },
    { path: '/leaderboard', icon: Trophy, label: 'Rank', isDrawer: false },
    { path: '/run', icon: Activity, label: 'Run', activeColor: 'text-primary-500', isDrawer: false },
    { path: '#', icon: User, label: 'Status', isDrawer: true },
  ];

  return (
    <motion.nav 
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      className="fixed bottom-0 left-0 right-0 z-[1100] glass-neon border-t border-primary-500/20 pb-safe pt-3 px-6 shadow-[0_-5px_30px_rgba(255,71,61,0.1)]"
    >
      <div className="max-w-md mx-auto flex justify-between items-center pb-2">
        {navItems.map((item, idx) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          
          const content = (
            <motion.div 
               whileTap={{ scale: 0.9 }}
               className={`flex flex-col items-center gap-1.5 transition-all duration-300
                 ${isActive ? (item.activeColor || 'text-white scale-110') : 'text-gray-500 hover:text-gray-300'}
               `}
            >
              <div className={`p-2.5 rounded-2xl ${isActive && item.path === '/run' ? 'primary-gradient shadow-[0_0_20px_rgba(255,71,61,0.6)] text-white' : 'bg-white/5'}`}>
                <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
              </div>
              <span className="text-[10px] font-bold tracking-widest uppercase">{item.label}</span>
            </motion.div>
          );

          if (item.isDrawer) {
            return (
              <button key={idx} onClick={onMenuClick} className="focus:outline-none">
                {content}
              </button>
            );
          }

          return (
            <Link key={item.path} to={item.path}>
              {content}
            </Link>
          );
        })}
      </div>
    </motion.nav>
  );
};
