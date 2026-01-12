const db = require('../db');

const ambulanceService = {
  // Get all ambulances with coordinates
  async getAll() {
    const result = await db.query(`
      SELECT 
        id,
        unit_number,
        status,
        ST_X(location::geometry) as longitude,
        ST_Y(location::geometry) as latitude,
        last_updated,
        created_at
      FROM ambulances
      ORDER BY unit_number
    `);
    return result.rows;
  },

  // Get a specific ambulance by ID
  async getById(id) {
    const result = await db.query(`
      SELECT 
        id,
        unit_number,
        status,
        ST_X(location::geometry) as longitude,
        ST_Y(location::geometry) as latitude,
        last_updated,
        created_at
      FROM ambulances
      WHERE id = $1
    `, [id]);
    return result.rows[0] || null;
  },

  // Update ambulance position (simulates movement)
  async updatePosition(id, longitude, latitude) {
    const result = await db.query(`
      UPDATE ambulances
      SET location = ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography
      WHERE id = $1
      RETURNING 
        id,
        unit_number,
        status,
        ST_X(location::geometry) as longitude,
        ST_Y(location::geometry) as latitude,
        last_updated,
        created_at
    `, [id, longitude, latitude]);
    return result.rows[0] || null;
  },

  // Update ambulance status
  async updateStatus(id, status) {
    const result = await db.query(`
      UPDATE ambulances
      SET status = $2
      WHERE id = $1
      RETURNING 
        id,
        unit_number,
        status,
        ST_X(location::geometry) as longitude,
        ST_Y(location::geometry) as latitude,
        last_updated,
        created_at
    `, [id, status]);
    return result.rows[0] || null;
  },

  // Create a new ambulance
  async create(ambulanceData) {
    const { unit_number, status, longitude, latitude } = ambulanceData;
    const result = await db.query(`
      INSERT INTO ambulances (unit_number, status, location)
      VALUES ($1, $2, ST_SetSRID(ST_MakePoint($3, $4), 4326)::geography)
      RETURNING 
        id,
        unit_number,
        status,
        ST_X(location::geometry) as longitude,
        ST_Y(location::geometry) as latitude,
        last_updated,
        created_at
    `, [unit_number, status || 'available', longitude, latitude]);
    return result.rows[0];
  },

  // Delete an ambulance
  async delete(id) {
    const result = await db.query('DELETE FROM ambulances WHERE id = $1 RETURNING id', [id]);
    return result.rows[0] || null;
  },

  // Simulate movement for all ambulances (random slight movement)
  async simulateMovement() {
    // Move each ambulance slightly in a random direction
    const result = await db.query(`
      UPDATE ambulances
      SET location = ST_SetSRID(
        ST_MakePoint(
          ST_X(location::geometry) + (random() - 0.5) * 0.01,
          ST_Y(location::geometry) + (random() - 0.5) * 0.01
        ), 
        4326
      )::geography
      RETURNING 
        id,
        unit_number,
        status,
        ST_X(location::geometry) as longitude,
        ST_Y(location::geometry) as latitude,
        last_updated,
        created_at
    `);
    return result.rows;
  },
};

module.exports = ambulanceService;
