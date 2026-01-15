// Example of improved state management using useReducer
// This could replace multiple related useState hooks in App.jsx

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

export const initialSelectionState = {
  hospital: null,
  hospitalCoords: null,
  ambulance: null,
  ambulanceCoords: null,
  showTopN: false,
  waitingForHospital: false,
  proximityResultOverride: null
};

// Usage in App.jsx:
// const [selectionState, dispatchSelection] = useReducer(selectionReducer, initialSelectionState);
// dispatchSelection({ type: 'SELECT_HOSPITAL', payload: hospital });
