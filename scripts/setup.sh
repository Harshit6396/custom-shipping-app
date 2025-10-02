#!/bin/bash

# Custom Shipping App Setup Script
# This script helps set up the Shopify app for development

echo "🚚 Setting up Custom Shipping App..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ Node.js and npm are installed"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp env.example .env
    echo "⚠️  Please update .env with your Shopify app credentials"
else
    echo "✅ .env file already exists"
fi

# Create public directory if it doesn't exist
if [ ! -d public ]; then
    echo "📁 Creating public directory..."
    mkdir -p public
fi

# Set up webhook endpoints
echo "🔗 Setting up webhook endpoints..."
echo "The following webhooks need to be configured in your Shopify app:"
echo "  - Shipping rates: POST /webhooks/shipping-rates"
echo "  - Order creation: POST /webhooks/orders/create"
echo "  - Customer group updates: POST /webhooks/customer-groups/update"

# Create logs directory
mkdir -p logs

echo ""
echo "🎉 Setup complete!"
echo ""
echo "Next steps:"
echo "1. Update .env with your Shopify app credentials"
echo "2. Configure webhooks in your Shopify Partner Dashboard"
echo "3. Run 'npm start' to start the application"
echo "4. Access the admin dashboard at http://localhost:3000"
echo ""
echo "For more information, see README.md"
