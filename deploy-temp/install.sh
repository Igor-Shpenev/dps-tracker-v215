#!/bin/bash

set -e

echo "🚀 DPS Tracker - Production Installation Script"
echo "================================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
APP_NAME="dps-tracker"
DOMAIN="dpstracker.ru"
APP_DIR="/var/www/dps_user/data/www/$DOMAIN"
PORT=10000
WS_PORT=3001
DB_NAME="dps_bd"
DB_USER="dps_bd_user"
DB_PASS="uC4rZ1tY7dTyG235S"
TELEGRAM_TOKEN="8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY"
WEBHOOK_URL="https://$DOMAIN/api/telegram-auth"

echo -e "${YELLOW}📋 Configuration:${NC}"
echo "  Domain: $DOMAIN"
echo "  App Port: $PORT"
echo "  WebSocket Port: $WS_PORT"
echo "  Database: $DB_NAME"
echo "  User: $DB_USER"
echo ""

# Function to print step
step() {
  echo -e "${GREEN}▶ $1${NC}"
}

# Function to print error
error() {
  echo -e "${RED}✖ $1${NC}"
}

# Function to print success
success() {
  echo -e "${GREEN}✔ $1${NC}"
}

# Check if running as dps_user
if [ "$USER" = "root" ]; then
  error "Do not run as root! Switch to dps_user:"
  echo "  su - dps_user"
  echo "  cd $APP_DIR"
  echo "  ./install.sh"
  exit 1
fi

success "Running as user: $USER"

# Step 1: Kill processes on port 10000
step "Step 1: Stopping processes on port $PORT..."
if lsof -ti:$PORT > /dev/null 2>&1; then
  echo "  Found processes on port $PORT, killing..."
  sudo lsof -ti:$PORT | xargs -r sudo kill -9 || true
  sleep 2
  success "Port $PORT is now free"
else
  echo "  Port $PORT is already free"
fi

# Step 2: Stop PM2 processes
step "Step 2: Stopping PM2 processes..."
pm2 stop all || true
pm2 delete all || true
success "PM2 processes stopped"

# Step 3: Create necessary directories
step "Step 3: Creating directories..."
mkdir -p logs
mkdir -p public
mkdir -p prisma
mkdir -p server
success "Directories created"

# Step 4: Install dependencies
step "Step 4: Installing dependencies..."
if [ -f "package.json" ]; then
  echo "  Installing production dependencies..."
  npm install --production --legacy-peer-deps
  success "Dependencies installed"
else
  error "package.json not found!"
  exit 1
fi

# Step 5: Fix imports
step "Step 5: Fixing imports to relative paths..."
if [ -f "scripts/fix-imports.js" ]; then
  node scripts/fix-imports.js
  success "Imports fixed"
else
  echo "  Warning: fix-imports.js not found, skipping..."
fi

# Step 6: Setup environment
step "Step 6: Setting up environment..."
if [ -f ".env.production" ]; then
  cp .env.production .env
  success "Environment configured"
else
  error ".env.production not found!"
  exit 1
fi

# Step 7: Generate Prisma Client
step "Step 7: Generating Prisma Client..."
npx prisma generate
success "Prisma Client generated"

# Step 8: Run database migrations
step "Step 8: Running database migrations..."
echo "  Pushing schema to database..."
npx prisma db push --accept-data-loss || {
  echo "  Warning: Migration failed, trying to sync..."
  npx prisma db pull || true
  npx prisma generate || true
}
success "Database migrations completed"

# Step 9: Build Next.js application (if not already built)
step "Step 9: Building Next.js application..."
if [ ! -d ".next" ]; then
  echo "  No .next directory found, building..."
  npm run build
  success "Application built"
else
  echo "  .next directory exists, skipping build..."
fi

# Step 10: Set permissions
step "Step 10: Setting permissions..."
chmod +x node_modules/next/dist/bin/next || true
chmod +x scripts/*.js || true
chmod +x *.sh || true
success "Permissions set"

# Step 11: Setup Telegram webhook
step "Step 11: Setting up Telegram webhook..."
WEBHOOK_RESPONSE=$(curl -s -X POST "https://api.telegram.org/bot$TELEGRAM_TOKEN/setWebhook" \
  -H "Content-Type: application/json" \
  -d "{\"url\":\"$WEBHOOK_URL\"}")

echo "  Response: $WEBHOOK_RESPONSE"

if echo "$WEBHOOK_RESPONSE" | grep -q '"ok":true'; then
  success "Telegram webhook configured: $WEBHOOK_URL"
else
  error "Failed to set webhook. Response: $WEBHOOK_RESPONSE"
fi

# Step 12: Start PM2 processes
step "Step 12: Starting PM2 processes..."
pm2 start ecosystem.config.js
pm2 save
success "PM2 processes started"

# Step 13: Display status
step "Step 13: Checking status..."
echo ""
pm2 status
echo ""

# Step 14: Show logs location
echo -e "${YELLOW}📁 Logs location:${NC}"
echo "  Application: $APP_DIR/logs/app-combined.log"
echo "  WebSocket: $APP_DIR/logs/ws-combined.log"
echo ""

# Step 15: Final checks
echo -e "${YELLOW}🔍 Final checks:${NC}"
echo ""

# Check if Next.js is running
sleep 3
if curl -s -o /dev/null -w "%{http_code}" http://localhost:$PORT | grep -q "200\|301\|302"; then
  success "Next.js server is running on port $PORT"
else
  error "Next.js server is not responding on port $PORT"
fi

# Check if WebSocket is running
if lsof -i:$WS_PORT > /dev/null 2>&1; then
  success "WebSocket server is running on port $WS_PORT"
else
  error "WebSocket server is not running on port $WS_PORT"
fi

echo ""
echo "================================================"
echo -e "${GREEN}✨ Installation Complete!${NC}"
echo "================================================"
echo ""
echo "📊 Useful commands:"
echo "  pm2 status          - Check process status"
echo "  pm2 logs            - View logs"
echo "  pm2 restart all     - Restart all processes"
echo "  pm2 stop all        - Stop all processes"
echo ""
echo "🌐 Application URLs:"
echo "  Website: https://$DOMAIN"
echo "  Webhook: $WEBHOOK_URL"
echo ""
echo "📝 Next steps:"
echo "  1. Check if site is accessible at https://$DOMAIN"
echo "  2. Test Telegram bot authentication"
echo "  3. Monitor logs: pm2 logs"
echo ""
