import { useState, useEffect, useCallback } from 'react';
import { hospitalApi, ambulanceApi, proximityApi } from '../services/api';
import socketService from '../services/socket';import { CACHE_STATS_REFRESH_INTERVAL } from '../utils/constants';
// Hook for fetching hospitals
export function useHospitals() {
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHospitals = useCallback(async () => {
    try {
      setLoading(true);
      const response = await hospitalApi.getAll();
      setHospitals(response.data.data);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to fetch hospitals');
      if (process.env.NODE_ENV === 'development') {
        console.error('Error fetching hospitals:', err);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHospitals();
  }, [fetchHospitals]);

  return { hospitals, loading, error, refetch: fetchHospitals };
}

// Hook for fetching ambulances with real-time updates
export function useAmbulances() {
  const [ambulances, setAmbulances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAmbulances = useCallback(async () => {
    try {
      setLoading(true);
      const response = await ambulanceApi.getAll();
      setAmbulances(response.data.data);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to fetch ambulances');
      console.error('Error fetching ambulances:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAmbulances();

    // Set up WebSocket listeners for real-time updates
    const handleAmbulanceUpdated = (ambulance) => {
      setAmbulances(prev =>
        prev.map(a => (a.id === ambulance.id ? ambulance : a))
      );
    };

    const handleAmbulancesUpdated = (updatedAmbulances) => {
      setAmbulances(updatedAmbulances);
    };

    const handleAmbulanceCreated = (ambulance) => {
      setAmbulances(prev => {
        if (prev.some(a => String(a.id) === String(ambulance.id))) return prev;
        return [...prev, ambulance];
      });
    };

    const handleAmbulanceDeleted = ({ id }) => {
      setAmbulances(prev => prev.filter(a => a.id !== parseInt(id)));
    };

    socketService.onAmbulanceUpdated(handleAmbulanceUpdated);
    socketService.onAmbulancesUpdated(handleAmbulancesUpdated);
    socketService.onAmbulanceCreated(handleAmbulanceCreated);
    socketService.onAmbulanceDeleted(handleAmbulanceDeleted);

    return () => {
      socketService.off('ambulanceUpdated', handleAmbulanceUpdated);
      socketService.off('ambulancesUpdated', handleAmbulancesUpdated);
      socketService.off('ambulanceCreated', handleAmbulanceCreated);
      socketService.off('ambulanceDeleted', handleAmbulanceDeleted);
    };
  }, [fetchAmbulances]);

  const updatePosition = useCallback(async (id, longitude, latitude) => {
    try {
      const response = await ambulanceApi.updatePosition(id, longitude, latitude);
      return response.data.data;
    } catch (err) {
      console.error('Error updating ambulance position:', err);
      throw err;
    }
  }, []);

  const simulateMovement = useCallback(async () => {
    try {
      const response = await ambulanceApi.simulateMovement();
      return response.data.data;
    } catch (err) {
      console.error('Error simulating movement:', err);
      throw err;
    }
  }, []);

  return {
    ambulances,
    loading,
    error,
    refetch: fetchAmbulances,
    updatePosition,
    simulateMovement,
  };
}

// Hook for proximity calculations
export function useProximity() {
  const [proximityResult, setProximityResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const findNearestAmbulance = useCallback(async (hospitalId, options = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await proximityApi.findNearestAmbulance(hospitalId, options);
      setProximityResult(response.data.data);
      return response.data.data;
    } catch (err) {
      const errorMessage = err.response?.data?.error || err.message || 'Failed to find nearest ambulance';
      setError(errorMessage);
      console.error('Error finding nearest ambulance:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const clearResult = useCallback(() => {
    setProximityResult(null);
    setError(null);
  }, []);

  const findAmbulancesInRadius = useCallback(async (hospitalId, radiusMeters, options = {}) => {
      try {
        setLoading(true);
        setError(null);
        // Ensure backend supports this endpoint or similar logic
        const response = await proximityApi.findAmbulancesInRadius(hospitalId, radiusMeters, options.status);
        
        // specific structure returned by backend
        let ambulances = [];
        if (Array.isArray(response.data.data)) {
             ambulances = response.data.data;
        } else if (response.data.data && Array.isArray(response.data.data.ambulances)) {
             ambulances = response.data.data.ambulances;
        }
        
        setProximityResult({
            ambulances: ambulances,
            hospitalId: hospitalId,
            radiusMeters: radiusMeters,
            count: ambulances.length,
            type: 'radius'
        });
        return response.data.data;
      } catch (err) {
        const errorMessage = err.response?.data?.error || err.message || 'Failed to find ambulances in radius';
        setError(errorMessage);
        console.error('Error finding ambulances in radius:', err);
        throw err;
      } finally {
        setLoading(false);
      }
  }, []);

  return {
    proximityResult,
    loading,
    error,
    findNearestAmbulance,
    findAmbulancesInRadius,
    clearResult,
  };
}

// Hook for cache statistics
export function useCacheStats() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      const response = await proximityApi.getCacheStats();
      setStats(response.data.data);
    } catch (err) {
      console.error('Error fetching cache stats:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const invalidateCache = useCallback(async () => {
    try {
      await proximityApi.invalidateCache();
      await fetchStats();
    } catch (err) {
      console.error('Error invalidating cache:', err);
    }
  }, [fetchStats]);

  useEffect(() => {
    fetchStats();
    // Refresh stats periodically
    const interval = setInterval(fetchStats, CACHE_STATS_REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchStats]);

  return { stats, loading, refetch: fetchStats, invalidateCache };
}

// Hook for WebSocket connection status
export function useSocketConnection() {
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const socket = socketService.connect();

    const handleConnect = () => setIsConnected(true);
    const handleDisconnect = () => setIsConnected(false);

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    // Check initial connection status
    setIsConnected(socket.connected);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
    };
  }, []);

  return isConnected;
}
