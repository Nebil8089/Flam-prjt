// client/websocket.js
class WebSocketManager {
    constructor(canvasManager) {
        this.canvasManager = canvasManager;
        this.userListEl = document.getElementById('users');
        this.activeUsers = {};
        this.cursorIndicators = {};
        
        this.socket = io();
        this.setupListeners();
    }

    setupListeners() {
        // Connection events
        this.socket.on('connect', () => {
            console.log('Connected to server');
        });

        this.socket.on('disconnect', () => {
            console.log('Disconnected from server');
        });

        // --- 1. Initial State Sync ---
        this.socket.on('INIT_STATE', (data) => {
            console.log('Initial state received:', data.strokes.length, 'strokes');
            this.activeUsers = data.users || {};
            if (data.myColor) {
                this.canvasManager.setColor(data.myColor);
            }
            this.updateUserList();
            this.canvasManager.redrawHistory(data.strokes || []);
        });

        // --- 2. Real-Time Drawing Updates ---
        this.socket.on('STROKE_UPDATE', (data) => {
            this.canvasManager.handleRemoteStrokeUpdate(data);
        });

        // --- 3. Canonical Stroke Received ---
        this.socket.on('NEW_STROKE', (stroke) => {
            // Clear the remote user's in-progress path from active canvas
            if (stroke.userId) {
                delete this.canvasManager.remotePaths[stroke.userId];
            }
            // Render the authoritative stroke on the static canvas
            this.canvasManager.handleNewStroke(stroke);
        });

        // --- 4. Global Undo/Redo (Authoritative Redraw) ---
        this.socket.on('STATE_CHANGE', (data) => {
            console.log(`Global state change: ${data.type}, newIndex: ${data.newIndex}`);
            // Use the strokes sent from the server
            if (data.strokes) {
                this.canvasManager.redrawHistory(data.strokes);
            } else {
                // Fallback: request full sync
                this.socket.emit('REQUEST_FULL_SYNC');
            }
        });

        // --- 5. Full History Sync ---
        this.socket.on('FULL_HISTORY', (data) => {
            console.log('Full history received:', data.strokes.length, 'strokes');
            this.canvasManager.redrawHistory(data.strokes || []);
        });

        // --- 6. User Management ---
        this.socket.on('USER_JOINED', (user) => {
            if (user && user.id) {
                this.activeUsers[user.id] = user;
                this.updateUserList();
            }
        });

        this.socket.on('USER_LEFT', (userId) => {
            if (userId) {
                delete this.activeUsers[userId];
                this.removeCursorIndicator(userId);
                this.updateUserList();
            }
        });

        this.socket.on('CURSOR_MOVE', (data) => {
            if (data && data.userId && data.x !== undefined && data.y !== undefined) {
                this.updateCursorIndicator(data.userId, data.x, data.y);
            }
        });
    }

    // --- DOM Management ---
    updateUserList() {
        if (!this.userListEl) return;
        
        this.userListEl.innerHTML = '';
        const userCount = Object.keys(this.activeUsers).length;
        const userCountEl = document.getElementById('user-count');
        if (userCountEl) {
            userCountEl.textContent = userCount;
        }
        
        Object.values(this.activeUsers).forEach(user => {
            if (!user || !user.id) return;
            
            const userItem = document.createElement('div');
            userItem.className = 'user-item';
            
            const indicator = document.createElement('div');
            indicator.className = 'user-indicator';
            indicator.style.backgroundColor = user.color || '#10b981';
            indicator.style.boxShadow = `0 0 8px ${user.color || '#10b981'}`;
            
            const name = document.createElement('span');
            name.className = 'user-name';
            name.textContent = `User ${user.id.substring(0, 6)}`;
            name.style.color = user.color || '#10b981';
            
            userItem.appendChild(indicator);
            userItem.appendChild(name);
            this.userListEl.appendChild(userItem);
        });
    }
    
    updateCursorIndicator(userId, x, y) {
        if (!userId) return;
        
        if (!this.cursorIndicators[userId]) {
            this.createCursorIndicator(userId);
        }
        
        const cursor = this.cursorIndicators[userId];
        if (cursor) {
            cursor.style.left = `${x}px`;
            cursor.style.top = `${y}px`;
        }
    }

    createCursorIndicator(userId) {
        const canvasContainer = document.getElementById('canvas-container');
        if (!canvasContainer) return;
        
        const user = this.activeUsers[userId];
        const cursor = document.createElement('div');
        cursor.className = 'cursor-indicator';
        cursor.style.backgroundColor = user?.color || '#6366f1';
        cursor.style.borderColor = user?.color || '#6366f1';
        canvasContainer.appendChild(cursor);
        this.cursorIndicators[userId] = cursor;
    }

    removeCursorIndicator(userId) {
        if (this.cursorIndicators[userId]) {
            this.cursorIndicators[userId].remove();
            delete this.cursorIndicators[userId];
        }
    }
}
