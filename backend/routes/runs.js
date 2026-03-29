const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { validateGPSUpdate } = require('../middleware/gpsValidation');
const { getCellsFromPath } = require('../services/h3Service');
const { processZoneCapture } = require('../services/zoneCapture');
const db = require('../config/db');

/**
 * 1. Start a Run
 * Initializes a new run in the database.
 */
router.post('/start', auth, async (req, res) => {
  const { city, startLocation } = req.body;
  
  if (!startLocation || !startLocation.lat || !startLocation.lng) {
    return res.status(400).json({ error: 'Valid start location is required' });
  }

  try {
    const result = await db.query(
      `INSERT INTO runs (user_id, started_at, city, route_geojson) 
       VALUES ($1, NOW(), $2, $3) RETURNING id, started_at`,
      [req.user.user.id, city || 'Unknown', JSON.stringify([{ lat: startLocation.lat, lng: startLocation.lng }])]
    );
    
    res.json({ runId: result.rows[0].id, startedAt: result.rows[0].started_at });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

/**
 * 2. Update Run
 * Live tracking endpoint called continuously (e.g., every 5-10 seconds) during a run.
 */
router.post('/update', auth, validateGPSUpdate, async (req, res) => {
  const { runId, currentLocation, fullPath, city } = req.body;

  if (req.cheatingFlagged) {
    return res.status(400).json({ error: 'GPS spoofing detected (speed too high)' });
  }

  try {
    // 1. Convert GPS points to H3 hex cells
    const cells = getCellsFromPath(fullPath);

    // 2. Process captures
    const captureResult = await processZoneCapture(
      req.user.user.id,
      req.user.user.name,
      req.user.user.color_hex || '#FF6B35', // Assuming user object has this or we provide fallback
      cells,
      city || 'Mumbai'
    );

    // 3. Update the run record (optional based on optimization, mostly we just need the end result)
    // Could save current progress here or defer to /end
    res.json(captureResult);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

/**
 * 3. End Run
 */
router.post('/end', auth, async (req, res) => {
  const { runId, finalPath, distanceKm, totalZonesCaptured, totalZonesStolen, city } = req.body;

  try {
    // Update Run Table
    await db.query(
      `UPDATE runs SET 
        ended_at = NOW(), 
        route_geojson = $1, 
        distance_km = $2, 
        zones_captured = $3, 
        zones_stolen = $4 
       WHERE id = $5 AND user_id = $6`,
      [JSON.stringify(finalPath), distanceKm, totalZonesCaptured, totalZonesStolen, runId, req.user.user.id]
    );

    // Update User Stats (Simplified)
    await db.query(
      `UPDATE users SET 
        total_distance_km = total_distance_km + $1, 
        total_zones_owned = total_zones_owned + $2 
       WHERE id = $3`,
      [distanceKm, totalZonesCaptured + totalZonesStolen, req.user.user.id]
    );
    
    // Future: Check Achievements here

    res.json({
      summary: {
        distanceKm,
        totalZonesCaptured,
        totalZonesStolen
      }
    });

  } catch (err) {
    console.error('End Run error', err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
