function Header({
  isConnected,
  onSimulateMovement,
  simulatingMovement,
  onRefreshData,
}) {
  return (
    <header className="header">
      <h1>
        🏥 GIS Hospital Dashboard
      </h1>
      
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
        
        <div className="connection-status">
          <div className={`status-dot ${isConnected ? 'connected' : ''}`}></div>
          <span>{isConnected ? 'Real-time Connected' : 'Connecting...'}</span>
        </div>
      </div>
    </header>
  );
}

export default Header;
