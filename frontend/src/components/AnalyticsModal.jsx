import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { dispatchApi, metricsApi, proximityApi } from '../services/api';
import { DEFAULT_ANALYTICS_TIME_RANGE } from '../utils/constants';

function AnalyticsModal({ onClose }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [dispatchStats, setDispatchStats] = useState(null);
  const [metricsData, setMetricsData] = useState(null);
  const [endpointData, setEndpointData] = useState(null);
  const [proximityMatrix, setProximityMatrix] = useState([]);
  const [cacheStats, setCacheStats] = useState(null);
  const [timeRange, setTimeRange] = useState(() => {
    const saved = localStorage.getItem('analyticsTimeRange');
    return saved ? parseInt(saved) : DEFAULT_ANALYTICS_TIME_RANGE;
  });
  const [loading, setLoading] = useState(true);

  // Persist time range to localStorage
  useEffect(() => {
    localStorage.setItem('analyticsTimeRange', timeRange.toString());
  }, [timeRange]);

  useEffect(() => {
    fetchData();
  }, [timeRange, activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Base data always fetched
      const dispatchRes = await dispatchApi.getStatistics(timeRange);
      setDispatchStats(dispatchRes.data.data);

      if (activeTab === 'overview') {
        const metricsRes = await metricsApi.getSummary(Math.min(timeRange, 24));
        setMetricsData(metricsRes.data.data);
      } else if (activeTab === 'system') {
        const [metricsRes, cacheRes, endpointRes] = await Promise.all([
           metricsApi.getSummary(Math.min(timeRange, 24)),
           proximityApi.getCacheStats(),
           metricsApi.getByEndpoint(Math.min(timeRange, 24))
        ]);
        setMetricsData(metricsRes.data.data);
        setCacheStats(cacheRes.data.data);
        setEndpointData(endpointRes.data.data);
      } else if (activeTab === 'network') {
        const matrixRes = await proximityApi.getProximityMatrix();
        // Flatten the grouped response for the table
        const flatMatrix = [];
        if (Array.isArray(matrixRes.data.data)) {
          matrixRes.data.data.forEach(hospitalGroup => {
             if (hospitalGroup.ambulances) {
               hospitalGroup.ambulances.forEach(amb => {
                 flatMatrix.push({
                   hospitalName: hospitalGroup.hospitalName,
                   ambulanceUnit: amb.unitNumber,
                   distance: { kilometers: (amb.distanceMeters / 1000).toFixed(2) },
                   duration: { seconds: (amb.distanceMeters / 13.8) } // Approx 50km/h (13.8 m/s)
                 });
               });
             }
          });
        }
        // Sort by distance
        flatMatrix.sort((a, b) => parseFloat(a.distance.kilometers) - parseFloat(b.distance.kilometers));
        setProximityMatrix(flatMatrix);
      }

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
      <Helmet>
        <title>Analytics Dashboard - GIS Hospital</title>
        <meta name="description" content="View system health, dispatch statistics, and network performance metrics." />
      </Helmet>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '900px', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: '1rem'}}>
          <h2 style={{margin:0}}>📊 Analytics Dashboard</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        {/* Tabs */}
        <div className="sub-tabs">
            <button className={activeTab === 'overview' ? 'active' : ''} onClick={() => setActiveTab('overview')}>Overview</button>
            <button className={activeTab === 'system' ? 'active' : ''} onClick={() => setActiveTab('system')}>System Health</button>
            <button className={activeTab === 'network' ? 'active' : ''} onClick={() => setActiveTab('network')}>Network Matrix</button>
        </div>

        <div style={{flex: 1, overflowY: 'auto', paddingRight: '0.5rem'}}>
        {/* Time Range Selector (Only for Overview/System) */}
        {activeTab !== 'network' && (
            <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <label style={{ fontSize: '0.9rem', fontWeight: '500' }}>Time Range:</label>
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(parseInt(e.target.value))}
                style={{
                  padding: '0.5rem',
                  borderRadius: '5px',
                  border: '1px solid var(--border-color)',
                }}
              >
                <option value="1">Last Hour</option>
                <option value="6">Last 6 Hours</option>
                <option value="24">Last 24 Hours</option>
                <option value="168">Last Week</option>
              </select>
            </div>
        )}

        {loading ? (
          <div className="loading" style={{ padding: '2rem' }}>
            <span className="spinner"></span>
            Loading analytics...
          </div>
        ) : (
          <>
            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && dispatchStats && (
              <div>
                <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>🚑 Dispatch Statistics</h3>
                <div className="analytics-grid">
                  <div className="stat-card">
                    <h3>Total Dispatches</h3>
                    <div className="value">{dispatchStats.total_dispatches || 0}</div>
                  </div>
                  <div className="stat-card">
                    <h3>Active Now</h3>
                    <div className="value" style={{ color: 'var(--warning-color)' }}>{dispatchStats.active || 0}</div>
                  </div>
                  <div className="stat-card">
                    <h3>Completed</h3>
                    <div className="value" style={{ color: 'var(--secondary-color)' }}>{dispatchStats.completed || 0}</div>
                  </div>
                  <div className="stat-card">
                    <h3>Cancelled</h3>
                    <div className="value" style={{ color: 'var(--danger-color)' }}>{dispatchStats.cancelled || 0}</div>
                  </div>
                  <div className="stat-card" style={{ gridColumn: 'span 2' }}>
                    <h3>Avg Response Time</h3>
                    <div className="value">{formatTime(dispatchStats.avg_response_time_seconds)}</div>
                  </div>
                </div>

                {metricsData && (
                     <div style={{ marginTop: '2rem' }}>
                        <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>⚡ Quick Performance</h3>
                        <div className="analytics-grid">
                            <div className="stat-card">
                                <h3>Total API Requests</h3>
                                <div className="value">{metricsData.total_requests}</div>
                            </div>
                             <div className="stat-card">
                                <h3>Avg API Latency</h3>
                                <div className="value">{Math.round(metricsData.avg_execution_time)}ms</div>
                            </div>
                        </div>
                     </div>
                )}
              </div>
            )}

            {/* SYSTEM HEALTH TAB */}
            {activeTab === 'system' && (
                <div>
                    {metricsData && (
                        <div>
                            <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>⚡ API Performance & Cache</h3>
                            <div className="analytics-grid">
                                <div className="stat-card">
                                    <h3>Avg Latency</h3>
                                    <div className="value">{Math.round(metricsData.avg_execution_time)}ms</div>
                                </div>
                                <div className="stat-card">
                                    <h3>Cache Hit Rate</h3>
                                    <div className="value" style={{ color: metricsData.cache_hit_rate > 80 ? 'var(--secondary-color)' : 'var(--warning-color)' }}>
                                        {metricsData.cache_hit_rate}%
                                    </div>
                                    <div className="subtext">{metricsData.cache_hits} hits / {metricsData.cache_misses} misses</div>
                                </div>
                                <div className="stat-card">
                                    <h3>Errors</h3>
                                    <div className="value" style={{ color: 'var(--danger-color)' }}>{metricsData.error_count}</div>
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {endpointData && endpointData.length > 0 && (
                        <div style={{marginTop: '2rem'}}>
                            <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>🔗 Endpoint Breakdown</h3>
                            <table style={{width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem'}}>
                                <thead>
                                    <tr style={{borderBottom: '2px solid var(--border-color)', textAlign: 'left'}}>
                                        <th style={{padding: '0.5rem'}}>Method</th>
                                        <th style={{padding: '0.5rem'}}>Endpoint</th>
                                        <th style={{padding: '0.5rem'}}>Count</th>
                                        <th style={{padding: '0.5rem'}}>Avg (ms)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {endpointData.map((ep, i) => (
                                        <tr key={i} style={{borderBottom: '1px solid var(--border-color)'}}>
                                            <td style={{padding: '0.5rem', fontWeight: 'bold'}}>{ep.endpoint && ep.endpoint.includes(' ') ? ep.endpoint.split(' ')[0] : 'REQ'}</td>
                                            <td style={{padding: '0.5rem'}}>{ep.endpoint}</td>
                                            <td style={{padding: '0.5rem'}}>{ep.request_count}</td>
                                            <td style={{padding: '0.5rem'}}>{Math.round(ep.avg_execution_time)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* NETWORK MATRIX TAB */}
            {activeTab === 'network' && (
                <div>
                     <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>🌐 Proximity Matrix (Top 50 Links)</h3>
                     <p style={{fontSize: '0.85rem', color: '#7f8c8d', marginBottom: '1rem'}}>
                        Showing calculated distances between Hospitals and Ambulances.
                     </p>
                     <div style={{overflowX: 'auto'}}>
                        <table style={{width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem'}}>
                            <thead>
                                <tr style={{background: 'var(--light-color)', borderBottom: '2px solid var(--border-color)', textAlign:'left'}}>
                                    <th style={{padding: '0.5rem'}}>Hospital</th>
                                    <th style={{padding: '0.5rem'}}>Ambulance</th>
                                    <th style={{padding: '0.5rem'}}>Distance</th>
                                    <th style={{padding: '0.5rem'}}>Duration (Est)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {proximityMatrix.slice(0, 50).map((row, i) => (
                                    <tr key={i} style={{borderBottom: '1px solid var(--border-color)'}}>
                                        <td style={{padding: '0.5rem'}}>{row.hospitalName}</td>
                                        <td style={{padding: '0.5rem'}}>{row.ambulanceUnit}</td>
                                        <td style={{padding: '0.5rem'}}>{row.distance.kilometers} km</td>
                                        <td style={{padding: '0.5rem'}}>{Math.round(row.duration.seconds / 60)} min</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {proximityMatrix.length === 0 && <p style={{padding: '1rem', textAlign: 'center'}}>No matrix data available</p>}
                     </div>
                </div>
            )}
          </>
        )}
        </div>
      </div>
    </div>
  );
}

export default AnalyticsModal;
