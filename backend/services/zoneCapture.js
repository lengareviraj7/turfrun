const db = require('../config/db');
const redis = require('../config/redis');
const { getIO } = require('../config/socket');

/**
 * Handles the logic when a user passes through a set of H3 cells.
 * Claims empty cells, steals enemy cells, ignores owned cells.
 */
const processZoneCapture = async (userId, userName, userColor, cells, city) => {
  const io = getIO();
  let newZonesCaptured = [];
  let zonesStolen = [];
  let zonesReinforced = [];

  const now = new Date();

  // For each cell the user passed through
  for (const h3Index of cells) {
    // 1. Check current status of the zone
    const currentZoneQuery = await db.query(
      `SELECT * FROM zones WHERE h3_index = $1`,
      [h3Index]
    );

    let zone = currentZoneQuery.rows[0];

    // If zone doesn't exist, create it (EMPTY -> CAPTURED)
    if (!zone) {
      await db.query(
        `INSERT INTO zones (h3_index, owner_id, owner_name, color_hex, captured_at, city) 
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [h3Index, userId, userName, userColor, now, city]
      );
      
      newZonesCaptured.push(h3Index);

      // Emit real-time capture event to everyone in that city
      io.to(city).emit('zone:captured', {
        h3Index,
        newOwnerName: userName,
        newOwnerColor: userColor,
        city
      });
      
    } else {
      // Zone exists. Who owns it?
      if (zone.owner_id === userId) {
        // OWNED -> REINFORCED (just update timestamp so it doesn't expire)
        await db.query(
          `UPDATE zones SET captured_at = $1 WHERE h3_index = $2`,
          [now, h3Index]
        );
        zonesReinforced.push(h3Index);
      } else {
        // ENEMY OWNED -> STOLEN
        const previousOwnerId = zone.owner_id;
        const previousOwnerName = zone.owner_name;

        // 1. Update the Zone
        await db.query(
          `UPDATE zones SET owner_id = $1, owner_name = $2, color_hex = $3, captured_at = $4 WHERE h3_index = $5`,
          [userId, userName, userColor, now, h3Index]
        );

        // 2. Log History
        await db.query(
          `INSERT INTO zone_history (zone_id, previous_owner_id, new_owner_id) VALUES ($1, $2, $3)`,
          [zone.id, previousOwnerId, userId]
        );

        // 3. Create Notification for previous owner
        await db.query(
          `INSERT INTO notifications (user_id, type, message) VALUES ($1, $2, $3)`,
          [previousOwnerId, 'zone_stolen', `Your zone in ${city} was stolen by ${userName}!`]
        );

        zonesStolen.push(h3Index);

        // Emit real-time steal event
        io.to(city).emit('zone:stolen', {
          h3Index,
          stolenFrom: previousOwnerName,
          stolenBy: userName,
          newOwnerColor: userColor,
          city
        });
      }
    }
  }

  // Clear Redis Cache for this city's zones so next fetch is fresh
  try {
    if (redis.isReady) {
       await redis.client.del(`zones:${city}`);
    }
  } catch (e) {
    console.warn("Failed to clear redis cache", e.message);
  }

  return {
    newZonesCaptured,
    zonesStolen,
    zonesReinforced
  };
};

module.exports = { processZoneCapture };
