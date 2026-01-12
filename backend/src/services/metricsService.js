const db = require('../db');

const metricsService = {
  // Log a metric
  async log(endpoint, queryType, executionTimeMs, cacheHit = false) {
    try {
      await db.query(`
        INSERT INTO performance_metrics (endpoint, query_type, execution_time_ms, cache_hit)
        VALUES ($1, $2, $3, $4)
      `, [endpoint, queryType, executionTimeMs, cacheHit]);
    } catch (error) {
      console.error('Error logging metric:', error);
    }
  },

  // Get metrics summary
  async getSummary(timeRange = 1) {
    const result = await db.query(`
      SELECT 
        COUNT(*) as total_requests,
        AVG(execution_time_ms) as avg_execution_time,
        MIN(execution_time_ms) as min_execution_time,
        MAX(execution_time_ms) as max_execution_time,
        COUNT(CASE WHEN cache_hit = true THEN 1 END) as cache_hits,
        COUNT(CASE WHEN cache_hit = false THEN 1 END) as cache_misses,
        ROUND(COUNT(CASE WHEN cache_hit = true THEN 1 END)::numeric / COUNT(*)::numeric * 100, 2) as cache_hit_rate
      FROM performance_metrics
      WHERE timestamp > NOW() - INTERVAL '${timeRange} hours'
    `);

    return result.rows[0];
  },

  // Get metrics by endpoint
  async getByEndpoint(timeRange = 1) {
    const result = await db.query(`
      SELECT 
        endpoint,
        COUNT(*) as request_count,
        AVG(execution_time_ms) as avg_execution_time,
        COUNT(CASE WHEN cache_hit = true THEN 1 END) as cache_hits
      FROM performance_metrics
      WHERE timestamp > NOW() - INTERVAL '${timeRange} hours'
      GROUP BY endpoint
      ORDER BY request_count DESC
    `);

    return result.rows;
  },

  // Get time series data
  async getTimeSeries(intervalMinutes = 5, timeRange = 1) {
    const result = await db.query(`
      SELECT 
        DATE_TRUNC('minute', timestamp) - 
        (EXTRACT(MINUTE FROM timestamp)::int % ${intervalMinutes}) * INTERVAL '1 minute' as time_bucket,
        COUNT(*) as request_count,
        AVG(execution_time_ms) as avg_execution_time,
        COUNT(CASE WHEN cache_hit = true THEN 1 END) as cache_hits
      FROM performance_metrics
      WHERE timestamp > NOW() - INTERVAL '${timeRange} hours'
      GROUP BY time_bucket
      ORDER BY time_bucket DESC
      LIMIT 50
    `);

    return result.rows;
  },

  // Clean old metrics
  async cleanOldMetrics(daysToKeep = 7) {
    const result = await db.query(`
      DELETE FROM performance_metrics
      WHERE timestamp < NOW() - INTERVAL '${daysToKeep} days'
      RETURNING *
    `);

    return result.rowCount;
  },
};

// Middleware to track request performance
const performanceMiddleware = (endpoint, queryType) => {
  return async (req, res, next) => {
    const startTime = Date.now();
    
    // Override res.json to capture when response is sent
    const originalJson = res.json.bind(res);
    res.json = function(data) {
      const executionTime = Date.now() - startTime;
      const cacheHit = data?.data?.fromCache || false;
      
      // Log async (don't wait)
      metricsService.log(endpoint, queryType, executionTime, cacheHit);
      
      return originalJson(data);
    };
    
    next();
  };
};

module.exports = { metricsService, performanceMiddleware };
