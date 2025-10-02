const express = require('express');
const router = express.Router();
const {
  generateAuthUrl,
  handleCallback,
  completeInstallation,
  getCustomerInfo,
  createRestClient,
  getSession,
  removeSession,
  getAllSessions
} = require('../shopify/simple-auth');

// Sessions are now handled in simple-auth.js

/**
 * GET /shopify/auth
 * Initiate Shopify OAuth flow
 */
router.get('/auth', (req, res) => {
  try {
    const { shop } = req.query;
    
    if (!shop) {
      return res.status(400).json({
        error: 'Missing shop parameter',
        message: 'Please provide shop domain'
      });
    }
    
    // Validate shop domain
    const shopDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
    
    // Generate OAuth URL
    const authUrl = generateAuthUrl(shopDomain);
    
    console.log(`🔐 Redirecting to Shopify OAuth: ${shopDomain}`);
    res.redirect(authUrl);
    
  } catch (error) {
    console.error('Auth initiation error:', error);
    res.status(500).json({
      error: 'Failed to initiate authentication',
      message: error.message
    });
  }
});

/**
 * GET /shopify/callback
 * Handle OAuth callback from Shopify
 */
router.get('/callback', async (req, res) => {
  try {
    const { shop, code, state } = req.query;
    
    if (!shop || !code) {
      return res.status(400).json({
        error: 'Missing required parameters',
        message: 'Shop and code are required'
      });
    }
    
    console.log(`🔄 Processing OAuth callback for: ${shop}`);
    
    // Handle the callback and get session
    const session = await handleCallback(shop, code, state);
    
    // Complete installation setup
    const installResult = await completeInstallation(session);
    
    // Redirect to success page
    res.redirect(`/shopify/success?shop=${shop}`);
    
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).json({
      error: 'Authentication failed',
      message: error.message
    });
  }
});

/**
 * GET /shopify/success
 * Installation success page
 */
router.get('/success', (req, res) => {
  const { shop } = req.query;
  
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Installation Successful</title>
      <style>
        body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
        .success { color: #27ae60; font-size: 24px; margin-bottom: 20px; }
        .info { color: #7f8c8d; margin-bottom: 30px; }
        .btn { background: #3498db; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; }
      </style>
    </head>
    <body>
      <div class="success">✅ Installation Successful!</div>
      <div class="info">
        Custom Shipping App has been installed on <strong>${shop}</strong><br>
        Your shipping rates are now configured and ready to use.
      </div>
      <a href="/admin/dashboard" class="btn">Go to Dashboard</a>
    </body>
    </html>
  `);
});

/**
 * GET /shopify/install
 * Installation page
 */
router.get('/install', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Install Custom Shipping App</title>
      <style>
        body { font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px; }
        .header { text-align: center; margin-bottom: 30px; }
        .form-group { margin-bottom: 20px; }
        label { display: block; margin-bottom: 5px; font-weight: bold; }
        input { width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px; }
        .btn { background: #3498db; color: white; padding: 12px 24px; border: none; border-radius: 4px; cursor: pointer; width: 100%; }
        .btn:hover { background: #2980b9; }
        .info { background: #f8f9fa; padding: 15px; border-radius: 4px; margin-bottom: 20px; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>🚚 Custom Shipping App</h1>
        <p>Install custom shipping rates based on customer groups</p>
      </div>
      
      <div class="info">
        <strong>Features:</strong>
        <ul>
          <li>Guest customers: Standard rates</li>
          <li>Logged-in customers: 50% discount on Welcome1</li>
          <li>Wholesale customers: Up to 80% discount</li>
        </ul>
      </div>
      
      <form action="/shopify/auth" method="GET">
        <div class="form-group">
          <label for="shop">Shop Domain:</label>
          <input type="text" id="shop" name="shop" placeholder="your-shop-name.myshopify.com" required>
        </div>
        <button type="submit" class="btn">Install App</button>
      </form>
    </body>
    </html>
  `);
});

/**
 * GET /shopify/status/:shop
 * Check installation status
 */
router.get('/status/:shop', (req, res) => {
  try {
    const { shop } = req.params;
    const session = getSession(shop);
    
    if (session) {
      res.json({
        success: true,
        installed: true,
        shop: shop,
        access_token: session.accessToken ? 'Present' : 'Missing',
        timestamp: new Date().toISOString()
      });
    } else {
      res.json({
        success: true,
        installed: false,
        shop: shop,
        message: 'App not installed for this shop'
      });
    }
    
  } catch (error) {
    console.error('Status check error:', error);
    res.status(500).json({
      error: 'Failed to check status',
      message: error.message
    });
  }
});

/**
 * POST /shopify/uninstall
 * Handle app uninstallation
 */
router.post('/uninstall', (req, res) => {
  try {
    const { shop } = req.body;
    
    if (removeSession(shop)) {
      console.log(`🗑️  Uninstalled app for: ${shop}`);
    }
    
    res.json({
      success: true,
      message: 'App uninstalled successfully'
    });
    
  } catch (error) {
    console.error('Uninstall error:', error);
    res.status(500).json({
      error: 'Failed to uninstall',
      message: error.message
    });
  }
});

/**
 * GET /shopify/customer/:shop/:customerId
 * Get customer information for shipping calculation
 */
router.get('/customer/:shop/:customerId', async (req, res) => {
  try {
    const { shop, customerId } = req.params;
    const session = getSession(shop);
    
    if (!session) {
      return res.status(401).json({
        error: 'Shop not authenticated',
        message: 'Please install the app first'
      });
    }
    
    const customer = await getCustomerInfo(session, customerId);
    
    if (customer) {
      res.json({
        success: true,
        customer: {
          id: customer.id,
          email: customer.email,
          tags: customer.tags ? customer.tags.split(',').map(tag => tag.trim()) : [],
          orders_count: customer.orders_count,
          total_spent: customer.total_spent
        }
      });
    } else {
      res.status(404).json({
        error: 'Customer not found'
      });
    }
    
  } catch (error) {
    console.error('Customer fetch error:', error);
    res.status(500).json({
      error: 'Failed to fetch customer',
      message: error.message
    });
  }
});

module.exports = router;
