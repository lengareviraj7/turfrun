import React, { useEffect, useState, useRef } from 'react';
import { useAuthStore } from '../store/authStore';
import { useRunStore } from '../store/runStore';
import { useMapStore } from '../store/mapStore';
import { useGPS } from '../hooks/useGPS';
import { TurfMap } from '../components/Map/TurfMap';
import { Button } from '../components/UI/Button';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Timer, Zap, Route, Activity, Target } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const RunPage = () => {
  const { token, user } = useAuthStore();
  const { city } = useMapStore();
  const navigate = useNavigate();
  
  const { 
    isTracking, 
    runId, 
    currentPath, 
    distanceKm, 
    zonesCapturedSession, 
    zonesStolenSession,
    startRun, 
    endRun, 
    addRoutePoint,
    updateMetrics,
    startTime
  } = useRunStore();

  const { location, error } = useGPS(isTracking);

  // Handle incoming GPS updates
  useEffect(() => {
    if (isTracking && location) {
      addRoutePoint(location);
    }
  }, [location, isTracking, addRoutePoint]);

  // Sync to Backend Periodically (every 10 seconds)
  useEffect(() => {
    if (!isTracking || !runId || currentPath.length < 2) return;

    const syncInterval = setInterval(async () => {
      try {
        const lastLocation = currentPath[currentPath.length - 2];
        const currentLocation = currentPath[currentPath.length - 1];
        
        const res = await axios.post(`${API_URL}/runs/update`, {
          runId,
          city,
          currentLocation,
          lastLocation,
          fullPath: currentPath,
          timeElapsedMs: 10000
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (res.data) {
          updateMetrics(
            distanceKm,
            zonesCapturedSession + (res.data.newZonesCaptured?.length || 0),
            zonesStolenSession + (res.data.zonesStolen?.length || 0)
          );
        }
      } catch (err) {
        console.error('Failed to sync run', err);
      }
    }, 10000);

    return () => clearInterval(syncInterval);
  }, [isTracking, runId, currentPath, city, token, updateMetrics, distanceKm, zonesCapturedSession, zonesStolenSession]);


  const handleStart = async () => {
    const startLoc = location || { lat: 19.0760, lng: 72.8777 }; 
    try {
      const res = await axios.post(`${API_URL}/runs/start`, { city, startLocation: startLoc }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      startRun(res.data.runId);
    } catch (err) {
      console.error('Failed to start run', err);
    }
  };

  const handleEnd = async () => {
    try {
      await axios.post(`${API_URL}/runs/end`, {
        runId,
        city,
        finalPath: currentPath,
        distanceKm,
        totalZonesCaptured: zonesCapturedSession,
        totalZonesStolen: zonesStolenSession
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      endRun();
      navigate('/profile');
    } catch (err) {
      console.error('Failed to end run', err);
    }
  };

  // Elapsed time state for UI
  const [now, setNow] = useState(Date.now());
  
  useEffect(() => {
    let interval;
    if (isTracking && startTime) {
      interval = setInterval(() => setNow(Date.now()), 1000);
    }
    return () => clearInterval(interval);
  }, [isTracking, startTime]);

  const elapsedMs = isTracking && startTime ? now - startTime : 0;
  const elapsedMin = Math.floor(elapsedMs / 60000);
  const elapsedSec = Math.floor((elapsedMs % 60000) / 1000);
  
  // Fake Action Feed for game feel
  const [actionFeed, setActionFeed] = useState(["SYSTEM CHECK OK", "AWAITING MISSION START"]);
  
  useEffect(() => {
    if (isTracking) {
      setActionFeed(["MISSION ACTIVE", "GPS LOCK ACQUIRED"]);
      const t1 = setTimeout(() => setActionFeed(prev => ["ZONE SCAN IN PROGRESS...", ...prev.slice(0, 2)]), 3000);
      return () => clearTimeout(t1);
    } else {
      setActionFeed(["SYSTEM IDLE"]);
    }
  }, [isTracking]);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 1.05 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, y: 50 }}
      transition={{ duration: 0.5, type: 'spring', bounce: 0 }}
      className="relative w-full h-screen bg-surface-darker flex flex-col pt-safe overflow-hidden"
    >
      <div className="flex-1 relative">
        <TurfMap />
        
        {/* Top left HUD - GPS */}
        <motion.div 
          initial={{ x: -50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="absolute top-4 left-4 z-[1000] glass-neon px-3 py-1.5 rounded-xl flex items-center gap-2 border border-primary-500/30 shadow-[0_0_15px_rgba(255,71,61,0.2)]"
        >
          <div className={`w-2.5 h-2.5 rounded-full ${isTracking && !error ? 'bg-green-500 animate-pulse ring-2 ring-green-500/30' : 'bg-red-500'}`} />
          <span className="text-[10px] font-black font-mono tracking-widest text-white/90 uppercase">
            {error ? 'GPS LOS' : isTracking ? 'LOCK ON' : 'STBY'}
          </span>
        </motion.div>

        {/* Top right HUD - Timer with Heartbeat */}
        <AnimatePresence>
          {isTracking && (
            <motion.div 
              initial={{ x: 50, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className={`absolute top-4 right-4 z-[1000] glass-neon px-4 py-2 rounded-xl flex items-center gap-2 border ${elapsedMin >= 5 ? 'border-red-500/50 animate-heartbeat' : 'border-primary-500/30'} shadow-[0_0_15px_rgba(255,71,61,0.2)]`}
            >
              <Timer size={16} className={`${elapsedMin >= 5 ? 'text-red-500' : 'text-primary-400'}`} />
              <span className={`text-base font-black font-mono tracking-wider ${elapsedMin >= 5 ? 'text-red-500 drop-shadow-[0_0_8px_rgba(255,0,0,0.8)]' : 'text-white'}`}>
                {String(elapsedMin).padStart(2, '0')}:{String(elapsedSec).padStart(2, '0')}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Action Feed Terminal */}
        <div className="absolute bottom-6 left-4 right-4 z-[1000] pointer-events-none">
          <div className="flex flex-col gap-1 items-start">
            <AnimatePresence>
              {actionFeed.map((msg, i) => (
                <motion.div 
                  key={msg + i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1 - (i * 0.3), x: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-black/40 backdrop-blur-md border border-white/10 px-3 py-1 rounded-md text-[10px] font-mono font-bold text-primary-300 tracking-wider shadow-[0_0_10px_rgba(0,0,0,0.5)]"
                >
                  &gt; {msg}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Heavy Bottom Dashboard */}
      <motion.div 
        initial={{ y: 200 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', damping: 20, stiffness: 200 }}
        className="glass-neon border-t border-primary-500/30 rounded-t-[2.5rem] shadow-[0_-15px_50px_rgba(0,0,0,0.8)] p-6 pt-8 flex flex-col justify-between z-[1001] bg-surface-darker/95 relative"
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-16 h-1.5 bg-white/20 rounded-full mt-3" />
        
        <div className="grid grid-cols-3 gap-4 text-center text-white mb-8">
          <div className="bg-surface-dark/50 border border-white/5 rounded-2xl p-3 flex flex-col items-center justify-center">
            <Target size={18} className="text-primary-400 mb-1 opacity-80" />
            <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-1">Captured</p>
            <p className="text-3xl font-black italic drop-shadow-[0_0_10px_rgba(255,71,61,0.3)]">{zonesCapturedSession}</p>
          </div>
          <div className="bg-surface-dark/50 border border-white/5 rounded-2xl p-3 flex flex-col items-center justify-center">
            <Zap size={18} className="text-orange-400 mb-1 opacity-80" />
            <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-1">Stolen</p>
            <p className="text-3xl font-black italic text-orange-400 drop-shadow-[0_0_10px_rgba(255,138,0,0.3)]">{zonesStolenSession}</p>
          </div>
          <div className="bg-surface-dark/50 border border-white/5 rounded-2xl p-3 flex flex-col items-center justify-center">
            <Route size={18} className="text-green-400 mb-1 opacity-80" />
            <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-1">KM</p>
            <p className="text-3xl font-black italic drop-shadow-[0_0_10px_rgba(74,222,128,0.3)]">{distanceKm.toFixed(2)}</p>
          </div>
        </div>

        <div className="pb-8">
          {!isTracking ? (
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.95 }}>
              <Button size="lg" className="w-full text-2xl font-black italic tracking-tighter shadow-[0_0_30px_rgba(255,71,61,0.4)] hover:shadow-[0_0_50px_rgba(255,71,61,0.6)] py-6" onClick={handleStart}>
                INITIATE RUN
              </Button>
            </motion.div>
          ) : (
            <HoldToAbortButton onAbort={handleEnd} />
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

const HoldToAbortButton = ({ onAbort }) => {
  const [isHolding, setIsHolding] = useState(false);
  const holdTimeoutRef = useRef(null);

  const handleHoldStart = () => {
    setIsHolding(true);
    holdTimeoutRef.current = setTimeout(() => {
      onAbort();
    }, 1500);
  };

  const handleHoldEnd = () => {
    setIsHolding(false);
    clearTimeout(holdTimeoutRef.current);
  };

  return (
    <motion.div 
      whileHover={{ scale: 1.02 }} 
      whileTap={{ scale: 0.95 }}
      onMouseDown={handleHoldStart}
      onMouseUp={handleHoldEnd}
      onMouseLeave={handleHoldEnd}
      onTouchStart={handleHoldStart}
      onTouchEnd={handleHoldEnd}
      className="relative overflow-hidden w-full rounded-xl flex items-center justify-center bg-red-950/50 border-2 border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.4)] cursor-pointer select-none touch-none py-5"
    >
      <motion.div 
        className="absolute left-0 top-0 bottom-0 bg-red-600 z-0"
        initial={{ width: '0%' }}
        animate={{ width: isHolding ? '100%' : '0%' }}
        transition={{ duration: isHolding ? 1.5 : 0.3, ease: 'linear' }}
      />
      <span className="relative z-10 text-xl font-black italic tracking-wider text-white">
        {isHolding ? 'HOLDING...' : 'HOLD TO ABORT'}
      </span>
    </motion.div>
  );
};
