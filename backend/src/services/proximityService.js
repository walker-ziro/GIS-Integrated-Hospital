const db = require('../db');
const { cacheOperations } = require('../cache/redis');

const proximityService = {
  /**
   * Find the nearest ambulance to a hospital using PostGIS spatial query
   * Uses ST_Distance which calculates geodesic distance on the Earth's surface
   * This is more accurate than Euclidean distance for geographic coordinates
   */
  async findNearestAmbulance(hospitalId, options = {}) {
    const { useCache = true, statusFilter = null, radiusMeters = null } = options;

    // Check cache first if enabled
    if (useCache) {
      const cached = await cacheOperations.getProximity(hospitalId);
      if (cached) {
        return { ...cached, fromCache: true };
      }
    }

    // Build the query - using ST_Distance for proper geodesic distance calculation
    let query = `
      WITH hospital AS (
        SELECT id, name, location
        FROM hospitals
        WHERE id = $1
      )
      SELECT 
        a.id as ambulance_id,
        a.unit_number,
        a.status,
        ST_X(a.location::geometry) as ambulance_longitude,
        ST_Y(a.location::geometry) as ambulance_latitude,
        h.id as hospital_id,
        h.name as hospital_name,
        ST_X(h.location::geometry) as hospital_longitude,
        ST_Y(h.location::geometry) as hospital_latitude,
        ST_Distance(a.location, h.location) as distance_meters,
        a.last_updated
      FROM ambulances a, hospital h
    `;

    const params = [hospitalId];
    const conditions = [];

    // Add radius filter if specified
    if (radiusMeters) {
      conditions.push(`ST_DWithin(a.location, h.location, $${params.length + 1})`);
      params.push(radiusMeters);
    }

    // Optionally filter by ambulance status
    if (statusFilter) {
      conditions.push(`a.status = $${params.length + 1}`);
      params.push(statusFilter);
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += `
      ORDER BY ST_Distance(a.location, h.location) ASC
      LIMIT 1
    `;

    const result = await db.query(query, params);

    if (result.rows.length === 0) {
      return null;
    }

    const data = result.rows[0];
    
    // Format the response
    const response = {
      hospital: {
        id: data.hospital_id,
        name: data.hospital_name,
        coordinates: {
          longitude: parseFloat(data.hospital_longitude),
          latitude: parseFloat(data.hospital_latitude),
        },
      },
      nearestAmbulance: {
        id: data.ambulance_id,
        unitNumber: data.unit_number,
        status: data.status,
        coordinates: {
          longitude: parseFloat(data.ambulance_longitude),
          latitude: parseFloat(data.ambulance_latitude),
        },
        lastUpdated: data.last_updated,
      },
      distance: {
        meters: Math.round(data.distance_meters),
        kilometers: (data.distance_meters / 1000).toFixed(2),
        miles: (data.distance_meters / 1609.34).toFixed(2),
      },
      fromCache: false,
      calculatedAt: new Date().toISOString(),
    };

    // Cache the result
    if (useCache) {
      await cacheOperations.setProximity(hospitalId, response);
    }

    return response;
  },

  /**
   * Find top N nearest ambulances to a hospital
   */
  async findTopNearestAmbulances(hospitalId, limit = 3, options = {}) {
    const { statusFilter = null, radiusMeters = null } = options;

    let query = `
      WITH hospital AS (
        SELECT id, name, location
        FROM hospitals
        WHERE id = $1
      )
      SELECT 
        a.id,
        a.unit_number,
        a.status,
        ST_X(a.location::geometry) as longitude,
        ST_Y(a.location::geometry) as latitude,
        ST_Distance(a.location, h.location) as distance_meters,
        a.last_updated,
        h.name as hospital_name
      FROM ambulances a, hospital h
    `;

    const params = [hospitalId];
    const conditions = [];

    // Add radius filter if specified
    if (radiusMeters) {
      conditions.push(`ST_DWithin(a.location, h.location, $${params.length + 1})`);
      params.push(radiusMeters);
    }

    // Optionally filter by ambulance status
    if (statusFilter) {
      conditions.push(`a.status = $${params.length + 1}`);
      params.push(statusFilter);
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += `
      ORDER BY ST_Distance(a.location, h.location) ASC
      LIMIT $${params.length + 1}
    `;
    params.push(limit);

    const result = await db.query(query, params);
    
    return result.rows.map(row => ({
      id: row.id,
      unitNumber: row.unit_number,
      status: row.status,
      coordinates: {
        longitude: parseFloat(row.longitude),
        latitude: parseFloat(row.latitude),
      },
      distance: {
        meters: Math.round(row.distance_meters),
        kilometers: (row.distance_meters / 1000).toFixed(2),
        miles: (row.distance_meters / 1609.34).toFixed(2),
      },
      lastUpdated: row.last_updated,
      hospitalName: row.hospital_name,
    }));
  },

  /**
   * Find all ambulances within a certain radius of a hospital
   */
  async findAmbulancesWithinRadius(hospitalId, radiusMeters = 5000, options = {}) {
    const { statusFilter = null } = options;

    let query = `
      WITH hospital AS (
        SELECT id, name, location
        FROM hospitals
        WHERE id = $1
      )
      SELECT 
        a.id,
        a.unit_number,
        a.status,
        ST_X(a.location::geometry) as longitude,
        ST_Y(a.location::geometry) as latitude,
        ST_Distance(a.location, h.location) as distance_meters,
        a.last_updated
      FROM ambulances a, hospital h
      WHERE ST_DWithin(a.location, h.location, $2)
    `;

    const params = [hospitalId, radiusMeters];

    if (statusFilter) {
      query += ` AND a.status = $3`;
      params.push(statusFilter);
    }

    query += ` ORDER BY ST_Distance(a.location, h.location) ASC`;

    const result = await db.query(query, params);
    
    return result.rows.map(row => ({
      id: row.id,
      unitNumber: row.unit_number,
      status: row.status,
      coordinates: {
        longitude: parseFloat(row.longitude),
        latitude: parseFloat(row.latitude),
      },
      distance: {
        meters: Math.round(row.distance_meters),
        kilometers: (row.distance_meters / 1000).toFixed(2),
        miles: (row.distance_meters / 1609.34).toFixed(2),
      },
      lastUpdated: row.last_updated,
    }));
  },

  /**
   * Get proximity matrix - distance from each hospital to each ambulance
   * Useful for dashboard overview
   */
  async getProximityMatrix() {
    const query = `
      SELECT 
        h.id as hospital_id,
        h.name as hospital_name,
        a.id as ambulance_id,
        a.unit_number,
        a.status,
        ST_Distance(a.location, h.location) as distance_meters
      FROM hospitals h
      CROSS JOIN ambulances a
      ORDER BY h.id, ST_Distance(a.location, h.location)
    `;

    const result = await db.query(query);
    
    // Group by hospital
    const matrix = {};
    result.rows.forEach(row => {
      if (!matrix[row.hospital_id]) {
        matrix[row.hospital_id] = {
          hospitalId: row.hospital_id,
          hospitalName: row.hospital_name,
          ambulances: [],
        };
      }
      matrix[row.hospital_id].ambulances.push({
        id: row.ambulance_id,
        unitNumber: row.unit_number,
        status: row.status,
        distanceMeters: Math.round(row.distance_meters),
      });
    });

    return Object.values(matrix);
  },

  /**
   * Invalidate cache when ambulance positions change
   */
  async invalidateCache() {
    return await cacheOperations.invalidateAllProximity();
  },
};

module.exports = proximityService;
