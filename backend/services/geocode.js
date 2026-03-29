/**
 * OpenStreetMap Nominatim Reverse Geocoding Service
 * Free, no API key required.
 * Rate limit: 1 request/second (we should cache results)
 */

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';

/**
 * Reverse geocode coordinates to get city and locality info.
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @returns {Promise<{city: string, locality: string, state: string, display: string}>}
 */
const reverseGeocode = async (lat, lng) => {
  try {
    const url = `${NOMINATIM_URL}/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1`;
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'TurfRunIndia/1.0 (contact@turfrun.in)',
        'Accept-Language': 'en'
      }
    });

    if (!response.ok) {
      throw new Error(`Nominatim HTTP error: ${response.status}`);
    }

    const data = await response.json();
    const address = data.address || {};

    return {
      city: address.city || address.town || address.village || address.county || 'Unknown',
      locality: address.suburb || address.neighbourhood || address.hamlet || '',
      state: address.state || '',
      country: address.country || '',
      display: data.display_name || ''
    };
  } catch (err) {
    console.error('Nominatim geocoding error:', err.message);
    return {
      city: 'Unknown',
      locality: '',
      state: '',
      country: '',
      display: ''
    };
  }
};

/**
 * Forward geocode (search) — city name to coordinates
 * @param {string} query - e.g. "Mumbai" or "Koregaon Park, Pune"
 * @returns {Promise<{lat: number, lng: number, display: string}>}
 */
const forwardGeocode = async (query) => {
  try {
    const url = `${NOMINATIM_URL}/search?format=json&q=${encodeURIComponent(query)}&countrycodes=in&limit=1`;
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'TurfRunIndia/1.0 (contact@turfrun.in)',
        'Accept-Language': 'en'
      }
    });

    if (!response.ok) {
      throw new Error(`Nominatim HTTP error: ${response.status}`);
    }

    const data = await response.json();
    if (data.length === 0) {
      return null;
    }

    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
      display: data[0].display_name
    };
  } catch (err) {
    console.error('Nominatim forward geocoding error:', err.message);
    return null;
  }
};

module.exports = { reverseGeocode, forwardGeocode };
