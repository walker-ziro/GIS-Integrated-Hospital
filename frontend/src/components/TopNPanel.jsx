import { useState, useEffect } from 'react';
import { proximityApi } from '../services/api';

function TopNPanel({ hospitalId, hospitalName, radiusMeters, onClose, onAmbulanceSelect }) {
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
      console.error('Error fetching top N ambulances:', err);
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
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

      {ambulances.length > 0 && (
        <div className="ambulance-list">
          {ambulances.map((ambulance, index) => (
            <div
              key={ambulance.id}
              className="ambulance-list-item"
              onClick={() => onAmbulanceSelect && onAmbulanceSelect(ambulance)}
            >
              <div>
                <div style={{ fontWeight: 'bold', marginBottom: '0.25rem' }}>
                  #{index + 1}: {ambulance.unitNumber}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#7f8c8d' }}>
                  {ambulance.distance.kilometers} km ({ambulance.distance.miles} mi)
                </div>
              </div>
              <span className={`status-badge status-${ambulance.status}`}>
                {ambulance.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default TopNPanel;
