const path = require('path');
const express = require('express');
const cors = require('cors');

const app = express();

// Middleware
app.use(cors({
  origin: true,
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '512kb' }));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    ok: true, 
    database: 'not connected (development mode)', 
    app: 'medical-ai-system',
    message: 'Running in development mode without database'
  });
});

app.get('/health', (req, res) => {
  res.json({ 
    ok: true, 
    database: 'not connected (development mode)', 
    app: 'medical-ai-system',
    message: 'Running in development mode without database'
  });
});

// Mock API endpoints for development
app.use('/api', require('./routes/api-mock'));

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '..', 'public')));

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Medical AI System — http://localhost:${PORT}`);
  console.log(`📁 Serving files from: ${path.join(__dirname, '..', 'public')}`);
  console.log(`🔧 Running in development mode (no database required)`);
  console.log(`\n📱 Available pages:`);
  console.log(`   • http://localhost:${PORT}/index.html`);
  console.log(`   • http://localhost:${PORT}/register.html`);
  console.log(`   • http://localhost:${PORT}/dashboard.html`);
  console.log(`   • http://localhost:${PORT}/body-mapping.html`);
  console.log(`   • http://localhost:${PORT}/ai-booking.html`);
  console.log(`   • http://localhost:${PORT}/treatment-guidance.html`);
  console.log(`   • http://localhost:${PORT}/daily-tracking.html`);
  console.log(`   • http://localhost:${PORT}/ai-monitoring.html`);
  console.log(`   • http://localhost:${PORT}/emergency-alert.html`);
  console.log(`   • http://localhost:${PORT}/senior-care.html`);
  console.log(`   • http://localhost:${PORT}/recovery-tracking.html`);
});
