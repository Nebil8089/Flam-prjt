// server/drawing-state.js
class DrawingState {
    constructor() {
        // Canonical ordered list of completed strokes
        this.history = [];
        // Pointer to the current "visible" state for undo/redo
        this.historyIndex = -1;
    }

    // 1. Adds a new stroke and manages the history pointer
    addStroke(stroke) {
        // If we drew after an undo, discard all "future" strokes
        if (this.historyIndex < this.history.length - 1) {
            this.history = this.history.slice(0, this.historyIndex + 1);
        }
        this.history.push(stroke);
        this.historyIndex = this.history.length - 1;
        console.log(`New stroke added. History size: ${this.history.length}, Index: ${this.historyIndex}`);
    }

    // 2. Global Undo: Decrements the pointer and returns the state change
    undo() {
        if (this.historyIndex >= 0) {
            const undoneStroke = this.history[this.historyIndex];
            this.historyIndex--;
            return { success: true, strokeId: undoneStroke.id, newIndex: this.historyIndex };
        }
        return { success: false, reason: "Cannot undo further." };
    }

    // 3. Global Redo: Increments the pointer and returns the state change
    redo() {
        if (this.historyIndex < this.history.length - 1) {
            this.historyIndex++;
            const redoneStroke = this.history[this.historyIndex];
            return { success: true, strokeId: redoneStroke.id, newIndex: this.historyIndex };
        }
        return { success: false, reason: "Cannot redo further." };
    }
    
    // 4. Returns the strokes up to the current index for initial sync or redraw
    getCurrentStrokes() {
        return this.history.slice(0, this.historyIndex + 1);
    }

    // 5. Returns the full history (for debugging or full sync)
    getFullHistory() {
        return this.history;
    }
}

module.exports = DrawingState;
