// Data transformation utilities

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {Object} - Distance in meters, kilometers, and miles
 */
export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371000; // Earth radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;
  
  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  const distanceMeters = R * c;
  
  return {
    meters: Math.round(distanceMeters),
    kilometers: (distanceMeters / 1000).toFixed(2),
    miles: (distanceMeters / 1609.34).toFixed(2)
  };
};

/**
 * Normalize ambulance data from API responses (handles both camelCase and snake_case)
 * @param {Object} ambulance - Ambulance object from API
 * @returns {Object} - Normalized ambulance object
 */
export const normalizeAmbulance = (ambulance) => {
  return {
    id: ambulance.id,
    unit_number: ambulance.unitNumber || ambulance.unit_number,
    status: ambulance.status,
    latitude: ambulance.coordinates?.latitude || ambulance.latitude,
    longitude: ambulance.coordinates?.longitude || ambulance.longitude,
    last_updated: ambulance.lastUpdated || ambulance.last_updated,
    ...ambulance
  };
};

/**
 * Normalize hospital data from API responses
 * @param {Object} hospital - Hospital object from API
 * @returns {Object} - Normalized hospital object
 */
export const normalizeHospital = (hospital) => {
  return {
    id: hospital.id,
    name: hospital.name,
    address: hospital.address,
    capacity: hospital.capacity,
    emergency_services: hospital.emergencyServices || hospital.emergency_services,
    latitude: hospital.coordinates?.latitude || hospital.latitude,
    longitude: hospital.coordinates?.longitude || hospital.longitude,
    ...hospital
  };
};
