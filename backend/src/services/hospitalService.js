const db = require('../db');

const hospitalService = {
  // Get all hospitals with coordinates
  async getAll() {
    const result = await db.query(`
      SELECT 
        id,
        name,
        address,
        ST_X(location::geometry) as longitude,
        ST_Y(location::geometry) as latitude,
        capacity,
        emergency_services,
        created_at,
        updated_at
      FROM hospitals
      ORDER BY name
    `);
    return result.rows;
  },

  // Get a specific hospital by ID
  async getById(id) {
    const result = await db.query(`
      SELECT 
        id,
        name,
        address,
        ST_X(location::geometry) as longitude,
        ST_Y(location::geometry) as latitude,
        capacity,
        emergency_services,
        created_at,
        updated_at
      FROM hospitals
      WHERE id = $1
    `, [id]);
    return result.rows[0] || null;
  },

  // Create a new hospital
  async create(hospitalData) {
    const { name, address, longitude, latitude, capacity, emergency_services } = hospitalData;
    const result = await db.query(`
      INSERT INTO hospitals (name, address, location, capacity, emergency_services)
      VALUES ($1, $2, ST_SetSRID(ST_MakePoint($3, $4), 4326)::geography, $5, $6)
      RETURNING 
        id,
        name,
        address,
        ST_X(location::geometry) as longitude,
        ST_Y(location::geometry) as latitude,
        capacity,
        emergency_services,
        created_at,
        updated_at
    `, [name, address, longitude, latitude, capacity || 100, emergency_services !== false]);
    return result.rows[0];
  },

  // Update a hospital
  async update(id, hospitalData) {
    const { name, address, longitude, latitude, capacity, emergency_services } = hospitalData;
    const result = await db.query(`
      UPDATE hospitals
      SET 
        name = COALESCE($2, name),
        address = COALESCE($3, address),
        location = CASE 
          WHEN $4::double precision IS NOT NULL AND $5::double precision IS NOT NULL 
          THEN ST_SetSRID(ST_MakePoint($4, $5), 4326)::geography 
          ELSE location 
        END,
        capacity = COALESCE($6, capacity),
        emergency_services = COALESCE($7, emergency_services)
      WHERE id = $1
      RETURNING 
        id,
        name,
        address,
        ST_X(location::geometry) as longitude,
        ST_Y(location::geometry) as latitude,
        capacity,
        emergency_services,
        created_at,
        updated_at
    `, [id, name, address, longitude, latitude, capacity, emergency_services]);
    return result.rows[0] || null;
  },

  // Delete a hospital
  async delete(id) {
    const result = await db.query('DELETE FROM hospitals WHERE id = $1 RETURNING id', [id]);
    return result.rows[0] || null;
  },
};

module.exports = hospitalService;
