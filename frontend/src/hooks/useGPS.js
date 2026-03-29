import { useState, useEffect } from 'react';

export const useGPS = (isTracking) => {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let watchId;
    if (isTracking && 'geolocation' in navigator) {
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude, accuracy, speed } = position.coords;
          setLocation({
            lat: latitude,
            lng: longitude,
            accuracy,
            speed,
            timestamp: position.timestamp
          });
          setError(null);
        },
        (err) => {
          setError(err.message);
        },
        {
          enableHighAccuracy: true,
          maximumAge: 10000,
          timeout: 5000
        }
      );
    } else if (!isTracking) {
      if (watchId) navigator.geolocation.clearWatch(watchId);
      setLocation(null);
    }

    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId);
    };
  }, [isTracking]);

  return { location, error };
};
