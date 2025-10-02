const express = require('express');
const router = express.Router();
const {
  handleShippingRatesWebhook,
  handleOrderCreateWebhook,
  handleCustomerGroupUpdateWebhook,
  validateWebhookPayload
} = require('../webhooks/shippingRates');

/**
 * POST /webhooks/shipping-rates
 * Shopify webhook for shipping rate calculation
 */
router.post('/shipping-rates', async (req, res) => {
  try {
    // Validate webhook payload
    if (!validateWebhookPayload(req.body)) {
      return res.status(400).json({
        error: 'Invalid webhook payload',
        required_fields: ['destination', 'items']
      });
    }
    
    await handleShippingRatesWebhook(req, res);
    
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({
      error: 'Webhook processing failed',
      message: error.message
    });
  }
});

/**
 * POST /webhooks/orders/create
 * Shopify webhook for order creation
 */
router.post('/orders/create', async (req, res) => {
  try {
    await handleOrderCreateWebhook(req, res);
  } catch (error) {
    console.error('Order webhook error:', error);
    res.status(500).json({
      error: 'Order webhook processing failed',
      message: error.message
    });
  }
});

/**
 * POST /webhooks/customer-groups/update
 * Custom webhook for customer group updates
 */
router.post('/customer-groups/update', async (req, res) => {
  try {
    await handleCustomerGroupUpdateWebhook(req, res);
  } catch (error) {
    console.error('Customer group webhook error:', error);
    res.status(500).json({
      error: 'Customer group webhook processing failed',
      message: error.message
    });
  }
});

/**
 * GET /webhooks/health
 * Health check for webhooks
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    service: 'webhooks',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    available_webhooks: [
      'POST /webhooks/shipping-rates',
      'POST /webhooks/orders/create',
      'POST /webhooks/customer-groups/update'
    ]
  });
});

module.exports = router;
