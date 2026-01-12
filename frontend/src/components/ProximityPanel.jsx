function ProximityPanel({ result, loading, error, onClose, onFindNearest, onFindTopN }) {
  if (loading) {
    return (
      <div className="proximity-panel">
        <button className="close-btn" onClick={onClose}>
          ×
        </button>
        <div className="loading">
          <span className="spinner"></span>
          Calculating nearest ambulance...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="proximity-panel">
        <button className="close-btn" onClick={onClose}>
          ×
        </button>
        <div className="error">
          ⚠️ {error}
        </div>
      </div>
    );
  }

  if (!result) return null;

  return (
    <div className="proximity-panel">
      <button className="close-btn" onClick={onClose}>
        ×
      </button>
      
      <h3>🎯 Nearest Ambulance Found</h3>
      
      <div className="proximity-details">
        <div className="proximity-item">
          <label>🏥 Hospital</label>
          <span>{result.hospital.name}</span>
        </div>
        
        <div className="proximity-item">
          <label>🚑 Ambulance</label>
          <span>{result.nearestAmbulance.unitNumber}</span>
        </div>
        
        <div className="proximity-item">
          <label>📍 Ambulance Status</label>
          <span className={`status-badge status-${result.nearestAmbulance.status}`}>
            {result.nearestAmbulance.status}
          </span>
        </div>
        
        <div className="proximity-item">
          <label>🕐 Last Updated</label>
          <span>
            {new Date(result.nearestAmbulance.lastUpdated).toLocaleTimeString()}
          </span>
        </div>
        
        <div className="proximity-distance">
          <div className="distance-value">
            {result.distance.kilometers} km
          </div>
          <div className="distance-unit">
            ({result.distance.meters} meters / {result.distance.miles} miles)
          </div>
        </div>
      </div>
      
      <div className={`cache-indicator ${result.fromCache ? 'cache-hit' : 'cache-miss'}`}>
        {result.fromCache ? (
          <>⚡ Result from cache (faster response)</>
        ) : (
          <>🔍 Fresh calculation from database</>
        )}
      </div>
      
      <p style={{ 
        textAlign: 'center', 
        marginTop: '0.5rem', 
        fontSize: '0.75rem', 
        color: '#7f8c8d' 
      }}>
        Calculated at: {new Date(result.calculatedAt).toLocaleString()}
      </p>

      {/* Action Buttons */}
      <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
        <p style={{ fontSize: '0.9rem', marginBottom: '0.75rem', fontWeight: '500', color: 'var(--text-color)' }}>
          What would you like to do?
        </p>
        <button
          className="popup-btn"
          onClick={onFindNearest}
          style={{ width: '100%', marginBottom: '0.5rem' }}
        >
          🚑 Find Nearest Ambulance
        </button>
        <button
          className="popup-btn"
          onClick={onFindTopN}
          style={{ width: '100%' }}
        >
          🔍 Find Top N Nearest
        </button>
      </div>
    </div>
  );
}

export default ProximityPanel;
