import { useState } from 'react';
import { useNotification } from '../contexts/NotificationContext';
import { hospitalApi, ambulanceApi } from '../services/api';
import ConfirmModal from './ConfirmModal';

function ManagementPanel({ hospitals, ambulances, onRefresh }) {
  const notify = useNotification();
  const [activeTab, setActiveTab] = useState('hospitals');
  const [editingItem, setEditingItem] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const resetForm = () => {
    setEditingItem(null);
    setIsCreating(false);
    setFormData({});
    setError(null);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const validateForm = () => {
    if (activeTab === 'hospitals') {
      if (!formData.name || !formData.name.trim()) {
        setError('Hospital name is required');
        return false;
      }
      const lat = parseFloat(formData.latitude);
      const lng = parseFloat(formData.longitude);
      if (isNaN(lat) || lat < -90 || lat > 90) {
        setError('Latitude must be between -90 and 90');
        return false;
      }
      if (isNaN(lng) || lng < -180 || lng > 180) {
        setError('Longitude must be between -180 and 180');
        return false;
      }
      const capacity = parseInt(formData.capacity);
      if (isNaN(capacity) || capacity < 0) {
        setError('Capacity must be a positive number');
        return false;
      }
    } else {
      if (!formData.unit_number || !formData.unit_number.trim()) {
        setError('Unit number is required');
        return false;
      }
      const lat = parseFloat(formData.latitude);
      const lng = parseFloat(formData.longitude);
      if (isNaN(lat) || lat < -90 || lat > 90) {
        setError('Latitude must be between -90 and 90');
        return false;
      }
      if (isNaN(lng) || lng < -180 || lng > 180) {
        setError('Longitude must be between -180 and 180');
        return false;
      }
      if (!formData.status) {
        setError('Status is required');
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      if (activeTab === 'hospitals') {
        const data = {
          name: formData.name,
          address: formData.address,
          capacity: parseInt(formData.capacity),
          emergency_services: formData.emergency_services,
          latitude: parseFloat(formData.latitude),
          longitude: parseFloat(formData.longitude)
        };

        if (isCreating) {
          await hospitalApi.create(data);
        } else {
          await hospitalApi.update(editingItem.id, data);
        }
      } else {
        const data = {
          unit_number: formData.unit_number,
          status: formData.status,
          latitude: parseFloat(formData.latitude),
          longitude: parseFloat(formData.longitude)
        };

        if (isCreating) {
          await ambulanceApi.create(data);
        } else {
          await ambulanceApi.update(editingItem.id, data);
        }
      }
      
      const action = isCreating ? 'created' : 'updated';
      const itemType = activeTab === 'hospitals' ? 'Hospital' : 'Ambulance';
      notify.success(`${itemType} ${action} successfully`);
      
      resetForm();
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || err.message || 'Operation failed');
      notify.error(err.response?.data?.message || err.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    setDeleteConfirm(id);
  };

  const confirmDelete = async () => {
    const id = deleteConfirm;
    setDeleteConfirm(null);
    
    const itemType = activeTab === 'hospitals' ? 'hospital' : 'ambulance';
    const toastId = notify.loading(`Deleting ${itemType}...`);
    setLoading(true);
    
    try {
      if (activeTab === 'hospitals') {
        await hospitalApi.delete(id);
      } else {
        await ambulanceApi.delete(id);
      }
      notify.update(toastId, `${itemType.charAt(0).toUpperCase() + itemType.slice(1)} deleted successfully`, 'success');
      if (onRefresh) onRefresh();
    } catch (err) {
      notify.update(toastId, `Failed to delete: ${err.message || 'Unknown error'}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (item) => {
    setEditingItem(item);
    setIsCreating(false);
    setFormData({ ...item });
  };

  const startCreate = () => {
    setEditingItem(null);
    setIsCreating(true);
    setFormData(activeTab === 'hospitals' ? {
      name: '',
      address: '',
      capacity: 100,
      emergency_services: true,
      latitude: 40.7580,
      longitude: -73.9855
    } : {
      unit_number: 'AMB-' + (Math.floor(Math.random() * 900) + 100),
      status: 'available',
      latitude: 40.7580,
      longitude: -73.9855
    });
  };

  // Render Form
  if (isCreating || editingItem) {
    return (
      <div className="management-form">
        <div className="sidebar-header">
          <span>{isCreating ? 'Create' : 'Edit'} {activeTab === 'hospitals' ? 'Hospital' : 'Ambulance'}</span>
          <button className="close-btn-small" onClick={resetForm}>×</button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-3">
          {error && <div className="error-message">{error}</div>}
          
          {activeTab === 'hospitals' ? (
            <>
              <div className="form-group">
                <label>Name</label>
                <input required name="name" value={formData.name} onChange={handleInputChange} className="form-control" />
              </div>
              <div className="form-group">
                <label>Address</label>
                <input required name="address" value={formData.address} onChange={handleInputChange} className="form-control" />
              </div>
              <div className="form-group">
                <label>Capacity</label>
                <input type="number" required name="capacity" value={formData.capacity} onChange={handleInputChange} className="form-control" />
              </div>
              <div className="form-group checkbox-group">
                <label>
                  <input type="checkbox" name="emergency_services" checked={formData.emergency_services} onChange={handleInputChange} />
                  Emergency Services Available
                </label>
              </div>
            </>
          ) : (
            <>
              <div className="form-group">
                <label>Unit Number</label>
                <input required name="unit_number" value={formData.unit_number} onChange={handleInputChange} className="form-control" disabled={!isCreating} />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select name="status" value={formData.status} onChange={handleInputChange} className="form-control">
                  <option value="available">Available</option>
                  <option value="busy">Busy</option>
                  <option value="en-route">En Route</option>
                  <option value="offline">Offline</option>
                </select>
              </div>
            </>
          )}

          <div className="form-group">
            <label>Latitude</label>
            <input type="number" step="any" required name="latitude" value={formData.latitude} onChange={handleInputChange} className="form-control" />
          </div>
          <div className="form-group">
            <label>Longitude</label>
            <input type="number" step="any" required name="longitude" value={formData.longitude} onChange={handleInputChange} className="form-control" />
          </div>

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    );
  }

  // Render List
  return (
    <div className="management-panel">
      <div className="sub-tabs">
        <button 
          className={activeTab === 'hospitals' ? 'active' : ''} 
          onClick={() => setActiveTab('hospitals')}
        >
          🏥 Hospitals
        </button>
        <button 
          className={activeTab === 'ambulances' ? 'active' : ''} 
          onClick={() => setActiveTab('ambulances')}
        >
          🚑 Ambulances
        </button>
      </div>

      <div className="panel-actions">
        <button className="add-btn" onClick={startCreate}>
          + Add New {activeTab === 'hospitals' ? 'Hospital' : 'Ambulance'}
        </button>
      </div>

      <div className="management-list">
        {activeTab === 'hospitals' ? (
          hospitals.map(h => (
            <div key={h.id} className="management-item">
              <div className="item-info">
                <strong>{h.name}</strong>
                <small>{h.address}</small>
              </div>
              <div className="item-actions">
                <button onClick={() => startEdit(h)} className="edit-btn">✏️</button>
                <button onClick={() => handleDelete(h.id)} className="delete-btn">🗑️</button>
              </div>
            </div>
          ))
        ) : (
          ambulances.map(a => (
            <div key={a.id} className="management-item">
              <div className="item-info">
                <strong>{a.unit_number}</strong>
                <span className={`status-badge status-${a.status}`} style={{alignSelf: 'flex-start', marginTop: '0.25rem'}}>
                  {a.status}
                </span>
              </div>
              <div className="item-actions">
                <button onClick={() => startEdit(a)} className="edit-btn">✏️</button>
                <button onClick={() => handleDelete(a.id)} className="delete-btn">🗑️</button>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmModal
        isOpen={deleteConfirm !== null}
        title="Confirm Delete"
        message={`Are you sure you want to delete this ${activeTab === 'hospitals' ? 'hospital' : 'ambulance'}? This action cannot be undone.`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteConfirm(null)}
        confirmText="Delete"
        cancelText="Cancel"
        danger={true}
      />
    </div>
  );
}

export default ManagementPanel;
