/**
 * Custom Shipping Service
 * Handles shipping rate calculations based on customer groups
 */

// Shipping configuration for different customer groups
const SHIPPING_CONFIG = {
  // Guest customers (no authentication)
  guest: {
    welcome1: { name: 'Welcome1', price: 50.00, currency: 'USD' },
    ground2: { name: 'Ground2', price: 60.00, currency: 'USD' },
    welcome3: { name: 'Welcome3', price: 70.00, currency: 'USD' }
  },
  
  // Logged-in customers (authenticated but not wholesale)
  loggedIn: {
    welcome1: { name: 'Welcome1', price: 25.00, currency: 'USD' }, // Half price
    ground2: { name: 'Ground2', price: 60.00, currency: 'USD' },
    welcome3: { name: 'Welcome3', price: 70.00, currency: 'USD' }
  },
  
  // Wholesale customers (special group)
  wholesale: {
    welcome1: { name: 'Welcome1', price: 10.00, currency: 'USD' }, // Half price
    ground2: { name: 'Ground2', price: 30.00, currency: 'USD' }, // Half price
    welcome3: { name: 'Welcome3', price: 45.00, currency: 'USD' } // Half price
  }
};

/**
 * Determines customer group based on customer data
 * @param {Object} customer - Customer object from Shopify
 * @param {Object} customerGroup - Customer group information
 * @returns {string} - Customer group type
 */
function determineCustomerGroup(customer, customerGroup) {
  // Check if customer is in wholesale group
  if (customerGroup && customerGroup.name && 
      customerGroup.name.toLowerCase().includes('wholesale')) {
    return 'wholesale';
  }
  
  // Check if customer is logged in
  if (customer && customer.id) {
    return 'loggedIn';
  }
  
  // Default to guest
  return 'guest';
}

/**
 * Calculates shipping rates based on customer group
 * @param {Object} params - Shipping calculation parameters
 * @param {Object} params.customer - Customer information
 * @param {Object} params.customerGroup - Customer group information
 * @param {Object} params.destination - Shipping destination
 * @param {Object} params.items - Cart items
 * @returns {Array} - Array of shipping rate options
 */
function calculateShippingRates({ customer, customerGroup, destination, items }) {
  try {
    const customerGroupType = determineCustomerGroup(customer, customerGroup);
    const shippingOptions = SHIPPING_CONFIG[customerGroupType];
    
    if (!shippingOptions) {
      throw new Error(`Invalid customer group: ${customerGroupType}`);
    }
    
    // Convert shipping options to Shopify format
    const rates = Object.entries(shippingOptions).map(([key, option]) => ({
      service_name: option.name,
      service_code: key,
      total_price: (option.price * 100).toString(), // Convert to cents
      currency: option.currency,
      min_delivery_date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days from now
      max_delivery_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
      description: `${option.name} - $${option.price.toFixed(2)}`,
      customer_group: customerGroupType,
      discount_applied: customerGroupType !== 'guest'
    }));
    
    console.log(`📦 Generated ${rates.length} shipping rates for ${customerGroupType} customer`);
    return rates;
    
  } catch (error) {
    console.error('Error calculating shipping rates:', error);
    throw error;
  }
}

/**
 * Validates shipping destination
 * @param {Object} destination - Shipping destination
 * @returns {boolean} - Whether destination is valid
 */
function validateDestination(destination) {
  return destination && 
         destination.country && 
         destination.province && 
         destination.city;
}

/**
 * Gets shipping configuration for a specific customer group
 * @param {string} customerGroupType - Type of customer group
 * @returns {Object} - Shipping configuration
 */
function getShippingConfig(customerGroupType) {
  return SHIPPING_CONFIG[customerGroupType] || SHIPPING_CONFIG.guest;
}

/**
 * Updates shipping configuration (for admin use)
 * @param {string} customerGroupType - Type of customer group
 * @param {Object} newConfig - New shipping configuration
 */
function updateShippingConfig(customerGroupType, newConfig) {
  if (SHIPPING_CONFIG[customerGroupType]) {
    SHIPPING_CONFIG[customerGroupType] = { ...SHIPPING_CONFIG[customerGroupType], ...newConfig };
    console.log(`Updated shipping config for ${customerGroupType}`);
  } else {
    throw new Error(`Invalid customer group type: ${customerGroupType}`);
  }
}

/**
 * Gets all shipping configurations
 * @returns {Object} - All shipping configurations
 */
function getAllShippingConfigs() {
  return SHIPPING_CONFIG;
}

module.exports = {
  calculateShippingRates,
  determineCustomerGroup,
  validateDestination,
  getShippingConfig,
  updateShippingConfig,
  getAllShippingConfigs
};
