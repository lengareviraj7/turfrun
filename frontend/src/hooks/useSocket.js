import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useMapStore } from '../store/mapStore';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

const SOCKET_SERVER_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export const useSocket = () => {
  const socketRef = useRef();
  const { city, addZone, updateZone } = useMapStore();
  const { token } = useAuthStore();

  useEffect(() => {
    if (!token) return;

    socketRef.current = io(SOCKET_SERVER_URL, {
      query: { token }
    });

    socketRef.current.on('connect', () => {
      console.log('Connected to socket server');
      toast.success('Live GPS Synchronized', {
        icon: '🟢',
        style: { background: '#052e16', color: '#4ade80', borderColor: '#4ade80' }
      });
      socketRef.current.emit('join_city', city);
    });

    socketRef.current.on('disconnect', () => {
      console.log('Disconnected from socket server');
      toast.error('Network Interrupted. Reconnecting...', {
        icon: '⚠️',
        style: { background: '#450a0a', color: '#f87171', borderColor: '#f87171' }
      });
    });

    socketRef.current.on('zone:captured', (data) => {
      console.log('Live Event: Zone Captured!', data);
      addZone({
        h3_index: data.h3Index,
        owner_name: data.newOwnerName,
        color_hex: data.newOwnerColor,
        is_sponsored: false
      });
    });

    socketRef.current.on('zone:stolen', (data) => {
      console.log('Live Event: Zone Stolen!', data);
      updateZone(data.h3Index, {
        owner_name: data.stolenBy,
        color_hex: data.newOwnerColor
      });
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.emit('leave_city', city);
        socketRef.current.disconnect();
      }
    };
  }, [city, token]);

  return socketRef.current;
};
