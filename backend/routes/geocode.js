const express = require('express');
const router = express.Router();
const { reverseGeocode, forwardGeocode } = require('../services/geocode');

/**
 * GET /api/geocode/reverse?lat=19.076&lng=72.877
 * Returns city and locality from GPS coordinates using OpenStreetMap Nominatim
 */
router.get('/reverse', async (req, res) => {
  const { lat, lng } = req.query;

  if (!lat || !lng) {
    return res.status(400).json({ error: 'lat and lng query params are required' });
  }

  try {
    const result = await reverseGeocode(parseFloat(lat), parseFloat(lng));
    res.json(result);
  } catch (err) {
    console.error('Reverse geocode error:', err.message);
    res.status(500).json({ error: 'Geocoding failed' });
  }
});

/**
 * GET /api/geocode/search?q=Mumbai
 * Forward geocode a place name to coordinates
 */
router.get('/search', async (req, res) => {
  const { q } = req.query;

  if (!q) {
    return res.status(400).json({ error: 'q query param is required' });
  }

  try {
    const result = await forwardGeocode(q);
    if (!result) {
      return res.status(404).json({ error: 'Location not found' });
    }
    res.json(result);
  } catch (err) {
    console.error('Forward geocode error:', err.message);
    res.status(500).json({ error: 'Geocoding failed' });
  }
});

module.exports = router;
