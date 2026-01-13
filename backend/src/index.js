const express = require('express');
const cors = require('cors');
const http = require('http');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const hpp = require('hpp');
const xss = require('xss-clean');
const { Server } = require('socket.io');
require('dotenv').config();

const { createRedisClient } = require('./cache/redis');
const hospitalRoutes = require('./routes/hospitals');
const ambulanceRoutes = require('./routes/ambulances');
const proximityRoutes = require('./routes/proximity');
const dispatchRoutes = require('./routes/dispatches');
const metricsRoutes = require('./routes/metrics');

const app = express();
const server = http.createServer(app);

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

// Store io instance for use in routes
app.set('io', io);

// Middleware
// Security Headers
app.use(helmet());

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later'
});
app.use('/api', limiter);

// Prevent HTTP Parameter Pollution
app.use(hpp());

// Data Sanitization against XSS
app.use(xss());

// CORS
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '10kb' })); // Body limit

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/ambulances', ambulanceRoutes);
app.use('/api/proximity', proximityRoutes);
app.use('/api/dispatches', dispatchRoutes);
app.use('/api/metrics', metricsRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API documentation endpoint
app.get('/api', (req, res) => {
  res.json({
    name: 'GIS Hospital Dashboard API',
    version: '1.0.0',
    endpoints: {
      hospitals: {
        'GET /api/hospitals': 'Get all hospitals',
        'GET /api/hospitals/:id': 'Get a specific hospital',
        'POST /api/hospitals': 'Create a new hospital',
        'PUT /api/hospitals/:id': 'Update a hospital',
        'DELETE /api/hospitals/:id': 'Delete a hospital',
      },
      ambulances: {
        'GET /api/ambulances': 'Get all ambulances',
        'GET /api/ambulances/:id': 'Get a specific ambulance',
        'POST /api/ambulances': 'Create a new ambulance',
        'PUT /api/ambulances/:id/position': 'Update ambulance position',
        'PUT /api/ambulances/:id/status': 'Update ambulance status',
        'POST /api/ambulances/simulate': 'Simulate movement for all ambulances',
        'DELETE /api/ambulances/:id': 'Delete an ambulance',
      },
      proximity: {
        'GET /api/proximity/hospital/:id': 'Find nearest ambulance to hospital',
        'GET /api/proximity/hospital/:id/radius': 'Find ambulances within radius',
        'GET /api/proximity/matrix': 'Get full proximity matrix',
        'GET /api/proximity/cache/stats': 'Get cache statistics',
        'POST /api/proximity/cache/invalidate': 'Invalidate proximity cache',
      },
    },
    websocket: {
      events: {
        ambulanceUpdated: 'Emitted when an ambulance position/status changes',
        ambulancesUpdated: 'Emitted when all ambulances move (simulation)',
        ambulanceCreated: 'Emitted when a new ambulance is created',
        ambulanceDeleted: 'Emitted when an ambulance is deleted',
      },
    },
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    path: req.path,
  });
});

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });

  // Handle manual ambulance position update from client
  socket.on('updateAmbulancePosition', async (data) => {
    const { id, longitude, latitude } = data;
    try {
      const ambulanceService = require('./services/ambulanceService');
      const proximityService = require('./services/proximityService');
      
      const ambulance = await ambulanceService.updatePosition(id, longitude, latitude);
      if (ambulance) {
        await proximityService.invalidateCache();
        io.emit('ambulanceUpdated', ambulance);
      }
    } catch (error) {
      console.error('WebSocket error updating ambulance:', error);
      socket.emit('error', { message: 'Failed to update ambulance position' });
    }
  });
});

// Start server
const PORT = process.env.PORT || 3001;

async function startServer() {
  try {
    // Initialize Redis connection
    await createRedisClient();
    console.log('Redis client initialized');

    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`API documentation: http://localhost:${PORT}/api`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
