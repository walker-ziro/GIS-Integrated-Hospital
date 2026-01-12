import { useState, useCallback } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import HospitalMap from './components/HospitalMap';
import ProximityPanel from './components/ProximityPanel';
import TopNPanel from './components/TopNPanel';
import AnalyticsModal from './components/AnalyticsModal';
import { useTheme } from './contexts/ThemeContext';
import {
  useHospitals,
  useAmbulances,
  useProximity,
  useCacheStats,
  useSocketConnection,
} from './hooks/useData';

function App() {
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [simulatingMovement, setSimulatingMovement] = useState(false);
  const [showTopN, setShowTopN] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showRadius, setShowRadius] = useState(false);
  const [radiusMeters, setRadiusMeters] = useState(5000);
  const { theme } = useTheme();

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
    clearResult 
  } = useProximity();
  const { stats: cacheStats, invalidateCache } = useCacheStats();
  const isConnected = useSocketConnection();

  // Handle hospital selection and proximity calculation
  const handleHospitalClick = useCallback(async (hospital) => {
    setSelectedHospital(hospital);
    setShowTopN(false);
    try {
      await findNearestAmbulance(hospital.id);
    } catch (err) {
      console.error('Failed to find nearest ambulance:', err);
    }
  }, [findNearestAmbulance]);

  // Handle showing top N ambulances
  const handleShowTopN = useCallback(() => {
    if (selectedHospital) {
      clearResult();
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
    } catch (err) {
      console.error('Failed to simulate movement:', err);
    } finally {
      setSimulatingMovement(false);
    }
  }, [simulateMovement, clearResult]);

  // Handle refresh data
  const handleRefreshData = useCallback(() => {
    refetchHospitals();
    refetchAmbulances();
    clearResult();
    setSelectedHospital(null);
  }, [refetchHospitals, refetchAmbulances, clearResult]);

  // Handle closing proximity panel
  const handleCloseProximity = useCallback(() => {
    clearResult();
    setSelectedHospital(null);
    setShowTopN(false);
  }, [clearResult]);

  // Handle dispatch created
  const handleDispatchCreated = useCallback(() => {
    clearResult();
    setSelectedHospital(null);
  }, [clearResult]);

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
      <Header
        isConnected={isConnected}
        onSimulateMovement={handleSimulateMovement}
        simulatingMovement={simulatingMovement}
        onRefreshData={handleRefreshData}
        onOpenAnalytics={() => setShowAnalytics(true)}
      />
      
      <main className="main-content">
        <Sidebar
          hospitals={hospitals}
          ambulances={ambulances}
          selectedHospital={selectedHospital}
          onHospitalSelect={handleHospitalClick}
          cacheStats={cacheStats}
          onCacheInvalidate={invalidateCache}
          nearestAmbulance={nearestAmbulance}
          onDispatchCreated={handleDispatchCreated}
        />
        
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

          <HospitalMap
            hospitals={hospitals}
            ambulances={ambulances}
            selectedHospital={selectedHospital}
            onHospitalClick={handleHospitalClick}
            proximityResult={proximityResult}
            showRadius={showRadius}
            radiusMeters={radiusMeters}
            theme={theme}
          />
          
          {!showTopN && (proximityResult || proximityLoading || proximityError) && (
            <ProximityPanel
              result={proximityResult}
              loading={proximityLoading}
              error={proximityError}
              onClose={handleCloseProximity}
            />
          )}

          {showTopN && selectedHospital && (
            <TopNPanel
              hospitalId={selectedHospital.id}
              hospitalName={selectedHospital.name}
              onClose={() => setShowTopN(false)}
              onAmbulanceSelect={(ambulance) => {
                console.log('Selected ambulance:', ambulance);
              }}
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
