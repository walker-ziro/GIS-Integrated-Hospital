const express = require('express');
const proximityService = require('../services/proximityService');
const { cacheOperations } = require('../cache/redis');
const { performanceMiddleware } = require('../services/metricsService');

const router = express.Router();

// GET /api/proximity/hospital/:id - Find nearest ambulance to a hospital
router.get('/hospital/:id', performanceMiddleware('/api/proximity/hospital/:id', 'nearest_ambulance'), async (req, res) => {
  try {
    const hospitalId = parseInt(req.params.id);
    const useCache = req.query.cache !== 'false';
    const statusFilter = req.query.status || null;
    const radiusMeters = req.query.radius ? parseInt(req.query.radius) : null;

    const result = await proximityService.findNearestAmbulance(hospitalId, {
      useCache,
      statusFilter,
      radiusMeters,
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        error: 'Hospital not found or no ambulances available',
      });
    }

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Error finding nearest ambulance:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to find nearest ambulance',
      message: error.message,
    });
  }
});

// GET /api/proximity/hospital/:id/top - Find top N nearest ambulances
router.get('/hospital/:id/top', performanceMiddleware('/api/proximity/hospital/:id/top', 'top_n_ambulances'), async (req, res) => {
  try {
    const hospitalId = parseInt(req.params.id);
    const limit = parseInt(req.query.limit) || 3;
    const statusFilter = req.query.status || null;
    const radiusMeters = req.query.radius ? parseInt(req.query.radius) : null;

    const ambulances = await proximityService.findTopNearestAmbulances(hospitalId, limit, {
      statusFilter,
      radiusMeters,
    });

    res.json({
      success: true,
      data: {
        hospitalId,
        limit,
        radiusMeters,
        ambulances,
        count: ambulances.length,
      },
    });
  } catch (error) {
    console.error('Error finding top nearest ambulances:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to find nearest ambulances',
      message: error.message,
    });
  }
});

// GET /api/proximity/hospital/:id/radius - Find ambulances within radius
router.get('/hospital/:id/radius', performanceMiddleware('/api/proximity/hospital/:id/radius', 'radius_search'), async (req, res) => {
  try {
    const hospitalId = parseInt(req.params.id);
    const radiusMeters = parseInt(req.query.radius) || 5000;
    const statusFilter = req.query.status || null;

    const ambulances = await proximityService.findAmbulancesWithinRadius(
      hospitalId,
      radiusMeters,
      { statusFilter }
    );

    res.json({
      success: true,
      data: {
        hospitalId,
        radiusMeters,
        ambulances,
        count: ambulances.length,
      },
    });
  } catch (error) {
    console.error('Error finding ambulances in radius:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to find ambulances in radius',
      message: error.message,
    });
  }
});

// GET /api/proximity/matrix - Get full proximity matrix
router.get('/matrix', async (req, res) => {
  try {
    const matrix = await proximityService.getProximityMatrix();
    res.json({
      success: true,
      data: matrix,
    });
  } catch (error) {
    console.error('Error getting proximity matrix:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get proximity matrix',
      message: error.message,
    });
  }
});

// GET /api/proximity/cache/stats - Get cache statistics
router.get('/cache/stats', async (req, res) => {
  try {
    const stats = await cacheOperations.getStats();
    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error('Error getting cache stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get cache stats',
      message: error.message,
    });
  }
});

// POST /api/proximity/cache/invalidate - Invalidate all cache
router.post('/cache/invalidate', async (req, res) => {
  try {
    await proximityService.invalidateCache();
    res.json({
      success: true,
      message: 'Cache invalidated successfully',
    });
  } catch (error) {
    console.error('Error invalidating cache:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to invalidate cache',
      message: error.message,
    });
  }
});

module.exports = router;
