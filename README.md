# Custom Shipping App for Shopify

A Shopify app that provides custom shipping rates based on customer groups, with dynamic pricing for guest customers, logged-in customers, and wholesale customers.

## 🚀 Features

- **Customer Group-Based Shipping**: Different shipping rates for guest, logged-in, and wholesale customers
- **Dynamic Pricing**: Automatic discount application based on customer group
- **Admin Dashboard**: Web interface for managing shipping configurations
- **Webhook Integration**: Real-time shipping rate calculation via Shopify webhooks
- **RESTful API**: Complete API for shipping rate management

## 📦 Shipping Rates

### Case 1: Guest Customers
- **Welcome1**: $50.00
- **Ground2**: $60.00  
- **Welcome3**: $70.00

### Case 2: Logged-In Customers
- **Welcome1**: $25.00 (50% discount)
- **Ground2**: $60.00
- **Welcome3**: $70.00

### Case 3: Wholesale Customers
- **Welcome1**: $10.00 (80% discount)
- **Ground2**: $30.00 (50% discount)
- **Welcome3**: $45.00 (36% discount)

## 🛠 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd custom-shipping-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp env.example .env
   ```
   
   Update `.env` with your Shopify app credentials:
   ```env
   SHOPIFY_API_KEY=your_api_key_here
   SHOPIFY_API_SECRET=your_api_secret_here
   SHOPIFY_SCOPES=read_products,write_products,read_orders,write_orders,read_shipping,write_shipping
   SHOPIFY_APP_URL=https://your-app-domain.com
   SHOPIFY_REDIRECT_URI=https://your-app-domain.com/auth/callback
   PORT=3000
   NODE_ENV=development
   ```

4. **Start the application**
   ```bash
   npm start
   ```

   For development:
   ```bash
   npm run dev
   ```

## 🔧 Configuration

### Shopify App Setup

1. Create a new app in your Shopify Partner Dashboard
2. Set the app URL to your deployed application
3. Configure the following webhooks:
   - **Shipping rates**: `POST /webhooks/shipping-rates`
   - **Order creation**: `POST /webhooks/orders/create`
   - **Customer group updates**: `POST /webhooks/customer-groups/update`

### Customer Group Detection

The app automatically detects customer groups based on:

- **Guest**: No customer authentication
- **Logged-in**: Authenticated customer (standard pricing)
- **Wholesale**: Customer with "wholesale" or "bulk" tags

## 📡 API Endpoints

### Shipping Rates
- `POST /api/shipping/rates` - Calculate shipping rates
- `GET /api/shipping/rates/:customerGroup` - Get rates for specific group
- `POST /api/shipping/validate` - Validate shipping configuration

### Admin
- `GET /admin/shipping/config` - Get all shipping configurations
- `GET /admin/shipping/config/:customerGroup` - Get specific configuration
- `PUT /admin/shipping/config/:customerGroup` - Update configuration
- `GET /admin/dashboard` - Admin dashboard data
- `POST /admin/shipping/test` - Test shipping rate calculation

### Webhooks
- `POST /webhooks/shipping-rates` - Shopify shipping rate webhook
- `POST /webhooks/orders/create` - Order creation webhook
- `POST /webhooks/customer-groups/update` - Customer group update webhook

### Health Checks
- `GET /health` - Application health check
- `GET /api/shipping/health` - Shipping service health
- `GET /admin/health` - Admin service health
- `GET /webhooks/health` - Webhook service health

## 🎯 Usage Examples

### Calculate Shipping Rates

```javascript
// POST /api/shipping/rates
{
  "customer": {
    "id": "customer-123",
    "tags": ["wholesale"]
  },
  "customerGroup": {
    "name": "Wholesale",
    "type": "wholesale"
  },
  "destination": {
    "country": "US",
    "province": "CA",
    "city": "San Francisco"
  },
  "items": [
    {
      "id": "product-1",
      "quantity": 2
    }
  ]
}
```

### Response
```javascript
{
  "success": true,
  "rates": [
    {
      "service_name": "Welcome1",
      "service_code": "welcome1",
      "total_price": "1000",
      "currency": "USD",
      "min_delivery_date": "2024-01-15T00:00:00.000Z",
      "max_delivery_date": "2024-01-19T00:00:00.000Z",
      "description": "Welcome1 - $10.00",
      "customer_group": "wholesale",
      "discount_applied": true
    }
  ],
  "customer_group": "authenticated",
  "timestamp": "2024-01-12T10:30:00.000Z"
}
```

## 🎨 Admin Dashboard

Access the admin dashboard at `http://localhost:3000` to:

- View current shipping configurations
- Test shipping rate calculations
- Monitor application statistics
- Update shipping rates for different customer groups

## 🔒 Security

- **Helmet.js**: Security headers
- **CORS**: Cross-origin resource sharing configuration
- **Input validation**: Request payload validation
- **Error handling**: Comprehensive error management

## 📊 Monitoring

The application includes health check endpoints for monitoring:

- Application status
- Service availability
- Database connectivity (if applicable)
- External API status

## 🚀 Deployment

### Environment Variables
Ensure all required environment variables are set:

```env
SHOPIFY_API_KEY=your_api_key
SHOPIFY_API_SECRET=your_api_secret
SHOPIFY_SCOPES=read_products,write_products,read_orders,write_orders,read_shipping,write_shipping
SHOPIFY_APP_URL=https://your-domain.com
SHOPIFY_REDIRECT_URI=https://your-domain.com/auth/callback
PORT=3000
NODE_ENV=production
```

### Production Considerations
- Use a reverse proxy (nginx)
- Set up SSL certificates
- Configure proper logging
- Set up monitoring and alerting
- Use a production database if needed

## 🧪 Testing

Test the shipping rate calculation:

```bash
# Test with guest customer
curl -X POST http://localhost:3000/api/shipping/rates \
  -H "Content-Type: application/json" \
  -d '{
    "destination": {
      "country": "US",
      "province": "CA", 
      "city": "San Francisco"
    },
    "items": [{"id": "test", "quantity": 1}]
  }'
```

## 📝 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the API endpoints

---

**Note**: This app is designed for Shopify Plus stores and requires proper Shopify app authentication and webhook configuration.
