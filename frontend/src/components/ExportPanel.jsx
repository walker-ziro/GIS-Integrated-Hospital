import { useNotification } from '../contexts/NotificationContext';

function ExportPanel({ hospitals, ambulances }) {
  const notify = useNotification();
  
  const exportToCSV = (data, filename, isGeoData = false) => {
    if (!data || data.length === 0) {
      notify.warning('No data to export');
      return;
    }

    let csvData = data;
    let headers;

    // Transform geographic data to flat structure
    if (isGeoData && data.length > 0) {
      csvData = data.map(item => {
        const flat = { ...item };
        // Ensure latitude and longitude are at top level
        if (flat.latitude !== undefined && flat.longitude !== undefined) {
          // Already flat, keep as is
        }
        return flat;
      });
    }

    headers = Object.keys(csvData[0]);
    
    // Create CSV content
    const csvContent = [
      headers.join(','),
      ...csvData.map(row =>
        headers.map(header => {
          const value = row[header];
          // Handle null/undefined
          if (value === null || value === undefined) {
            return '';
          }
          // Escape commas and quotes for strings
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        }).join(',')
      )
    ].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    notify.success(`${filename} exported successfully`);
  };

  const exportHospitals = () => {
    exportToCSV(hospitals, 'hospitals', true);
  };

  const exportAmbulances = () => {
    exportToCSV(ambulances, 'ambulances', true);
  };

  const exportAll = () => {
    exportHospitals();
    setTimeout(() => exportAmbulances(), 500);
  };

  return (
    <div style={{ padding: '1rem' }}>
      <h3 style={{ marginBottom: '1rem' }}>📥 Export Data</h3>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <button className="export-btn" onClick={exportHospitals}>
          📄 Export Hospitals ({hospitals.length})
        </button>
        
        <button className="export-btn" onClick={exportAmbulances}>
          📄 Export Ambulances ({ambulances.length})
        </button>
        
        <button 
          className="export-btn" 
          onClick={exportAll}
          style={{ background: 'var(--secondary-color)' }}
        >
          📦 Export All Data
        </button>
      </div>

      <div style={{ 
        marginTop: '1rem', 
        padding: '0.75rem', 
        background: 'rgba(52, 152, 219, 0.1)', 
        borderRadius: '5px',
        fontSize: '0.85rem'
      }}>
        💡 Files will be downloaded as CSV format
      </div>
    </div>
  );
}

export default ExportPanel;
