# 🚀 Advanced Features Documentation

This document details all the advanced features implemented beyond the base requirements.

## Table of Contents
1. [Top N Nearest Ambulances](#top-n-nearest-ambulances)
2. [Dispatch System](#dispatch-system)
3. [Radius Visualization](#radius-visualization)
4. [Export Functionality](#export-functionality)
5. [Advanced Filters](#advanced-filters)
6. [Management Panel](#management-panel)
7. [Map-Based Status Updates](#map-based-status-updates)
8. [Custom Modals & Notifications](#custom-modals--notifications)
9. [Error Boundaries](#error-boundaries)
10. [Form Validation](#form-validation)
11. [Performance Metrics](#performance-metrics)
12. [Analytics Dashboard](#analytics-dashboard)

---

## 1. Top N Nearest Ambulances

**Feature**: Find multiple nearest ambulances instead of just one.

### Backend
- **Endpoint**: `GET /api/proximity/hospital/:id/top?limit=3&status=available`
- **Query Parameters**:
  - `limit`: Number of ambulances to return (default: 3)
  - `status`: Filter by ambulance status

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

## 4. Export Functionality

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

## 5. Advanced Filters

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

## 6. Management Panel

**Feature**: CRUD operations for hospitals and ambulances with comprehensive form validation.

### Backend
- **Unified Ambulance Update**: `PUT /api/ambulances/:id` - Updates position, status, or unit number
- Automatic cache invalidation on any ambulance changes
- Geographic validation at database level

### Frontend Features
- **Management Tab** in sidebar
- Switch between Hospitals and Ambulances views
- **Create**: Add new hospitals or ambulances with validated forms
- **Edit**: Update existing records inline
- **Delete**: Custom confirmation modal (no browser alerts)
- **Real-time validation**: Coordinate bounds checking, required fields, capacity limits

### Form Validation
- Latitude: -90 to 90
- Longitude: -180 to 180
- Capacity: Positive integers only
- Unit numbers: Required and trimmed
- Status: Required selection from enum
- Geographic coordinates validated before submission

### Use Case
Administrators can maintain the database of hospitals and ambulance fleet directly from the UI without SQL access.

---

## 7. Map-Based Status Updates

**Feature**: Update ambulance status directly from map markers.

### Implementation
- Click any ambulance marker on the map
- Popup displays current status and unit number
- Three action buttons: Set Available / Set En-Route / Set Busy
- Buttons are color-coded and disabled for current status
- Changes trigger loading toast → success/error notification
- Updates reflect immediately across all views

### Technical Details
- Uses Leaflet Popup component with custom React buttons
- Callback pattern: `onAmbulanceStatusChange(ambulanceId, newStatus)`
- Automatic cache invalidation on status change
- WebSocket broadcast to all connected clients
- Optimistic UI update for selected ambulance modal

### Use Case
Dispatchers can quickly update ambulance status from the map view without opening separate forms.

---

## 8. Custom Modals & Notifications

**Feature**: User-friendly confirmation dialogs and toast notifications.

### Custom Confirmation Modal
- Replaces native `window.confirm()` alerts
- Custom styling matching application theme
- Used for delete operations
- Clear "Confirm" and "Cancel" actions
- Modal overlay with focus trap

### Toast Notification System
- **Four types**: Success, Error, Warning, Info
- **Loading states**: Persistent toasts with spinner
- **Update mechanism**: Transform loading toast to success/error
- **Manual dismiss**: Close button or auto-dismiss after 4 seconds
- **Queue management**: Multiple toasts stack vertically
- **Methods**:
  - `notify.success(message)` - Green checkmark
  - `notify.error(message)` - Red X icon
  - `notify.warning(message)` - Orange warning
  - `notify.loading(message)` - Returns toast ID
  - `notify.update(id, message, type)` - Update existing toast
  - `notify.dismiss(id)` - Manual close

### Implementation
- NotificationContext provides global state
- Toast component handles auto-dismiss logic
- Duration = 0 for persistent (loading) toasts
- Constants defined in `utils/constants.js`

### Use Case
Provides better UX than browser alerts, shows operation progress, and gives clear feedback on async operations.

---

## 9. Error Boundaries

**Feature**: Graceful error handling to prevent white screen crashes.

### Implementation
- React Error Boundary component wrapping entire app
- Catches errors in any descendant component
- Class component using `componentDidCatch` lifecycle
- Development mode shows error details
- Production mode shows user-friendly message

### Error UI
- Centered white card with error icon
- "Something went wrong" message
- Collapsible error stack trace (development only)
- **Refresh Page** button - `window.location.reload()`
- **Try Again** button - Resets error state

### Technical Details
- `getDerivedStateFromError()` - Sets error flag
- `componentDidCatch(error, errorInfo)` - Logs errors
- Inline styles (CSS-in-JS) for isolation
- Preserves app state when possible

### Use Case
Prevents entire application crash from component errors, provides recovery options, helps debugging in development.

---

## 10. Form Validation

**Feature**: Client-side validation with helpful error messages.

### Validation Utilities (`utils/validation.js`)
- `validateCoordinates(lat, lng)` - Returns `{isValid, error}`
- `parseCoordinates(lat, lng)` - Returns parsed float values
- Eliminates duplicate validation code across components
- Consistent error messages

### Application Constants (`utils/constants.js`)
- Map defaults: `DEFAULT_RADIUS_METERS`, `DEFAULT_MAP_ZOOM`
- Refresh intervals: `DISPATCH_REFRESH_INTERVAL`, `CACHE_STATS_REFRESH_INTERVAL`
- Analytics: `DEFAULT_ANALYTICS_TIME_RANGE`
- WebSocket: `WS_MAX_RECONNECT_ATTEMPTS`
- Toast: `TOAST_DURATION`, `TOAST_DURATION_PERSISTENT`

### Validation Rules
- All coordinates validated before submission
- Required fields checked before API calls
- Numeric inputs have min/max constraints
- Status fields use validated enums
- Error messages displayed inline

### Use Case
Prevents invalid data from reaching the database, improves user experience with immediate feedback, reduces backend errors.

---

## 11. Performance Metrics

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

## 12. Analytics Dashboard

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
- **Persistent Preference**: Selection saved to localStorage and restored on next visit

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
- Progressive reconnection with exponential backoff (10 attempts max)

### UI/UX Improvements
- Tabbed sidebar for better organization
- Modal overlays for focused views
- Loading states with toast notifications
- Error boundaries for crash prevention
- Custom confirmation modals (no alerts)
- Responsive design for mobile devices
- Map-based interactive status updates

### Code Quality
- Modular component structure
- Custom hooks for data fetching (`useData.js`)
- Context API for notification management
- Validation utilities for code reuse
- Application-wide constants
- Standardized error handling (consistent variable names)
- Performance optimized renders with useCallback/useMemo

---

## API Summary

### New Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/proximity/hospital/:id/top` | Find top N nearest |
| GET | `/api/proximity/hospital/:id/radius` | Find ambulances in radius |
| GET | `/api/proximity/cache/stats` | Cache statistics |
| POST | `/api/proximity/cache/invalidate` | Clear all proximity cache |
| GET | `/api/dispatches` | List all dispatches |
| GET | `/api/dispatches/active` | Active dispatches |
| GET | `/api/dispatches/statistics` | Dispatch stats |
| POST | `/api/dispatches` | Create dispatch |
| PUT | `/api/dispatches/:id/complete` | Complete dispatch |
| PUT | `/api/dispatches/:id/cancel` | Cancel dispatch |
| PUT | `/api/ambulances/:id` | Update ambulance (unified endpoint) |
| POST | `/api/hospitals` | Create hospital |
| PUT | `/api/hospitals/:id` | Update hospital |
| DELETE | `/api/hospitals/:id` | Delete hospital |
| DELETE | `/api/ambulances/:id` | Delete ambulance |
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

### Frontend Settings
- Analytics time range preference: `localStorage.analyticsTimeRange`
- Automatically persisted and restored on reload

---

## Performance Optimizations

1. **Caching**: Redis caches proximity results (5 min TTL) with automatic invalidation
2. **Spatial Indexes**: PostGIS GIST indexes on location columns
3. **Connection Pooling**: PostgreSQL connection pool with configurable limits
4. **WebSockets**: Real-time updates without polling + progressive reconnection
5. **React Optimization**: useCallback, useMemo for expensive operations
6. **Code Deduplication**: Shared validation utilities eliminate duplicate code
7. **Constants Management**: Centralized configuration reduces magic numbers
8. **Efficient Re-renders**: Optimistic updates for better perceived performance

---

## Future Enhancements (Not Implemented)

Potential additions for future development:
- Route planning with actual roads (OSRM integration)
- Predictive analytics for demand forecasting
- Mobile app with push notifications
- User authentication and roles
- Historical heatmaps showing patterns
- Integration with real emergency dispatch systems
