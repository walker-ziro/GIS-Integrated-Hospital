import { useState } from 'react';
import FilterPanel from './FilterPanel';
import ExportPanel from './ExportPanel';
import DispatchPanel from './DispatchPanel';

function Sidebar({
  hospitals,
  ambulances,
  selectedHospital,
  onHospitalSelect,
  cacheStats,
  onCacheInvalidate,
  nearestAmbulance,
  onDispatchCreated,
}) {
  const [activeTab, setActiveTab] = useState('list');
  const [filters, setFilters] = useState({});

  // Apply filters
  const filteredHospitals = hospitals.filter(h => {
    if (filters.search && !h.name.toLowerCase().includes(filters.search.toLowerCase())) {
      return false;
    }
    if (filters.emergencyOnly && !h.emergency_services) {
      return false;
    }
    if (h.capacity < (filters.minCapacity || 0)) {
      return false;
    }
    return true;
  });

  const filteredAmbulances = ambulances.filter(a => {
    if (filters.status && a.status !== filters.status) {
      return false;
    }
    return true;
  });

  return (
    <aside className="sidebar">
      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'list' ? 'active' : ''}`}
          onClick={() => setActiveTab('list')}
        >
          📋 List
        </button>
        <button
          className={`tab ${activeTab === 'filters' ? 'active' : ''}`}
          onClick={() => setActiveTab('filters')}
        >
          🔍 Filters
        </button>
        <button
          className={`tab ${activeTab === 'dispatch' ? 'active' : ''}`}
          onClick={() => setActiveTab('dispatch')}
        >
          🚑 Dispatch
        </button>
        <button
          className={`tab ${activeTab === 'export' ? 'active' : ''}`}
          onClick={() => setActiveTab('export')}
        >
          📥 Export
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'list' && (
          <>
            {/* Hospitals Section */}
            <section className="sidebar-section">
              <div className="sidebar-header">
                <span>🏥 Hospitals ({filteredHospitals.length})</span>
              </div>
              <div className="sidebar-content">
                {filteredHospitals.length === 0 ? (
                  <div className="loading">
                    No hospitals match filters
                  </div>
                ) : (
                  filteredHospitals.map((hospital) => (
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
                <span>🚑 Ambulances ({filteredAmbulances.length})</span>
              </div>
              <div className="sidebar-content">
                {filteredAmbulances.length === 0 ? (
                  <div className="loading">
                    No ambulances match filters
                  </div>
                ) : (
                  filteredAmbulances.map((ambulance) => (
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
          </>
        )}

        {activeTab === 'filters' && (
          <FilterPanel
            onFilterChange={setFilters}
            hospitals={hospitals}
            ambulances={ambulances}
          />
        )}

        {activeTab === 'dispatch' && (
          <DispatchPanel
            selectedHospital={selectedHospital}
            nearestAmbulance={nearestAmbulance}
            onDispatchCreated={onDispatchCreated}
          />
        )}

        {activeTab === 'export' && (
          <ExportPanel
            hospitals={hospitals}
            ambulances={ambulances}
          />
        )}
      </div>
    </aside>
  );
}

export default Sidebar;
