import { useState, useEffect } from 'react';
import { useMapStore } from '../store/mapStore';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/**
 * Auto-detects user's city from GPS position using OpenStreetMap Nominatim
 * (via our backend geocode route).
 * Sets city and mapCenter in the global map store.
 */
export const useGeolocation = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { setCity, setMapCenter, setUserLocation } = useMapStore();

  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setError('Geolocation not supported');
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        // Update user location and map center immediately
        setMapCenter([latitude, longitude]);
        setUserLocation({ lat: latitude, lng: longitude });

        // Reverse geocode to detect city
        try {
          const res = await axios.get(`${API_URL}/geocode/reverse`, {
            params: { lat: latitude, lng: longitude }
          });
          
          if (res.data.city && res.data.city !== 'Unknown') {
            setCity(res.data.city);
          }
        } catch (err) {
          console.warn('City detection failed, using default:', err.message);
          // Keep the default city from store (Mumbai)
        }

        setLoading(false);
      },
      (err) => {
        console.warn('Geolocation error:', err.message);
        setError(err.message);
        setLoading(false);
        // Keep default Mumbai location
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000
      }
    );
  }, [setCity, setMapCenter, setUserLocation]);

  return { loading, error };
};
