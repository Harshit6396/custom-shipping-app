const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const bodyParser = require('body-parser');
require('dotenv').config();

const shippingRoutes = require('./routes/shipping');
const adminRoutes = require('./routes/admin');
const webhookRoutes = require('./routes/webhooks');
const shopifyRoutes = require('./routes/shopify');
const { calculateShippingRates } = require('./services/shippingService');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
app.use(cors());

// Body parsing middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Static files
app.use(express.static('public'));

// Basic authentication middleware (simplified for demo)
app.use((req, res, next) => {
  // Add basic request logging
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/shipping', shippingRoutes);
app.use('/admin', adminRoutes);
app.use('/webhooks', webhookRoutes);
app.use('/shopify', shopifyRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// API info route
app.get('/api', (req, res) => {
  res.json({
    message: 'Custom Shipping App API',
    version: '1.0.0',
    shopify_api_key: process.env.SHOPIFY_API_KEY ? 'Configured' : 'Not configured',
    endpoints: {
      health: '/health',
      shipping: '/api/shipping',
      admin: '/admin',
      webhooks: '/webhooks',
      shopify: '/shopify',
      dashboard: '/index.html',
      install: '/shopify/install'
    }
  });
});

// Main app route (serves dashboard)
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/public/index.html');
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`🚀 Custom Shipping App running on port ${PORT}`);
  console.log(`📦 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
});

module.exports = app;
