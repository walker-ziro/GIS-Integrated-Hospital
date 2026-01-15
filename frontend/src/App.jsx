import { useState, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNotification } from './contexts/NotificationContext';
import { DEFAULT_RADIUS_METERS } from './utils/constants';
import { normalizeAmbulance, calculateDistance } from './utils/dataTransforms';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import HospitalMap from './components/HospitalMap';
import ProximityPanel from './components/ProximityPanel';
import TopNPanel from './components/TopNPanel';
import AnalyticsModal from './components/AnalyticsModal';
import {
  useHospitals,
  useAmbulances,
  useProximity,
  useSocketConnection,
} from './hooks/useData';

function App() {
  const notify = useNotification();
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [selectedAmbulance, setSelectedAmbulance] = useState(null);
  const [selectedHospitalCoords, setSelectedHospitalCoords] = useState(null);
  const [selectedAmbulanceCoords, setSelectedAmbulanceCoords] = useState(null);
  const [simulatingMovement, setSimulatingMovement] = useState(false);
  const [showTopN, setShowTopN] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showRadius, setShowRadius] = useState(false);
  const [radiusMeters, setRadiusMeters] = useState(DEFAULT_RADIUS_METERS);
  const [waitingForHospital, setWaitingForHospital] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [dispatchRefreshTrigger, setDispatchRefreshTrigger] = useState(0);
  const [proximityResultOverride, setProximityResultOverride] = useState(null);
  const [isDispatching, setIsDispatching] = useState(false);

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
    setSelectedHospital(hospital);
    setSelectedHospitalCoords({
      latitude: hospital.latitude,
      longitude: hospital.longitude
    });
    setShowTopN(false);
    
    // If waiting for hospital selection from ambulance, calculate distance
    if (waitingForHospital && selectedAmbulance) {
      setWaitingForHospital(false);
      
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
      
      // Manually set the proximity result
      clearResult();
      setProximityResultOverride(customResult);
    } else {
      setSelectedAmbulance(null);
      setSelectedAmbulanceCoords(null);
      clearResult();
      setProximityResultOverride(null);
    }
  }, [clearResult, waitingForHospital, selectedAmbulance, radiusMeters]);

  // Handle finding nearest ambulance
  const handleFindNearestAmbulance = useCallback(async () => {
    if (!selectedHospital) return;
    try {
      await findNearestAmbulance(selectedHospital.id, { radius: radiusMeters });
    } catch (err) {
      console.error('Failed to find nearest ambulance:', err);
    }
  }, [selectedHospital, findNearestAmbulance, radiusMeters]);

  // Handle finding ambulances in radius
  const handleFindInRadius = useCallback(async (radius) => {
    if (!selectedHospital) return;
    try {
       setProximityResultOverride(null);
       await findAmbulancesInRadius(selectedHospital.id, radius);
    } catch(err) {
      console.error('Failed to find ambulances in radius:', err);
    }
  }, [selectedHospital, findAmbulancesInRadius]);

  // Handle ambulance selection
  const handleAmbulanceClick = useCallback((ambulance) => {
    setSelectedAmbulance(ambulance);
    setSelectedAmbulanceCoords({
      latitude: ambulance.latitude,
      longitude: ambulance.longitude
    });
    setSelectedHospital(null);
    setSelectedHospitalCoords(null);
    clearResult();
    setShowTopN(false);
    setWaitingForHospital(false);
  }, [clearResult]);

  // Handle showing top N ambulances
  const handleShowTopN = useCallback(() => {
    if (selectedHospital) {
      clearResult();
      setProximityResultOverride(null);
      setSelectedAmbulance(null); // Ensure ambulance selection is cleared
      setSelectedAmbulanceCoords(null);
      setShowTopN(true);
    }
  }, [selectedHospital, clearResult]);

  // Handle simulate movement
  const handleSimulateMovement = useCallback(async () => {
    setSimulatingMovement(true);
    try {
      await simulateMovement();
      // Clear proximity result as positions have changed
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
    setProximityResultOverride(null);
    setSelectedHospital(null);
    setSelectedHospitalCoords(null);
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
      setProximityResultOverride(null);
      setSelectedHospital(null);
      setSelectedHospitalCoords(null);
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

      <Header
        isConnected={isConnected}
        onSimulateMovement={handleSimulateMovement}
        simulatingMovement={simulatingMovement}
        onRefreshData={handleRefreshData}
        onOpenAnalytics={() => setShowAnalytics(true)}
        onToggleSidebar={() => setIsSidebarOpen(true)}
      />
      
      <main className="main-content">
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
                onClick={() => setWaitingForHospital(true)}
                style={{ 
                  width: '100%', 
                  marginBottom: '0.5rem',
                  background: waitingForHospital ? 'var(--secondary-color)' : undefined,
                  color: waitingForHospital ? 'white' : undefined
                }}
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

          {((proximityResult || proximityResultOverride) || proximityLoading) && !showTopN && (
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
                // Close proximity panel and clear selections
                clearResult();
                setSelectedHospital(null);
                setSelectedHospitalCoords(null);
                
                // Transform the ambulance data structure to match regular ambulance format
                const normalizedAmbulance = normalizeAmbulance(ambulance);
                
                // Select the ambulance
                setSelectedAmbulance(normalizedAmbulance);
                setSelectedAmbulanceCoords({
                  latitude: normalizedAmbulance.latitude,
                  longitude: normalizedAmbulance.longitude
                });
              }}
            />
          )}

          {showTopN && selectedHospital && (
            <TopNPanel
              hospitalId={selectedHospital.id}
              hospitalName={selectedHospital.name}
              radiusMeters={radiusMeters}
              onClose={() => setShowTopN(false)}
              onAmbulanceSelect={(ambulance) => {
                // Close all modals and clear selections
                setShowTopN(false);
                clearResult();
                setSelectedHospital(null);
                setSelectedHospitalCoords(null);
                
                // Transform the Top N ambulance data structure to match regular ambulance structure
                const normalizedAmbulance = normalizeAmbulance(ambulance);
                
                // Select the ambulance
                setSelectedAmbulance(normalizedAmbulance);
                setSelectedAmbulanceCoords({
                  latitude: normalizedAmbulance.latitude,
                  longitude: normalizedAmbulance.longitude
                });
              }}
              onDispatch={handleDispatchCreated}
            />
          )}
        </div>
      </main>

      {showAnalytics && (
        <AnalyticsModal onClose={() => setShowAnalytics(false)} />
      )}
    </>
  );
}

export default App;
