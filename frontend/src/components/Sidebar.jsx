import { useState, useMemo } from 'react';
import FilterPanel from './FilterPanel';
import ExportPanel from './ExportPanel';
import DispatchPanel from './DispatchPanel';
import ManagementPanel from './ManagementPanel';

/**
 * Sidebar component with tabbed interface for managing hospitals, ambulances, and dispatches
 * @param {Object} props - Component props
 * @param {Array} props.hospitals - Array of hospital objects
 * @param {Array} props.ambulances - Array of ambulance objects
 * @param {Object} props.selectedHospital - Currently selected hospital
 * @param {Object} props.selectedAmbulance - Currently selected ambulance
 * @param {Function} props.onHospitalSelect - Hospital selection handler
 * @param {Function} props.onAmbulanceSelect - Ambulance selection handler
 * @param {Object} props.nearestAmbulance - Nearest ambulance to selected hospital
 * @param {Function} props.onDispatchCreated - Dispatch creation handler
 * @param {Function} props.onRefreshHospitals - Hospital refresh handler
 * @param {Function} props.onRefreshAmbulances - Ambulance refresh handler
 * @param {number} props.dispatchRefreshTrigger - Trigger for dispatch refresh
 * @param {boolean} props.isOpen - Sidebar open state
 * @param {Function} props.onClose - Sidebar close handler
 */
function Sidebar({
  hospitals,
  ambulances,
  selectedHospital,
  selectedAmbulance,
  onHospitalSelect,
  onAmbulanceSelect,
  nearestAmbulance,
  onDispatchCreated,
  onRefreshHospitals,
  onRefreshAmbulances,
  dispatchRefreshTrigger,
  isOpen,
  onClose
}) {
  const [activeTab, setActiveTab] = useState('list');
  const [listSubTab, setListSubTab] = useState('hospitals');
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    emergencyOnly: false,
    minCapacity: 0,
    radius: 5000,
  });

  // Memoize filtered results for better performance
  const filteredHospitals = useMemo(() => {
    return hospitals.filter(h => {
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
  }, [hospitals, filters.search, filters.emergencyOnly, filters.minCapacity]);

  const filteredAmbulances = useMemo(() => {
    return ambulances.filter(a => {
      if (filters.status && a.status !== filters.status) {
        return false;
      }
      return true;
    });
  }, [ambulances, filters.status]);

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <button className="sidebar-close-btn" onClick={onClose} aria-label="Close Sidebar">×</button>
      {/* Tabs */}
      <div className="tabs" role="tablist" aria-label="Sidebar navigation">
        <button
          className={`tab ${activeTab === 'list' ? 'active' : ''}`}
          onClick={() => setActiveTab('list')}
          role="tab"
          aria-selected={activeTab === 'list'}
          aria-controls="list-panel"
        >
          📋 List
        </button>
        <button
          className={`tab ${activeTab === 'filters' ? 'active' : ''}`}
          onClick={() => setActiveTab('filters')}
          role="tab"
          aria-selected={activeTab === 'filters'}
          aria-controls="filters-panel"
        >
          🔍 Filters
        </button>
        <button
          className={`tab ${activeTab === 'dispatch' ? 'active' : ''}`}
          onClick={() => setActiveTab('dispatch')}
          role="tab"
          aria-selected={activeTab === 'dispatch'}
          aria-controls="dispatch-panel"
        >
          🚑 Dispatch
        </button>
        <button
          className={`tab ${activeTab === 'export' ? 'active' : ''}`}
          onClick={() => setActiveTab('export')}
          role="tab"
          aria-selected={activeTab === 'export'}
          aria-controls="export-panel"
        >
          📥 Export
        </button>
        <button
          className={`tab ${activeTab === 'manage' ? 'active' : ''}`}
          onClick={() => setActiveTab('manage')}
          role="tab"
          aria-selected={activeTab === 'manage'}
          aria-controls="manage-panel"
        >
          ⚙️ Manage
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'list' && (
          <>
            {/* Sub-tabs for Hospitals and Ambulances */}
            <div className="sub-tabs" role="tablist" aria-label="Entity type">
              <button 
                className={listSubTab === 'hospitals' ? 'active' : ''} 
                onClick={() => setListSubTab('hospitals')}
                role="tab"
                aria-selected={listSubTab === 'hospitals'}
                aria-label={`Hospitals (${filteredHospitals.length})`}
              >
                🏥 Hospitals
              </button>
              <button 
                className={listSubTab === 'ambulances' ? 'active' : ''} 
                onClick={() => setListSubTab('ambulances')}
                role="tab"
                aria-selected={listSubTab === 'ambulances'}
                aria-label={`Ambulances (${filteredAmbulances.length})`}
              >
                🚑 Ambulances
              </button>
            </div>

            {/* Hospitals Section */}
            {listSubTab === 'hospitals' && (
              <div className="sidebar-content">
                <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-secondary)', fontWeight: '500' }}>
                  <span>🏥 Hospitals ({filteredHospitals.length})</span>
                </div>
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
            )}

            {/* Ambulances Section */}
            {listSubTab === 'ambulances' && (
              <div className="sidebar-content">
                <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-secondary)', fontWeight: '500' }}>
                  <span>🚑 Ambulances ({filteredAmbulances.length})</span>
                </div>
                {filteredAmbulances.length === 0 ? (
                  <div className="loading">
                    No ambulances match filters
                  </div>
                ) : (
                  filteredAmbulances.map((ambulance) => (
                    <div 
                      key={ambulance.id} 
                      className={`list-item ${
                        selectedAmbulance?.id === ambulance.id ? 'selected' : ''
                      }`}
                      onClick={() => onAmbulanceSelect(ambulance)}
                    >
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
            )}

          </>
        )}

        {activeTab === 'filters' && (
          <FilterPanel
            onFilterChange={setFilters}
            hospitals={hospitals}
            ambulances={ambulances}
            filters={filters}
          />
        )}

        {activeTab === 'dispatch' && (
          <DispatchPanel
            selectedHospital={selectedHospital}
            nearestAmbulance={nearestAmbulance}
            onDispatchCreated={onDispatchCreated}
            refreshTrigger={dispatchRefreshTrigger}
          />
        )}

        {activeTab === 'export' && (
          <ExportPanel
            hospitals={hospitals}
            ambulances={ambulances}
          />
        )}

        {activeTab === 'manage' && (
          <ManagementPanel
            hospitals={hospitals}
            ambulances={ambulances}
            onRefresh={() => {
              if (onRefreshHospitals) onRefreshHospitals();
              if (onRefreshAmbulances) onRefreshAmbulances();
            }}
          />
        )}
      </div>
    </aside>
  );
}

export default Sidebar;
