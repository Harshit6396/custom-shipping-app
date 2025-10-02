const express = require('express');
const router = express.Router();
const { 
  getAllShippingConfigs, 
  updateShippingConfig, 
  getShippingConfig 
} = require('../services/shippingService');

/**
 * GET /admin/shipping/config
 * Get all shipping configurations
 */
router.get('/shipping/config', (req, res) => {
  try {
    const configs = getAllShippingConfigs();
    
    res.json({
      success: true,
      configurations: configs,
      customer_groups: Object.keys(configs),
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error getting shipping configurations:', error);
    res.status(500).json({
      error: 'Failed to get shipping configurations',
      message: error.message
    });
  }
});

/**
 * GET /admin/shipping/config/:customerGroup
 * Get shipping configuration for specific customer group
 */
router.get('/shipping/config/:customerGroup', (req, res) => {
  try {
    const { customerGroup } = req.params;
    const config = getShippingConfig(customerGroup);
    
    if (!config) {
      return res.status(404).json({
        error: 'Customer group not found',
        available_groups: ['guest', 'loggedIn', 'wholesale']
      });
    }
    
    res.json({
      success: true,
      customer_group: customerGroup,
      configuration: config,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error getting shipping configuration:', error);
    res.status(500).json({
      error: 'Failed to get shipping configuration',
      message: error.message
    });
  }
});

/**
 * PUT /admin/shipping/config/:customerGroup
 * Update shipping configuration for specific customer group
 */
router.put('/shipping/config/:customerGroup', (req, res) => {
  try {
    const { customerGroup } = req.params;
    const { newConfig } = req.body;
    
    if (!newConfig) {
      return res.status(400).json({
        error: 'Missing required parameter: newConfig'
      });
    }
    
    updateShippingConfig(customerGroup, newConfig);
    
    res.json({
      success: true,
      message: `Shipping configuration updated for ${customerGroup}`,
      customer_group: customerGroup,
      updated_config: newConfig,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error updating shipping configuration:', error);
    res.status(500).json({
      error: 'Failed to update shipping configuration',
      message: error.message
    });
  }
});

/**
 * GET /admin/dashboard
 * Admin dashboard with shipping statistics
 */
router.get('/dashboard', (req, res) => {
  try {
    const configs = getAllShippingConfigs();
    const stats = {
      total_customer_groups: Object.keys(configs).length,
      customer_groups: Object.keys(configs),
      total_shipping_options: Object.values(configs).reduce((total, config) => 
        total + Object.keys(config).length, 0
      ),
      price_ranges: {}
    };
    
    // Calculate price ranges for each customer group
    Object.entries(configs).forEach(([group, config]) => {
      const prices = Object.values(config).map(option => option.price);
      stats.price_ranges[group] = {
        min: Math.min(...prices),
        max: Math.max(...prices),
        average: prices.reduce((sum, price) => sum + price, 0) / prices.length
      };
    });
    
    res.json({
      success: true,
      dashboard: stats,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error getting dashboard data:', error);
    res.status(500).json({
      error: 'Failed to get dashboard data',
      message: error.message
    });
  }
});

/**
 * POST /admin/shipping/test
 * Test shipping rate calculation
 */
router.post('/shipping/test', (req, res) => {
  try {
    const { customer, customerGroup, destination, items } = req.body;
    
    const { calculateShippingRates } = require('../services/shippingService');
    const rates = calculateShippingRates({
      customer,
      customerGroup,
      destination,
      items
    });
    
    res.json({
      success: true,
      test_results: {
        input: { customer, customerGroup, destination, items },
        output: rates,
        customer_group_detected: customer ? 'authenticated' : 'guest'
      },
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error testing shipping rates:', error);
    res.status(500).json({
      error: 'Failed to test shipping rates',
      message: error.message
    });
  }
});

/**
 * GET /admin/health
 * Health check for admin service
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    service: 'admin',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

module.exports = router;
