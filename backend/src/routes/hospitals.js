const express = require('express');
const hospitalService = require('../services/hospitalService');

const router = express.Router();

// GET /api/hospitals - Get all hospitals
router.get('/', async (req, res) => {
  try {
    const hospitals = await hospitalService.getAll();
    res.json({
      success: true,
      data: hospitals,
      count: hospitals.length,
    });
  } catch (error) {
    console.error('Error fetching hospitals:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch hospitals',
      message: error.message,
    });
  }
});

// GET /api/hospitals/:id - Get a specific hospital
router.get('/:id', async (req, res) => {
  try {
    const hospital = await hospitalService.getById(req.params.id);
    if (!hospital) {
      return res.status(404).json({
        success: false,
        error: 'Hospital not found',
      });
    }
    res.json({
      success: true,
      data: hospital,
    });
  } catch (error) {
    console.error('Error fetching hospital:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch hospital',
      message: error.message,
    });
  }
});

// POST /api/hospitals - Create a new hospital
router.post('/', async (req, res) => {
  try {
    const { name, address, longitude, latitude, capacity, emergency_services } = req.body;
    
    if (!name || longitude === undefined || latitude === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, longitude, latitude',
      });
    }

    const hospital = await hospitalService.create({
      name,
      address,
      longitude,
      latitude,
      capacity,
      emergency_services,
    });

    res.status(201).json({
      success: true,
      data: hospital,
    });
  } catch (error) {
    console.error('Error creating hospital:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create hospital',
      message: error.message,
    });
  }
});

// PUT /api/hospitals/:id - Update a hospital
router.put('/:id', async (req, res) => {
  try {
    const hospital = await hospitalService.update(req.params.id, req.body);
    if (!hospital) {
      return res.status(404).json({
        success: false,
        error: 'Hospital not found',
      });
    }
    res.json({
      success: true,
      data: hospital,
    });
  } catch (error) {
    console.error('Error updating hospital:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update hospital',
      message: error.message,
    });
  }
});

// DELETE /api/hospitals/:id - Delete a hospital
router.delete('/:id', async (req, res) => {
  try {
    const result = await hospitalService.delete(req.params.id);
    if (!result) {
      return res.status(404).json({
        success: false,
        error: 'Hospital not found',
      });
    }
    res.json({
      success: true,
      message: 'Hospital deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting hospital:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete hospital',
      message: error.message,
    });
  }
});

module.exports = router;
