const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// Track connected users
const users = new Map();

io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    // Handle user joining with a username
    socket.on('join', (username) => {
        users.set(socket.id, username);

        // Notify others that user joined
        socket.broadcast.emit('user-joined', {
            username,
            message: `${username} joined the chat`
        });

        // Send current user list to everyone
        io.emit('user-list', Array.from(users.values()));
    });

    // Handle incoming chat messages
    socket.on('chat-message', (message) => {
        const username = users.get(socket.id) || 'Anonymous';

        // Broadcast to all clients (including sender)
        io.emit('chat-message', {
            username,
            message,
            timestamp: new Date().toISOString()
        });
    });

    // Handle typing indicator
    socket.on('typing', (isTyping) => {
        const username = users.get(socket.id);
        if (username) {
            socket.broadcast.emit('user-typing', {
                username,
                isTyping
            });
        }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
        const username = users.get(socket.id);
        if (username) {
            users.delete(socket.id);

            // Notify others
            socket.broadcast.emit('user-left', {
                username,
                message: `${username} left the chat`
            });

            io.emit('user-list', Array.from(users.values()));
        }
        console.log(`User disconnected: ${socket.id}`);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});