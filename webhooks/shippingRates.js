/**
 * Shopify Shipping Rates Webhook Handler
 * Handles shipping rate requests from Shopify checkout
 */

const { calculateShippingRates, determineCustomerGroup } = require('../services/shippingService');

/**
 * Main webhook handler for shipping rates
 * This is called by Shopify when customer reaches checkout
 */
async function handleShippingRatesWebhook(req, res) {
  try {
    const { 
      rate: { destination, items, origin, currency },
      customer 
    } = req.body;
    
    console.log('📦 Received shipping rates request:', {
      destination: destination?.country,
      items_count: items?.length,
      customer_id: customer?.id
    });
    
    // Determine customer group
    let customerGroup = null;
    if (customer && customer.id) {
      // In a real implementation, you would fetch customer group from Shopify
      // For now, we'll determine based on customer tags or other criteria
      customerGroup = determineCustomerGroupFromCustomer(customer);
    }
    
    // Calculate shipping rates
    const rates = calculateShippingRates({
      customer,
      customerGroup,
      destination,
      items
    });
    
    // Format response for Shopify Carrier Service
    const response = {
      rates: rates.map(rate => ({
        service_name: rate.service_name,
        service_code: rate.service_code,
        total_price: rate.total_price,
        currency: rate.currency,
        min_delivery_date: rate.min_delivery_date,
        max_delivery_date: rate.max_delivery_date,
        description: rate.description,
        phone_required: false,
        delivery_category: 'scheduled'
      }))
    };
    
    console.log(`✅ Generated ${response.rates.length} shipping rates`);
    res.json(response);
    
  } catch (error) {
    console.error('❌ Error handling shipping rates webhook:', error);
    res.status(500).json({
      error: 'Failed to calculate shipping rates',
      message: error.message
    });
  }
}

/**
 * Determines customer group from customer data
 * @param {Object} customer - Customer object from Shopify
 * @returns {Object} - Customer group information
 */
function determineCustomerGroupFromCustomer(customer) {
  // Check customer tags for wholesale indication
  const tags = customer.tags || [];
  const isWholesale = tags.some(tag => 
    tag.toLowerCase().includes('wholesale') || 
    tag.toLowerCase().includes('bulk')
  );
  
  if (isWholesale) {
    return {
      name: 'Wholesale',
      type: 'wholesale',
      discount_percentage: 50
    };
  }
  
  // Check for VIP or premium customers
  const isVIP = tags.some(tag => 
    tag.toLowerCase().includes('vip') || 
    tag.toLowerCase().includes('premium')
  );
  
  if (isVIP) {
    return {
      name: 'VIP',
      type: 'loggedIn',
      discount_percentage: 25
    };
  }
  
  // Default logged-in customer
  return {
    name: 'Standard',
    type: 'loggedIn',
    discount_percentage: 0
  };
}

/**
 * Validates webhook payload
 * @param {Object} payload - Webhook payload
 * @returns {boolean} - Whether payload is valid
 */
function validateWebhookPayload(payload) {
  return payload && 
         payload.destination && 
         payload.items && 
         Array.isArray(payload.items);
}

/**
 * Handles order creation webhook
 * Captures shipping information when order is placed
 */
async function handleOrderCreateWebhook(req, res) {
  try {
    const { shipping_address, line_items, customer, total_price } = req.body;
    
    console.log('🛒 Order created with shipping:', {
      customer_id: customer?.id,
      shipping_address: shipping_address?.country,
      total_price,
      items_count: line_items?.length
    });
    
    // Log shipping information for analytics
    const shippingInfo = {
      order_id: req.body.id,
      customer_id: customer?.id,
      shipping_address,
      total_price,
      timestamp: new Date().toISOString(),
      customer_group: customer ? 'authenticated' : 'guest'
    };
    
    // In a real implementation, you would save this to a database
    console.log('📊 Shipping analytics:', shippingInfo);
    
    res.json({ success: true, message: 'Order shipping info captured' });
    
  } catch (error) {
    console.error('❌ Error handling order create webhook:', error);
    res.status(500).json({
      error: 'Failed to process order',
      message: error.message
    });
  }
}

/**
 * Handles customer group updates
 * Updates shipping rates when customer group changes
 */
async function handleCustomerGroupUpdateWebhook(req, res) {
  try {
    const { customer_group } = req.body;
    
    console.log('👥 Customer group updated:', customer_group);
    
    // In a real implementation, you would update cached shipping rates
    // or trigger a recalculation of rates for affected customers
    
    res.json({ 
      success: true, 
      message: 'Customer group update processed',
      customer_group: customer_group.name
    });
    
  } catch (error) {
    console.error('❌ Error handling customer group update:', error);
    res.status(500).json({
      error: 'Failed to process customer group update',
      message: error.message
    });
  }
}

module.exports = {
  handleShippingRatesWebhook,
  handleOrderCreateWebhook,
  handleCustomerGroupUpdateWebhook,
  validateWebhookPayload,
  determineCustomerGroupFromCustomer
};
