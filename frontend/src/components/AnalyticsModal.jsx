import { useState, useEffect } from 'react';
import { dispatchApi, metricsApi } from '../services/api';

function AnalyticsModal({ onClose }) {
  const [dispatchStats, setDispatchStats] = useState(null);
  const [metricsData, setMetricsData] = useState(null);
  const [timeRange, setTimeRange] = useState(24);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [timeRange]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [dispatchRes, metricsRes] = await Promise.all([
        dispatchApi.getStatistics(timeRange),
        metricsApi.getSummary(Math.min(timeRange, 24)),
      ]);
      setDispatchStats(dispatchRes.data.data);
      setMetricsData(metricsRes.data.data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds) => {
    if (!seconds) return 'N/A';
    if (seconds < 60) return `${Math.round(seconds)}s`;
    if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
    return `${(seconds / 3600).toFixed(1)}h`;
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '800px' }}>
        <button className="modal-close" onClick={onClose}>×</button>
        
        <h2>📊 Analytics Dashboard</h2>

        {/* Time Range Selector */}
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>
            Time Range
          </label>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(parseInt(e.target.value))}
            style={{
              padding: '0.5rem',
              borderRadius: '5px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-color)',
              color: 'var(--text-color)',
            }}
          >
            <option value="1">Last Hour</option>
            <option value="6">Last 6 Hours</option>
            <option value="24">Last 24 Hours</option>
            <option value="168">Last Week</option>
          </select>
        </div>

        {loading ? (
          <div className="loading" style={{ padding: '2rem' }}>
            <span className="spinner"></span>
            Loading analytics...
          </div>
        ) : (
          <>
            {/* Dispatch Statistics */}
            {dispatchStats && (
              <div>
                <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>🚑 Dispatch Statistics</h3>
                <div className="analytics-grid">
                  <div className="stat-card">
                    <h3>Total Dispatches</h3>
                    <div className="value">{dispatchStats.total_dispatches || 0}</div>
                  </div>
                  
                  <div className="stat-card">
                    <h3>Active Now</h3>
                    <div className="value" style={{ color: 'var(--warning-color)' }}>
                      {dispatchStats.active || 0}
                    </div>
                  </div>
                  
                  <div className="stat-card">
                    <h3>Completed</h3>
                    <div className="value" style={{ color: 'var(--secondary-color)' }}>
                      {dispatchStats.completed || 0}
                    </div>
                  </div>
                  
                  <div className="stat-card">
                    <h3>Cancelled</h3>
                    <div className="value" style={{ color: 'var(--danger-color)' }}>
                      {dispatchStats.cancelled || 0}
                    </div>
                  </div>
                  
                  <div className="stat-card" style={{ gridColumn: 'span 2' }}>
                    <h3>Avg Response Time</h3>
                    <div className="value">
                      {formatTime(dispatchStats.avg_response_time_seconds)}
                    </div>
                    <div className="subtext">
                      {dispatchStats.avg_response_time_seconds 
                        ? `${Math.round(dispatchStats.avg_response_time_seconds / 60)} minutes`
                        : 'No data'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* API Performance Metrics */}
            {metricsData && metricsData.total_requests > 0 && (
              <div style={{ marginTop: '2rem' }}>
                <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>⚡ API Performance</h3>
                <div className="analytics-grid">
                  <div className="stat-card">
                    <h3>Total Requests</h3>
                    <div className="value">{metricsData.total_requests}</div>
                  </div>
                  
                  <div className="stat-card">
                    <h3>Avg Response</h3>
                    <div className="value">{Math.round(metricsData.avg_execution_time)}ms</div>
                  </div>
                  
                  <div className="stat-card">
                    <h3>Cache Hit Rate</h3>
                    <div className="value" style={{ color: 'var(--secondary-color)' }}>
                      {metricsData.cache_hit_rate || 0}%
                    </div>
                    <div className="subtext">
                      {metricsData.cache_hits} hits / {metricsData.cache_misses} misses
                    </div>
                  </div>
                  
                  <div className="stat-card">
                    <h3>Response Range</h3>
                    <div className="value" style={{ fontSize: '1.2rem' }}>
                      {Math.round(metricsData.min_execution_time)}-
                      {Math.round(metricsData.max_execution_time)}ms
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Success Rate */}
            {dispatchStats && dispatchStats.total_dispatches > 0 && (
              <div style={{ marginTop: '2rem' }}>
                <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>📈 Success Metrics</h3>
                <div style={{
                  background: 'var(--bg-color)',
                  padding: '1.5rem',
                  borderRadius: '10px',
                }}>
                  <div style={{ marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span>Completion Rate</span>
                      <span style={{ fontWeight: 'bold' }}>
                        {((dispatchStats.completed / dispatchStats.total_dispatches) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div style={{
                      height: '10px',
                      background: 'var(--light-color)',
                      borderRadius: '5px',
                      overflow: 'hidden',
                    }}>
                      <div style={{
                        height: '100%',
                        width: `${(dispatchStats.completed / dispatchStats.total_dispatches) * 100}%`,
                        background: 'linear-gradient(90deg, var(--secondary-color), #27ae60)',
                      }}></div>
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span>Cancellation Rate</span>
                      <span style={{ fontWeight: 'bold' }}>
                        {((dispatchStats.cancelled / dispatchStats.total_dispatches) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div style={{
                      height: '10px',
                      background: 'var(--light-color)',
                      borderRadius: '5px',
                      overflow: 'hidden',
                    }}>
                      <div style={{
                        height: '100%',
                        width: `${(dispatchStats.cancelled / dispatchStats.total_dispatches) * 100}%`,
                        background: 'linear-gradient(90deg, var(--danger-color), #c0392b)',
                      }}></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default AnalyticsModal;
