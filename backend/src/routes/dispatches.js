const express = require('express');
const dispatchService = require('../services/dispatchService');

const router = express.Router();

// POST /api/dispatches - Create a dispatch
router.post('/', async (req, res) => {
  try {
    const { hospitalId, ambulanceId, notes } = req.body;
    
    if (!hospitalId || !ambulanceId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: hospitalId, ambulanceId',
      });
    }

    const dispatch = await dispatchService.create(hospitalId, ambulanceId, notes);

    // Emit WebSocket event
    if (req.app.get('io')) {
      req.app.get('io').emit('dispatchCreated', dispatch);
    }

    res.status(201).json({
      success: true,
      data: dispatch,
      message: 'Ambulance dispatched successfully',
    });
  } catch (error) {
    console.error('Error creating dispatch:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create dispatch',
      message: error.message,
    });
  }
});

// GET /api/dispatches - Get all dispatches
router.get('/', async (req, res) => {
  try {
    const filters = {
      status: req.query.status,
      hospitalId: req.query.hospitalId,
      ambulanceId: req.query.ambulanceId,
    };

    const dispatches = await dispatchService.getAll(filters);
    
    res.json({
      success: true,
      data: dispatches,
      count: dispatches.length,
    });
  } catch (error) {
    console.error('Error fetching dispatches:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dispatches',
      message: error.message,
    });
  }
});

// GET /api/dispatches/active - Get active dispatches
router.get('/active', async (req, res) => {
  try {
    const dispatches = await dispatchService.getActive();
    
    res.json({
      success: true,
      data: dispatches,
      count: dispatches.length,
    });
  } catch (error) {
    console.error('Error fetching active dispatches:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch active dispatches',
      message: error.message,
    });
  }
});

// GET /api/dispatches/statistics - Get dispatch statistics
router.get('/statistics', async (req, res) => {
  try {
    const timeRange = parseInt(req.query.hours) || 24;
    const stats = await dispatchService.getStatistics(timeRange);
    
    res.json({
      success: true,
      data: stats,
      timeRange: `${timeRange} hours`,
    });
  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics',
      message: error.message,
    });
  }
});

// GET /api/dispatches/hospital/:id/stats - Get hospital-specific stats
router.get('/hospital/:id/stats', async (req, res) => {
  try {
    const stats = await dispatchService.getHospitalStats(req.params.id);
    
    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error('Error fetching hospital stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch hospital statistics',
      message: error.message,
    });
  }
});

// PUT /api/dispatches/:id/complete - Mark dispatch as completed
router.put('/:id/complete', async (req, res) => {
  try {
    const dispatch = await dispatchService.complete(req.params.id);
    
    if (!dispatch) {
      return res.status(404).json({
        success: false,
        error: 'Dispatch not found',
      });
    }

    // Emit WebSocket event
    if (req.app.get('io')) {
      req.app.get('io').emit('dispatchCompleted', dispatch);
    }

    res.json({
      success: true,
      data: dispatch,
      message: 'Dispatch completed successfully',
    });
  } catch (error) {
    console.error('Error completing dispatch:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to complete dispatch',
      message: error.message,
    });
  }
});

// PUT /api/dispatches/:id/cancel - Cancel a dispatch
router.put('/:id/cancel', async (req, res) => {
  try {
    const dispatch = await dispatchService.cancel(req.params.id);
    
    if (!dispatch) {
      return res.status(404).json({
        success: false,
        error: 'Dispatch not found',
      });
    }

    // Emit WebSocket event
    if (req.app.get('io')) {
      req.app.get('io').emit('dispatchCancelled', dispatch);
    }

    res.json({
      success: true,
      data: dispatch,
      message: 'Dispatch cancelled successfully',
    });
  } catch (error) {
    console.error('Error cancelling dispatch:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to cancel dispatch',
      message: error.message,
    });
  }
});

module.exports = router;
