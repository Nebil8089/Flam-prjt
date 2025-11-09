// client/main.js
document.addEventListener('DOMContentLoaded', () => {
    const staticCanvas = document.getElementById('static-canvas');
    const activeCanvas = document.getElementById('active-canvas');
    const loadingIndicator = document.getElementById('loading-indicator');
    const connectionStatus = document.getElementById('connection-status');

    if (!staticCanvas || !activeCanvas) {
        console.error('Canvas elements not found');
        return;
    }

    // Show loading indicator
    if (loadingIndicator) {
        loadingIndicator.style.display = 'flex';
    }

    // 1. Initialize Canvas Manager
    const canvasManager = new CanvasManager(staticCanvas, activeCanvas, null);

    // 2. Initialize WebSocket Manager
    const wsManager = new WebSocketManager(canvasManager);
    
    // Set the socket on canvas manager after WebSocket is initialized
    canvasManager.socket = wsManager.socket;

    // Update connection status
    wsManager.socket.on('connect', () => {
        if (loadingIndicator) loadingIndicator.style.display = 'none';
        if (connectionStatus) {
            const indicator = connectionStatus.querySelector('.status-indicator');
            const text = connectionStatus.querySelector('span');
            if (indicator) indicator.className = 'status-indicator connected';
            if (text) text.textContent = 'Connected';
        }
    });

    wsManager.socket.on('disconnect', () => {
        if (connectionStatus) {
            const indicator = connectionStatus.querySelector('.status-indicator');
            const text = connectionStatus.querySelector('span');
            if (indicator) indicator.className = 'status-indicator disconnected';
            if (text) text.textContent = 'Disconnected';
        }
    });

    // Bind global buttons
    const undoBtn = document.getElementById('undo-btn');
    const redoBtn = document.getElementById('redo-btn');

    if (undoBtn) {
        undoBtn.addEventListener('click', () => {
            if (wsManager.socket && wsManager.socket.connected) {
                wsManager.socket.emit('UNDO');
            }
        });
    }

    if (redoBtn) {
        redoBtn.addEventListener('click', () => {
            if (wsManager.socket && wsManager.socket.connected) {
                wsManager.socket.emit('REDO');
            }
        });
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey) {
            if (e.key === 'z' && !e.shiftKey) {
                e.preventDefault();
                if (undoBtn) undoBtn.click();
            } else if (e.key === 'y' || (e.key === 'z' && e.shiftKey)) {
                e.preventDefault();
                if (redoBtn) redoBtn.click();
            }
        }
        
        // Tool shortcuts
        if (e.key === 'b' || e.key === 'B') {
            e.preventDefault();
            if (brushBtn) brushBtn.click();
        } else if (e.key === 'e' || e.key === 'E') {
            e.preventDefault();
            if (eraserBtn) eraserBtn.click();
        }
    });

    // 3. Bind Control Panel Inputs
    const colorPicker = document.getElementById('color-picker');
    const widthRange = document.getElementById('stroke-width');
    const widthValue = document.getElementById('width-value');
    const brushBtn = document.getElementById('brush-tool');
    const eraserBtn = document.getElementById('eraser-tool');

    if (colorPicker) {
        colorPicker.addEventListener('input', (e) => {
            const color = e.target.value;
            canvasManager.setColor(color);
        });
    }

    // Color presets
    const colorPresets = document.querySelectorAll('.color-preset');
    colorPresets.forEach(preset => {
        preset.addEventListener('click', () => {
            const color = preset.getAttribute('data-color');
            if (color) {
                canvasManager.setColor(color);
                if (colorPicker) {
                    colorPicker.value = color;
                }
            }
        });
    });

    if (widthRange && widthValue) {
        widthRange.addEventListener('input', (e) => {
            const width = parseInt(e.target.value);
            canvasManager.setWidth(width);
            widthValue.textContent = width;
        });
    }

    // Tool button active states
    const setActiveTool = (tool) => {
        if (brushBtn) {
            brushBtn.classList.toggle('active', tool === 'brush');
        }
        if (eraserBtn) {
            eraserBtn.classList.toggle('active', tool === 'eraser');
        }
    };

    if (brushBtn) {
        brushBtn.addEventListener('click', () => {
            canvasManager.setTool('brush');
            setActiveTool('brush');
        });
    }

    if (eraserBtn) {
        eraserBtn.addEventListener('click', () => {
            canvasManager.setTool('eraser');
            setActiveTool('eraser');
        });
    }

    // Initialize active tool
    setActiveTool('brush');

    // Hide loading indicator after a short delay (in case connection is fast)
    setTimeout(() => {
        if (loadingIndicator && wsManager.socket && wsManager.socket.connected) {
            loadingIndicator.style.display = 'none';
        }
    }, 1000);
});
