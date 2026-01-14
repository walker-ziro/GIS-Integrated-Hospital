// Validation utilities

/**
 * Validate coordinates (latitude and longitude)
 * @param {number|string} lat - Latitude value
 * @param {number|string} lng - Longitude value
 * @returns {Object} - { isValid: boolean, error: string|null }
 */
export const validateCoordinates = (lat, lng) => {
  const latitude = parseFloat(lat);
  const longitude = parseFloat(lng);

  if (isNaN(latitude) || latitude < -90 || latitude > 90) {
    return { isValid: false, error: 'Latitude must be between -90 and 90' };
  }

  if (isNaN(longitude) || longitude < -180 || longitude > 180) {
    return { isValid: false, error: 'Longitude must be between -180 and 180' };
  }

  return { isValid: true, error: null };
};

/**
 * Parse and format coordinates
 * @param {number|string} lat - Latitude value
 * @param {number|string} lng - Longitude value
 * @returns {Object} - { latitude: number, longitude: number }
 */
export const parseCoordinates = (lat, lng) => {
  return {
    latitude: parseFloat(lat),
    longitude: parseFloat(lng)
  };
};
