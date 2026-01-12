# 🚀 Advanced Features Documentation

This document details all the advanced features implemented beyond the base requirements.

## Table of Contents
1. [Top N Nearest Ambulances](#top-n-nearest-ambulances)
2. [Dispatch System](#dispatch-system)
3. [Radius Visualization](#radius-visualization)
4. [Dark Mode](#dark-mode)
5. [Export Functionality](#export-functionality)
6. [Advanced Filters](#advanced-filters)
7. [Performance Metrics](#performance-metrics)
8. [Analytics Dashboard](#analytics-dashboard)

---

## 1. Top N Nearest Ambulances

**Feature**: Find multiple nearest ambulances instead of just one.

### Backend
- **Endpoint**: `GET /api/proximity/hospital/:id/top?limit=3&status=available`
- **Query Parameters**:
  - `limit`: Number of ambulances to return (default: 3)
  - `status`: Filter by ambulance status (optional)

### Frontend
- Click "Find Top N Nearest" button when a hospital is selected
- Adjust number of results (3, 5, or 10)
- Filter by ambulance status
- View list sorted by distance
- Each ambulance shows distance in km and miles

### Use Case
When multiple ambulances are needed for a major emergency, quickly identify the 3-5 closest units.

---

## 2. Dispatch System

**Feature**: Full ambulance dispatch tracking with lifecycle management.

### Backend Tables
```sql
CREATE TABLE dispatches (
    id SERIAL PRIMARY KEY,
    hospital_id INTEGER REFERENCES hospitals(id),
    ambulance_id INTEGER REFERENCES ambulances(id),
    dispatch_time TIMESTAMP,
    arrival_time TIMESTAMP,
    status VARCHAR(50), -- 'dispatched', 'completed', 'cancelled'
    notes TEXT
);
```

### API Endpoints
- `POST /api/dispatches` - Create new dispatch
- `GET /api/dispatches/active` - Get all active dispatches
- `GET /api/dispatches/statistics?hours=24` - Get statistics
- `PUT /api/dispatches/:id/complete` - Mark as arrived
- `PUT /api/dispatches/:id/cancel` - Cancel dispatch

### Frontend Features
- **Dispatch Tab** in sidebar
- One-click dispatch from proximity panel
- Real-time active dispatch tracking
- Complete or cancel dispatches
- Statistics: total, active, completed, cancelled, avg response time

### Workflow
1. Find nearest ambulance to hospital
2. Click "Dispatch This Ambulance"
3. Ambulance status changes to "en-route"
4. Track in "Active Dispatches" section
5. Mark as "Arrived" when complete
6. Ambulance returns to "available" status

---

## 3. Radius Visualization

**Feature**: Show coverage area around selected hospital.

### Backend
- **Endpoint**: `GET /api/proximity/hospital/:id/radius?radius=5000&status=available`
- Returns all ambulances within specified radius

### Frontend
- Toggle "Show radius circle" when hospital selected
- Slider to adjust radius (1-10 km)
- Blue circle drawn on map
- Shows ambulances within coverage area

### Use Case
Visualize ambulance coverage and identify underserved areas.

---

## 4. Dark Mode

**Feature**: Complete dark theme support for better night viewing.

### Implementation
- CSS custom properties for theming
- `data-theme="dark"` attribute on `<html>`
- Persists to localStorage
- Different map tiles for dark mode:
  - Light: OpenStreetMap
  - Dark: CartoDB Dark Matter

### Toggle
- 🌙/☀️ button in header
- Instant theme switching
- All components styled for both modes

---

## 5. Export Functionality

**Feature**: Download hospital and ambulance data as CSV files.

### Frontend
- **Export Tab** in sidebar
- Export hospitals separately
- Export ambulances separately
- Export all data at once
- Files named with date: `hospitals_2026-01-12.csv`

### CSV Format
```csv
id,name,address,longitude,latitude,capacity,emergency_services
1,NewYork-Presbyterian Hospital,...
```

### Use Case
Data analysis in Excel, reporting, backups, data sharing.

---

## 6. Advanced Filters

**Feature**: Multi-criteria filtering for hospitals and ambulances.

### Filter Options

#### Hospitals
- **Text Search**: Search by hospital name
- **Emergency Services**: Show only hospitals with ER
- **Minimum Capacity**: Slider (0-1000 beds)

#### Ambulances
- **Status Filter**: available, en-route, busy, offline

#### General
- **Search Radius**: 1-10 km for proximity searches

### Frontend
- **Filters Tab** in sidebar
- Live filtering (no submit button needed)
- Shows filtered count vs total
- Affects both sidebar lists and map markers

### Use Case
Find high-capacity hospitals with emergency services, or only show available ambulances.

---

## 7. Performance Metrics

**Feature**: Track and analyze API performance and caching efficiency.

### Backend Table
```sql
CREATE TABLE performance_metrics (
    id SERIAL PRIMARY KEY,
    endpoint VARCHAR(255),
    query_type VARCHAR(100),
    execution_time_ms INTEGER,
    cache_hit BOOLEAN,
    timestamp TIMESTAMP
);
```

### Tracked Metrics
- Request count per endpoint
- Average/min/max execution time
- Cache hit/miss rates
- Time series data

### API Endpoints
- `GET /api/metrics/summary?hours=1` - Overall summary
- `GET /api/metrics/endpoints?hours=1` - By endpoint
- `GET /api/metrics/timeseries?interval=5&hours=1` - Time series

### Middleware
```javascript
performanceMiddleware('/api/proximity/hospital/:id', 'nearest_ambulance')
```
Automatically logs every request.

### Use Case
Identify slow endpoints, monitor cache effectiveness, optimize query performance.

---

## 8. Analytics Dashboard

**Feature**: Comprehensive analytics for dispatch operations and API performance.

### Frontend
- Modal overlay with analytics
- Accessible via "📊 Analytics" button in header

### Dispatch Analytics
- **Total Dispatches** (last 1h/6h/24h/week)
- **Active Dispatches** (currently en-route)
- **Completed Dispatches**
- **Cancelled Dispatches**
- **Average Response Time** (in minutes)
- **Completion Rate** (percentage with progress bar)
- **Cancellation Rate** (percentage with progress bar)

### API Performance Analytics
- **Total Requests** (to API)
- **Average Response Time** (ms)
- **Cache Hit Rate** (percentage)
- **Response Time Range** (min-max)

### Time Range Selector
- Last Hour
- Last 6 Hours
- Last 24 Hours
- Last Week

### Visualizations
- Stat cards with color-coded values
- Progress bars for rates
- Responsive grid layout

### Use Case
Monitor system health, identify trends, optimize operations, generate reports.

---

## Additional Enhancements

### Real-time Updates
- WebSocket events for dispatch lifecycle
- Live ambulance position updates
- Automatic cache invalidation

### UI/UX Improvements
- Tabbed sidebar for better organization
- Modal overlays for focused views
- Loading states and error handling
- Responsive design for mobile

### Code Quality
- Modular component structure
- Custom hooks for data fetching
- Context API for theme management
- Performance optimized renders

---

## API Summary

### New Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/proximity/hospital/:id/top` | Find top N nearest |
| GET | `/api/dispatches` | List all dispatches |
| GET | `/api/dispatches/active` | Active dispatches |
| GET | `/api/dispatches/statistics` | Dispatch stats |
| POST | `/api/dispatches` | Create dispatch |
| PUT | `/api/dispatches/:id/complete` | Complete dispatch |
| PUT | `/api/dispatches/:id/cancel` | Cancel dispatch |
| GET | `/api/metrics/summary` | Performance summary |
| GET | `/api/metrics/endpoints` | Per-endpoint metrics |
| GET | `/api/metrics/timeseries` | Time series data |

---

## Configuration

### Environment Variables
```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=hospital_gis
DB_USER=postgres
DB_PASSWORD=postgres

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Server
PORT=3001
CACHE_TTL=300  # 5 minutes
```

### Frontend Theme
Automatically saves to `localStorage.theme` and persists across sessions.

---

## Performance Optimizations

1. **Caching**: Redis caches proximity results (5 min TTL)
2. **Spatial Indexes**: PostGIS GIST indexes on location columns
3. **Connection Pooling**: PostgreSQL connection pool
4. **WebSockets**: Real-time updates without polling
5. **React Optimization**: useCallback, useMemo for expensive operations

---

## Future Enhancements (Not Implemented)

Potential additions for future development:
- Route planning with actual roads (OSRM integration)
- Predictive analytics for demand forecasting
- Mobile app with push notifications
- User authentication and roles
- Historical heatmaps showing patterns
- Integration with real emergency dispatch systems
