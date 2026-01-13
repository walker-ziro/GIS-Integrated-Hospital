const express = require('express');
const ambulanceService = require('../services/ambulanceService');
const proximityService = require('../services/proximityService');

const router = express.Router();

// GET /api/ambulances - Get all ambulances
router.get('/', async (req, res) => {
  try {
    const ambulances = await ambulanceService.getAll();
    res.json({
      success: true,
      data: ambulances,
      count: ambulances.length,
    });
  } catch (error) {
    console.error('Error fetching ambulances:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch ambulances',
      message: error.message,
    });
  }
});

// GET /api/ambulances/:id - Get a specific ambulance
router.get('/:id', async (req, res) => {
  try {
    const ambulance = await ambulanceService.getById(req.params.id);
    if (!ambulance) {
      return res.status(404).json({
        success: false,
        error: 'Ambulance not found',
      });
    }
    res.json({
      success: true,
      data: ambulance,
    });
  } catch (error) {
    console.error('Error fetching ambulance:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch ambulance',
      message: error.message,
    });
  }
});

// POST /api/ambulances - Create a new ambulance
router.post('/', async (req, res) => {
  try {
    const { unit_number, status, longitude, latitude } = req.body;
    
    if (!unit_number || longitude === undefined || latitude === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: unit_number, longitude, latitude',
      });
    }

    const ambulance = await ambulanceService.create({
      unit_number,
      status,
      longitude,
      latitude,
    });

    // Invalidate proximity cache since we have a new ambulance
    await proximityService.invalidateCache();

    // Emit WebSocket event if available
    if (req.app.get('io')) {
      req.app.get('io').emit('ambulanceCreated', ambulance);
    }

    res.status(201).json({
      success: true,
      data: ambulance,
    });
  } catch (error) {
    console.error('Error creating ambulance:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create ambulance',
      message: error.message,
    });
  }
});

// PUT /api/ambulances/:id - Update ambulance (unified endpoint)
router.put('/:id', async (req, res) => {
  try {
    const { unit_number, status, longitude, latitude } = req.body;
    const updates = {};
    
    if (unit_number !== undefined) updates.unit_number = unit_number;
    if (status !== undefined) updates.status = status;
    if (longitude !== undefined && latitude !== undefined) {
      updates.longitude = longitude;
      updates.latitude = latitude;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No fields to update',
      });
    }

    const ambulance = await ambulanceService.update(req.params.id, updates);

    if (!ambulance) {
      return res.status(404).json({
        success: false,
        error: 'Ambulance not found',
      });
    }

    // Invalidate proximity cache if position changed
    if (updates.longitude !== undefined || updates.latitude !== undefined) {
      await proximityService.invalidateCache();
    }

    // Emit WebSocket event if available
    if (req.app.get('io')) {
      req.app.get('io').emit('ambulanceUpdated', ambulance);
    }

    res.json({
      success: true,
      data: ambulance,
      message: 'Ambulance updated successfully',
    });
  } catch (error) {
    console.error('Error updating ambulance:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update ambulance',
      message: error.message,
    });
  }
});

// PUT /api/ambulances/:id/position - Update ambulance position
router.put('/:id/position', async (req, res) => {
  try {
    const { longitude, latitude } = req.body;
    
    if (longitude === undefined || latitude === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: longitude, latitude',
      });
    }

    const ambulance = await ambulanceService.updatePosition(
      req.params.id,
      longitude,
      latitude
    );

    if (!ambulance) {
      return res.status(404).json({
        success: false,
        error: 'Ambulance not found',
      });
    }

    // Invalidate proximity cache since ambulance moved
    await proximityService.invalidateCache();

    // Emit WebSocket event if available
    if (req.app.get('io')) {
      req.app.get('io').emit('ambulanceUpdated', ambulance);
    }

    res.json({
      success: true,
      data: ambulance,
      message: 'Position updated successfully',
    });
  } catch (error) {
    console.error('Error updating ambulance position:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update ambulance position',
      message: error.message,
    });
  }
});

// PUT /api/ambulances/:id/status - Update ambulance status
router.put('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!status) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: status',
      });
    }

    const validStatuses = ['available', 'en-route', 'busy', 'offline'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
      });
    }

    const ambulance = await ambulanceService.updateStatus(req.params.id, status);

    if (!ambulance) {
      return res.status(404).json({
        success: false,
        error: 'Ambulance not found',
      });
    }

    // Emit WebSocket event if available
    if (req.app.get('io')) {
      req.app.get('io').emit('ambulanceUpdated', ambulance);
    }

    res.json({
      success: true,
      data: ambulance,
      message: 'Status updated successfully',
    });
  } catch (error) {
    console.error('Error updating ambulance status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update ambulance status',
      message: error.message,
    });
  }
});

// POST /api/ambulances/simulate - Simulate movement for all ambulances
router.post('/simulate', async (req, res) => {
  try {
    const ambulances = await ambulanceService.simulateMovement();

    // Invalidate proximity cache since ambulances moved
    await proximityService.invalidateCache();

    // Emit WebSocket event if available
    if (req.app.get('io')) {
      req.app.get('io').emit('ambulancesUpdated', ambulances);
    }

    res.json({
      success: true,
      data: ambulances,
      message: 'Simulated movement for all ambulances',
    });
  } catch (error) {
    console.error('Error simulating ambulance movement:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to simulate ambulance movement',
      message: error.message,
    });
  }
});

// DELETE /api/ambulances/:id - Delete an ambulance
router.delete('/:id', async (req, res) => {
  try {
    const result = await ambulanceService.delete(req.params.id);
    if (!result) {
      return res.status(404).json({
        success: false,
        error: 'Ambulance not found',
      });
    }

    // Invalidate proximity cache
    await proximityService.invalidateCache();

    // Emit WebSocket event if available
    if (req.app.get('io')) {
      req.app.get('io').emit('ambulanceDeleted', { id: req.params.id });
    }

    res.json({
      success: true,
      message: 'Ambulance deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting ambulance:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete ambulance',
      message: error.message,
    });
  }
});

module.exports = router;
