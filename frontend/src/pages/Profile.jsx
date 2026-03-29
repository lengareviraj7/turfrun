import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { Card } from '../components/UI/Card';
import { Button } from '../components/UI/Button';
import { Navbar } from '../components/UI/Navbar';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const Profile = () => {
  const { user, token, logout } = useAuthStore();
  const [stats, setStats] = useState(null);
  
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await axios.get(`${API_URL}/users/${user.id}/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setStats(res.data);
      } catch (err) {
        console.error('Failed to load stats', err);
      }
    };
    
    if (user && token) {
      fetchStats();
    }
  }, [user, token]);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-surface-darker pt-safe pb-24 px-6 overflow-y-auto">
      {/* Header Profile Info */}
      <div className="flex items-center gap-6 mt-8 mb-10">
        <div className="w-24 h-24 rounded-[30%] bg-gradient-to-tr from-primary-600 to-orange-400 p-1 shadow-xl">
          <img 
            src={user.avatar_url || "https://api.dicebear.com/7.x/avataaars/svg?seed=" + user.name} 
            alt="Avatar" 
            className="w-full h-full rounded-[28%] object-cover bg-surface-darker"
          />
        </div>
        <div>
          <h1 className="text-3xl font-black italic tracking-tighter text-white">{user.name}</h1>
          <p className="text-gray-400 font-semibold">{user.city} • <span className={user.is_pro ? "text-primary-400 font-bold" : ""}>{user.is_pro ? "PRO" : "Free"}</span></p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 mb-10">
        <Card className="flex flex-col items-center justify-center p-6 text-center border-t-2 border-t-primary-500">
          <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">Distance</p>
          <div className="text-4xl font-black italic">
            {(stats?.totalDistanceKm || 0).toFixed(1)}<span className="text-sm">km</span>
          </div>
        </Card>
        
        <Card className="flex flex-col items-center justify-center p-6 text-center border-t-2 border-t-orange-400">
          <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">Zones Owned</p>
          <div className="text-4xl font-black italic">
            {stats?.totalZonesOwned || 0}
          </div>
        </Card>

        <Card className="flex flex-col items-center justify-center p-6 text-center">
          <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">Zones Stolen</p>
          <div className="text-2xl font-black italic text-red-400">
            {stats?.totalZonesStolen || 0}
          </div>
        </Card>
        
        <Card className="flex flex-col items-center justify-center p-6 text-center">
          <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">Global Rank</p>
          <div className="text-2xl font-black italic text-gray-300">
            #{stats?.globalRank || '-'}
          </div>
        </Card>
      </div>

      {/* Achievements / Progression (Placeholder) */}
      <Card className="mb-10 bg-gradient-to-br from-surface-light to-surface-darker">
        <h3 className="text-lg font-bold text-white mb-4 italic tracking-tight">Recent Achievements</h3>
        <div className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar">
          {[1,2,3].map(i => (
             <div key={i} className="min-w-24 h-24 rounded-2xl bg-surface-darker border border-white/5 flex flex-col items-center justify-center opacity-50">
               <span className="text-3xl mb-1">🏆</span>
               <span className="text-[10px] text-gray-500 font-black">LOCKED</span>
             </div>
          ))}
        </div>
      </Card>

      <Button variant="ghost" className="w-full font-semibold border border-white/10" onClick={logout}>
        Sign Out
      </Button>

      <Navbar />
    </div>
  );
};
