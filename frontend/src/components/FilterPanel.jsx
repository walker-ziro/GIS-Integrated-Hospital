import { useState } from 'react';

function FilterPanel({ onFilterChange, hospitals, ambulances }) {
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    emergencyOnly: false,
    minCapacity: 0,
    radius: 5000,
  });

  const handleChange = (key, value) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  // Calculate filtered counts based on current filters
  const filteredHospitalsCount = hospitals.filter(h => {
    if (filters.search && !h.name.toLowerCase().includes(filters.search.toLowerCase())) {
      return false;
    }
    if (filters.emergencyOnly && !h.emergency_services) {
      return false;
    }
    if (h.capacity < filters.minCapacity) {
      return false;
    }
    return true;
  }).length;

  const filteredAmbulancesCount = ambulances.filter(a => {
    if (filters.status && a.status !== filters.status) {
      return false;
    }
    return true;
  }).length;

  const handleReset = () => {
    const resetFilters = {
      search: '',
      status: '',
      emergencyOnly: false,
      minCapacity: 0,
      radius: 5000,
    };
    setFilters(resetFilters);
    onFilterChange(resetFilters);
  };

  return (
    <div className="filter-section">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 style={{ margin: 0, fontSize: '1rem' }}>🔍 Filter Options</h3>
        <button
          onClick={handleReset}
          className="popup-btn"
          style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem' }}
        >
          Reset All
        </button>
      </div>

      <div className="filter-group">
        <label>🏥 Search Hospitals</label>
        <input
          type="text"
          placeholder="Search by name..."
          value={filters.search}
          onChange={(e) => handleChange('search', e.target.value)}
        />
      </div>

      <div className="filter-group">
        <label>🚑 Ambulance Status</label>
        <select
          value={filters.status}
          onChange={(e) => handleChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="available">Available</option>
          <option value="en-route">En Route</option>
          <option value="busy">Busy</option>
          <option value="offline">Offline</option>
        </select>
      </div>

      <div className="filter-group">
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input
            type="checkbox"
            checked={filters.emergencyOnly}
            onChange={(e) => handleChange('emergencyOnly', e.target.checked)}
            style={{ width: 'auto', margin: 0 }}
          />
          🚨 Emergency Services Only
        </label>
      </div>

      <div className="filter-group">
        <label>
          🛏️ Minimum Capacity: 
          <span className="range-value">{filters.minCapacity} beds</span>
        </label>
        <input
          type="range"
          min="0"
          max="1000"
          step="50"
          value={filters.minCapacity}
          onChange={(e) => handleChange('minCapacity', parseInt(e.target.value))}
        />
      </div>

      <div className="filter-group">
        <label>
          📍 Search Radius: 
          <span className="range-value">{(filters.radius / 1000).toFixed(1)} km</span>
        </label>
        <input
          type="range"
          min="1000"
          max="10000"
          step="500"
          value={filters.radius}
          onChange={(e) => handleChange('radius', parseInt(e.target.value))}
        />
      </div>

      <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--primary-color)', color: 'white', borderRadius: '8px', fontSize: '0.9rem' }}>
        <div style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>📊 Filtered Results</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
          <span>Hospitals:</span>
          <span style={{ fontWeight: 'bold' }}>{filteredHospitalsCount} / {hospitals.length}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Ambulances:</span>
          <span style={{ fontWeight: 'bold' }}>{filteredAmbulancesCount} / {ambulances.length}</span>
        </div>
      </div>

      <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'rgba(243, 156, 18, 0.1)', borderRadius: '5px', fontSize: '0.8rem', color: '#f39c12' }}>
        💡 <strong>Tip:</strong> Switch to the "List" tab to see filtered results
      </div>
    </div>
  );
}

export default FilterPanel;
