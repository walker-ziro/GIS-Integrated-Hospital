function ProximityPanel({ result, loading, error, onClose }) {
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
    </div>
  );
}

export default ProximityPanel;
