import { useState, useEffect } from 'react';
import { useNotification } from '../contexts/NotificationContext';
import { proximityApi } from '../services/api';

function TopNPanel({ hospitalId, hospitalName, radiusMeters, onClose, onAmbulanceSelect, onDispatch }) {
  const notify = useNotification();
  const [limit, setLimit] = useState(3);
  const [status, setStatus] = useState('');
  const [ambulances, setAmbulances] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchTopAmbulances = async () => {
    if (!hospitalId) return;
    
    setLoading(true);
    setError(null);
    try {
      const response = await proximityApi.findTopNearestAmbulances(
        hospitalId,
        limit,
        status || null,
        radiusMeters
      );
      setAmbulances(response.data.data.ambulances);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDispatch = (ambulance, e) => {
    e.stopPropagation();
    if (ambulance.status !== 'available') {
      notify.warning('Only available ambulances can be dispatched');
      return;
    }
    if (onDispatch) {
      onDispatch(hospitalId, ambulance.id);
    }
  };

  // Fetch on mount and when params change
  useEffect(() => {
    fetchTopAmbulances();
  }, [hospitalId, limit, status, radiusMeters]);

  return (
    <div className="proximity-panel" style={{ maxWidth: '600px' }}>
      <button className="close-btn" onClick={onClose}>×</button>
      
      <h3>🎯 Top Nearest Ambulances</h3>
      <p style={{ fontSize: '0.9rem', marginBottom: '1rem', color: '#7f8c8d' }}>
        {hospitalName}
      </p>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: '0.85rem', display: 'block', marginBottom: '0.5rem', color: 'var(--text-color)' }}>
            Number of ambulances
          </label>
          <select
            value={limit}
            onChange={(e) => setLimit(parseInt(e.target.value))}
            style={{ width: '100%', padding: '0.5rem', borderRadius: '5px', background: 'var(--bg-color)', color: 'var(--text-color)', border: '1px solid var(--border-color)' }}
          >
            <option value="3">Top 3</option>
            <option value="5">Top 5</option>
            <option value="10">Top 10</option>
          </select>
        </div>

        <div style={{ flex: 1 }}>
          <label style={{ fontSize: '0.85rem', display: 'block', marginBottom: '0.5rem', color: 'var(--text-color)' }}>
            Filter by status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            style={{ width: '100%', padding: '0.5rem', borderRadius: '5px', background: 'var(--bg-color)', color: 'var(--text-color)', border: '1px solid var(--border-color)' }}
          >
            <option value="">All</option>
            <option value="available">Available</option>
            <option value="en-route">En Route</option>
            <option value="busy">Busy</option>
          </select>
        </div>
      </div>

      <button
        onClick={fetchTopAmbulances}
        className="popup-btn"
        disabled={loading}
        style={{ marginBottom: '1rem' }}
      >
        {loading ? 'Searching...' : '🔍 Find Nearest'}
      </button>

      {error && (
        <div className="error" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {!loading && !error && ambulances.length === 0 && (
        <div style={{ 
          padding: '2rem 1rem', 
          textAlign: 'center', 
          color: '#7f8c8d',
          background: 'var(--bg-secondary)',
          borderRadius: '8px',
          marginBottom: '1rem'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🔍</div>
          <p style={{ fontWeight: '500', marginBottom: '0.5rem' }}>No ambulances found</p>
          <p style={{ fontSize: '0.85rem' }}>
            Try adjusting the filters or increasing the search radius
          </p>
        </div>
      )}

      {ambulances.length > 0 && (
        <div className="ambulance-list">
          {ambulances.map((ambulance, index) => (
            <div
              key={ambulance.id}
              className="ambulance-list-item"
              onClick={() => onAmbulanceSelect && onAmbulanceSelect(ambulance)}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 'bold', marginBottom: '0.25rem' }}>
                  #{index + 1}: {ambulance.unitNumber}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#7f8c8d' }}>
                  {ambulance.distance.kilometers} km ({ambulance.distance.miles} mi)
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <span className={`status-badge status-${ambulance.status}`}>
                  {ambulance.status}
                </span>
                {onDispatch && (
                  <button
                    className="popup-btn"
                    onClick={(e) => handleDispatch(ambulance, e)}
                    disabled={ambulance.status !== 'available'}
                    style={{
                      padding: '0.4rem 0.8rem',
                      fontSize: '0.85rem',
                      background: ambulance.status === 'available' ? 'var(--secondary-color)' : '#95a5a6',
                      cursor: ambulance.status === 'available' ? 'pointer' : 'not-allowed'
                    }}
                  >
                    🚑 Dispatch
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default TopNPanel;
