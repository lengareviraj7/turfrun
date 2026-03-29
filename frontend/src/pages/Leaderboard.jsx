import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useMapStore } from '../store/mapStore';
import { Navbar } from '../components/UI/Navbar';
import { Card } from '../components/UI/Card';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const Leaderboard = () => {
  const { city } = useMapStore();
  const [board, setBoard] = useState([]);
  const [type, setType] = useState('city'); // 'city' or 'global'
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBoard = async () => {
      setLoading(true);
      try {
        const endpoint = type === 'city' ? `/leaderboard/city/${city}` : '/leaderboard/global';
        const res = await axios.get(`${API_URL}${endpoint}`);
        setBoard(res.data.leaderboard);
      } catch (err) {
        console.error('Failed to load leaderboard', err);
      }
      setLoading(false);
    };

    fetchBoard();
  }, [type, city]);

  return (
    <div className="min-h-screen bg-surface-darker pt-safe pb-24 flex flex-col items-center overflow-y-auto">
      
      {/* Header */}
      <div className="w-full max-w-md px-6 mt-8 mb-6 sticky top-0 z-10 glass rounded-b-3xl pb-4">
        <h1 className="text-3xl font-black italic tracking-tighter text-white text-center mt-4">LEADERBOARD</h1>
        
        {/* Toggle */}
        <div className="flex bg-surface-dark p-1 rounded-xl mt-6">
          <button 
            onClick={() => setType('city')}
            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${type === 'city' ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30' : 'text-gray-500 hover:text-white'}`}
          >
            {city.toUpperCase()}
          </button>
          <button 
            onClick={() => setType('global')}
            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${type === 'global' ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30' : 'text-gray-500 hover:text-white'}`}
          >
            GLOBAL
          </button>
        </div>
      </div>

      {/* List */}
      <div className="w-full max-w-md px-4 space-y-3">
        {loading ? (
          <div className="text-center text-primary-500 animate-pulse font-bold tracking-widest my-20">LOADING...</div>
        ) : board.length === 0 ? (
          <div className="text-center text-gray-500 my-20">No runners found for this category.</div>
        ) : (
          board.map((user, idx) => (
            <Card key={user.userId || idx} className="flex items-center gap-4 py-4 px-5 border-l-4 border-l-transparent hover:border-l-primary-500 transition-colors">
              <span className={`w-8 font-black italic text-xl ${idx < 3 ? 'text-primary-500' : 'text-gray-600'}`}>
                {user.rank}
              </span>
              
              <img 
                src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.name}`} 
                alt="Avatar" 
                className="w-12 h-12 rounded-[25%] bg-surface-dark object-cover"
              />
              
              <div className="flex-1">
                <p className="font-bold text-white leading-tight">{user.name}</p>
                {type === 'global' && <p className="text-xs text-gray-500 font-semibold">{user.city}</p>}
              </div>

              <div className="text-right">
                <p className="font-black italic text-xl text-white">{user.zonesOwned}</p>
                <p className="text-[10px] text-primary-400 font-bold tracking-widest uppercase">Zones</p>
              </div>
            </Card>
          ))
        )}
      </div>

      <Navbar />
    </div>
  );
};
