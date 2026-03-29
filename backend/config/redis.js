const { createClient } = require('redis');

let redisClient = null;

const initRedis = async () => {
  const redisUrl = process.env.REDIS_URL;

  if (!redisUrl) {
    console.log('⚠️  No REDIS_URL set — running without Redis cache');
    return;
  }

  try {
    redisClient = createClient({
      url: redisUrl,
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 3) {
            console.log('⚠️  Redis: Too many retries, running without cache');
            return false; // Stop reconnecting
          }
          return Math.min(retries * 500, 3000);
        }
      }
    });

    redisClient.on('error', (err) => {
      // Only log once for auth errors, then disable
      if (err.message.includes('WRONGPASS') || err.message.includes('NOAUTH')) {
        console.error('❌ Redis auth failed — running without cache. Check REDIS_URL credentials.');
        redisClient.disconnect().catch(() => {});
        redisClient = null;
      }
    });

    redisClient.on('connect', () => {
      console.log('✅ Connected to Redis');
    });

    await redisClient.connect();
  } catch (err) {
    console.error('❌ Redis connection failed:', err.message);
    console.log('⚠️  Running without Redis cache (app still works, queries hit DB directly)');
    redisClient = null;
  }
};

// Initialize immediately
initRedis();

module.exports = {
  get client() {
    return redisClient;
  },
  get isReady() {
    return redisClient !== null && redisClient.isOpen;
  }
};
