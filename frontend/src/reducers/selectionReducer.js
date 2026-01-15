/**
 * Selection state reducer for managing hospital and ambulance selection state
 * Consolidates multiple useState hooks into a single, predictable state management pattern
 * @module reducers/selectionReducer
 */

/**
 * @typedef {Object} SelectionState
 * @property {Object|null} hospital - Selected hospital object
 * @property {Object|null} hospitalCoords - Hospital coordinates {latitude, longitude}
 * @property {Object|null} ambulance - Selected ambulance object
 * @property {Object|null} ambulanceCoords - Ambulance coordinates {latitude, longitude}
 * @property {boolean} waitingForHospital - Whether waiting for hospital selection after ambulance click
 * @property {Object|null} proximityResultOverride - Custom proximity result for ambulance-to-hospital distance
 */

/**
 * @typedef {Object} SelectionAction
 * @property {string} type - Action type
 * @property {*} payload - Action payload
 */

/**
 * Selection state reducer function
 * @param {SelectionState} state - Current state
 * @param {SelectionAction} action - Action to apply
 * @returns {SelectionState} New state
 */
export const selectionReducer = (state, action) => {
  switch (action.type) {
    case 'SELECT_HOSPITAL':
      return {
        ...state,
        hospital: action.payload,
        hospitalCoords: {
          latitude: action.payload.latitude,
          longitude: action.payload.longitude
        },
        ambulance: null,
        ambulanceCoords: null,
        showTopN: false,
        waitingForHospital: false
      };
    
    case 'SELECT_AMBULANCE':
      return {
        ...state,
        ambulance: action.payload,
        ambulanceCoords: {
          latitude: action.payload.latitude,
          longitude: action.payload.longitude
        },
        hospital: null,
        hospitalCoords: null,
        showTopN: false,
        waitingForHospital: false
      };
    
    case 'CLEAR_SELECTIONS':
      return {
        ...state,
        hospital: null,
        hospitalCoords: null,
        ambulance: null,
        ambulanceCoords: null,
        showTopN: false,
        waitingForHospital: false,
        proximityResultOverride: null
      };
    
    case 'SET_WAITING_FOR_HOSPITAL':
      return {
        ...state,
        waitingForHospital: action.payload
      };
    
    case 'SHOW_TOP_N':
      return {
        ...state,
        showTopN: true,
        ambulance: null,
        ambulanceCoords: null,
        proximityResultOverride: null
      };
    
    case 'SET_PROXIMITY_OVERRIDE':
      return {
        ...state,
        proximityResultOverride: action.payload
      };
    
    default:
      return state;
  }
};

/**
 * Initial selection state for useReducer
 * @type {SelectionState}
 */
export const initialSelectionState = {
  hospital: null,
  hospitalCoords: null,
  ambulance: null,
  ambulanceCoords: null,
  showTopN: false,
  waitingForHospital: false,
  proximityResultOverride: null
};

/**
 * @example
 * // Usage in App.jsx:
 * const [selectionState, dispatchSelection] = useReducer(selectionReducer, initialSelectionState);
 * dispatchSelection({ type: 'SELECT_HOSPITAL', payload: hospital });
 */
