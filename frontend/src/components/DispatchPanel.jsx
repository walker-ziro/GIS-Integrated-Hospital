import { useState, useEffect } from 'react';
import { useNotification } from '../contexts/NotificationContext';
import { dispatchApi } from '../services/api';
import { DISPATCH_REFRESH_INTERVAL } from '../utils/constants';

function DispatchPanel({ selectedHospital, nearestAmbulance, onDispatchCreated, refreshTrigger }) {
  const notify = useNotification();
  const [activeTab, setActiveTab] = useState('active');
  const [dispatching, setDispatching] = useState(false);
  const [activeDispatches, setActiveDispatches] = useState([]);
  const [historyDispatches, setHistoryDispatches] = useState([]);
  const [stats, setStats] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    fetchActiveDispatches();
    fetchStats();
    const interval = setInterval(() => {
      fetchActiveDispatches();
      fetchStats();
    }, DISPATCH_REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [refreshTrigger]);

  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistoryDispatches();
    }
  }, [activeTab]);

  const fetchActiveDispatches = async () => {
    try {
      const response = await dispatchApi.getActive();
      setActiveDispatches(response.data.data);
    } catch (error) {
      console.error('Error fetching dispatches:', error);
    }
  };

  const fetchHistoryDispatches = async () => {
    setLoadingHistory(true);
    try {
      const response = await dispatchApi.getAll();
      // Filter out active ones to show only history (completed/cancelled)
      const history = response.data.data.filter(d => ['completed', 'cancelled'].includes(d.status));
      setHistoryDispatches(history);
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await dispatchApi.getStatistics(24);
      setStats(response.data.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleDispatch = async () => {
    if (!selectedHospital || !nearestAmbulance) return;

    setDispatching(true);
    try {
      await dispatchApi.create(
        selectedHospital.id,
        nearestAmbulance.id,
        `Dispatched from dashboard`
      );
      await fetchActiveDispatches();
      if (onDispatchCreated) onDispatchCreated();
      notify.success('Ambulance dispatched successfully!');
    } catch (error) {
      notify.error('Failed to dispatch ambulance: ' + error.message);
    } finally {
      setDispatching(false);
    }
  };

  const handleComplete = async (dispatchId) => {
    try {
      await dispatchApi.complete(dispatchId);
      await fetchActiveDispatches();
      await fetchStats();
      if (activeTab === 'history') fetchHistoryDispatches();
      notify.success('Dispatch completed successfully');
    } catch (error) {
      notify.error('Failed to complete dispatch: ' + error.message);
    }
  };

  const handleCancel = async (dispatchId) => {
    try {
      await dispatchApi.cancel(dispatchId);
      await fetchActiveDispatches();
      await fetchStats();
      if (activeTab === 'history') fetchHistoryDispatches();
      notify.warning('Dispatch cancelled');
    } catch (error) {
      notify.error('Failed to cancel dispatch: ' + error.message);
    }
  };

  return (
    <div>
      {/* Sub-tabs for Dispatch Panel */}
      <div className="sub-tabs">
        <button 
          className={activeTab === 'active' ? 'active' : ''} 
          onClick={() => setActiveTab('active')}
        >
           Active
        </button>
        <button 
          className={activeTab === 'history' ? 'active' : ''} 
          onClick={() => setActiveTab('history')}
        >
           History
        </button>
      </div>

      {activeTab === 'active' ? (
        <>
      {/* Statistics */}
      {stats && (
        <div style={{ padding: '1rem', background: 'rgba(52, 152, 219, 0.1)', borderRadius: '5px', marginBottom: '1rem' }}>
          <h4 style={{ marginBottom: '0.75rem' }}>📊 Last 24 Hours</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem', fontSize: '0.85rem' }}>
            <div>Total: {stats.total_dispatches || 0}</div>
            <div>Active: {stats.active || 0}</div>
            <div>Completed: {stats.completed || 0}</div>
            <div>Cancelled: {stats.cancelled || 0}</div>
          </div>
          {stats.avg_response_time_seconds && (
            <div style={{ marginTop: '0.5rem', fontSize: '0.85rem' }}>
              Avg Response: {Math.round(stats.avg_response_time_seconds / 60)} min
            </div>
          )}
        </div>
      )}

      {/* Dispatch Button */}
      {selectedHospital && nearestAmbulance && (
        <button
          className="dispatch-button"
          onClick={handleDispatch}
          disabled={dispatching}
          style={{ width: '100%', justifyContent: 'center', marginBottom: '1rem' }}
        >
          {dispatching ? '🔄 Dispatching...' : '🚑 Dispatch This Ambulance'}
        </button>
      )}

      {/* Active Dispatches */}
      <div className="active-dispatches">
        <h4 style={{ marginBottom: '0.75rem' }}>🚨 Active Dispatches ({activeDispatches.length})</h4>
        {activeDispatches.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#7f8c8d', fontSize: '0.85rem', padding: '1rem' }}>
            No active dispatches
          </div>
        ) : (
          activeDispatches.map((dispatch) => (
            <div key={dispatch.id} className="dispatch-item">
              <h4>🏥 {dispatch.hospital_name}</h4>
              <p>🚑 {dispatch.ambulance_unit}</p>
              <p>📍 Distance: {dispatch.distance.kilometers} km</p>
              <p>🕐 Dispatched: {new Date(dispatch.dispatch_time).toLocaleTimeString()}</p>
              {dispatch.notes && (
                <p style={{ fontSize: '0.85rem', color: '#7f8c8d', fontStyle: 'italic' }}>
                  📝 {dispatch.notes}
                </p>
              )}
              
              <div className="dispatch-actions">
                <button
                  className="complete-btn"
                  onClick={() => handleComplete(dispatch.id)}
                >
                  ✓ Arrived
                </button>
                <button
                  className="cancel-btn"
                  onClick={() => handleCancel(dispatch.id)}
                >
                  ✕ Cancel
                </button>
              </div>
            </div>
          ))
        )}
      </div>
      </>
      ) : (
        /* History View Content */
        <div className="history-dispatches">
           <h4 style={{ marginBottom: '0.75rem' }}>📜 Recent History</h4>
           {loadingHistory ? (
             <div className="loading">Loading history...</div>
           ) : historyDispatches.length === 0 ? (
             <div style={{ textAlign: 'center', color: '#7f8c8d', fontSize: '0.85rem', padding: '1rem' }}>
               No recent dispatch history
             </div>
           ) : (
             <div className="management-list">
               {historyDispatches.map(dispatch => (
                 <div key={dispatch.id} className="management-item" style={{display: 'block'}}>
                    <div style={{display:'flex', justifyContent:'space-between', marginBottom:'0.5rem'}}>
                      <strong>🏥 {dispatch.hospital_name}</strong>
                      <span className={`status-badge status-${dispatch.status === 'completed' ? 'available' : 'busy'}`}>
                        {dispatch.status}
                      </span>
                    </div>
                    <div style={{fontSize: '0.85rem', color: 'var(--text-secondary)'}}>
                      <p>🚑 {dispatch.ambulance_unit}</p>
                      <p>🕐 {new Date(dispatch.dispatch_time).toLocaleString()}</p>
                      {dispatch.end_time && (
                        <p>⏱ Duration: {Math.round((new Date(dispatch.end_time) - new Date(dispatch.dispatch_time)) / 1000 / 60)} min</p>
                      )}
                      {dispatch.notes && (
                        <p style={{ fontStyle: 'italic', color: '#95a5a6' }}>
                          📝 {dispatch.notes}
                        </p>
                      )}
                    </div>
                 </div>
               ))}
             </div>
           )}
        </div>
      )}
    </div>
  );
}

export default DispatchPanel;
