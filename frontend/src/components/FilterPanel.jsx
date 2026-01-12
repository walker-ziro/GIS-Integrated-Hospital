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

  const filteredHospitals = hospitals.filter(h => {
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
  });

  const filteredAmbulances = ambulances.filter(a => {
    if (filters.status && a.status !== filters.status) {
      return false;
    }
    return true;
  });

  return (
    <div className="filter-section">
      <div className="filter-group">
        <label>🔍 Search Hospitals</label>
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

      <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'rgba(52, 152, 219, 0.1)', borderRadius: '5px', fontSize: '0.85rem' }}>
        <div>📊 Showing: {filteredHospitals.length} / {hospitals.length} hospitals</div>
        <div>🚑 Showing: {filteredAmbulances.length} / {ambulances.length} ambulances</div>
      </div>
    </div>
  );
}

export default FilterPanel;
