# Shopify Integration Guide

This guide will help you integrate your Custom Shipping App with Shopify.

## 🚀 Quick Start

### 1. Prerequisites
- Shopify Partner Account
- Public URL for your app (ngrok, Heroku, etc.)
- Node.js application running

### 2. Create Shopify App

1. **Go to Shopify Partner Dashboard**
   - Visit: https://partners.shopify.com/
   - Navigate to "Apps" → "Create app"

2. **App Configuration**
   ```
   App name: Custom Shipping App
   App URL: https://your-domain.com/shopify/install
   Allowed redirection URL(s): https://your-domain.com/shopify/callback
   ```

3. **Required Permissions (Scopes)**
   ```
   read_products, write_products
   read_orders, write_orders  
   read_shipping, write_shipping
   read_customers, write_customers
   ```

### 3. Environment Configuration

Update your `.env` file with Shopify credentials:

```env
# Shopify App Configuration
SHOPIFY_API_KEY=your_api_key_from_partner_dashboard
SHOPIFY_API_SECRET=your_api_secret_from_partner_dashboard
SHOPIFY_SCOPES=read_products,write_products,read_orders,write_orders,read_shipping,write_shipping,read_customers,write_customers
SHOPIFY_APP_URL=https://your-domain.com
SHOPIFY_REDIRECT_URI=https://your-domain.com/shopify/callback

# App Configuration  
PORT=3000
NODE_ENV=production
```

### 4. Deploy Your App

#### Option A: Using ngrok (Development)
```bash
# Install ngrok
npm install -g ngrok

# Start your app
npm start

# In another terminal, expose your app
ngrok http 3000

# Use the https URL in your Shopify app settings
```

#### Option B: Deploy to Heroku
```bash
# Install Heroku CLI
# Create Heroku app
heroku create your-shipping-app

# Set environment variables
heroku config:set SHOPIFY_API_KEY=your_api_key
heroku config:set SHOPIFY_API_SECRET=your_api_secret
heroku config:set SHOPIFY_APP_URL=https://your-shipping-app.herokuapp.com

# Deploy
git push heroku main
```

### 5. Install App on Shopify Store

1. **Visit Installation URL**
   ```
   https://your-domain.com/shopify/install
   ```

2. **Enter Shop Domain**
   - Enter your shop domain (e.g., `your-shop.myshopify.com`)
   - Click "Install App"

3. **Authorize App**
   - Review permissions
   - Click "Install app"

4. **Automatic Setup**
   The app will automatically:
   - Create carrier service for shipping rates
   - Register webhooks for orders and customers
   - Configure shipping rate callbacks

## 🔧 How It Works

### Shipping Rate Flow

1. **Customer reaches checkout**
2. **Shopify calls your carrier service**
   ```
   POST /webhooks/shipping-rates
   ```

3. **App determines customer group**
   - Guest: No authentication
   - Logged-in: Has customer ID
   - Wholesale: Has "wholesale" tag

4. **Returns appropriate rates**
   ```json
   {
     "rates": [
       {
         "service_name": "Welcome1",
         "service_code": "welcome1", 
         "total_price": "2500",
         "currency": "USD",
         "description": "Welcome1 - $25.00"
       }
     ]
   }
   ```

### Customer Group Detection

The app automatically detects customer groups:

```javascript
// Guest customers
if (!customer || !customer.id) {
  return 'guest';
}

// Wholesale customers  
if (customer.tags.includes('wholesale')) {
  return 'wholesale';
}

// Default: logged-in customers
return 'loggedIn';
```

## 📊 Shipping Rates

| Customer Group | Welcome1 | Ground2 | Welcome3 |
|----------------|----------|---------|----------|
| **Guest**      | $50.00   | $60.00  | $70.00   |
| **Logged-in**  | $25.00   | $60.00  | $70.00   |
| **Wholesale**  | $10.00   | $30.00  | $45.00   |

## 🔍 Testing

### 1. Test Installation
```bash
curl "https://your-domain.com/shopify/status/your-shop.myshopify.com"
```

### 2. Test Shipping Rates
```bash
curl -X POST "https://your-domain.com/webhooks/shipping-rates" \
  -H "Content-Type: application/json" \
  -d '{
    "rate": {
      "destination": {
        "country": "US",
        "province": "CA",
        "city": "San Francisco"
      },
      "items": [{"id": "test", "quantity": 1}],
      "currency": "USD"
    }
  }'
```

### 3. Test Customer Detection
```bash
curl "https://your-domain.com/shopify/customer/your-shop.myshopify.com/customer-id"
```

## 🎯 Webhooks

The app registers these webhooks automatically:

### Order Creation
```
POST /webhooks/orders/create
```
Captures shipping information when orders are placed.

### Customer Updates  
```
POST /webhooks/customers/update
```
Updates customer group when tags change.

## 🛠 Customization

### Adding New Customer Groups

1. **Update shipping configuration**
   ```javascript
   // In services/shippingService.js
   const SHIPPING_CONFIG = {
     guest: { /* rates */ },
     loggedIn: { /* rates */ },
     wholesale: { /* rates */ },
     vip: { /* new group */ }
   };
   ```

2. **Update customer group detection**
   ```javascript
   // In webhooks/shippingRates.js
   function determineCustomerGroupFromCustomer(customer) {
     if (customer.tags.includes('vip')) {
       return { name: 'VIP', type: 'vip' };
     }
     // ... existing logic
   }
   ```

### Modifying Shipping Rates

Use the admin API:
```bash
curl -X PUT "https://your-domain.com/admin/shipping/config/wholesale" \
  -H "Content-Type: application/json" \
  -d '{
    "newConfig": {
      "welcome1": { "name": "Welcome1", "price": 5.00, "currency": "USD" }
    }
  }'
```

## 📱 Admin Dashboard

Access the admin dashboard at:
```
https://your-domain.com/
```

Features:
- View current shipping rates
- Test rate calculations  
- Monitor app statistics
- Update configurations

## 🔒 Security

### Webhook Verification
```javascript
const crypto = require('crypto');

function verifyWebhook(data, hmacHeader) {
  const hash = crypto
    .createHmac('sha256', process.env.SHOPIFY_API_SECRET)
    .update(JSON.stringify(data), 'utf8')
    .digest('base64');
  
  return hash === hmacHeader;
}
```

### HTTPS Required
- Shopify requires HTTPS for all app URLs
- Use SSL certificates in production
- Test with ngrok for development

## 🚨 Troubleshooting

### Common Issues

1. **"App not found" error**
   - Check SHOPIFY_API_KEY in environment
   - Verify app URL in Partner Dashboard

2. **Shipping rates not appearing**
   - Check carrier service is created
   - Verify webhook URL is accessible
   - Test webhook endpoint manually

3. **Authentication errors**
   - Check SHOPIFY_API_SECRET
   - Verify redirect URI matches exactly

### Debug Mode

Enable debug logging:
```env
NODE_ENV=development
DEBUG=shopify:*
```

### Logs

Check application logs:
```bash
# View recent logs
tail -f logs/app.log

# Check webhook calls
grep "shipping-rates" logs/app.log
```

## 📞 Support

- Check the admin dashboard for app status
- Review webhook logs for errors
- Test API endpoints individually
- Verify environment configuration

---

**Next Steps:**
1. Deploy your app to a public URL
2. Create Shopify app in Partner Dashboard  
3. Configure environment variables
4. Install on test store
5. Test shipping rate calculation
6. Deploy to production store
