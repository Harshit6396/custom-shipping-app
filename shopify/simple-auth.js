/**
 * Simplified Shopify Authentication
 * Works without complex Shopify API dependencies
 */

const axios = require('axios');
const crypto = require('crypto');

// Store sessions in memory (use database in production)
const sessions = new Map();

/**
 * Generate OAuth URL for app installation
 */
function generateAuthUrl(shop) {
  const shopDomain = shop.includes('.myshopify.com') ? shop : `${shop}.myshopify.com`;
  
  const authUrl = `https://${shopDomain}/admin/oauth/authorize?` +
    `client_id=${process.env.SHOPIFY_API_KEY}&` +
    `scope=${process.env.SHOPIFY_SCOPES}&` +
    `redirect_uri=${process.env.SHOPIFY_REDIRECT_URI}&` +
    `state=${Date.now()}`;
    
  return authUrl;
}

/**
 * Handle OAuth callback and get access token
 */
async function handleCallback(shop, code, state) {
  try {
    // Exchange code for access token
    const response = await axios.post(`https://${shop}/admin/oauth/access_token`, {
      client_id: process.env.SHOPIFY_API_KEY,
      client_secret: process.env.SHOPIFY_API_SECRET,
      code: code,
    });
    
    const tokenData = response.data;
    
    if (tokenData.access_token) {
      // Create session object
      const session = {
        shop: shop,
        accessToken: tokenData.access_token,
        scope: tokenData.scope,
        createdAt: new Date().toISOString()
      };
      
      // Store session
      sessions.set(shop, session);
      
      return session;
    }
    
    throw new Error('Failed to get access token');
    
  } catch (error) {
    console.error('OAuth callback error:', error);
    throw error;
  }
}

/**
 * Get session for a shop
 */
function getSession(shop) {
  return sessions.get(shop);
}

/**
 * Create a simple REST client
 */
function createRestClient(session) {
  return {
    get: async (path) => {
      const response = await axios.get(`https://${session.shop}/admin/api/2023-10/${path}.json`, {
        headers: {
          'X-Shopify-Access-Token': session.accessToken,
          'Content-Type': 'application/json'
        }
      });
      return response.data;
    },
    
    post: async (path, data) => {
      const response = await axios.post(`https://${session.shop}/admin/api/2023-10/${path}.json`, data, {
        headers: {
          'X-Shopify-Access-Token': session.accessToken,
          'Content-Type': 'application/json'
        }
      });
      return response.data;
    },
    
    put: async (path, data) => {
      const response = await axios.put(`https://${session.shop}/admin/api/2023-10/${path}.json`, data, {
        headers: {
          'X-Shopify-Access-Token': session.accessToken,
          'Content-Type': 'application/json'
        }
      });
      return response.data;
    },
    
    delete: async (path) => {
      const response = await axios.delete(`https://${session.shop}/admin/api/2023-10/${path}.json`, {
        headers: {
          'X-Shopify-Access-Token': session.accessToken,
          'Content-Type': 'application/json'
        }
      });
      return response.data;
    }
  };
}

/**
 * Verify webhook authenticity
 */
function verifyWebhook(data, hmacHeader) {
  const body = JSON.stringify(data);
  const hash = crypto
    .createHmac('sha256', process.env.SHOPIFY_API_SECRET)
    .update(body, 'utf8')
    .digest('base64');
  
  return hash === hmacHeader;
}

/**
 * Get customer information
 */
async function getCustomerInfo(session, customerId) {
  try {
    const client = createRestClient(session);
    const customer = await client.get(`customers/${customerId}`);
    return customer.customer;
  } catch (error) {
    console.error('Error fetching customer:', error);
    return null;
  }
}

/**
 * Create or update carrier service
 */
async function setupCarrierService(session) {
  try {
    const client = createRestClient(session);
    
    // Check if carrier service already exists
    const existingServices = await client.get('carrier_services');
    
    const existingService = existingServices.carrier_services.find(
      service => service.name === 'Custom Shipping'
    );
    
    const carrierServiceData = {
      carrier_service: {
        name: 'Custom Shipping',
        callback_url: `${process.env.SHOPIFY_APP_URL}/webhooks/shipping-rates`,
        service_discovery: true,
        carrier_service_type: 'api',
        format: 'json',
      }
    };
    
    if (existingService) {
      // Update existing service
      const response = await client.put(`carrier_services/${existingService.id}`, carrierServiceData);
      console.log('✅ Updated carrier service:', response.carrier_service.id);
      return response.carrier_service;
    } else {
      // Create new service
      const response = await client.post('carrier_services', carrierServiceData);
      console.log('✅ Created carrier service:', response.carrier_service.id);
      return response.carrier_service;
    }
    
  } catch (error) {
    console.error('❌ Error setting up carrier service:', error);
    throw error;
  }
}

/**
 * Register webhooks
 */
async function registerWebhooks(session) {
  try {
    const client = createRestClient(session);
    
    const webhooks = [
      {
        topic: 'orders/create',
        address: `${process.env.SHOPIFY_APP_URL}/webhooks/orders/create`,
        format: 'json'
      },
      {
        topic: 'customers/update',
        address: `${process.env.SHOPIFY_APP_URL}/webhooks/customers/update`,
        format: 'json'
      }
    ];
    
    for (const webhookData of webhooks) {
      try {
        const response = await client.post('webhooks', { webhook: webhookData });
        console.log(`✅ Registered webhook: ${webhookData.topic}`);
      } catch (error) {
        console.log(`⚠️  Webhook ${webhookData.topic} might already exist`);
      }
    }
    
  } catch (error) {
    console.error('❌ Error registering webhooks:', error);
    throw error;
  }
}

/**
 * Complete app installation setup
 */
async function completeInstallation(session) {
  try {
    console.log('🚀 Setting up Shopify integration...');
    
    // Set up carrier service
    await setupCarrierService(session);
    
    // Register webhooks
    await registerWebhooks(session);
    
    console.log('✅ Shopify integration setup complete!');
    
    return {
      success: true,
      message: 'App installed successfully',
      shop: session.shop
    };
    
  } catch (error) {
    console.error('❌ Installation failed:', error);
    throw error;
  }
}

/**
 * Remove session (uninstall)
 */
function removeSession(shop) {
  return sessions.delete(shop);
}

/**
 * Get all sessions
 */
function getAllSessions() {
  return Array.from(sessions.entries()).map(([shop, session]) => ({
    shop,
    createdAt: session.createdAt,
    hasToken: !!session.accessToken
  }));
}

module.exports = {
  generateAuthUrl,
  handleCallback,
  getSession,
  createRestClient,
  verifyWebhook,
  getCustomerInfo,
  setupCarrierService,
  registerWebhooks,
  completeInstallation,
  removeSession,
  getAllSessions
};
