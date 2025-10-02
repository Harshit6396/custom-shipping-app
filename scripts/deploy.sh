#!/bin/bash

# Deployment script for Custom Shipping App
echo "🚀 Deploying Custom Shipping App..."

# Check if environment variables are set
if [ -z "$SHOPIFY_API_KEY" ]; then
    echo "❌ SHOPIFY_API_KEY is not set"
    echo "Please set your environment variables first:"
    echo "export SHOPIFY_API_KEY=your_api_key"
    echo "export SHOPIFY_API_SECRET=your_api_secret"
    exit 1
fi

if [ -z "$SHOPIFY_API_SECRET" ]; then
    echo "❌ SHOPIFY_API_SECRET is not set"
    exit 1
fi

echo "✅ Environment variables are set"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Build the application (if needed)
if [ "$NODE_ENV" = "production" ]; then
    echo "🔨 Building for production..."
    npm run build 2>/dev/null || echo "No build script found, skipping..."
fi

# Start the application
echo "🚀 Starting the application..."

if [ "$1" = "heroku" ]; then
    echo "📡 Deploying to Heroku..."
    
    # Check if Heroku CLI is installed
    if ! command -v heroku &> /dev/null; then
        echo "❌ Heroku CLI is not installed"
        echo "Please install it from: https://devcenter.heroku.com/articles/heroku-cli"
        exit 1
    fi
    
    # Create Heroku app if it doesn't exist
    APP_NAME=${2:-custom-shipping-app-$(date +%s)}
    heroku create $APP_NAME 2>/dev/null || echo "App might already exist"
    
    # Set environment variables
    heroku config:set SHOPIFY_API_KEY=$SHOPIFY_API_KEY
    heroku config:set SHOPIFY_API_SECRET=$SHOPIFY_API_SECRET
    heroku config:set SHOPIFY_SCOPES="read_products,write_products,read_orders,write_orders,read_shipping,write_shipping,read_customers,write_customers"
    heroku config:set NODE_ENV=production
    
    # Get the app URL
    APP_URL=$(heroku info -s | grep web_url | cut -d= -f2)
    heroku config:set SHOPIFY_APP_URL=$APP_URL
    heroku config:set SHOPIFY_REDIRECT_URI="${APP_URL}shopify/callback"
    
    # Deploy
    git add .
    git commit -m "Deploy custom shipping app" 2>/dev/null || echo "No changes to commit"
    git push heroku main
    
    echo "✅ Deployed to Heroku!"
    echo "🔗 App URL: $APP_URL"
    echo "📱 Installation URL: ${APP_URL}shopify/install"
    
elif [ "$1" = "ngrok" ]; then
    echo "🌐 Setting up ngrok tunnel..."
    
    # Check if ngrok is installed
    if ! command -v ngrok &> /dev/null; then
        echo "❌ ngrok is not installed"
        echo "Please install it from: https://ngrok.com/download"
        exit 1
    fi
    
    # Start the app in background
    npm start &
    APP_PID=$!
    
    # Wait for app to start
    sleep 3
    
    # Start ngrok tunnel
    echo "🚇 Starting ngrok tunnel..."
    ngrok http 3000 &
    NGROK_PID=$!
    
    # Wait for ngrok to start
    sleep 3
    
    # Get ngrok URL
    NGROK_URL=$(curl -s http://localhost:4040/api/tunnels | grep -o 'https://[^"]*\.ngrok\.io')
    
    if [ -n "$NGROK_URL" ]; then
        echo "✅ ngrok tunnel established!"
        echo "🔗 Public URL: $NGROK_URL"
        echo "📱 Installation URL: ${NGROK_URL}/shopify/install"
        echo ""
        echo "Update your Shopify app settings with:"
        echo "App URL: ${NGROK_URL}/shopify/install"
        echo "Redirect URI: ${NGROK_URL}/shopify/callback"
        echo ""
        echo "Press Ctrl+C to stop both services"
        
        # Wait for user to stop
        trap "kill $APP_PID $NGROK_PID 2>/dev/null; exit" INT
        wait
    else
        echo "❌ Failed to get ngrok URL"
        kill $APP_PID 2>/dev/null
        exit 1
    fi
    
else
    echo "🏠 Starting locally..."
    echo "📱 Installation URL: http://localhost:3000/shopify/install"
    echo "🔗 Admin Dashboard: http://localhost:3000"
    npm start
fi
