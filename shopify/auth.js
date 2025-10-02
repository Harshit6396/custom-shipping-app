/**
 * Shopify Authentication and API Integration
 */

const { shopifyApi, LATEST_API_VERSION } = require('@shopify/shopify-api');

// Initialize Shopify API
const shopify = shopifyApi({
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecretKey: process.env.SHOPIFY_API_SECRET,
  scopes: process.env.SHOPIFY_SCOPES?.split(',') || [
    'read_products',
    'write_products', 
    'read_orders',
    'write_orders',
    'read_shipping',
    'write_shipping',
    'read_customers',
    'write_customers'
  ],
  hostName: process.env.SHOPIFY_APP_URL?.replace(/https?:\/\//, ''),
  apiVersion: LATEST_API_VERSION,
  isEmbeddedApp: true,
});

/**
 * Generate OAuth URL for app installation
 */
function generateAuthUrl(shop) {
  const authRoute = `/auth?shop=${shop}`;
  return `${process.env.SHOPIFY_APP_URL}${authRoute}`;
}

/**
 * Handle OAuth callback and get access token
 */
async function handleCallback(shop, code, state) {
  try {
    const axios = require('axios');
    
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
        scope: tokenData.scope
      };
      
      return session;
    }
    
    throw new Error('Failed to get access token');
    
  } catch (error) {
    console.error('OAuth callback error:', error);
    throw error;
  }
}

/**
 * Create a Shopify REST client
 */
function createRestClient(session) {
  const axios = require('axios');
  
  return {
    get: async ({ path }) => {
      const response = await axios.get(`https://${session.shop}/admin/api/2023-10/${path}.json`, {
        headers: {
          'X-Shopify-Access-Token': session.accessToken,
          'Content-Type': 'application/json'
        }
      });
      return { body: response.data };
    },
    
    post: async ({ path, data }) => {
      const response = await axios.post(`https://${session.shop}/admin/api/2023-10/${path}.json`, data, {
        headers: {
          'X-Shopify-Access-Token': session.accessToken,
          'Content-Type': 'application/json'
        }
      });
      return { body: response.data };
    },
    
    put: async ({ path, data }) => {
      const response = await axios.put(`https://${session.shop}/admin/api/2023-10/${path}.json`, data, {
        headers: {
          'X-Shopify-Access-Token': session.accessToken,
          'Content-Type': 'application/json'
        }
      });
      return { body: response.data };
    }
  };
}

/**
 * Create a Shopify GraphQL client (simplified)
 */
function createGraphQLClient(session) {
  const axios = require('axios');
  
  return {
    query: async (query, variables = {}) => {
      const response = await axios.post(`https://${session.shop}/admin/api/2023-10/graphql.json`, {
        query,
        variables
      }, {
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
  const crypto = require('crypto');
  const body = JSON.stringify(data);
  const hash = crypto
    .createHmac('sha256', process.env.SHOPIFY_API_SECRET)
    .update(body, 'utf8')
    .digest('base64');
  
  return hash === hmacHeader;
}

/**
 * Get customer information including tags and groups
 */
async function getCustomerInfo(session, customerId) {
  try {
    const client = createRestClient(session);
    
    const customer = await client.get({
      path: `customers/${customerId}`,
    });
    
    return customer.body.customer;
    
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
    const existingServices = await client.get({
      path: 'carrier_services',
    });
    
    const existingService = existingServices.body.carrier_services.find(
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
      const response = await client.put({
        path: `carrier_services/${existingService.id}`,
        data: carrierServiceData,
      });
      
      console.log('✅ Updated carrier service:', response.body.carrier_service.id);
      return response.body.carrier_service;
    } else {
      // Create new service
      const response = await client.post({
        path: 'carrier_services',
        data: carrierServiceData,
      });
      
      console.log('✅ Created carrier service:', response.body.carrier_service.id);
      return response.body.carrier_service;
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
        const response = await client.post({
          path: 'webhooks',
          data: { webhook: webhookData },
        });
        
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

module.exports = {
  shopify,
  generateAuthUrl,
  handleCallback,
  createRestClient,
  createGraphQLClient,
  verifyWebhook,
  getCustomerInfo,
  setupCarrierService,
  registerWebhooks,
  completeInstallation
};
