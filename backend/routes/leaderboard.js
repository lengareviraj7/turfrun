const express = require('express');
const router = express.Router();
const db = require('../config/db');
const redis = require('../config/redis');

/**
 * 1. Global Leaderboard (Top 100)
 */
router.get('/global', async (req, res) => {
  try {
    // Check Cache
    if (redis.isReady) {
      const cached = await redis.client.get('leaderboard:global');
      if (cached) return res.json({ leaderboard: JSON.parse(cached) });
    }

    // Query DB
    const result = await db.query(
      `SELECT id as "userId", name, avatar_url as avatar, total_zones_owned as "zonesOwned", total_distance_km as "distanceKm", city, 
       RANK() OVER (ORDER BY total_zones_owned DESC) as rank
       FROM users 
       ORDER BY total_zones_owned DESC 
       LIMIT 100`
    );

    // Cache for 60 seconds
    if (redis.isReady) {
      await redis.client.setEx('leaderboard:global', 60, JSON.stringify(result.rows));
    }

    res.json({ leaderboard: result.rows });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

/**
 * 2. City Leaderboard
 */
router.get('/city/:cityName', async (req, res) => {
  const { cityName } = req.params;
  
  try {
    if (redis.isReady) {
      const cached = await redis.client.get(`leaderboard:city:${cityName}`);
      if (cached) return res.json({ leaderboard: JSON.parse(cached) });
    }

    const result = await db.query(
      `SELECT id as "userId", name, avatar_url as avatar, total_zones_owned as "zonesOwned", total_distance_km as "distanceKm", city,
       RANK() OVER (ORDER BY total_zones_owned DESC) as rank
       FROM users 
       WHERE city = $1
       ORDER BY total_zones_owned DESC 
       LIMIT 100`,
       [cityName]
    );

    if (redis.isReady) {
      await redis.client.setEx(`leaderboard:city:${cityName}`, 60, JSON.stringify(result.rows));
    }

    res.json({ leaderboard: result.rows });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
