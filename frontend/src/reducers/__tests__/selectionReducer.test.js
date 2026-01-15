/**
 * Unit tests for selection state reducer
 * @jest-environment jsdom
 */

import { selectionReducer, initialSelectionState } from '../selectionReducer';

describe('selectionReducer', () => {
  test('initializes with correct default state', () => {
    expect(initialSelectionState).toEqual({
      hospital: null,
      hospitalCoords: null,
      ambulance: null,
      ambulanceCoords: null,
      showTopN: false,
      waitingForHospital: false,
      proximityResultOverride: null
    });
  });

  describe('SELECT_HOSPITAL action', () => {
    test('selects hospital and clears ambulance', () => {
      const hospital = {
        id: 1,
        name: 'General Hospital',
        latitude: 40.7128,
        longitude: -74.0060
      };

      const state = {
        ...initialSelectionState,
        ambulance: { id: 1 },
        ambulanceCoords: { latitude: 40, longitude: -74 }
      };

      const newState = selectionReducer(state, {
        type: 'SELECT_HOSPITAL',
        payload: hospital
      });

      expect(newState.hospital).toEqual(hospital);
      expect(newState.hospitalCoords).toEqual({
        latitude: 40.7128,
        longitude: -74.0060
      });
      expect(newState.ambulance).toBeNull();
      expect(newState.ambulanceCoords).toBeNull();
      expect(newState.showTopN).toBe(false);
      expect(newState.waitingForHospital).toBe(false);
    });
  });

  describe('SELECT_AMBULANCE action', () => {
    test('selects ambulance and clears hospital', () => {
      const ambulance = {
        id: 1,
        unit_number: 'AMB-001',
        latitude: 40.7589,
        longitude: -73.9851
      };

      const state = {
        ...initialSelectionState,
        hospital: { id: 1 },
        hospitalCoords: { latitude: 40, longitude: -74 }
      };

      const newState = selectionReducer(state, {
        type: 'SELECT_AMBULANCE',
        payload: ambulance
      });

      expect(newState.ambulance).toEqual(ambulance);
      expect(newState.ambulanceCoords).toEqual({
        latitude: 40.7589,
        longitude: -73.9851
      });
      expect(newState.hospital).toBeNull();
      expect(newState.hospitalCoords).toBeNull();
      expect(newState.showTopN).toBe(false);
      expect(newState.waitingForHospital).toBe(false);
    });
  });

  describe('CLEAR_SELECTIONS action', () => {
    test('clears all selections', () => {
      const state = {
        hospital: { id: 1 },
        hospitalCoords: { latitude: 40, longitude: -74 },
        ambulance: { id: 1 },
        ambulanceCoords: { latitude: 40, longitude: -73 },
        showTopN: true,
        waitingForHospital: true,
        proximityResultOverride: { type: 'test' }
      };

      const newState = selectionReducer(state, {
        type: 'CLEAR_SELECTIONS'
      });

      expect(newState).toEqual(initialSelectionState);
    });
  });

  describe('SET_WAITING_FOR_HOSPITAL action', () => {
    test('sets waiting for hospital flag to true', () => {
      const newState = selectionReducer(initialSelectionState, {
        type: 'SET_WAITING_FOR_HOSPITAL',
        payload: true
      });

      expect(newState.waitingForHospital).toBe(true);
    });

    test('sets waiting for hospital flag to false', () => {
      const state = { ...initialSelectionState, waitingForHospital: true };
      
      const newState = selectionReducer(state, {
        type: 'SET_WAITING_FOR_HOSPITAL',
        payload: false
      });

      expect(newState.waitingForHospital).toBe(false);
    });
  });

  describe('SHOW_TOP_N action', () => {
    test('shows top N and clears ambulance selection', () => {
      const state = {
        ...initialSelectionState,
        ambulance: { id: 1 },
        ambulanceCoords: { latitude: 40, longitude: -73 },
        proximityResultOverride: { type: 'test' }
      };

      const newState = selectionReducer(state, {
        type: 'SHOW_TOP_N'
      });

      expect(newState.showTopN).toBe(true);
      expect(newState.ambulance).toBeNull();
      expect(newState.ambulanceCoords).toBeNull();
      expect(newState.proximityResultOverride).toBeNull();
    });
  });

  describe('SET_PROXIMITY_OVERRIDE action', () => {
    test('sets custom proximity result', () => {
      const customResult = {
        type: 'ambulance-to-hospital',
        distance: { meters: 5000, kilometers: '5.00', miles: '3.11' }
      };

      const newState = selectionReducer(initialSelectionState, {
        type: 'SET_PROXIMITY_OVERRIDE',
        payload: customResult
      });

      expect(newState.proximityResultOverride).toEqual(customResult);
    });

    test('clears proximity override with null payload', () => {
      const state = {
        ...initialSelectionState,
        proximityResultOverride: { type: 'test' }
      };

      const newState = selectionReducer(state, {
        type: 'SET_PROXIMITY_OVERRIDE',
        payload: null
      });

      expect(newState.proximityResultOverride).toBeNull();
    });
  });

  describe('default case', () => {
    test('returns current state for unknown action', () => {
      const state = { ...initialSelectionState, hospital: { id: 1 } };

      const newState = selectionReducer(state, {
        type: 'UNKNOWN_ACTION'
      });

      expect(newState).toEqual(state);
    });
  });

  describe('state immutability', () => {
    test('does not mutate original state', () => {
      const originalState = { ...initialSelectionState };
      const hospital = { id: 1, name: 'Test Hospital', latitude: 40, longitude: -74 };

      selectionReducer(originalState, {
        type: 'SELECT_HOSPITAL',
        payload: hospital
      });

      expect(originalState).toEqual(initialSelectionState);
    });
  });
});
