// Helper to calculate distance between two lat/lng points in km (Haversine formula)
const getDistanceKm = (point1, point2) => {
  const R = 6371; // Earth ratio km
  const dLat = (point2.lat - point1.lat) * (Math.PI / 180);
  const dLon = (point2.lng - point1.lng) * (Math.PI / 180);
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(point1.lat * (Math.PI/180)) * Math.cos(point2.lat * (Math.PI/180)) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

/**
 * Middleware to flag impossible GPS coordinates or spoofing.
 * For TurfRun, users must be *running*, so speeds over 25 km/h are suspicious.
 */
const validateGPSUpdate = (req, res, next) => {
  const { currentLocation, lastLocation, timeElapsedMs } = req.body;
  
  // If this isn't an update containing these fields, just pass through
  if (!currentLocation || !lastLocation || !timeElapsedMs) {
    return next();
  }

  const distanceKm = getDistanceKm(lastLocation, currentLocation);
  
  // Convert time to hours
  const timeHours = timeElapsedMs / (1000 * 60 * 60);
  
  // speed = distance / time
  const speedKmh = distanceKm / timeHours;

  if (speedKmh > 25) {
    console.warn(`[ANTI-CHEAT] User ${req.user ? req.user.id : 'unknown'} flagged for speed: ${speedKmh.toFixed(2)} km/h`);
    // Depending on strictness, we might log it, shadowban, or reject the update.
    // For now, we inject a flag into the request so downstream logic can ignore the capture
    req.cheatingFlagged = true;
  } else {
    req.cheatingFlagged = false;
  }

  next();
};

module.exports = { validateGPSUpdate, getDistanceKm };
