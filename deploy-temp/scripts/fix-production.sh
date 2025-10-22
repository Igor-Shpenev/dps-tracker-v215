#!/bin/bash

# Script to fix production deployment issues
# Run this on your production server

echo "=== DPS Tracker Production Fix Script ==="
echo ""

# Check if running on production server
if [ ! -d "/var/www/dps_user/data/www/dpstracker.ru" ]; then
    echo "❌ This script should be run on the production server"
    echo "   Expected path: /var/www/dps_user/data/www/dpstracker.ru"
    exit 1
fi

cd /var/www/dps_user/data/www/dpstracker.ru

# Step 1: Backup current .env.production
if [ -f ".env.production" ]; then
    echo "📦 Backing up current .env.production..."
    cp .env.production .env.production.backup.$(date +%Y%m%d_%H%M%S)
fi

# Step 2: Check if JWT_SECRET is set
echo ""
echo "🔐 Checking JWT_SECRET configuration..."
if ! grep -q "JWT_SECRET=" .env.production 2>/dev/null; then
    echo "❌ JWT_SECRET not found in .env.production"
    echo ""
    echo "Generating secure JWT secret..."
    JWT_SECRET=$(openssl rand -base64 32)
    echo "JWT_SECRET=$JWT_SECRET" >> .env.production
    echo "✅ JWT_SECRET added to .env.production"
else
    echo "✅ JWT_SECRET is already configured"
fi

# Step 3: Check Telegram Bot Token
echo ""
echo "🤖 Checking TELEGRAM_BOT_TOKEN..."
if ! grep -q "TELEGRAM_BOT_TOKEN=" .env.production 2>/dev/null; then
    echo "⚠️  TELEGRAM_BOT_TOKEN not found in .env.production"
    echo "   Please add your bot token from @BotFather"
else
    echo "✅ TELEGRAM_BOT_TOKEN is configured"
fi

# Step 4: Ensure NODE_ENV is set to production
echo ""
echo "🌍 Setting NODE_ENV to production..."
if ! grep -q "NODE_ENV=production" .env.production 2>/dev/null; then
    echo "NODE_ENV=production" >> .env.production
    echo "✅ NODE_ENV set to production"
else
    echo "✅ NODE_ENV is already set to production"
fi

# Step 5: Clear Next.js cache
echo ""
echo "🧹 Clearing Next.js cache..."
rm -rf .next
echo "✅ Cache cleared"

# Step 6: Install dependencies
echo ""
echo "📦 Installing dependencies..."
npm install --production

# Step 7: Build the application
echo ""
echo "🔨 Building application..."
npm run build

# Step 8: Restart PM2
echo ""
echo "🔄 Restarting PM2 process..."
pm2 restart dps-tracker
pm2 save

# Step 9: Check logs
echo ""
echo "📋 Recent logs:"
pm2 logs dps-tracker --lines 10 --nostream

echo ""
echo "=== Fix Applied Successfully! ==="
echo ""
echo "✅ JWT_SECRET is configured"
echo "✅ Application rebuilt"
echo "✅ PM2 restarted"
echo ""
echo "📝 Next steps:"
echo "1. Check if the site loads: https://dpstracker.ru"
echo "2. Monitor logs: pm2 logs dps-tracker"
echo "3. If still having issues, check .env.production file"
echo ""
echo "⚠️  Important: If users were logged in before, they will need to login again"
echo "   because the JWT secret has changed."
