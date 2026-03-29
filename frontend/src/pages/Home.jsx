import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { useMapStore } from '../store/mapStore';
import { useSocket } from '../hooks/useSocket';
import { useGeolocation } from '../hooks/useGeolocation';
import { TurfMap } from '../components/Map/TurfMap';
import { Navbar } from '../components/UI/Navbar';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { MapPin, Navigation, ChevronUp, Activity, Shield, Zap, Trophy } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const Home = () => {
  const { user } = useAuthStore();
  const { city, setZones, isFetchingZones, setFetchingZones } = useMapStore();
  
  // Auto-detect city from GPS
  const { loading: geoLoading, error: geoError } = useGeolocation();
  
  // Initialize socket for live map updates
  useSocket();

  useEffect(() => {
    const fetchCityZones = async () => {
      setFetchingZones(true);
      try {
        const res = await axios.get(`${API_URL}/zones/city/${city}`);
        setZones(res.data.zones);
      } catch (err) {
        console.error('Failed to load zones:', err);
      }
      setFetchingZones(false);
    };

    if (city) {
      fetchCityZones();
    }
  }, [city, setZones, setFetchingZones]);

  // Add a state for drawer
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.4 }}
      className="relative w-full h-screen bg-surface-darker overflow-hidden"
    >
      {/* Background Map layer */}
      <div className="absolute inset-0 pb-20">
        <TurfMap />
      </div>

      {/* Top HUD Overlay */}
      <motion.div 
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.2 }}
        className="absolute top-0 left-0 right-0 z-[1000] glass-neon rounded-b-3xl px-6 pt-safe pb-4 shadow-xl border-b border-primary-500/20"
      >
        <div className="flex justify-between items-end mt-4">
          <div>
            <div className="flex items-center gap-1.5 mb-1 bg-surface-darker/50 px-2 py-1 rounded-full border border-white/10 w-max">
              <MapPin size={12} className="text-primary-400" />
              <p className="text-gray-300 text-xs font-semibold tracking-wider uppercase">
                {geoLoading ? 'Detecting...' : 'Sector Active'}
              </p>
            </div>
            <h1 className="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-primary-400 to-orange-400 drop-shadow-md">
              {city || 'SCANNING...'}
            </h1>
          </div>
          <div className="text-right flex flex-col items-end">
            <div className="flex items-center gap-2 mb-1">
               <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse ring-2 ring-green-500/30"></span>
               <p className="text-gray-400 text-xs font-bold tracking-widest uppercase">Agent</p>
            </div>
            <p className="font-black italic text-xl tracking-tight text-white">{user?.name || 'Runner'}</p>
          </div>
        </div>
        
        <AnimatePresence>
          {(isFetchingZones || geoLoading) && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: '4px' }}
              exit={{ opacity: 0, height: 0 }}
              className="absolute bottom-0 left-0 w-full bg-white/5 overflow-hidden rounded-full"
            >
               <div className="h-full bg-primary-500 w-1/3 animate-[slide_1.5s_ease-in-out_infinite] shadow-[0_0_10px_#ff473d]" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Quick Action Overlay (Start Run CTA) */}
      <motion.div 
        initial={{ scale: 0, y: 50 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20, delay: 0.4 }}
        className="absolute bottom-28 left-0 right-0 z-[1000] pointer-events-none flex flex-col items-center"
      >
        <Link 
          to="/run" 
          className="pointer-events-auto relative group flex flex-col items-center"
        >
          <div className="absolute inset-0 bg-primary-500/30 rounded-full blur-xl scale-75 group-hover:scale-110 animate-neon-pulse transition-transform duration-500"></div>
          <motion.div 
            whileHover={{ scale: 1.05 }} 
            whileTap={{ scale: 0.9 }}
            className="shadow-[0_0_40px_rgba(255,71,61,0.6)] bg-gradient-to-br from-primary-500 via-primary-600 to-orange-600 border-2 border-primary-300/50 rounded-full w-24 h-24 flex items-center justify-center text-white z-10"
          >
            <Navigation size={36} className="drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)] fill-white/20" />
          </motion.div>
          <div className="mt-4 bg-surface-darker/80 backdrop-blur-md border border-white/10 px-4 py-1.5 rounded-full">
            <p className="text-xs text-primary-300 font-extrabold tracking-[0.2em] uppercase origin-center">Launch Mission</p>
          </div>
        </Link>
      </motion.div>

      {/* Player Stats Bottom Drawer */}
      <AnimatePresence>
        {isDrawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDrawerOpen(false)}
              className="absolute inset-0 bg-black/60 z-[1050] backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              drag="y"
              dragConstraints={{ top: 0 }}
              dragElastic={0.2}
              onDragEnd={(e, info) => {
                if (info.offset.y > 100) setIsDrawerOpen(false);
              }}
              className="absolute bottom-0 left-0 right-0 z-[1100] bg-surface-darker border-t border-white/10 rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.5)] pt-2 pb-24 px-6"
            >
              <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mb-6" />
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-black italic tracking-tight text-white">AGENT STATUS</h2>
                <div className="px-3 py-1 rounded-full bg-primary-500/20 border border-primary-500/50 text-primary-400 text-xs font-bold tracking-widest uppercase shadow-[0_0_10px_rgba(255,71,61,0.2)]">
                  Level {user?.level || 1}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-surface-dark border border-white/5 rounded-2xl p-4 relative overflow-hidden group">
                  <div className="absolute inset-0 bg-gradient-to-br from-primary-500/5 to-transparent pointer-events-none" />
                  <Trophy size={20} className="text-primary-400 mb-2 opacity-80" />
                  <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Total Score</p>
                  <p className="text-2xl font-black text-white">{user?.score || 0}</p>
                </div>
                <div className="bg-surface-dark border border-white/5 rounded-2xl p-4 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 to-transparent pointer-events-none" />
                  <Shield size={20} className="text-orange-400 mb-2 opacity-80" />
                  <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Turfs Held</p>
                  <p className="text-2xl font-black text-white">{user?.stats?.zones_captured || 0}</p>
                </div>
                <div className="bg-surface-dark border border-white/5 rounded-2xl p-4 relative overflow-hidden">
                   <Zap size={20} className="text-yellow-400 mb-2 opacity-80" />
                   <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Max Streak</p>
                   <p className="text-2xl font-black text-white">{user?.stats?.highest_streak || 0}</p>
                </div>
                <div className="bg-surface-dark border border-white/5 rounded-2xl p-4 relative overflow-hidden">
                   <Activity size={20} className="text-green-400 mb-2 opacity-80" />
                   <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Total Runs</p>
                   <p className="text-2xl font-black text-white">{user?.stats?.total_runs || 0}</p>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <Navbar onMenuClick={() => setIsDrawerOpen(true)} />
    </motion.div>
  );
};
