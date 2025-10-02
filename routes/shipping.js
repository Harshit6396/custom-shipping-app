const express = require('express');
const router = express.Router();
const { calculateShippingRates, validateDestination } = require('../services/shippingService');

/**
 * POST /api/shipping/rates
 * Calculate shipping rates based on customer group
 */
router.post('/rates', async (req, res) => {
  try {
    const { customer, customerGroup, destination, items } = req.body;
    
    // Validate required parameters
    if (!destination) {
      return res.status(400).json({
        error: 'Missing required parameter: destination'
      });
    }
    
    if (!validateDestination(destination)) {
      return res.status(400).json({
        error: 'Invalid destination. Required: country, province, city'
      });
    }
    
    // Calculate shipping rates
    const rates = calculateShippingRates({
      customer,
      customerGroup,
      destination,
      items
    });
    
    res.json({
      success: true,
      rates,
      customer_group: customer ? 'authenticated' : 'guest',
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error calculating shipping rates:', error);
    res.status(500).json({
      error: 'Failed to calculate shipping rates',
      message: error.message
    });
  }
});

/**
 * GET /api/shipping/rates/:customerGroup
 * Get shipping rates for a specific customer group
 */
router.get('/rates/:customerGroup', (req, res) => {
  try {
    const { customerGroup } = req.params;
    const { getShippingConfig } = require('../services/shippingService');
    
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
      rates: config,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error getting shipping rates:', error);
    res.status(500).json({
      error: 'Failed to get shipping rates',
      message: error.message
    });
  }
});

/**
 * POST /api/shipping/validate
 * Validate shipping configuration
 */
router.post('/validate', (req, res) => {
  try {
    const { customer, customerGroup, destination } = req.body;
    
    const validation = {
      customer: !!customer,
      customerGroup: !!customerGroup,
      destination: validateDestination(destination),
      timestamp: new Date().toISOString()
    };
    
    const isValid = validation.customer && validation.destination;
    
    res.json({
      success: true,
      valid: isValid,
      validation,
      message: isValid ? 'Configuration is valid' : 'Configuration has issues'
    });
    
  } catch (error) {
    console.error('Error validating shipping:', error);
    res.status(500).json({
      error: 'Failed to validate shipping configuration',
      message: error.message
    });
  }
});

/**
 * GET /api/shipping/health
 * Health check for shipping service
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    service: 'shipping',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

module.exports = router;
