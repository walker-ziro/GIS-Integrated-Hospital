# 🏥 GIS-Integrated Hospital Dashboard

A production-ready full-stack web application for real-time hospital and ambulance proximity visualization using PostgreSQL/PostGIS, Redis caching, and React with advanced dispatch management, analytics, and performance monitoring.

## ✨ Key Features

### Core Functionality
- 🗺️ **Interactive Map**: Leaflet-based visualization with custom markers
- 📍 **Spatial Database**: PostgreSQL with PostGIS for geodesic distance calculations
- ⚡ **Redis Caching**: High-performance caching layer with 5-minute TTL
- 🔄 **Real-time Updates**: WebSocket-powered live data synchronization
- 🎯 **Proximity Search**: Find nearest ambulances using ST_Distance

### Advanced Features
- 🚑 **Top N Search**: Find multiple nearest ambulances (3/5/10)
- 📊 **Dispatch System**: Full lifecycle tracking (dispatch → en-route → arrived)
- 🎨 **Dark Mode**: Complete theme support with localStorage persistence
- 📈 **Analytics Dashboard**: Comprehensive dispatch and API performance metrics
- 🔍 **Advanced Filters**: Multi-criteria search for hospitals/ambulances
- 💾 **CSV Export**: Download hospital and ambulance data
- 🎯 **Radius Visualization**: Show coverage areas with adjustable circles
- ⚙️ **Performance Monitoring**: Track API response times and cache hit rates

> **See [FEATURES.md](./FEATURES.md) for detailed documentation of all advanced features.**

![Dashboard Preview](docs/dashboard-preview.png)

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    Frontend (React + Vite + Leaflet)             │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐     │
│  │  Leaflet Map │  │ Sidebar Tabs │  │  Proximity Panel   │     │
│  │  (Hospital/  │  │  • Lists     │  │  • Top N Search    │     │
│  │  Ambulance   │  │  • Filters   │  │  • Dispatch Button │     │
│  │  Markers +   │  │  • Dispatch  │  │  • Distance Info   │     │
│  │  Circles)    │  │  • Export    │  │  • Cache Status    │     │
│  └──────────────┘  └──────────────┘  └────────────────────┘     │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ Header: 🌙 Dark Mode | 📊 Analytics | 🔄 Cache Stats     │   │
│  └──────────────────────────────────────────────────────────┘   │
│                              │                                    │
│                    WebSocket │ REST API                          │
└─────────────────────────────┼───────────────────────────────────┘
                              │
┌─────────────────────────────┼───────────────────────────────────┐
│              Backend (Express.js + Socket.IO)                    │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐     │
│  │   REST API   │  │  WebSocket   │  │ Proximity Service  │     │
│  │   • /api/    │  │   Server     │  │ • Top N Search     │     │
│  │  proximity   │  │              │  │ • Radius Search    │     │
│  │  • dispatches│  └──────────────┘  │ • ST_Distance      │     │
│  │  • metrics   │                    └────────────────────┘     │
│  │  • health    │  ┌──────────────┐  ┌────────────────────┐     │
│  └──────────────┘  │   Dispatch   │  │  Metrics Service   │     │
│                    │   Service    │  │ • Performance Log  │     │
│                    │              │  │ • Cache Analytics  │     │
│                    └──────────────┘  └────────────────────┘     │
└─────────────────────────────┬────────────────────────────────────┘
                              │
          ┌───────────────────┼─────────────────┐
          │                   │                 │
    ┌─────▼─────┐      ┌──────▼──────┐         │
    │ PostgreSQL│      │    Redis    │         │
    │  PostGIS  │      │   Cache     │         │
    │           │      │             │         │
    │ • hospitals      │ • Proximity │         │
    │ • ambulances     │   Results   │         │
    │ • dispatches     │ • 5-min TTL │         │
    │ • metrics        │             │         │
    └───────────┘      └─────────────┘         │
```

### Key Components

1. **Frontend (React + Vite)**
   - Interactive Leaflet map with custom markers and radius circles
   - Real-time updates via WebSocket
   - Tabbed sidebar (Lists, Filters, Dispatch, Export)
   - Dark/Light theme with automatic map tile switching
   - Analytics modal with dispatch and performance metrics



2. **Backend (Express.js + Socket.IO)**
   - RESTful API with 10+ endpoints
   - Socket.IO for real-time updates
   - Proximity service with PostGIS ST_Distance
   - Dispatch tracking with status management
   - Performance monitoring middleware
   - Redis caching layer with automatic invalidation

3. **Database (PostgreSQL + PostGIS)**
   - Geography data type for geodesic calculations
   - Spatial GIST indexes for optimized queries
   - `ST_Distance` for accurate distance (not Euclidean)
   - Tables: hospitals, ambulances, dispatches, performance_metrics

4. **Cache (Redis)**
   - Caches proximity results per hospital
   - Automatic invalidation on ambulance updates
   - 5-minute TTL with hit/miss tracking

## 🚀 Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- [Docker](https://www.docker.com/) and Docker Compose
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd GIS-Integrated-Hospital
   ```

2. **Start the database and cache services**
   ```bash
   docker-compose up -d
   ```
   This starts:
   - PostgreSQL with PostGIS on port 5432
   - Redis on port 6379

3. **Install dependencies & run database migrations**
   ```bash
   # Install root dependencies
   npm install

   # Install backend dependencies
   cd backend
   npm install
   npm run db:migrate  # Run database migrations
   cd ..

   # Install frontend dependencies
   cd frontend
   npm install
   cd ..
   ```

4. **Seed the database**
   ```bash
   cd backend
   npm run db:seed
   cd ..
   ```

5. **Start the development servers**
   ```bash
   # From the root directory
   npm run dev
   ```
   Or start them separately:
   ```bash
   # Terminal 1 - Backend
   cd backend && npm run dev

   # Terminal 2 - Frontend
   cd frontend && npm run dev
   ```

6. **Open the application**
   - Frontend: http://localhost:5173
   - API Documentation: http://localhost:3001/api
   - Health Check: http://localhost:3001/api/health

## 🎮 Usage Guide

### Basic Operations

1. **View Map**: Interactive Leaflet map shows all hospitals (🏥) and ambulances (🚑)
2. **Select Hospital**: Click any hospital marker to select it
3. **Find Nearest**: Click "Find Nearest Ambulance" button to calculate closest available unit
4. **Dispatch Ambulance**: In the proximity result panel, click "🚑 Dispatch This Ambulance" to create a dispatch
5. **Track Dispatches**: Go to the "🚑 Dispatch" tab in the sidebar to monitor all active dispatches and mark them as completed

### Advanced Features

#### Top N Search
1. Select a hospital
2. Click "Find Top N Nearest"
3. Choose number of results (3/5/10)
4. Filter by ambulance status if needed

#### Dispatch Management
1. Go to "Dispatch" tab in sidebar
2. View all active dispatches
3. Mark dispatches as "Arrived" or cancel them
4. View 24-hour statistics

#### Analytics
1. Click "📊 Analytics" button in header
2. Select time range (1h/6h/24h/week)
3. View dispatch statistics and API performance

#### Dark Mode
- Click 🌙/☀️ button in header to toggle theme
- Preference automatically saved

#### Export Data
1. Go to "Export" tab in sidebar
2. Click to export hospitals, ambulances, or all data
3. CSV files download automatically

## 📁 Project Structure

```
GIS-Integrated-Hospital/
├── docker-compose.yml          # Docker services configuration
├── package.json                # Root package with workspace scripts
├── README.md                   # This file
├── FEATURES.md                 # Detailed feature documentation
│
├── backend/
│   ├── package.json
│   ├── .env                    # Environment variables
│   └── src/
│       ├── index.js            # Express server entry point
│       ├── db/
│       │   ├── index.js        # Database connection pool
│       │   ├── init.sql        # Schema initialization
│       │   ├── seed.js         # Sample data seeder
│       │   ├── migrate.js      # Migration runner
│       │   └── migrations/
│       │       └── 001_add_dispatch_and_metrics.sql
│       ├── cache/
│       │   └── redis.js        # Redis client and cache operations
│       ├── services/
│       │   ├── hospitalService.js
│       │   ├── ambulanceService.js
│       │   ├── proximityService.js
│       │   ├── dispatchService.js      # NEW
│       │   └── metricsService.js       # NEW
│       └── routes/
│           ├── hospitals.js
│           ├── ambulances.js
│           ├── proximity.js
│           ├── dispatches.js            # NEW
│           └── metrics.js               # NEW
│
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── components/
        │   ├── Header.jsx
        │   ├── Sidebar.jsx
        │   ├── HospitalMap.jsx
        │   ├── ProximityPanel.jsx
        │   ├── FilterPanel.jsx          # NEW
        │   ├── TopNPanel.jsx            # NEW
        │   ├── ExportPanel.jsx          # NEW
        │   ├── DispatchPanel.jsx        # NEW
        │   └── AnalyticsModal.jsx       # NEW
        ├── contexts/
        │   └── ThemeContext.jsx         # NEW
        ├── hooks/
        │   └── useData.js
        └── services/
            ├── api.js
            ├── socket.js
            ├── proximityApi.js          # NEW
            ├── dispatchApi.js           # NEW
            └── metricsApi.js            # NEW
```

## 🔌 API Endpoints

### Hospitals

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/hospitals` | Get all hospitals |
| GET | `/api/hospitals/:id` | Get hospital by ID |
| POST | `/api/hospitals` | Create a hospital |
| PUT | `/api/hospitals/:id` | Update a hospital |
| DELETE | `/api/hospitals/:id` | Delete a hospital |

### Ambulances

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/ambulances` | Get all ambulances |
| GET | `/api/ambulances/:id` | Get ambulance by ID |
| POST | `/api/ambulances` | Create an ambulance |
| PUT | `/api/ambulances/:id/position` | Update position |
| PUT | `/api/ambulances/:id/status` | Update status |
| POST | `/api/ambulances/simulate` | Simulate movement |
| DELETE | `/api/ambulances/:id` | Delete an ambulance |

### Proximity

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/proximity/hospital/:id` | Find nearest ambulance |
| GET | `/api/proximity/hospital/:id/top` | **Find top N nearest** (with status filter) |
| GET | `/api/proximity/hospital/:id/radius` | Find ambulances in radius |
| GET | `/api/proximity/matrix` | Get full proximity matrix |
| GET | `/api/proximity/cache/stats` | Get cache statistics |
| POST | `/api/proximity/cache/invalidate` | Clear cache |

### Dispatches (NEW)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dispatches` | Get all dispatches |
| GET | `/api/dispatches/active` | Get active dispatches |
| GET | `/api/dispatches/statistics` | Get dispatch statistics |
| POST | `/api/dispatches` | Create new dispatch |
| PUT | `/api/dispatches/:id/complete` | Mark dispatch as arrived |
| PUT | `/api/dispatches/:id/cancel` | Cancel dispatch |

### Metrics (NEW)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/metrics/summary` | Overall performance summary |
| GET | `/api/metrics/endpoints` | Per-endpoint statistics |
| GET | `/api/metrics/timeseries` | Time series data |

### WebSocket Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `ambulanceUpdated` | Server → Client | Single ambulance updated |
| `ambulancesUpdated` | Server → Client | All ambulances updated |
| `ambulanceCreated` | Server → Client | New ambulance created |
| `ambulanceDeleted` | Server → Client | Ambulance deleted |
| `updateAmbulancePosition` | Client → Server | Request position update |

## 🗄️ Database Schema

### Hospitals Table
```sql
CREATE TABLE hospitals (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    address VARCHAR(500),
    location GEOGRAPHY(POINT, 4326) NOT NULL,  -- PostGIS geography type
    capacity INTEGER DEFAULT 100,
    emergency_services BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Ambulances Table
```sql
CREATE TABLE ambulances (
    id SERIAL PRIMARY KEY,
    unit_number VARCHAR(50) NOT NULL UNIQUE,
    status VARCHAR(50) DEFAULT 'available',
    location GEOGRAPHY(POINT, 4326) NOT NULL,  -- PostGIS geography type
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Dispatches Table (NEW)
```sql
CREATE TABLE dispatches (
    id SERIAL PRIMARY KEY,
    hospital_id INTEGER REFERENCES hospitals(id),
    ambulance_id INTEGER REFERENCES ambulances(id),
    dispatch_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    arrival_time TIMESTAMP,
    status VARCHAR(50) DEFAULT 'dispatched',
    notes TEXT
);
```

### Performance Metrics Table (NEW)
```sql
CREATE TABLE performance_metrics (
    id SERIAL PRIMARY KEY,
    endpoint VARCHAR(255) NOT NULL,
    query_type VARCHAR(100),
    execution_time_ms INTEGER NOT NULL,
    cache_hit BOOLEAN DEFAULT FALSE,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Spatial Queries

The proximity calculation uses PostGIS `ST_Distance` function which calculates **geodesic distance** on the Earth's surface (not Euclidean distance):

```sql
-- Find single nearest ambulance
SELECT 
    a.id,
    a.unit_number,
    ST_Distance(a.location, h.location) as distance_meters
FROM ambulances a, hospitals h
WHERE h.id = $1
  AND a.status = 'available'
ORDER BY ST_Distance(a.location, h.location) ASC
LIMIT 1;

-- Find top N nearest ambulances (NEW)
SELECT 
    a.id,
    a.unit_number,
    a.status,
    ST_Distance(a.location, h.location) as distance_meters
FROM ambulances a, hospitals h
WHERE h.id = $1
ORDER BY ST_Distance(a.location, h.location) ASC
LIMIT $2;

-- Find ambulances within radius (NEW)
SELECT 
    a.id,
    a.unit_number,
    a.status,
    ST_Distance(a.location, h.location) as distance_meters
FROM ambulances a, hospitals h
WHERE h.id = $1
  AND ST_DWithin(a.location, h.location, $2)
ORDER BY ST_Distance(a.location, h.location) ASC;
```

## ⚡ Caching Strategy

The application implements a Redis caching layer for proximity queries:

1. **Cache Key Format**: `proximity:hospital:{hospitalId}`
2. **TTL**: 5 minutes (300 seconds)
3. **Invalidation Triggers**:
   - Ambulance position update
   - Ambulance status change
   - Dispatch creation/completion
   - Manual cache clear
4. **Cache Tracking**: Hit/miss rates stored in performance_metrics table

### Cache Flow
```
Client Request → Check Redis Cache
                      │
           ┌─────────┴─────────┐
           │                   │
       Cache HIT           Cache MISS
           │                   │
    Return cached       Query PostGIS DB
       result                  │
                         Store in Redis
                               │
                         Return result
```

## 🎯 Features Implemented

### Core Requirements
- ✅ PostgreSQL with PostGIS extension
- ✅ 10 mock hospitals in NYC area
- ✅ 5 ambulances with different statuses
- ✅ React-based map with Leaflet
- ✅ Hospital and ambulance markers
- ✅ Click-to-find nearest ambulance
- ✅ PostGIS spatial queries (not Euclidean)
- ✅ Redis caching layer

### Bonus Features
- ✅ Real-time updates via WebSocket
- ✅ Ambulance movement simulation
- ✅ Visual proximity line on map
- ✅ Cache statistics display
- ✅ Connection status indicator
- ✅ Responsive design
- ✅ Distance in multiple units (m/km/mi)

## 🔧 Configuration

### Environment Variables (backend/.env)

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
NODE_ENV=development

# Cache TTL in seconds
CACHE_TTL=300
```

---

# 📝 Learning Log: Overcoming Technical Challenges

## Most Challenging Bug: React Map Component Crash on Radius Search

### The Problem

After implementing a new "Find within 5km" feature, clicking the radius search button caused the entire application to crash with a blank white screen. The browser console showed:
```
TypeError: Cannot read properties of undefined (reading 'coordinates')
    at HospitalMap.jsx:115
```

The application had been working perfectly for the standard "Find Nearest Ambulance" feature, but the new radius search completely broke the map visualization.

### Research Process

**1. Initial Investigation (Stack Trace Analysis)**
- The error pointed to `HospitalMap.jsx` line 115, specifically in the `polylinePositions` useMemo hook
- This hook was attempting to draw a line between the hospital and the nearest ambulance
- Examined the code and found it unconditionally tried to access `proximityResult.hospital.coordinates` and `proximityResult.nearestAmbulance.coordinates`

**2. Data Structure Analysis**
- Used browser DevTools to inspect the `proximityResult` object structure
- Discovered the existing "Nearest" search returned:
  ```javascript
  {
    hospital: { coordinates: { latitude, longitude }, ... },
    nearestAmbulance: { coordinates: { latitude, longitude }, ... },
    distance: { ... }
  }
  ```
- But the new "Radius" search returned a completely different structure:
  ```javascript
  {
    type: 'radius',
    ambulances: [...],  // Array of multiple ambulances
    hospitalId: 1,
    radiusMeters: 5000,
    count: 3
  }
  ```

**3. Root Cause Identification**
The `HospitalMap` component had an implicit assumption baked into its logic: every `proximityResult` would always contain single-point data (one hospital, one ambulance) for drawing a connection line. The radius search violated this assumption by returning multiple ambulances without individual coordinate references at the root level.

**4. Research & Solution Design**
- Reviewed React documentation on conditional rendering and type checking
- Studied the Leaflet Polyline API to understand when lines should/shouldn't be drawn
- Researched best practices for handling polymorphic data structures in React components
- Decided on a discriminated union pattern using the `type` field to differentiate result types

### The Solution

**1. Backend Data Structure Enhancement**
Added a `type` field to distinguish between result types:
```javascript
// In useData.js hook
setProximityResult({
    type: 'radius',  // Discriminator field
    ambulances: ambulances,
    hospitalId: hospitalId,
    radiusMeters: radiusMeters,
    count: ambulances.length
});
```

**2. Frontend Defensive Programming**
Updated `HospitalMap.jsx` to safely handle both result types:
```javascript
const polylinePositions = useMemo(() => {
  // Guard clause: return null for radius results or missing data
  if (!proximityResult || 
      proximityResult.type === 'radius' || 
      !proximityResult.hospital || 
      !proximityResult.nearestAmbulance) {
    return null;
  }
  
  // Only draw line for single-point results
  return [
    [proximityResult.hospital.coordinates.latitude, ...],
    [proximityResult.nearestAmbulance.coordinates.latitude, ...]
  ];
}, [proximityResult]);
```

**3. Map Controller Logic Enhancement**
Updated the `MapController` component to handle view positioning for different result types:
```javascript
if (proximityResult && proximityResult.type !== 'radius' && 
    proximityResult.hospital && proximityResult.nearestAmbulance) {
  // Fit bounds for single-point results
  const bounds = L.latLngBounds([...]);
  map.fitBounds(bounds, { padding: [50, 50] });
} else if (proximityResult && proximityResult.type === 'radius' && selectedHospital) {
  // Center on hospital for radius results
  map.setView([selectedHospital.latitude, selectedHospital.longitude], 13);
}
```

**4. Enhanced Visualization**
Added automatic circle rendering for radius results:
```javascript
{(selectedHospital && ((showRadius) || (proximityResult && proximityResult.type === 'radius'))) && (
  <Circle
    center={[...]}
    radius={proximityResult?.radiusMeters || radiusMeters}
    pathOptions={{ color: '#3498db', fillOpacity: 0.1 }}
  />
)}
```

### Key Takeaways

**1. Always Validate Data Structure Assumptions**
Components should never assume a specific data shape without validation. When adding new features that return different data structures, audit all consumers of that data.

**2. Use Discriminated Unions for Polymorphic Data**
Adding a `type` field makes it explicit what shape the data has, enabling type-safe handling:
```javascript
if (result.type === 'radius') {
  // Handle radius-specific logic
} else {
  // Handle nearest-ambulance logic
}
```

**3. Implement Defensive Programming Patterns**
- Use guard clauses to fail fast
- Check for null/undefined before property access
- Provide fallback behavior for edge cases

**4. TypeScript Would Have Caught This Early**
If this project used TypeScript, the type system would have flagged the incompatible data structures at compile time, saving hours of debugging. Consider adopting TypeScript for larger projects.

**5. Component Coupling is a Design Smell**
The tight coupling between `useData.js`, `App.jsx`, and `HospitalMap.jsx` made this bug harder to track down. A more decoupled architecture with explicit interfaces would have made the incompatibility obvious immediately.

### Impact & Results

After implementing these fixes:
- ✅ Radius search works perfectly without crashing
- ✅ Map correctly displays the search radius circle
- ✅ Both "Nearest" and "Radius" search modes coexist seamlessly
- ✅ Code is more maintainable with explicit type checking
- ✅ Future feature additions will be easier to validate

**Performance**: No performance impact - the conditional checks add negligible overhead, and the code is now more efficient by avoiding unnecessary renders for radius results.

**Lessons Applied**: This experience reinforced the importance of:
- Writing comprehensive prop validation
- Testing edge cases when adding new features
- Documenting data structure contracts between components
- Considering TypeScript for complex data flows

---

## 🧪 Testing the Application

### Basic Functionality
1. **View Map**: Open http://localhost:5173 - see all hospitals (red) and ambulances (blue)
2. **Select Hospital**: Click any hospital marker
3. **Find Nearest**: Click "Find Nearest Ambulance" - see closest unit
4. **Dispatch**: Click "Dispatch This Ambulance" to send it
5. **Track**: Go to "Dispatch" tab to monitor active dispatches

### Advanced Features Testing
1. **Top N Search**: 
   - Select hospital → "Find Top N Nearest" → Choose 5 results
   - Verify distances are sorted correctly

2. **Radius Visualization**:
   - Toggle "Show radius circle" on
   - Adjust radius slider (1-10 km)
   - Verify circle size matches slider value

3. **Dark Mode**:
   - Click 🌙 button in header
   - Verify map tiles change to dark theme
   - Refresh page - theme should persist

4. **Filters**:
   - Go to "Filters" tab
   - Search for "Presbyterian" - only matching hospitals show
   - Filter ambulances by status "available"
   - Set minimum capacity slider

5. **Export**:
   - Go to "Export" tab
   - Click "Export Hospitals" - CSV downloads
   - Open in Excel to verify format

6. **Analytics**:
   - Create some dispatches first
   - Click "📊 Analytics" in header
   - Select "Last 24 Hours" time range
   - Verify statistics display correctly

7. **Cache Testing**:
   - Click same hospital twice quickly
   - Second click should show "Result from cache" (green badge)
   - Check cache stats in sidebar (hits/misses/rate)

8. **Real-time Updates**:
   - Open two browser windows side-by-side
   - Dispatch ambulance in window 1
   - Verify status updates in window 2 automatically

### Performance Testing
1. **API Response Times**:
   - Click "📊 Analytics" → Check "API Performance" section
   - Average response time should be < 100ms for cached queries
   
2. **Cache Effectiveness**:
   - Perform multiple proximity searches
   - Cache hit rate should increase over time
   - View detailed metrics in Analytics dashboard

## 🛠️ Troubleshooting

### Docker containers not starting
```bash
# Stop and remove all containers, volumes
docker-compose down -v

# Rebuild and start fresh
docker-compose up -d

# Check container status
docker ps
```

### Database connection errors
```bash
# Check PostgreSQL logs
docker logs hospital-gis-db

# Verify database is accessible
docker exec -it hospital-gis-db psql -U postgres -d hospital_gis -c "\dt"
```

### Migration errors
```bash
# Re-run migrations
cd backend
npm run db:migrate

# If needed, reset database
docker-compose down -v
docker-compose up -d
npm run db:seed
npm run db:migrate
```

### Redis connection errors
```bash
# Check Redis logs
docker logs hospital-gis-cache

# Test Redis connection
docker exec -it hospital-gis-cache redis-cli ping
# Should return: PONG

# App works without Redis (just no caching)
```

### Map not loading
- Check browser console (F12) for errors
- Ensure Leaflet CSS is loaded: inspect network tab
- Verify API is accessible: http://localhost:3001/api/health

### Port already in use
```bash
# Kill process on port 3001 (Windows)
netstat -ano | findstr :3001
taskkill /PID <PID> /F

# Kill process on port 5173
netstat -ano | findstr :5173
taskkill /PID <PID> /F
```

## 🚀 Production Deployment Considerations

### Environment Variables
- Set strong database passwords
- Configure appropriate cache TTL
- Enable CORS for production domain
- Set `NODE_ENV=production`

### Database
- Enable connection pooling with appropriate limits
- Set up regular backups
- Configure read replicas for scaling
- Implement spatial indexes on location columns

### Caching
- Consider Redis Cluster for high availability
- Implement cache warming strategies
- Monitor cache hit rates

### Monitoring
- Set up API performance monitoring
- Track dispatch response times
- Monitor database query performance
- Log errors to centralized service

## 📚 Additional Resources

- [PostGIS Documentation](https://postgis.net/docs/)
- [Leaflet API Reference](https://leafletjs.com/reference.html)
- [Redis Best Practices](https://redis.io/docs/manual/patterns/)
- [React Performance Optimization](https://react.dev/learn/render-and-commit)

## 📄 License

MIT License - See LICENSE file for details

## 👤 Author

Full-Stack Developer Technical Assessment Submission

---

## 📊 Technical Assessment Requirements Checklist

✅ **Spatial Database**: PostgreSQL with PostGIS extension  
✅ **React Map**: Interactive Leaflet visualization  
✅ **Proximity Logic**: ST_Distance for geodesic calculations  
✅ **Redis Caching**: 5-minute TTL with automatic invalidation  
✅ **Real-time Updates**: WebSocket with Socket.IO  
✅ **REST API**: Express.js with comprehensive endpoints  
✅ **Error Handling**: Try-catch blocks with meaningful messages  
✅ **Code Quality**: Modular structure with separate services  
✅ **Documentation**: Detailed README with setup instructions  
✅ **Docker**: Containerized PostgreSQL and Redis  

### Bonus Features Implemented
✅ Top N nearest ambulances search  
✅ Dispatch tracking system with lifecycle management  
✅ Distance radius visualization with adjustable circles  
✅ Dark/Light theme with localStorage persistence  
✅ CSV export functionality  
✅ Advanced filtering (search, status, capacity, services)  
✅ Performance metrics tracking  
✅ Analytics dashboard with comprehensive statistics  
✅ Database migrations system  
✅ Tab-based navigation UI  

**Total Features**: 20+ features beyond base requirements


