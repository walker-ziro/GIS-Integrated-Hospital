import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:3001';

class SocketService {
  constructor() {
    this.socket = null;
    this.listeners = new Map();
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
  }

  connect() {
    if (this.socket?.connected) {
      return this.socket;
    }

    this.socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    this.socket.on('connect', () => {
      this.reconnectAttempts = 0;
      if (process.env.NODE_ENV === 'development') {
        console.log('WebSocket connected:', this.socket.id);
      }
    });

    this.socket.on('disconnect', (reason) => {
      if (process.env.NODE_ENV === 'development') {
        console.log('WebSocket disconnected:', reason);
      }
      // Attempt manual reconnection if not auto-reconnecting
      if (reason === 'io server disconnect') {
        this.socket.connect();
      }
    });

    this.socket.on('reconnect_attempt', (attemptNumber) => {
      this.reconnectAttempts = attemptNumber;
      if (process.env.NODE_ENV === 'development') {
        console.log(`WebSocket reconnection attempt ${attemptNumber}/${this.maxReconnectAttempts}`);
      }
    });

    this.socket.on('reconnect', (attemptNumber) => {
      this.reconnectAttempts = 0;
      if (process.env.NODE_ENV === 'development') {
        console.log(`WebSocket reconnected after ${attemptNumber} attempts`);
      }
    });

    this.socket.on('reconnect_failed', () => {
      if (process.env.NODE_ENV === 'development') {
        console.error('WebSocket reconnection failed after max attempts');
      }
    });

    this.socket.on('connect_error', (error) => {
      if (process.env.NODE_ENV === 'development') {
        console.error('WebSocket connection error:', error);
      }
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  isConnected() {
    return this.socket?.connected || false;
  }

  on(event, callback) {
    if (this.socket) {
      this.socket.on(event, callback);
      // Store listener for cleanup
      if (!this.listeners.has(event)) {
        this.listeners.set(event, []);
      }
      this.listeners.get(event).push(callback);
    }
  }

  off(event, callback) {
    if (this.socket) {
      if (callback) {
        this.socket.off(event, callback);
      } else {
        this.socket.off(event);
      }
    }
  }

  emit(event, data) {
    if (this.socket?.connected) {
      this.socket.emit(event, data);
    } else {
      if (process.env.NODE_ENV === 'development') {
        console.warn('Socket not connected, cannot emit:', event);
      }
    }
  }

  // Specific event handlers for ambulance updates
  onAmbulanceUpdated(callback) {
    this.on('ambulanceUpdated', callback);
  }

  onAmbulancesUpdated(callback) {
    this.on('ambulancesUpdated', callback);
  }

  onAmbulanceCreated(callback) {
    this.on('ambulanceCreated', callback);
  }

  onAmbulanceDeleted(callback) {
    this.on('ambulanceDeleted', callback);
  }

  // Update ambulance position via WebSocket
  updateAmbulancePosition(id, longitude, latitude) {
    this.emit('updateAmbulancePosition', { id, longitude, latitude });
  }
}

// Export singleton instance
const socketService = new SocketService();
export default socketService;
