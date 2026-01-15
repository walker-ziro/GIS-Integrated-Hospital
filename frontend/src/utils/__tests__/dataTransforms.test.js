/**
 * Unit tests for data transformation utilities
 * @jest-environment jsdom
 */

import { calculateDistance, normalizeAmbulance, normalizeHospital } from '../dataTransforms';

describe('calculateDistance', () => {
  test('calculates distance between two coordinates correctly', () => {
    // NYC to LA (approximately 3935 km)
    const lat1 = 40.7128;
    const lon1 = -74.0060;
    const lat2 = 34.0522;
    const lon2 = -118.2437;
    
    const result = calculateDistance(lat1, lon1, lat2, lon2);
    
    expect(result.meters).toBeGreaterThan(3900000);
    expect(result.meters).toBeLessThan(4000000);
    expect(parseFloat(result.kilometers)).toBeCloseTo(3935, -1);
  });

  test('returns zero distance for same coordinates', () => {
    const lat = 40.7128;
    const lon = -74.0060;
    
    const result = calculateDistance(lat, lon, lat, lon);
    
    expect(result.meters).toBe(0);
    expect(parseFloat(result.kilometers)).toBe(0);
    expect(parseFloat(result.miles)).toBe(0);
  });

  test('handles coordinates near equator', () => {
    const result = calculateDistance(0, 0, 0, 1);
    
    // 1 degree of longitude at equator ≈ 111 km
    expect(parseFloat(result.kilometers)).toBeCloseTo(111, 0);
  });

  test('handles negative coordinates', () => {
    const result = calculateDistance(-33.8688, 151.2093, -37.8136, 144.9631);
    
    // Sydney to Melbourne ≈ 713 km
    expect(parseFloat(result.kilometers)).toBeCloseTo(713, -1);
  });

  test('returns properly formatted output', () => {
    const result = calculateDistance(40.7128, -74.0060, 40.7589, -73.9851);
    
    expect(result).toHaveProperty('meters');
    expect(result).toHaveProperty('kilometers');
    expect(result).toHaveProperty('miles');
    expect(typeof result.meters).toBe('number');
    expect(typeof result.kilometers).toBe('string');
    expect(typeof result.miles).toBe('string');
  });
});

describe('normalizeAmbulance', () => {
  test('normalizes camelCase ambulance data', () => {
    const ambulance = {
      id: 1,
      unitNumber: 'AMB-001',
      status: 'available',
      coordinates: {
        latitude: 40.7128,
        longitude: -74.0060
      },
      lastUpdated: '2026-01-15T10:30:00Z'
    };
    
    const result = normalizeAmbulance(ambulance);
    
    expect(result.id).toBe(1);
    expect(result.unit_number).toBe('AMB-001');
    expect(result.status).toBe('available');
    expect(result.latitude).toBe(40.7128);
    expect(result.longitude).toBe(-74.0060);
    expect(result.last_updated).toBe('2026-01-15T10:30:00Z');
  });

  test('normalizes snake_case ambulance data', () => {
    const ambulance = {
      id: 2,
      unit_number: 'AMB-002',
      status: 'dispatched',
      latitude: 40.7589,
      longitude: -73.9851,
      last_updated: '2026-01-15T11:00:00Z'
    };
    
    const result = normalizeAmbulance(ambulance);
    
    expect(result.id).toBe(2);
    expect(result.unit_number).toBe('AMB-002');
    expect(result.status).toBe('dispatched');
    expect(result.latitude).toBe(40.7589);
    expect(result.longitude).toBe(-73.9851);
    expect(result.last_updated).toBe('2026-01-15T11:00:00Z');
  });

  test('preserves additional properties', () => {
    const ambulance = {
      id: 3,
      unit_number: 'AMB-003',
      status: 'available',
      latitude: 40.7484,
      longitude: -73.9857,
      custom_field: 'test_value'
    };
    
    const result = normalizeAmbulance(ambulance);
    
    expect(result.custom_field).toBe('test_value');
  });

  test('handles missing optional fields', () => {
    const ambulance = {
      id: 4,
      status: 'available',
      latitude: 40.7128,
      longitude: -74.0060
    };
    
    const result = normalizeAmbulance(ambulance);
    
    expect(result.id).toBe(4);
    expect(result.status).toBe('available');
  });
});

describe('normalizeHospital', () => {
  test('normalizes camelCase hospital data', () => {
    const hospital = {
      id: 1,
      name: 'General Hospital',
      address: '123 Main St',
      capacity: 500,
      emergencyServices: true,
      coordinates: {
        latitude: 40.7128,
        longitude: -74.0060
      }
    };
    
    const result = normalizeHospital(hospital);
    
    expect(result.id).toBe(1);
    expect(result.name).toBe('General Hospital');
    expect(result.emergency_services).toBe(true);
    expect(result.latitude).toBe(40.7128);
    expect(result.longitude).toBe(-74.0060);
  });

  test('normalizes snake_case hospital data', () => {
    const hospital = {
      id: 2,
      name: 'City Hospital',
      address: '456 Oak Ave',
      capacity: 300,
      emergency_services: false,
      latitude: 40.7589,
      longitude: -73.9851
    };
    
    const result = normalizeHospital(hospital);
    
    expect(result.id).toBe(2);
    expect(result.name).toBe('City Hospital');
    expect(result.emergency_services).toBe(false);
    expect(result.latitude).toBe(40.7589);
  });

  test('preserves all hospital properties', () => {
    const hospital = {
      id: 3,
      name: 'Memorial Hospital',
      address: '789 Elm St',
      capacity: 400,
      emergency_services: true,
      latitude: 40.7484,
      longitude: -73.9857,
      phone: '555-1234'
    };
    
    const result = normalizeHospital(hospital);
    
    expect(result.phone).toBe('555-1234');
  });
});
