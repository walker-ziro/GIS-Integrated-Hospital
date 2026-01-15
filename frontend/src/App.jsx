import { useState, useCallback, useReducer, useMemo, lazy, Suspense, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNotification } from './contexts/NotificationContext';
import { DEFAULT_RADIUS_METERS } from './utils/constants';
import { normalizeAmbulance, calculateDistance } from './utils/dataTransforms';
import { selectionReducer } from './reducers/selectionReducer';
import performanceMonitor from './utils/performanceMonitor';

// Lazy load components for better code splitting and faster initial load
const Header = lazy(() => import('./components/Header'));
const Sidebar = lazy(() => import('./components/Sidebar'));
const HospitalMap = lazy(() => import('./components/HospitalMap'));
const ProximityPanel = lazy(() => import('./components/ProximityPanel'));
const TopNPanel = lazy(() => import('./components/TopNPanel'));
const AnalyticsModal = lazy(() => import('./components/AnalyticsModal'));
const PerformanceDashboard = lazy(() => import('./components/PerformanceDashboard'));
import {
  useHospitals,
  useAmbulances,
  useProximity,
  useSocketConnection,
} from './hooks/useData';

function App() {
  const notify = useNotification();
  
  // Use reducer for complex related state management
  const [selectionState, dispatchSelection] = useReducer(selectionReducer, {
    hospital: null,
    hospitalCoords: null,
    ambulance: null,
    ambulanceCoords: null,
    waitingForHospital: false,
    proximityResultOverride: null
  });
  
  // Keep simple independent state as useState
  const [simulatingMovement, setSimulatingMovement] = useState(false);
  const [showTopN, setShowTopN] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showPerformance, setShowPerformance] = useState(false);
  const [showRadius, setShowRadius] = useState(false);
  const [radiusMeters, setRadiusMeters] = useState(DEFAULT_RADIUS_METERS);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [dispatchRefreshTrigger, setDispatchRefreshTrigger] = useState(0);
  const [isDispatching, setIsDispatching] = useState(false);
  
  // Destructure from reducer state
  const { hospital: selectedHospital, hospitalCoords: selectedHospitalCoords, 
          ambulance: selectedAmbulance, ambulanceCoords: selectedAmbulanceCoords,
          waitingForHospital, proximityResultOverride } = selectionState;

  // Data hooks
  const { hospitals, loading: hospitalsLoading, refetch: refetchHospitals } = useHospitals();
  const { 
    ambulances, 
    loading: ambulancesLoading, 
    refetch: refetchAmbulances,
    simulateMovement 
  } = useAmbulances();
  const { 
    proximityResult, 
    loading: proximityLoading, 
    error: proximityError,
    findNearestAmbulance,
    findAmbulancesInRadius,
    clearResult 
  } = useProximity();
  const isConnected = useSocketConnection();

  // Handle hospital selection and proximity calculation
  const handleHospitalClick = useCallback(async (hospital) => {
    // If waiting for hospital selection from ambulance, calculate distance
    if (waitingForHospital && selectedAmbulance) {
      // Calculate distance between selected ambulance and hospital
      const lat1 = hospital.latitude;
      const lon1 = hospital.longitude;
      const lat2 = selectedAmbulance.latitude;
      const lon2 = selectedAmbulance.longitude;
      
      const distance = calculateDistance(lat1, lon1, lat2, lon2);
      
      // Create custom proximity result
      const customResult = {
        type: 'ambulance-to-hospital',
        hospital: {
          id: hospital.id,
          name: hospital.name,
          coordinates: { latitude: lat1, longitude: lon1 }
        },
        nearestAmbulance: {
          id: selectedAmbulance.id,
          unitNumber: selectedAmbulance.unit_number,
          status: selectedAmbulance.status,
          lastUpdated: selectedAmbulance.last_updated,
          coordinates: { latitude: lat2, longitude: lon2 }
        },
        distance,
        calculatedAt: new Date().toISOString()
      };
      
      // Use reducer to update state
      clearResult();
      dispatchSelection({ type: 'SET_PROXIMITY_OVERRIDE', payload: customResult });
      dispatchSelection({ type: 'SET_WAITING_FOR_HOSPITAL', payload: false });
    } else {
      // Select hospital and clear ambulance
      dispatchSelection({ type: 'SELECT_HOSPITAL', payload: hospital });
      clearResult();
    }
    
    setShowTopN(false);
  }, [clearResult, waitingForHospital, selectedAmbulance]);

  // Handle finding nearest ambulance
  const handleFindNearestAmbulance = useCallback(async () => {
    if (!selectedHospital) return;
    try {
      await findNearestAmbulance(selectedHospital.id, { radius: radiusMeters });
    } catch (err) {
      console.error('Failed to find nearest ambulance:', err);
      // Show user-friendly error message
      if (err.response?.status === 404) {
        notify.warning(`No available ambulances found near ${selectedHospital.name}`);
      } else {
        notify.error('Failed to find nearest ambulance. Please try again.');
      }
    }
  }, [selectedHospital, findNearestAmbulance, radiusMeters, notify]);

  // Handle finding ambulances in radius
  const handleFindInRadius = useCallback(async (radius) => {
    // Get hospital from selection or from proximityResultOverride
    const hospital = selectedHospital || proximityResultOverride?.hospital;
    if (!hospital) return;
    
    // If we have a hospital from override, select it first and wait for state update
    if (proximityResultOverride?.hospital && !selectedHospital) {
      dispatchSelection({ type: 'SELECT_HOSPITAL', payload: proximityResultOverride.hospital });
      // Wait for state update before making API call
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    
    try {
       dispatchSelection({ type: 'SET_PROXIMITY_OVERRIDE', payload: null });
       await findAmbulancesInRadius(hospital.id, radius);
    } catch(err) {
      console.error('Failed to find ambulances in radius:', err);
      // Show user-friendly error message
      if (err.response?.status === 404) {
        notify.warning(`No ambulances found within ${radius/1000}km of ${hospital.name}`);
      } else {
        notify.error('Failed to search for ambulances. Please try again.');
      }
    }
  }, [selectedHospital, proximityResultOverride, findAmbulancesInRadius, notify]);

  // Handle ambulance selection
  const handleAmbulanceClick = useCallback((ambulance) => {
    dispatchSelection({ type: 'SELECT_AMBULANCE', payload: ambulance });
    clearResult();
    setShowTopN(false);
  }, [clearResult]);

  // Handle showing top N ambulances
  const handleShowTopN = useCallback(() => {
    // Get hospital from selection or from proximityResultOverride
    const hospital = selectedHospital || proximityResultOverride?.hospital;
    if (hospital) {
      // If we have a hospital from override, select it first
      if (proximityResultOverride?.hospital && !selectedHospital) {
        dispatchSelection({ type: 'SELECT_HOSPITAL', payload: proximityResultOverride.hospital });
      }
      clearResult();
      dispatchSelection({ type: 'SHOW_TOP_N' });
      // Use setTimeout to ensure state updates before showing panel
      setTimeout(() => setShowTopN(true), 0);
    }
  }, [selectedHospital, proximityResultOverride, clearResult]);

  // Handle simulate movement
  const handleSimulateMovement = useCallback(async () => {
    setSimulatingMovement(true);
    try {
      await simulateMovement();
      // Clear all state as positions have changed
      clearResult();
      dispatchSelection({ type: 'CLEAR_SELECTIONS' });
      setShowTopN(false);
      setShowAnalytics(false);
      setShowRadius(false);
    } catch (err) {
      console.error('Failed to simulate movement:', err);
    } finally {
      setSimulatingMovement(false);
    }
  }, [simulateMovement, clearResult]);

  // Handle refresh data
  const handleRefreshData = useCallback(async () => {
    try {
      await Promise.all([refetchHospitals(), refetchAmbulances()]);
      clearResult();
      setSelectedHospital(null);
      setSelectedHospitalCoords(null);
      setSelectedAmbulance(null);
      setSelectedAmbulanceCoords(null);
      setShowTopN(false);
      setShowAnalytics(false);
      setShowRadius(false);
      setWaitingForHospital(false);
    } catch (err) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to refresh data:', err);
      }
    }
  }, [refetchHospitals, refetchAmbulances, clearResult]);

  // Handle closing proximity panel
  const handleCloseProximity = useCallback(() => {
    clearResult();
    dispatchSelection({ type: 'CLEAR_SELECTIONS' });
    setShowTopN(false);
  }, [clearResult]);

  // Handle dispatch created
  const handleDispatchCreated = useCallback(async (hospitalId, ambulanceId) => {
    if (isDispatching) return; // Prevent double-dispatch
    
    setIsDispatching(true);
    const toastId = notify.loading('Dispatching ambulance...');
    
    try {
      const { dispatchApi } = await import('./services/api');
      await dispatchApi.create(hospitalId, ambulanceId, 'Dispatched from proximity panel');
      
      // Clear selection and refresh data
      clearResult();
      dispatchSelection({ type: 'CLEAR_SELECTIONS' });
      await refetchAmbulances();
      
      // Trigger dispatch panel refresh
      setDispatchRefreshTrigger(prev => prev + 1);
      
      notify.update(toastId, 'Ambulance dispatched successfully!', 'success');
    } catch (error) {
      console.error('Failed to dispatch:', error);
      const errorMessage = error.response?.data?.message || error.response?.data?.error || error.message;
      notify.update(toastId, 'Failed to dispatch: ' + errorMessage, 'error');
    } finally {
      setIsDispatching(false);
    }
  }, [notify, clearResult, refetchAmbulances, isDispatching]);

  // Handle ambulance status change from map
  const handleAmbulanceStatusChange = useCallback(async (ambulanceId, newStatus) => {
    const toastId = notify.loading(`Updating ambulance status...`);
    try {
      const { ambulanceApi } = await import('./services/api');
      await ambulanceApi.updateStatus(ambulanceId, newStatus);
      await refetchAmbulances();
      
      // Update selectedAmbulance if it's the one that was changed
      if (selectedAmbulance && selectedAmbulance.id === ambulanceId) {
        setSelectedAmbulance(prev => ({
          ...prev,
          status: newStatus,
          last_updated: new Date().toISOString()
        }));
      }
      
      notify.update(toastId, `Status updated to ${newStatus}`, 'success');
    } catch (error) {
      notify.update(toastId, 'Failed to update status: ' + (error.response?.data?.error || error.message), 'error');
    }
  }, [notify, refetchAmbulances, selectedAmbulance]);

  // Get nearest ambulance object
  const nearestAmbulance = proximityResult?.nearestAmbulance
    ? ambulances.find(a => a.id === proximityResult.nearestAmbulance.id)
    : null;

  // Show loading state
  if (hospitalsLoading && hospitals.length === 0) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        flexDirection: 'column',
        gap: '1rem'
      }}>
        <div className="spinner" style={{ width: 40, height: 40 }}></div>
        <p>Loading GIS Hospital Dashboard...</p>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>GIS Integrated Hospital System - Smart Response</title>
        <meta name="description" content="Real-time emergency response dashboard for managing hospital capacity and ambulance dispatch." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta property="og:title" content="GIS Integrated Hospital System" />
        <meta property="og:description" content="Coordinate emergency responses with real-time geospatial data." />
        <meta property="og:type" content="website" />
      </Helmet>

      <Suspense fallback={<div style={{ height: '60px', background: 'var(--header-bg)' }} />}>
        <Header
          isConnected={isConnected}
          onSimulateMovement={handleSimulateMovement}
          simulatingMovement={simulatingMovement}
          onRefreshData={handleRefreshData}
          onOpenAnalytics={() => setShowAnalytics(true)}
          onOpenPerformance={() => setShowPerformance(true)}
          onToggleSidebar={() => setIsSidebarOpen(true)}
        />
      </Suspense>
      
      <main className="main-content">
        <Suspense fallback={<div style={{ width: '320px', background: 'var(--sidebar-bg)' }} />}>
          <Sidebar
            hospitals={hospitals}
            ambulances={ambulances}
            selectedHospital={selectedHospital}
            selectedAmbulance={selectedAmbulance}
            onHospitalSelect={handleHospitalClick}
            onAmbulanceSelect={handleAmbulanceClick}
            nearestAmbulance={nearestAmbulance}
            onDispatchCreated={handleDispatchCreated}
            onRefreshHospitals={refetchHospitals}
            onRefreshAmbulances={refetchAmbulances}
            dispatchRefreshTrigger={dispatchRefreshTrigger}
            isOpen={isSidebarOpen}
            onClose={() => setIsSidebarOpen(false)}
          />
        </Suspense>

        {/* Mobile Sidebar Overlay */}
        {isSidebarOpen && (
          <div 
            className="sidebar-overlay"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}
        
        <div className="map-container">
          {/* Radius Controls */}
          {selectedHospital && (
            <div className="radius-controls">
              <h4>📍 Radius View</h4>
              <div className="radius-toggle">
                <input
                  type="checkbox"
                  id="showRadius"
                  checked={showRadius}
                  onChange={(e) => setShowRadius(e.target.checked)}
                />
                <label htmlFor="showRadius">Show radius circle</label>
              </div>
              {showRadius && (
                <div className="filter-group">
                  <label>
                    Radius: <span className="range-value">{(radiusMeters / 1000).toFixed(1)} km</span>
                  </label>
                  <input
                    type="range"
                    min="1000"
                    max="10000"
                    step="500"
                    value={radiusMeters}
                    onChange={(e) => setRadiusMeters(parseInt(e.target.value))}
                  />
                </div>
              )}
              <button
                className="popup-btn"
                onClick={handleShowTopN}
                style={{ marginTop: '0.5rem', fontSize: '0.8rem' }}
              >
                🔍 Find Top N Nearest
              </button>
            </div>
          )}

          {/* Selection Prompt Panel */}
          {selectedHospital && !proximityResult && !proximityResultOverride && !proximityLoading && !showTopN && (
            <div className="selection-prompt">
              <h4>🏥 {selectedHospital.name}</h4>
              <div style={{ marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
                <p style={{ fontSize: '0.9rem', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                  📍 {selectedHospital.address}
                </p>
                <div style={{ display: 'flex', gap: '1rem', marginTop: '0.75rem' }}>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-color)' }}>
                    🛏️ <strong>{selectedHospital.capacity}</strong> beds
                  </p>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-color)' }}>
                    {selectedHospital.emergency_services ? (
                      <span style={{ color: '#27ae60' }}>🚨 ER Available</span>
                    ) : (
                      <span style={{ color: '#e74c3c' }}>❌ No ER</span>
                    )}
                  </p>
                </div>
              </div>
              <p style={{ fontSize: '0.9rem', marginBottom: '0.75rem', fontWeight: '500' }}>What would you like to do?</p>
              <button
                className="popup-btn"
                onClick={handleFindNearestAmbulance}
                style={{ width: '100%', marginBottom: '0.5rem' }}
              >
                🚑 Find Nearest Ambulance
              </button>
              <button
                className="popup-btn"
                onClick={handleShowTopN}
                style={{ width: '100%' }}
              >
                🔍 Find Top N Nearest
              </button>
            </div>
          )}

          {selectedAmbulance && !selectedHospital && !proximityResult && !proximityResultOverride && !proximityLoading && (
            <div className="selection-prompt">
              <h4>🚑 {selectedAmbulance.unit_number}</h4>
              <div style={{ marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
                <p style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                  Status:{' '}
                  <span className={`status-badge status-${selectedAmbulance.status}`}>
                    {selectedAmbulance.status}
                  </span>
                </p>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                  📍 Location: {parseFloat(selectedAmbulance.latitude).toFixed(4)}, {parseFloat(selectedAmbulance.longitude).toFixed(4)}
                </p>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  🕐 Last Updated: {new Date(selectedAmbulance.last_updated).toLocaleTimeString()}
                </p>
              </div>
              <p style={{ fontSize: '0.9rem', marginBottom: '0.75rem', fontWeight: '500' }}>What would you like to do?</p>
              <button
                className="popup-btn calc-btn"
                onClick={() => dispatchSelection({ type: 'SET_WAITING_FOR_HOSPITAL', payload: true })}
                style={{ 
                  width: '100%', 
                  marginBottom: '0.5rem',
                  background: waitingForHospital ? 'var(--secondary-color)' : undefined,
                  color: waitingForHospital ? 'white' : undefined
                }}
                aria-label={waitingForHospital ? 'Click a hospital on the map' : 'Calculate distance to hospital'}
              >
                {waitingForHospital ? '👆 Now click a hospital on the map' : (
                  <>
                    <span style={{ marginRight: '0.5rem' }}>🏥</span>
                    Calculate Distance to Hospital
                  </>
                )}
              </button>
              {waitingForHospital && (
                <p style={{ fontSize: '0.8rem', color: 'var(--secondary-color)', marginTop: '0.5rem', fontStyle: 'italic', textAlign: 'center', fontWeight: '500' }}>
                  📍 Select a hospital from the map or list
                </p>
              )}
            </div>
          )}

          <Suspense fallback={<div style={{ width: '100%', height: '100%', background: '#e0e0e0' }} />}>
            <HospitalMap
              hospitals={hospitals}
              ambulances={ambulances}
              selectedHospital={selectedHospital}
              selectedAmbulance={selectedAmbulance}
              selectedHospitalCoords={selectedHospitalCoords}
              selectedAmbulanceCoords={selectedAmbulanceCoords}
              onHospitalClick={handleHospitalClick}
              onAmbulanceClick={handleAmbulanceClick}
              proximityResult={proximityResult}
              showRadius={showRadius}
              radiusMeters={radiusMeters}
              onAmbulanceStatusChange={handleAmbulanceStatusChange}
            />
          </Suspense>

          {((proximityResult || proximityResultOverride) || proximityLoading) && !showTopN && (
            <Suspense fallback={null}>
              <ProximityPanel
                result={proximityResultOverride || proximityResult}
                loading={proximityLoading}
                onClose={() => {
                  handleCloseProximity();
                  setProximityResultOverride(null);
                }}
                onFindNearest={handleFindNearestAmbulance}
                onFindTopN={handleShowTopN}
                onFindRadius={handleFindInRadius}
                hospitalName={selectedHospital?.name}
                onDispatch={handleDispatchCreated}
                isDispatching={isDispatching}
                ambulances={ambulances}
                onAmbulanceSelect={(ambulance) => {
                  // Close proximity result and normalize ambulance data
                  clearResult();
                  const normalizedAmbulance = normalizeAmbulance(ambulance);
                  
                  // Select the ambulance using reducer
                  dispatchSelection({ type: 'SELECT_AMBULANCE', payload: normalizedAmbulance });
                }}
              />
            </Suspense>
          )}

          {showTopN && selectedHospital && (
            <Suspense fallback={<div className="loading-indicator">Loading panel...</div>}>
              <TopNPanel
                hospitalId={selectedHospital.id}
                hospitalName={selectedHospital.name}
                radiusMeters={radiusMeters}
                onClose={() => setShowTopN(false)}
                onAmbulanceSelect={(ambulance) => {
                  // Close panel and normalize ambulance data
                  setShowTopN(false);
                  clearResult();
                  const normalizedAmbulance = normalizeAmbulance(ambulance);
                  
                  // Select the ambulance using reducer
                  dispatchSelection({ type: 'SELECT_AMBULANCE', payload: normalizedAmbulance });
                }}
                onDispatch={handleDispatchCreated}
              />
            </Suspense>
          )}
        </div>
      </main>

      {showAnalytics && (
        <Suspense fallback={null}>
          <AnalyticsModal onClose={() => setShowAnalytics(false)} />
        </Suspense>
      )}

      {showPerformance && (
        <Suspense fallback={null}>
          <PerformanceDashboard onClose={() => setShowPerformance(false)} />
        </Suspense>
      )}
    </>
  );
}

export default App;
