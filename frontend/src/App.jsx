import { useState, useCallback } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import HospitalMap from './components/HospitalMap';
import ProximityPanel from './components/ProximityPanel';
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
    try {
      await findNearestAmbulance(hospital.id);
    } catch (err) {
      console.error('Failed to find nearest ambulance:', err);
    }
  }, [findNearestAmbulance]);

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
  }, [clearResult]);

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
      />
      
      <main className="main-content">
        <Sidebar
          hospitals={hospitals}
          ambulances={ambulances}
          selectedHospital={selectedHospital}
          onHospitalSelect={handleHospitalClick}
          cacheStats={cacheStats}
          onCacheInvalidate={invalidateCache}
        />
        
        <div className="map-container">
          <HospitalMap
            hospitals={hospitals}
            ambulances={ambulances}
            selectedHospital={selectedHospital}
            onHospitalClick={handleHospitalClick}
            proximityResult={proximityResult}
          />
          
          {(proximityResult || proximityLoading || proximityError) && (
            <ProximityPanel
              result={proximityResult}
              loading={proximityLoading}
              error={proximityError}
              onClose={handleCloseProximity}
            />
          )}
        </div>
      </main>
    </>
  );
}

export default App;
