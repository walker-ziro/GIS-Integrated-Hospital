const { createClient } = require('redis');
require('dotenv').config();

let client = null;
let isConnected = false;

const createRedisClient = async () => {
  if (client && isConnected) {
    return client;
  }

  client = createClient({
    socket: {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
    },
  });

  client.on('error', (err) => {
    console.error('Redis Client Error:', err);
    isConnected = false;
  });

  client.on('connect', () => {
    console.log('Connected to Redis');
    isConnected = true;
  });

  client.on('disconnect', () => {
    console.log('Disconnected from Redis');
    isConnected = false;
  });

  try {
    await client.connect();
  } catch (error) {
    console.error('Failed to connect to Redis:', error);
    isConnected = false;
  }

  return client;
};

const getClient = () => client;
const getConnectionStatus = () => isConnected;

// Cache TTL in seconds (default 5 minutes)
const CACHE_TTL = parseInt(process.env.CACHE_TTL || '300');

// Cache key generator for proximity queries
const getProximityCacheKey = (hospitalId) => `proximity:hospital:${hospitalId}`;

// Cache operations
const cacheOperations = {
  // Get cached proximity result
  async getProximity(hospitalId) {
    if (!isConnected) return null;
    
    try {
      const key = getProximityCacheKey(hospitalId);
      const cached = await client.get(key);
      if (cached) {
        console.log(`Cache HIT for hospital ${hospitalId}`);
        return JSON.parse(cached);
      }
      console.log(`Cache MISS for hospital ${hospitalId}`);
      return null;
    } catch (error) {
      console.error('Redis get error:', error);
      return null;
    }
  },

  // Set proximity result in cache
  async setProximity(hospitalId, data) {
    if (!isConnected) return false;
    
    try {
      const key = getProximityCacheKey(hospitalId);
      await client.setEx(key, CACHE_TTL, JSON.stringify(data));
      console.log(`Cached proximity for hospital ${hospitalId} (TTL: ${CACHE_TTL}s)`);
      return true;
    } catch (error) {
      console.error('Redis set error:', error);
      return false;
    }
  },

  // Invalidate cache for a specific hospital
  async invalidateProximity(hospitalId) {
    if (!isConnected) return false;
    
    try {
      const key = getProximityCacheKey(hospitalId);
      await client.del(key);
      console.log(`Invalidated cache for hospital ${hospitalId}`);
      return true;
    } catch (error) {
      console.error('Redis delete error:', error);
      return false;
    }
  },

  // Invalidate all proximity caches (e.g., when ambulance moves)
  async invalidateAllProximity() {
    if (!isConnected) return false;
    
    try {
      const keys = await client.keys('proximity:hospital:*');
      if (keys.length > 0) {
        await client.del(keys);
        console.log(`Invalidated ${keys.length} proximity cache entries`);
      }
      return true;
    } catch (error) {
      console.error('Redis invalidate all error:', error);
      return false;
    }
  },

  // Get cache statistics
  async getStats() {
    if (!isConnected) return { connected: false };
    
    try {
      const keys = await client.keys('proximity:hospital:*');
      return {
        connected: true,
        cachedHospitals: keys.length,
        ttl: CACHE_TTL,
      };
    } catch (error) {
      console.error('Redis stats error:', error);
      return { connected: false, error: error.message };
    }
  },
};

module.exports = {
  createRedisClient,
  getClient,
  getConnectionStatus,
  cacheOperations,
  CACHE_TTL,
};
