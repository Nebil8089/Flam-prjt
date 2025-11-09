# Collaborative Canvas

A real-time collaborative drawing canvas application built with Node.js, Express, Socket.IO, and HTML5 Canvas.

## Features

- 🎨 **Real-time Collaboration** - Draw together with multiple users simultaneously
- 🖌️ **Brush & Eraser Tools** - Switch between drawing and erasing
- 🎨 **Color Picker** - Choose any color with preset color options
- 📏 **Adjustable Brush Size** - Control brush size from 1 to 50 pixels
- ↩️ **Undo/Redo** - Global history with undo and redo functionality
- ⌨️ **Keyboard Shortcuts** - Quick tool switching and actions
- 👥 **User List** - See all online collaborators
- 📱 **Mobile Support** - Touch-friendly interface for mobile devices
- 🔄 **Connection Status** - Real-time connection indicator

## Keyboard Shortcuts

- `B` - Switch to Brush tool
- `E` - Switch to Eraser tool
- `Ctrl+Z` / `Cmd+Z` - Undo
- `Ctrl+Y` / `Cmd+Y` - Redo

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

## Running the Application

Start the server:
```bash
npm start
```

The application will be available at `http://localhost:3000`

## Project Structure

```
canvas/
├── client/          # Frontend files
│   ├── index.html   # Main HTML file
│   ├── style.css    # Styles
│   ├── canvas.js    # Canvas drawing logic
│   ├── websocket.js # WebSocket communication
│   └── main.js      # Main application logic
├── server/          # Backend files
│   ├── server.js    # Express & Socket.IO server
│   └── drawing-state.js # Drawing state management
└── package.json     # Dependencies
```

## Technologies Used

- **Node.js** - Runtime environment
- **Express** - Web server framework
- **Socket.IO** - Real-time bidirectional communication
- **HTML5 Canvas** - Drawing surface
- **Vanilla JavaScript** - No frameworks, pure JS

## Testing with Multiple Users

### Method 1: Multiple Browser Windows
1. Start the server: `npm start`
2. Open `http://localhost:3000` in your browser
3. Open the same URL in:
   - Another browser window (same browser)
   - Incognito/Private window
   - Different browser (Chrome, Firefox, Safari)
   - Mobile device on same network

### Method 2: Network Testing
1. Find your local IP address:
   - Windows: `ipconfig` (look for IPv4 Address)
   - Mac/Linux: `ifconfig` or `ip addr`
2. Start server: `npm start`
3. Access from other devices: `http://YOUR_IP:3000`
4. All devices will see each other's drawings in real-time

### What to Test
- ✅ Draw simultaneously with multiple users
- ✅ See other users' cursors moving
- ✅ Real-time stroke updates (not just on completion)
- ✅ Undo/redo affects all users globally
- ✅ User list updates when users join/leave
- ✅ Color assignment (each user gets unique color)
- ✅ Brush size and color changes
- ✅ Eraser tool functionality

## Known Limitations & Bugs

### Current Limitations
1. **No Persistence**: Canvas state is lost when server restarts
2. **Single Canvas**: All users share one canvas (no room system)
3. **No Authentication**: Anyone can join and draw
4. **Memory Growth**: History grows unbounded (could be optimized)
5. **No Stroke Limits**: Very long strokes may cause performance issues

### Known Issues
1. **Touch Events**: May have slight lag on some mobile devices
2. **Rapid Drawing**: Very fast drawing may drop some segments (network limitation)
3. **Browser Compatibility**: Requires modern browser with Canvas API support
4. **Large Canvases**: Full redraw on undo/redo may lag with 1000+ strokes

### Future Improvements
- [ ] Add room/workspace system
- [ ] Implement canvas persistence (database)
- [ ] Add stroke limits and optimization
- [ ] Implement user authentication
- [ ] Add more drawing tools (shapes, text)
- [ ] Optimize for large stroke counts
- [ ] Add canvas export functionality

## Time Spent

**Total Development Time**: ~8-10 hours

**Breakdown**:
- Initial setup and architecture: 1 hour
- Canvas drawing implementation: 2 hours
- WebSocket real-time sync: 2 hours
- Undo/redo functionality: 1.5 hours
- UI/UX design and polish: 1.5 hours
- Testing and bug fixes: 1 hour
- Documentation: 1 hour

## Browser Compatibility

Tested and working on:
- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+
- ✅ Mobile browsers (iOS Safari, Chrome Mobile)

## License

MIT

