/**
 * TypeScript type definitions for GIS Hospital System
 */

// Hospital Types
export interface Hospital {
  id: number;
  name: string;
  address: string;
  capacity: number;
  emergency_services: boolean;
  latitude: number;
  longitude: number;
  created_at?: string;
  updated_at?: string;
}

// Ambulance Types
export interface Ambulance {
  id: number;
  unit_number: string;
  status: 'available' | 'dispatched' | 'en-route' | 'busy';
  latitude: number;
  longitude: number;
  last_updated: string;
  created_at?: string;
  updated_at?: string;
}

// Coordinates
export interface Coordinates {
  latitude: number;
  longitude: number;
}

// Distance
export interface Distance {
  meters: number;
  kilometers: string;
  miles: string;
}

// Proximity Result Types
export interface ProximityResult {
  hospital: {
    id: number;
    name: string;
    coordinates: Coordinates;
  };
  nearestAmbulance: {
    id: number;
    unitNumber: string;
    status: string;
    lastUpdated: string;
    coordinates: Coordinates;
  };
  distance: Distance;
  calculatedAt: string;
  type?: 'nearest' | 'ambulance-to-hospital';
  fromCache?: boolean;
}

export interface RadiusProximityResult {
  type: 'radius';
  hospitalId: number;
  radiusMeters: number;
  count: number;
  ambulances: Array<{
    id: number;
    unitNumber: string;
    status: string;
    distance: Distance;
    coordinates: Coordinates;
  }>;
}

// Selection State (for reducer)
export interface SelectionState {
  hospital: Hospital | null;
  hospitalCoords: Coordinates | null;
  ambulance: Ambulance | null;
  ambulanceCoords: Coordinates | null;
  waitingForHospital: boolean;
  proximityResultOverride: ProximityResult | null;
}

export type SelectionAction =
  | { type: 'SELECT_HOSPITAL'; payload: Hospital }
  | { type: 'SELECT_AMBULANCE'; payload: Ambulance }
  | { type: 'CLEAR_SELECTIONS' }
  | { type: 'SET_WAITING_FOR_HOSPITAL'; payload: boolean }
  | { type: 'SHOW_TOP_N' }
  | { type: 'SET_PROXIMITY_OVERRIDE'; payload: ProximityResult | null };

// Dispatch Types
export interface Dispatch {
  id: number;
  hospital_id: number;
  ambulance_id: number;
  status: 'pending' | 'active' | 'completed' | 'cancelled';
  priority: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  hospital?: Hospital;
  ambulance?: Ambulance;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
  message?: string;
}

// Filter State
export interface FilterState {
  search: string;
  status: string;
  emergencyOnly: boolean;
  minCapacity: number;
  radius: number;
}

// Performance Metrics
export interface PerformanceMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  timestamp: number;
}

export interface WebVitals {
  FCP?: PerformanceMetric;
  LCP?: PerformanceMetric;
  FID?: PerformanceMetric;
  CLS?: PerformanceMetric;
  TTFB?: PerformanceMetric;
  INP?: PerformanceMetric;
}

// Cache Stats
export interface CacheStats {
  hits: number;
  misses: number;
  keys: number;
  hitRate: string;
}

// Socket Events
export type SocketEventHandler<T = any> = (data: T) => void;

// Component Props Types
export interface HospitalMapProps {
  hospitals: Hospital[];
  ambulances: Ambulance[];
  selectedHospital: Hospital | null;
  selectedAmbulance: Ambulance | null;
  selectedHospitalCoords: Coordinates | null;
  selectedAmbulanceCoords: Coordinates | null;
  onHospitalClick: (hospital: Hospital) => void;
  onAmbulanceClick: (ambulance: Ambulance) => void;
  proximityResult: ProximityResult | RadiusProximityResult | null;
  showRadius: boolean;
  radiusMeters: number;
  onAmbulanceStatusChange: (ambulanceId: number, status: string) => void;
}

export interface SidebarProps {
  hospitals: Hospital[];
  ambulances: Ambulance[];
  selectedHospital: Hospital | null;
  selectedAmbulance: Ambulance | null;
  onHospitalSelect: (hospital: Hospital) => void;
  onAmbulanceSelect: (ambulance: Ambulance) => void;
  nearestAmbulance: Ambulance | null;
  onDispatchCreated: (hospitalId: number, ambulanceId: number) => void;
  onRefreshHospitals: () => void;
  onRefreshAmbulances: () => void;
  dispatchRefreshTrigger: number;
  isOpen: boolean;
  onClose: () => void;
}

export interface ProximityPanelProps {
  result: ProximityResult | RadiusProximityResult | null;
  loading: boolean;
  error?: string | null;
  onClose: () => void;
  onFindNearest?: () => void;
  onFindTopN?: () => void;
  onFindRadius?: (radius: number) => void;
  hospitalName?: string;
  onDispatch?: (hospitalId: number, ambulanceId: number) => void;
  onAmbulanceSelect?: (ambulance: any) => void;
  isDispatching?: boolean;
  ambulances?: Ambulance[];
}

export interface TopNPanelProps {
  hospitalId: number;
  hospitalName: string;
  radiusMeters: number;
  onClose: () => void;
  onAmbulanceSelect?: (ambulance: any) => void;
  onDispatch?: (hospitalId: number, ambulanceId: number) => void;
}
