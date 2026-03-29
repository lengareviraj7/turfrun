const express = require('express');
const router = express.Router();
const db = require('../config/db');
const redis = require('../config/redis');

/**
 * Get all zones for a specific city. 
 * Heavy queries like this should be cached in Redis since everyone in the city needs them to render the map.
 */
router.get('/city/:cityName', async (req, res) => {
  const { cityName } = req.params;

  try {
    // 1. Check Cache
    if (redis.isReady) {
      const cachedZones = await redis.client.get(`zones:${cityName}`);
      if (cachedZones) {
        return res.json({ zones: JSON.parse(cachedZones) });
      }
    }

    // 2. Fetch from DB if not in cache (or cache failed)
    const result = await db.query(
      `SELECT h3_index, owner_name, color_hex, captured_at, is_sponsored, sponsor_name, sponsor_logo_url
       FROM zones WHERE city = $1`,
      [cityName]
    );

    // 3. Set Cache for 10 seconds (as requested for high refresh)
    if (redis.isReady) {
      await redis.client.setEx(`zones:${cityName}`, 10, JSON.stringify(result.rows));
    }

    res.json({ zones: result.rows });
  } catch (err) {
    console.error('Fetch Zones error', err.message);
    res.status(500).send('Server Error');
  }
});

/**
 * Get specific zone info
 */
router.get('/:h3Index', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT * FROM zones WHERE h3_index = $1`,
      [req.params.h3Index]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Fetch Single Zone error', err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
