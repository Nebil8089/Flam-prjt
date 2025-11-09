// client/canvas.js
class CanvasManager {
    constructor(staticCanvas, activeCanvas, socket) {
        this.staticCtx = staticCanvas.getContext('2d');
        this.activeCtx = activeCanvas.getContext('2d');
        this.socket = socket;

        // Ensure canvases are full window size
        this.resize();
        window.addEventListener('resize', this.resize.bind(this));

        // State variables
        this.isDrawing = false;
        this.currentPath = [];
        this.tool = 'brush';
        this.color = '#000000';
        this.width = 5;
        this.remotePaths = {};
        this.strokeHistory = [];
        this.historyIndex = -1;

        // Setup event listeners
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Mouse events
        this.activeCtx.canvas.addEventListener('mousedown', this.startDrawing.bind(this));
        this.activeCtx.canvas.addEventListener('mousemove', this.draw.bind(this));
        this.activeCtx.canvas.addEventListener('mouseup', this.stopDrawing.bind(this));
        this.activeCtx.canvas.addEventListener('mouseleave', this.stopDrawing.bind(this));
        
        // Touch events (mobile support)
        this.activeCtx.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const rect = this.activeCtx.canvas.getBoundingClientRect();
            const x = touch.clientX - rect.left;
            const y = touch.clientY - rect.top;
            this.startDrawing({ preventDefault: () => {}, target: this.activeCtx.canvas, clientX: touch.clientX, clientY: touch.clientY });
        }, { passive: false });
        
        this.activeCtx.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const rect = this.activeCtx.canvas.getBoundingClientRect();
            const x = touch.clientX - rect.left;
            const y = touch.clientY - rect.top;
            this.draw({ preventDefault: () => {}, target: this.activeCtx.canvas, clientX: touch.clientX, clientY: touch.clientY });
        }, { passive: false });
        
        this.activeCtx.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.stopDrawing({ preventDefault: () => {} });
        }, { passive: false });
        
        this.activeCtx.canvas.addEventListener('touchcancel', (e) => {
            e.preventDefault();
            this.stopDrawing({ preventDefault: () => {} });
        }, { passive: false });
        
        // Prevent context menu
        this.activeCtx.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });
    }

    resize() {
        const container = document.getElementById('canvas-container');
        if (!container) return;
        
        const { width, height } = container.getBoundingClientRect();
        
        // Match CSS size and set canvas resolution (crucial for sharp drawing)
        this.staticCtx.canvas.width = this.activeCtx.canvas.width = width;
        this.staticCtx.canvas.height = this.activeCtx.canvas.height = height;

        // Redraw all completed strokes after resize
        this.redrawHistory(this.strokeHistory);
    }

    // --- CORE DRAWING LOGIC ---
    drawLine(ctx, x1, y1, x2, y2, color, width, type = 'brush') {
        if (type === 'eraser') {
            // Optimized eraser - no save/restore for better performance
            ctx.globalCompositeOperation = 'destination-out';
            ctx.beginPath();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = width;
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
            // Reset composite operation immediately
            ctx.globalCompositeOperation = 'source-over';
        } else {
            // Brush drawing
            ctx.beginPath();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.globalCompositeOperation = 'source-over';
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        }
    }

    // --- LOCAL DRAWING ---
    startDrawing(e) {
        if (e && e.preventDefault) e.preventDefault();
        this.isDrawing = true;
        const rect = e.target.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        this.currentPath = [{ x, y }];
    }

    draw(e) {
        if (e && e.preventDefault) e.preventDefault();
        if (!this.isDrawing) return;

        const rect = e.target.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Send cursor position (if socket is available)
        if (this.socket && this.socket.connected) {
            this.socket.emit('CURSOR_MOVE', { x, y });
        }

        if (this.currentPath.length === 0) {
            this.currentPath.push({ x, y });
            return;
        }

        const lastPoint = this.currentPath[this.currentPath.length - 1];

        // Draw locally on the active canvas (client-side prediction)
        this.drawLine(this.activeCtx, lastPoint.x, lastPoint.y, x, y, this.color, this.width, this.tool);

        // Send segment to server (if socket is available)
        if (this.socket && this.socket.connected) {
            this.socket.emit('DRAWING', { 
                segment: { 
                    x: lastPoint.x, 
                    y: lastPoint.y, 
                    nextX: x, 
                    nextY: y, 
                    color: this.color, 
                    width: this.width, 
                    type: this.tool 
                }
            });
        }

        this.currentPath.push({ x, y });
    }

    stopDrawing(e) {
        if (e && e.preventDefault) e.preventDefault();
        if (!this.isDrawing) return;
        
        this.isDrawing = false;
        
        // Clear active canvas for the local stroke
        this.activeCtx.clearRect(0, 0, this.activeCtx.canvas.width, this.activeCtx.canvas.height);

        // Send the complete path to the server (if socket is available and path exists)
        if (this.socket && this.socket.connected && this.currentPath.length > 0) {
            this.socket.emit('END_STROKE', { 
                path: this.currentPath, 
                color: this.color, 
                width: this.width, 
                type: this.tool 
            });
        }
        
        this.currentPath = [];
    }

    // --- REMOTE DRAWING ---
    handleRemoteStrokeUpdate(data) {
        const { userId, segment } = data;
        
        if (!this.remotePaths[userId]) {
            this.remotePaths[userId] = { x: segment.x, y: segment.y };
        }

        const last = this.remotePaths[userId];

        // Draw on the active canvas for real-time visualization
        this.drawLine(this.activeCtx, last.x, last.y, segment.nextX, segment.nextY, segment.color, segment.width, segment.type);

        // Update the remote path state
        this.remotePaths[userId] = { x: segment.nextX, y: segment.nextY };
    }

    // --- STATE SYNCHRONIZATION AND REDRAW ---
    renderStroke(stroke) {
        const ctx = this.staticCtx;
        
        if (!stroke.path || stroke.path.length < 2) return;
        
        // Loop through all points in the path array
        for (let i = 1; i < stroke.path.length; i++) {
            const p1 = stroke.path[i - 1];
            const p2 = stroke.path[i];
            
            this.drawLine(ctx, p1.x, p1.y, p2.x, p2.y, stroke.color, stroke.width, stroke.type);
        }
    }

    redrawHistory(strokes) {
        this.strokeHistory = strokes || [];
        this.historyIndex = this.strokeHistory.length - 1;
        
        // Clear both canvases
        this.staticCtx.clearRect(0, 0, this.staticCtx.canvas.width, this.staticCtx.canvas.height);
        this.activeCtx.clearRect(0, 0, this.activeCtx.canvas.width, this.activeCtx.canvas.height);
        
        // Redraw every stroke up to the current index
        this.strokeHistory.forEach(stroke => {
            if (stroke && stroke.path) {
                this.renderStroke(stroke);
            }
        });
        
        // Ensure brush settings are reapplied
        this.staticCtx.globalCompositeOperation = 'source-over';
    }

    handleNewStroke(stroke) {
        // Always append and render new strokes
        if (stroke && stroke.path && stroke.path.length > 0) {
            this.strokeHistory.push(stroke);
            this.historyIndex = this.strokeHistory.length - 1;
            this.renderStroke(stroke);
        }
    }

    // Setter methods
    setTool(tool) { 
        this.tool = tool; 
    }
    
    setColor(color) { 
        this.color = color; 
    }
    
    setWidth(width) { 
        this.width = Math.max(1, Math.min(50, parseInt(width) || 5)); 
    }
}
