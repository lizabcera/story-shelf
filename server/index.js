const express = require('express');
const cors    = require('cors');
const path    = require('path');

// Import routes
const userRoutes    = require('./routes/userRoutes');
const storyRoutes   = require('./routes/storyRoutes');
const libraryRoutes = require('./routes/libraryRoutes');
const adminRoutes   = require('./routes/adminRoutes');

const app  = express();
const PORT = process.env.PORT || 5000;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Serve uploaded images (avatar/cover) ────────────────────────────────────
// This MUST come before the general static middleware
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── Serve static files from the root directory ───────────────────────────────
app.use(express.static(path.join(__dirname, '../')));

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/users',   userRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/library', libraryRoutes);
app.use('/api/admin',   adminRoutes);

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'StoryShelf API is running' });
});

// ─── HTML fallback routes ─────────────────────────────────────────────────────
app.get('/login',    (req, res) => res.sendFile(path.join(__dirname, '../login.html')));
app.get('/register', (req, res) => res.sendFile(path.join(__dirname, '../user_register.html')));
app.get('/admin/*',  (req, res) => res.sendFile(path.join(__dirname, '../admin_pages/home.html')));
app.get('/user/*',   (req, res) => res.sendFile(path.join(__dirname, '../user_pages/home.html')));

// ─── Start server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
    console.log(`StoryShelf server running on http://localhost:${PORT}`);
    console.log(`API available at http://localhost:${PORT}/api`);
    console.log(`Uploads served at http://localhost:${PORT}/uploads`);
});