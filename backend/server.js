require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { initSocket } = require('./config/socket');

const app = express();
const server = http.createServer(app);

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));

// Rate Limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP, please try again after 15 minutes'
});
app.use('/api/', apiLimiter);

// Initialize Socket.io
initSocket(server);

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/runs', require('./routes/runs'));
app.use('/api/zones', require('./routes/zones'));
app.use('/api/leaderboard', require('./routes/leaderboard'));
app.use('/api/geocode', require('./routes/geocode'));

// Health Check
app.get('/', (req, res) => {
  res.json({ 
    message: 'TurfRun India API is running 🏃',
    version: '1.0.0',
    map: 'Leaflet.js + OpenStreetMap',
    geocoding: 'OpenStreetMap Nominatim'
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start Server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\n🏃 TurfRun India API running on port ${PORT}`);
  console.log(`🗺️  Map: Leaflet.js + OpenStreetMap`);
  console.log(`📍 Geocoding: OpenStreetMap Nominatim\n`);
});
