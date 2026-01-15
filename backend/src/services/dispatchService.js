const db = require('../db');

const dispatchService = {
  // Create a new dispatch
  async create(hospitalId, ambulanceId, notes = null) {
    // Check if ambulance is available
    const ambulanceCheck = await db.query(`
      SELECT status FROM ambulances WHERE id = $1
    `, [ambulanceId]);

    if (!ambulanceCheck.rows[0]) {
      throw new Error('Ambulance not found');
    }

    if (ambulanceCheck.rows[0].status !== 'available') {
      throw new Error(`Ambulance is currently ${ambulanceCheck.rows[0].status} and cannot be dispatched`);
    }

    const result = await db.query(`
      INSERT INTO dispatches (hospital_id, ambulance_id, status, notes)
      VALUES ($1, $2, 'dispatched', $3)
      RETURNING *
    `, [hospitalId, ambulanceId, notes]);

    // Update ambulance status to en-route
    await db.query(`
      UPDATE ambulances SET status = 'en-route' WHERE id = $1
    `, [ambulanceId]);

    return result.rows[0];
  },

  // Complete a dispatch (mark as arrived)
  async complete(dispatchId) {
    const result = await db.query(`
      UPDATE dispatches
      SET status = 'completed', arrival_time = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `, [dispatchId]);

    if (result.rows[0]) {
      // Update ambulance status back to available
      await db.query(`
        UPDATE ambulances SET status = 'available' WHERE id = $1
      `, [result.rows[0].ambulance_id]);
    }

    return result.rows[0];
  },

  // Cancel a dispatch
  async cancel(dispatchId) {
    const result = await db.query(`
      UPDATE dispatches
      SET status = 'cancelled'
      WHERE id = $1
      RETURNING *
    `, [dispatchId]);

    if (result.rows[0]) {
      // Update ambulance status back to available
      await db.query(`
        UPDATE ambulances SET status = 'available' WHERE id = $1
      `, [result.rows[0].ambulance_id]);
    }

    return result.rows[0];
  },

  // Get all dispatches with details
  async getAll(filters = {}) {
    let query = `
      SELECT 
        d.*,
        h.name as hospital_name,
        h.address as hospital_address,
        a.unit_number as ambulance_unit,
        a.status as ambulance_status
      FROM dispatches d
      JOIN hospitals h ON d.hospital_id = h.id
      JOIN ambulances a ON d.ambulance_id = a.id
      WHERE 1=1
    `;

    const params = [];

    if (filters.status) {
      params.push(filters.status);
      query += ` AND d.status = $${params.length}`;
    }

    if (filters.hospitalId) {
      params.push(filters.hospitalId);
      query += ` AND d.hospital_id = $${params.length}`;
    }

    if (filters.ambulanceId) {
      params.push(filters.ambulanceId);
      query += ` AND d.ambulance_id = $${params.length}`;
    }

    query += ` ORDER BY d.dispatch_time DESC LIMIT 100`;

    const result = await db.query(query, params);
    return result.rows;
  },

  // Get active dispatches
  async getActive() {
    const result = await db.query(`
      SELECT 
        d.*,
        h.name as hospital_name,
        h.address as hospital_address,
        ST_X(h.location::geometry) as hospital_longitude,
        ST_Y(h.location::geometry) as hospital_latitude,
        a.unit_number as ambulance_unit,
        ST_X(a.location::geometry) as ambulance_longitude,
        ST_Y(a.location::geometry) as ambulance_latitude,
        ST_Distance(a.location, h.location) as distance_meters
      FROM dispatches d
      JOIN hospitals h ON d.hospital_id = h.id
      JOIN ambulances a ON d.ambulance_id = a.id
      WHERE d.status = 'dispatched'
      ORDER BY d.dispatch_time DESC
    `);

    return result.rows.map(row => ({
      ...row,
      hospital_coordinates: {
        longitude: parseFloat(row.hospital_longitude),
        latitude: parseFloat(row.hospital_latitude),
      },
      ambulance_coordinates: {
        longitude: parseFloat(row.ambulance_longitude),
        latitude: parseFloat(row.ambulance_latitude),
      },
      distance: {
        meters: Math.round(row.distance_meters),
        kilometers: (row.distance_meters / 1000).toFixed(2),
      },
    }));
  },

  // Get dispatch statistics
  async getStatistics(timeRange = 24) {
    const result = await db.query(`
      SELECT 
        COUNT(*) as total_dispatches,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
        COUNT(CASE WHEN status = 'dispatched' THEN 1 END) as active,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled,
        AVG(EXTRACT(EPOCH FROM (arrival_time - dispatch_time))) FILTER (WHERE status = 'completed' AND arrival_time IS NOT NULL) as avg_response_time_seconds
      FROM dispatches
      WHERE dispatch_time > NOW() - INTERVAL '${timeRange} hours'
    `);

    return result.rows[0];
  },

  // Get hospital-specific statistics
  async getHospitalStats(hospitalId) {
    const result = await db.query(`
      SELECT 
        h.name,
        COUNT(d.id) as total_dispatches,
        AVG(EXTRACT(EPOCH FROM (d.arrival_time - d.dispatch_time))) as avg_response_time_seconds,
        MIN(EXTRACT(EPOCH FROM (d.arrival_time - d.dispatch_time))) as min_response_time_seconds,
        MAX(EXTRACT(EPOCH FROM (d.arrival_time - d.dispatch_time))) as max_response_time_seconds
      FROM hospitals h
      LEFT JOIN dispatches d ON h.id = d.hospital_id AND d.status = 'completed'
      WHERE h.id = $1
      GROUP BY h.id, h.name
    `, [hospitalId]);

    return result.rows[0];
  },
};

module.exports = dispatchService;
