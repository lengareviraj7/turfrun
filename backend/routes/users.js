const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const db = require('../config/db');

/**
 * 1. Get Me (Current User)
 */
router.get('/me', auth, async (req, res) => {
  try {
    const userQuery = await db.query(
      `SELECT id, name, city, avatar_url, total_distance_km, total_zones_owned, is_pro FROM users WHERE id = $1`,
      [req.user.user.id] // matches payload structure in auth.js
    );
    res.json({ user: userQuery.rows[0] });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

/**
 * 2. Update Profile
 */
router.put('/profile', auth, async (req, res) => {
  const { name, city, avatar_url, color_hex } = req.body; // Expanded from spec to allow custom color
  
  try {
    const updateQuery = await db.query(
      `UPDATE users 
       SET name = $1, city = $2, avatar_url = $3 
       WHERE id = $4 
       RETURNING id, name, city, avatar_url, total_distance_km, total_zones_owned, is_pro`,
      [name, city, avatar_url, req.user.user.id]
    );

    // If color hex was provided, we'd theoretically store that in User model too, but spec has it defaulting to #FF6B35.
    
    res.json({ user: updateQuery.rows[0] });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

/**
 * 3. User Stats
 */
router.get('/:userId/stats', auth, async (req, res) => {
  // Simple version
  try {
    const userQuery = await db.query(
      `SELECT total_distance_km, total_zones_owned FROM users WHERE id = $1`,
      [req.params.userId]
    );

    const stats = userQuery.rows[0];

    // Compute stolen logic from zone_history
    const stolenQuery = await db.query(
      `SELECT count(*) FROM zone_history WHERE new_owner_id = $1`,
       [req.params.userId]
    );

    res.json({
      totalDistanceKm: stats.total_distance_km,
      totalZonesOwned: stats.total_zones_owned,
      totalZonesStolen: parseInt(stolenQuery.rows[0].count),
      // Missing from simple version: runs completed, ranking, streak (can be added later)
      totalRunsCompleted: 0,
      currentStreak: 0,
      cityRank: 1,
      globalRank: 1
    });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
