const db = require('../db');

// Simulation routes (Latitude, Longitude) for realistic NYC movement
const SIMULATION_ROUTES = [
  // 5th Ave (Southbound)
  [[40.7981, -73.9534], [40.7314, -73.9967]],
  // Park Ave (Northbound)
  [[40.7350, -73.9890], [40.7990, -73.9450]],
  // Broadway (Diagonal South)
  [[40.7812, -73.9806], [40.7580, -73.9855], [40.7360, -73.9904]],
  // West Side Hwy (Northbound)
  [[40.7180, -74.0130], [40.8000, -73.9700]],
  // FDR Drive (Southbound)
  [[40.7950, -73.9300], [40.7160, -73.9770]],
  // 42nd St (Westbound)
  [[40.7480, -73.9680], [40.7630, -74.0000]],
  // 34th St (Eastbound)
  [[40.7550, -74.0020], [40.7420, -73.9710]],
  // Brooklyn/Queens Connectors
  [[40.7120, -74.0050], [40.7050, -73.9950], [40.6600, -73.9600]], 
  [[40.7430, -73.9450], [40.7150, -73.8300]] 
];

// Helper to get position along a route at time t (0..1)
function getPositionAt(route, t) {
  let totalDist = 0;
  const dists = [];
  for (let i = 0; i < route.length - 1; i++) {
    const d = Math.hypot(route[i+1][0] - route[i][0], route[i+1][1] - route[i][1]);
    dists.push(d);
    totalDist += d;
  }
  let currentDist = t * totalDist;
  for (let i = 0; i < dists.length; i++) {
    if (currentDist <= dists[i]) {
      const segmentT = currentDist / dists[i];
      const p1 = route[i];
      const p2 = route[i+1];
      return { lat: p1[0] + (p2[0] - p1[0]) * segmentT, lng: p1[1] + (p2[1] - p1[1]) * segmentT };
    }
    currentDist -= dists[i];
  }
  const last = route[route.length-1];
  return { lat: last[0], lng: last[1] };
}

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

  // Update ambulance (unified method)
  async update(id, updates) {
    const fields = [];
    const values = [id];
    let paramCount = 1;

    if (updates.unit_number !== undefined) {
      paramCount++;
      fields.push(`unit_number = $${paramCount}`);
      values.push(updates.unit_number);
    }

    if (updates.status !== undefined) {
      paramCount++;
      fields.push(`status = $${paramCount}`);
      values.push(updates.status);
    }

    if (updates.longitude !== undefined && updates.latitude !== undefined) {
      paramCount++;
      fields.push(`location = ST_SetSRID(ST_MakePoint($${paramCount}, $${paramCount + 1}), 4326)::geography`);
      values.push(updates.longitude);
      paramCount++;
      values.push(updates.latitude);
    }

    if (fields.length === 0) {
      return null;
    }

    const result = await db.query(`
      UPDATE ambulances
      SET ${fields.join(', ')}
      WHERE id = $1
      RETURNING 
        id,
        unit_number,
        status,
        ST_X(location::geometry) as longitude,
        ST_Y(location::geometry) as latitude,
        last_updated,
        created_at
    `, values);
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

  // Simulate movement for all ambulances (follows roads)
  async simulateMovement() {
    const ambulances = await this.getAll();
    const timestamp = Date.now();
    const duration = 120000; // 2 minutes for full traversal (ping-pong)

    const updates = ambulances.map(async (amb, index) => {
      // Deterministically pick a route based on ambulance ID
      const routeIdx = (amb.id + index) % SIMULATION_ROUTES.length;
      const route = SIMULATION_ROUTES[routeIdx];
      
      // Calculate time t (0..1) with ping-pong effect (0->1->0)
      const offset = amb.id * 15000;
      let cycleT = ((timestamp + offset) % duration) / duration;
      // Ping-pong: if > 0.5, go backwards
      const t = cycleT > 0.5 ? (1 - cycleT) * 2 : cycleT * 2;

      const pos = getPositionAt(route, t);

      const res = await db.query(`
        UPDATE ambulances
        SET location = ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography,
            last_updated = NOW()
        WHERE id = $1
        RETURNING 
          id, unit_number, status, 
          ST_X(location::geometry) as longitude, 
          ST_Y(location::geometry) as latitude, 
          last_updated, created_at
      `, [amb.id, pos.lng, pos.lat]);
      return res.rows[0];
    });

    return Promise.all(updates);
  },
};

module.exports = ambulanceService;
