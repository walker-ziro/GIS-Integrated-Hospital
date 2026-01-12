function Sidebar({
  hospitals,
  ambulances,
  selectedHospital,
  onHospitalSelect,
  cacheStats,
  onCacheInvalidate,
}) {
  return (
    <aside className="sidebar">
      {/* Hospitals Section */}
      <section className="sidebar-section">
        <div className="sidebar-header">
          <span>🏥 Hospitals ({hospitals.length})</span>
        </div>
        <div className="sidebar-content">
          {hospitals.length === 0 ? (
            <div className="loading">
              <span className="spinner"></span>
              Loading hospitals...
            </div>
          ) : (
            hospitals.map((hospital) => (
              <div
                key={hospital.id}
                className={`list-item ${
                  selectedHospital?.id === hospital.id ? 'selected' : ''
                }`}
                onClick={() => onHospitalSelect(hospital)}
              >
                <div className="list-item-info">
                  <h4>{hospital.name}</h4>
                  <p>
                    {hospital.capacity} beds •{' '}
                    {hospital.emergency_services ? '🚨 ER' : 'No ER'}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Ambulances Section */}
      <section className="sidebar-section">
        <div className="sidebar-header">
          <span>🚑 Ambulances ({ambulances.length})</span>
        </div>
        <div className="sidebar-content">
          {ambulances.length === 0 ? (
            <div className="loading">
              <span className="spinner"></span>
              Loading ambulances...
            </div>
          ) : (
            ambulances.map((ambulance) => (
              <div key={ambulance.id} className="list-item">
                <div className="list-item-info">
                  <h4>{ambulance.unit_number}</h4>
                  <p>
                    {parseFloat(ambulance.latitude).toFixed(4)},{' '}
                    {parseFloat(ambulance.longitude).toFixed(4)}
                  </p>
                </div>
                <span className={`status-badge status-${ambulance.status}`}>
                  {ambulance.status}
                </span>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Cache Stats Section */}
      <section className="sidebar-section">
        <div className="sidebar-header">
          <span>📊 Cache Stats</span>
          <button
            className="header-btn"
            onClick={onCacheInvalidate}
            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
          >
            Clear
          </button>
        </div>
        <div className="cache-stats">
          {cacheStats ? (
            <>
              <div className="cache-stats-row">
                <span>Status:</span>
                <span style={{ color: cacheStats.connected ? '#27ae60' : '#e74c3c' }}>
                  {cacheStats.connected ? '🟢 Connected' : '🔴 Disconnected'}
                </span>
              </div>
              <div className="cache-stats-row">
                <span>Cached Hospitals:</span>
                <span>{cacheStats.cachedHospitals || 0}</span>
              </div>
              <div className="cache-stats-row">
                <span>TTL:</span>
                <span>{cacheStats.ttl || 300}s</span>
              </div>
            </>
          ) : (
            <div className="loading">Loading stats...</div>
          )}
        </div>
      </section>
    </aside>
  );
}

export default Sidebar;
