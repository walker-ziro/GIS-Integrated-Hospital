const express = require('express');
const { metricsService } = require('../services/metricsService');

const router = express.Router();

// GET /api/metrics/summary - Get metrics summary
router.get('/summary', async (req, res) => {
  try {
    const timeRange = parseInt(req.query.hours) || 1;
    const summary = await metricsService.getSummary(timeRange);
    
    res.json({
      success: true,
      data: summary,
      timeRange: `${timeRange} hours`,
    });
  } catch (error) {
    console.error('Error fetching metrics summary:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch metrics summary',
      message: error.message,
    });
  }
});

// GET /api/metrics/endpoints - Get metrics by endpoint
router.get('/endpoints', async (req, res) => {
  try {
    const timeRange = parseInt(req.query.hours) || 1;
    const metrics = await metricsService.getByEndpoint(timeRange);
    
    res.json({
      success: true,
      data: metrics,
      timeRange: `${timeRange} hours`,
    });
  } catch (error) {
    console.error('Error fetching endpoint metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch endpoint metrics',
      message: error.message,
    });
  }
});

// GET /api/metrics/timeseries - Get time series data
router.get('/timeseries', async (req, res) => {
  try {
    const intervalMinutes = parseInt(req.query.interval) || 5;
    const timeRange = parseInt(req.query.hours) || 1;
    const timeseries = await metricsService.getTimeSeries(intervalMinutes, timeRange);
    
    res.json({
      success: true,
      data: timeseries,
      interval: `${intervalMinutes} minutes`,
      timeRange: `${timeRange} hours`,
    });
  } catch (error) {
    console.error('Error fetching time series:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch time series data',
      message: error.message,
    });
  }
});

// DELETE /api/metrics/clean - Clean old metrics
router.delete('/clean', async (req, res) => {
  try {
    const daysToKeep = parseInt(req.query.days) || 7;
    const deletedCount = await metricsService.cleanOldMetrics(daysToKeep);
    
    res.json({
      success: true,
      message: `Cleaned ${deletedCount} old metric records`,
      deletedCount,
    });
  } catch (error) {
    console.error('Error cleaning metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to clean metrics',
      message: error.message,
    });
  }
});

module.exports = router;
