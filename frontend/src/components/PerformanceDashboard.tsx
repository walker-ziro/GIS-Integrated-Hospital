/**
 * Performance Dashboard Component
 * Displays real-time Web Vitals and custom metrics
 */

import { useWebVitals, usePerformanceMetrics } from '../hooks/usePerformance';
import performanceMonitor from '../utils/performanceMonitor';

interface PerformanceDashboardProps {
  onClose: () => void;
}

function PerformanceDashboard({ onClose }: PerformanceDashboardProps) {
  const webVitals = useWebVitals();
  const customMetrics = usePerformanceMetrics();

  const getRatingColor = (rating: string) => {
    switch (rating) {
      case 'good':
        return '#27ae60';
      case 'needs-improvement':
        return '#f39c12';
      case 'poor':
        return '#e74c3c';
      default:
        return '#95a5a6';
    }
  };

  const getRatingIcon = (rating: string) => {
    switch (rating) {
      case 'good':
        return '✅';
      case 'needs-improvement':
        return '⚠️';
      case 'poor':
        return '❌';
      default:
        return '❓';
    }
  };

  const downloadReport = () => {
    const report = performanceMonitor.generateReport();
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `performance-report-${new Date().toISOString()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '700px' }}>
        <button className="modal-close" onClick={onClose}>×</button>
        
        <h2 style={{ marginBottom: '1.5rem' }}>📊 Performance Dashboard</h2>

        {/* Web Vitals */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>Core Web Vitals</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            {Object.entries(webVitals).map(([key, metric]) => {
              if (!metric) return null;
              return (
                <div
                  key={key}
                  style={{
                    padding: '1rem',
                    background: 'var(--bg-secondary)',
                    borderRadius: '8px',
                    borderLeft: `4px solid ${getRatingColor(metric.rating)}`
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>{key}</span>
                    <span style={{ fontSize: '1.2rem' }}>{getRatingIcon(metric.rating)}</span>
                  </div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '0.25rem' }}>
                    {key === 'CLS' ? metric.value.toFixed(3) : metric.value.toFixed(0)}
                    <span style={{ fontSize: '0.8rem', fontWeight: 'normal', marginLeft: '4px' }}>
                      {key === 'CLS' ? '' : 'ms'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: getRatingColor(metric.rating), textTransform: 'capitalize' }}>
                    {metric.rating.replace('-', ' ')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Thresholds Reference */}
        <div style={{ marginBottom: '2rem', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: '8px' }}>
          <h4 style={{ fontSize: '0.9rem', marginBottom: '0.75rem' }}>📏 Threshold Reference</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', fontSize: '0.75rem' }}>
            <div><strong>LCP:</strong> &lt;2.5s (good)</div>
            <div><strong>FID:</strong> &lt;100ms (good)</div>
            <div><strong>CLS:</strong> &lt;0.1 (good)</div>
            <div><strong>FCP:</strong> &lt;1.8s (good)</div>
            <div><strong>TTFB:</strong> &lt;800ms (good)</div>
            <div><strong>INP:</strong> &lt;200ms (good)</div>
          </div>
        </div>

        {/* Custom Metrics */}
        {customMetrics.length > 0 && (
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>Custom Metrics</h3>
            <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
              {customMetrics.map((metric, index) => (
                <div
                  key={index}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '0.75rem',
                    background: index % 2 === 0 ? 'var(--bg-secondary)' : 'transparent',
                    borderRadius: '4px'
                  }}
                >
                  <span style={{ fontSize: '0.85rem' }}>{metric.name}</span>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <span style={{ fontWeight: '600' }}>{metric.value.toFixed(2)}ms</span>
                    <span>{getRatingIcon(metric.rating)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-color)' }}>
          <button
            className="popup-btn"
            onClick={downloadReport}
            style={{ flex: 1 }}
          >
            📥 Download Report
          </button>
          <button
            className="popup-btn"
            onClick={() => {
              console.clear();
              console.log(performanceMonitor.generateReport());
              alert('Performance report logged to console');
            }}
            style={{ flex: 1 }}
          >
            🖨️ Log to Console
          </button>
        </div>
      </div>
    </div>
  );
}

export default PerformanceDashboard;
