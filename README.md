# GIS-Integrated Hospital Dashboard

A full-stack web application that visualizes hospital locations and ambulance proximity using spatial data processing. Built with React, Node.js/Express, PostgreSQL with PostGIS, and Redis caching.

![Dashboard Preview](docs/dashboard-preview.png)

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (React + Vite)                   │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐     │
│  │  Leaflet Map │  │   Sidebar    │  │  Proximity Panel   │     │
│  │  (Hospital/  │  │  (Lists &    │  │  (Distance Info &  │     │
│  │  Ambulance   │  │   Stats)     │  │   Cache Status)    │     │
│  │   Markers)   │  │              │  │                    │     │
│  └──────────────┘  └──────────────┘  └────────────────────┘     │
│                              │                                    │
│                    WebSocket │ REST API                          │
└─────────────────────────────┼───────────────────────────────────┘
                              │
┌─────────────────────────────┼───────────────────────────────────┐
│                    Backend (Express.js + Socket.IO)              │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐     │
│  │   REST API   │  │  WebSocket   │  │  Proximity Service │     │
│  │   Routes     │  │   Server     │  │  (Spatial Queries) │     │
│  └──────┬───────┘  └──────┬───────┘  └─────────┬──────────┘     │
│         │                 │                     │                │
│         └─────────────────┼─────────────────────┘                │
│                           │                                      │
└───────────────────────────┼──────────────────────────────────────┘
                            │
          ┌─────────────────┼─────────────────┐
          │                 │                 │
    ┌─────▼─────┐    ┌──────▼──────┐         │
    │ PostgreSQL│    │    Redis    │         │
    │  PostGIS  │    │   Cache     │         │
    │(Spatial DB)│   │(Proximity   │         │
    │           │    │  Results)   │         │
    └───────────┘    └─────────────┘         │
```

### Key Components

1. **Frontend (React + Vite)**
   - Interactive Leaflet map with custom markers
   - Real-time updates via WebSocket
   - Responsive sidebar with hospital/ambulance lists
   - Proximity visualization with connecting lines

2. **Backend (Express.js)**
   - RESTful API for CRUD operations
   - Socket.IO for real-time ambulance updates
   - Proximity service with PostGIS spatial queries
   - Redis caching layer for repeated queries

3. **Database (PostgreSQL + PostGIS)**
   - Geography data type for accurate distance calculations
   - Spatial indexes for optimized queries
   - `ST_Distance` for geodesic distance (not Euclidean)

4. **Cache (Redis)**
   - Caches proximity results per hospital
   - Automatic invalidation on ambulance movement
   - Configurable TTL (default: 5 minutes)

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

3. **Install dependencies**
   ```bash
   # Install root dependencies
   npm install

   # Install backend dependencies
   cd backend
   npm install

   # Install frontend dependencies
   cd ../frontend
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

## 📁 Project Structure

```
GIS-Integrated-Hospital/
├── docker-compose.yml          # Docker services configuration
├── package.json                # Root package with workspace scripts
├── README.md                   # This file
│
├── backend/
│   ├── package.json
│   ├── .env                    # Environment variables
│   └── src/
│       ├── index.js            # Express server entry point
│       ├── db/
│       │   ├── index.js        # Database connection pool
│       │   ├── init.sql        # Schema initialization
│       │   └── seed.js         # Sample data seeder
│       ├── cache/
│       │   └── redis.js        # Redis client and cache operations
│       ├── services/
│       │   ├── hospitalService.js
│       │   ├── ambulanceService.js
│       │   └── proximityService.js
│       └── routes/
│           ├── hospitals.js
│           ├── ambulances.js
│           └── proximity.js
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
        │   └── ProximityPanel.jsx
        ├── hooks/
        │   └── useData.js
        └── services/
            ├── api.js
            └── socket.js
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
| GET | `/api/proximity/hospital/:id/radius` | Find ambulances in radius |
| GET | `/api/proximity/matrix` | Get full proximity matrix |
| GET | `/api/proximity/cache/stats` | Get cache statistics |
| POST | `/api/proximity/cache/invalidate` | Clear cache |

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

### Spatial Queries

The proximity calculation uses PostGIS `ST_Distance` function which calculates **geodesic distance** on the Earth's surface (not Euclidean distance):

```sql
SELECT 
    a.id,
    a.unit_number,
    ST_Distance(a.location, h.location) as distance_meters
FROM ambulances a, hospitals h
WHERE h.id = $1
ORDER BY ST_Distance(a.location, h.location) ASC
LIMIT 1;
```

## ⚡ Caching Strategy

The application implements a Redis caching layer for proximity queries:

1. **Cache Key Format**: `proximity:hospital:{hospitalId}`
2. **TTL**: Configurable (default 5 minutes)
3. **Invalidation Triggers**:
   - Ambulance position update
   - Ambulance creation/deletion
   - Simulated movement
   - Manual cache clear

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

# 📝 Learning Log

## The Most Challenging Bug: PostGIS Geography vs Geometry Confusion

### The Problem

When implementing the proximity feature, I initially used `ST_MakePoint()` directly without specifying the spatial reference system (SRID), and stored coordinates as the `GEOMETRY` type instead of `GEOGRAPHY`. This led to completely incorrect distance calculations.

The symptoms were:
- Distance values were extremely small (like 0.003 instead of 300 meters)
- The "nearest" ambulance wasn't always the visually closest one on the map
- Results were inconsistent depending on the coordinate values

### Research Process

1. **Initial Confusion**: I first thought the issue was with Leaflet's coordinate system (Leaflet uses [lat, lng] while PostGIS uses [lng, lat]).

2. **Documentation Deep Dive**: After reading the PostGIS documentation, I discovered the critical difference:
   - `GEOMETRY` type treats coordinates as Cartesian (flat plane) - distance is in "degrees"
   - `GEOGRAPHY` type treats coordinates as spherical - distance is in meters

3. **Stack Overflow Research**: Found multiple threads discussing this exact issue. Key insight: using `GEOGRAPHY` is essential for accurate real-world distance calculations, especially for locations far from the equator.

4. **Testing**: Created a test query comparing both approaches:
   ```sql
   -- Wrong (geometry, returns degrees)
   SELECT ST_Distance(
     ST_MakePoint(-73.95, 40.76)::geometry,
     ST_MakePoint(-73.97, 40.74)::geometry
   ); -- Returns ~0.028

   -- Correct (geography, returns meters)
   SELECT ST_Distance(
     ST_SetSRID(ST_MakePoint(-73.95, 40.76), 4326)::geography,
     ST_SetSRID(ST_MakePoint(-73.97, 40.74), 4326)::geography
   ); -- Returns ~2800 (meters)
   ```

### The Solution

1. **Schema Change**: Changed column types from `GEOMETRY` to `GEOGRAPHY`:
   ```sql
   location GEOGRAPHY(POINT, 4326) NOT NULL
   ```

2. **SRID Specification**: Always specify SRID 4326 (WGS84) when creating points:
   ```sql
   ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
   ```

3. **Proper Distance Calculation**: The `ST_Distance` function on `GEOGRAPHY` types automatically returns geodesic distance in meters.

### Key Takeaways

1. **Always use GEOGRAPHY for geographic data**: If you're working with lat/lng coordinates representing real-world locations, use the `GEOGRAPHY` type, not `GEOMETRY`.

2. **Specify SRID explicitly**: Always use `ST_SetSRID()` with 4326 for WGS84 coordinates.

3. **Test with known distances**: Validate your spatial queries against known distances (e.g., Google Maps) to ensure accuracy.

4. **Read the documentation carefully**: PostGIS has excellent documentation that clearly explains these distinctions.

### Impact

After fixing this issue:
- Distance calculations are now accurate to within a few meters
- The nearest ambulance is correctly identified
- The application properly handles locations anywhere on Earth, not just near the equator

---

## 🧪 Testing the Application

1. **View Hospitals**: Open the app and see all hospital markers on the map
2. **Find Nearest Ambulance**: Click on any hospital marker or use the sidebar
3. **Observe Cache**: Click the same hospital again - note "Result from cache" indicator
4. **Simulate Movement**: Click "Simulate Movement" - ambulances move randomly
5. **Cache Invalidation**: After simulation, click a hospital - cache should miss
6. **Real-time Updates**: Open two browser windows, simulate in one, see updates in both

## 🛠️ Troubleshooting

### Docker containers not starting
```bash
docker-compose down -v
docker-compose up -d
```

### Database connection errors
- Ensure PostgreSQL container is healthy: `docker ps`
- Check logs: `docker logs hospital-gis-db`

### Redis connection errors
- Ensure Redis container is running: `docker ps`
- The app works without Redis (just no caching)

### Map not loading
- Check browser console for errors
- Ensure Leaflet CSS is loaded in index.html

## 📄 License

MIT License - See LICENSE file for details

## 👤 Author

Full-Stack Developer Technical Assessment Submission
