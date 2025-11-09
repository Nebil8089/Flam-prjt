// server/server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const DrawingState = require('./drawing-state');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const PORT = process.env.PORT || 3000;
const USER_COLORS = ['#E91E63', '#9C27B0', '#03A9F4', '#009688', '#FFC107', '#4CAF50', '#FF9800', '#673AB7'];
const activeUsers = {};
let nextColorIndex = 0;

// Create a single drawing state instance for the main canvas
const drawingState = new DrawingState();

// Serve static files from the client directory
app.use(express.static(path.join(__dirname, '..', 'client')));

io.on('connection', (socket) => {
    // --- 1. User Initialization ---
    const userId = socket.id;
    const userColor = USER_COLORS[nextColorIndex++ % USER_COLORS.length];
    activeUsers[userId] = { id: userId, color: userColor };

    console.log(`User connected: ${userId} with color ${userColor}`);
    
    // Send initial state to the new client
    socket.emit('INIT_STATE', {
        strokes: drawingState.getCurrentStrokes(),
        users: activeUsers,
        myColor: userColor
    });

    // Notify all other clients about the new user
    socket.broadcast.emit('USER_JOINED', activeUsers[userId]);

    // --- 2. Real-Time Drawing ---
    socket.on('DRAWING', (data) => {
        // Broadcast the real-time segment to all other users
        socket.broadcast.emit('STROKE_UPDATE', { ...data, userId });
    });

    // --- 3. Stroke Completion ---
    socket.on('END_STROKE', (data) => {
        const stroke = {
            id: Date.now().toString() + '-' + userId,
            userId,
            path: data.path,
            color: data.color,
            width: data.width,
            type: data.type || 'brush'
        };

        // Server is the authority: save the final stroke
        drawingState.addStroke(stroke);
        
        // Broadcast the canonical stroke to ALL clients (including the sender for final sync)
        io.emit('NEW_STROKE', stroke);
    });

    // --- 4. Global Undo/Redo ---
    socket.on('UNDO', () => {
        const result = drawingState.undo();
        if (result.success) {
            // Send the updated history to all clients
            io.emit('STATE_CHANGE', { 
                type: 'undo', 
                newIndex: result.newIndex,
                strokes: drawingState.getCurrentStrokes()
            });
        }
    });

    socket.on('REDO', () => {
        const result = drawingState.redo();
        if (result.success) {
            // Send the updated history to all clients
            io.emit('STATE_CHANGE', { 
                type: 'redo', 
                newIndex: result.newIndex,
                strokes: drawingState.getCurrentStrokes()
            });
        }
    });

    // --- 5. Request Full Sync (for clients that need to catch up) ---
    socket.on('REQUEST_FULL_SYNC', () => {
        socket.emit('FULL_HISTORY', {
            strokes: drawingState.getCurrentStrokes(),
            historyIndex: drawingState.historyIndex
        });
    });

    // --- 6. Cursor Movement ---
    socket.on('CURSOR_MOVE', (data) => {
        socket.broadcast.emit('CURSOR_MOVE', { ...data, userId });
    });

    // --- 7. Disconnection ---
    socket.on('disconnect', () => {
        console.log(`User disconnected: ${userId}`);
        delete activeUsers[userId];
        io.emit('USER_LEFT', userId);
    });
});

server.listen(PORT, () => {
    console.log(`✓ Server running on http://localhost:${PORT}`);
    console.log(`✓ Canvas ready for collaborative drawing!`);
});
