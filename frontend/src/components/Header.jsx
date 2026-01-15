function Header({
  isConnected,
  onSimulateMovement,
  simulatingMovement,
  onRefreshData,
  onOpenAnalytics,
  onOpenPerformance,
  onToggleSidebar, // Add prop
}) {
  return (
    <header className="header">
      <div className="header-left" style={{ display: 'flex', alignItems: 'center' }}>
        <button className="hamburger-btn" onClick={onToggleSidebar} aria-label="Toggle Sidebar">
          ☰
        </button>
        <h1>
          🏥 GIS Hospital Dashboard
        </h1>
      </div>
      
      <div className="header-controls">
        <button
          className="header-btn"
          onClick={onSimulateMovement}
          disabled={simulatingMovement}
        >
          {simulatingMovement ? (
            <>
              <span className="spinner" style={{ width: 14, height: 14 }}></span>
              Moving...
            </>
          ) : (
            <>🚑 Simulate Movement</>
          )}
        </button>
        
        <button className="header-btn" onClick={onRefreshData}>
          🔄 Refresh Data
        </button>

        <button className="header-btn" onClick={onOpenAnalytics}>
          📊 Analytics
        </button>

        <button className="header-btn" onClick={onOpenPerformance} title="View Performance Metrics">
          ⚡ Performance
        </button>
        
        <div className="connection-status">
          <div className={`status-dot ${isConnected ? 'connected' : ''}`}></div>
          <span>{isConnected ? 'Connected' : 'Connecting...'}</span>
        </div>
      </div>
    </header>
  );
}

export default Header;
