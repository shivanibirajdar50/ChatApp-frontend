// src/services/socket.js
import { io } from 'socket.io-client';

// ✅ Use the same URL as your API (without /api)
const SOCKET_URL = import.meta.env.VITE_API_URL || 'https://chatapp-backend-yzdy.onrender.com';

console.log('🔌 Socket URL:', SOCKET_URL);

class SocketService {
    constructor() {
        this.socket = null;
        this.userId = null;
        this.eventListeners = new Map();
    }

    initializeSocket(userId) {
        if (this.socket) {
            console.log('🔄 Disconnecting existing socket...');
            this.socket.disconnect();
            this.socket = null;
        }

        this.userId = userId;
        console.log(`🔄 Initializing socket for user: ${userId}`);
        console.log(`🔗 Connecting to: ${SOCKET_URL}`);

        this.socket = io(SOCKET_URL, {
            transports: ['websocket', 'polling'],
            withCredentials: true,
            autoConnect: true,
            reconnection: true,
            reconnectionAttempts: 10,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000,
            timeout: 20000,
            forceNew: true
        });

        this.setupEventListeners();

        return this.socket;
    }

    setupEventListeners() {
        if (!this.socket) return;

        // Remove old listeners to prevent duplicates
        this.socket.removeAllListeners();

        this.socket.on('connect', () => {
            console.log('✅ Socket connected successfully! ID:', this.socket.id);
            if (this.userId) {
                console.log('📱 Emitting join for user:', this.userId);
                this.socket.emit('join', this.userId);
            }
        });

        this.socket.on('connect_error', (error) => {
            console.error('❌ Socket connection error:', error.message);
            console.log('🔍 Full error:', error);
        });

        this.socket.on('disconnect', (reason) => {
            console.log('🔴 Socket disconnected:', reason);
            if (reason === 'io server disconnect') {
                // Server disconnected us, reconnect manually
                setTimeout(() => {
                    if (this.socket) {
                        console.log('🔄 Attempting to reconnect...');
                        this.socket.connect();
                    }
                }, 1000);
            }
        });

        this.socket.on('reconnect', (attemptNumber) => {
            console.log(`🔄 Socket reconnected after ${attemptNumber} attempts`);
            if (this.userId) {
                console.log('📱 Re-joining user:', this.userId);
                this.socket.emit('join', this.userId);
            }
        });

        this.socket.on('reconnect_attempt', (attemptNumber) => {
            console.log(`🔄 Reconnection attempt ${attemptNumber}`);
        });

        this.socket.on('reconnect_error', (error) => {
            console.error('❌ Reconnection error:', error);
        });

        this.socket.on('reconnect_failed', () => {
            console.error('❌ Reconnection failed after maximum attempts');
        });

        // Application-specific events
        this.socket.on('onlineUsers', (users) => {
            console.log('👥 Online users:', users);
            // You can add a callback here if needed
        });

        this.socket.on('userOffline', (data) => {
            console.log('🔴 User offline:', data);
        });

        this.socket.on('receiverMessage', (message) => {
            console.log('📨 New message received:', message);
        });

        this.socket.on('messageSent', (message) => {
            console.log('✅ Message sent:', message);
        });

        this.socket.on('messageError', (error) => {
            console.error('❌ Message error:', error);
        });
    }

    getSocket() {
        if (!this.socket) {
            console.warn('⚠️ Socket not initialized. Call initializeSocket first.');
        }
        return this.socket;
    }

    isConnected() {
        return this.socket && this.socket.connected;
    }

    disconnect() {
        if (this.socket) {
            console.log('🔌 Disconnecting socket...');
            this.socket.removeAllListeners();
            this.socket.disconnect();
            this.socket = null;
            this.userId = null;
        }
    }

    emit(event, data) {
        if (this.socket && this.socket.connected) {
            this.socket.emit(event, data);
            console.log(`📤 Emitted ${event}:`, data);
            return true;
        } else {
            console.warn(`⚠️ Cannot emit ${event}: Socket ${this.socket ? 'not connected' : 'not initialized'}`);
            return false;
        }
    }

    on(event, callback) {
        if (this.socket) {
            // Store callback for cleanup
            if (!this.eventListeners.has(event)) {
                this.eventListeners.set(event, []);
            }
            this.eventListeners.get(event).push(callback);
            
            this.socket.on(event, callback);
            console.log(`👂 Listening to ${event}`);
        } else {
            console.warn(`⚠️ Cannot listen to ${event}: Socket not initialized`);
        }
    }

    off(event, callback) {
        if (this.socket) {
            this.socket.off(event, callback);
            
            // Remove from stored listeners
            if (this.eventListeners.has(event)) {
                const listeners = this.eventListeners.get(event);
                const index = listeners.indexOf(callback);
                if (index > -1) {
                    listeners.splice(index, 1);
                }
                if (listeners.length === 0) {
                    this.eventListeners.delete(event);
                }
            }
            console.log(`🔇 Stopped listening to ${event}`);
        }
    }

    // Clean up all listeners
    removeAllListeners() {
        if (this.socket) {
            this.socket.removeAllListeners();
            this.eventListeners.clear();
            console.log('🧹 Removed all listeners');
        }
    }
}

// ✅ Export a singleton instance
const socketService = new SocketService();
export default socketService;