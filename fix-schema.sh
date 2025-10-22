#!/bin/bash

set -e

echo "🔧 Fixing Prisma schema and rebuilding project..."
echo "================================================"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

step() {
  echo -e "${GREEN}▶ $1${NC}"
}

success() {
  echo -e "${GREEN}✔ $1${NC}"
}

error() {
  echo -e "${RED}✖ $1${NC}"
}

# Step 1: Fix Prisma schema
step "Step 1: Fixing Prisma schema provider..."
sed -i 's/provider = "sqlite"/provider = "mysql"/' prisma/schema.prisma
sed -i '/provider = "mysql"/a\  relationMode = "prisma"' prisma/schema.prisma
success "Schema updated to MySQL"

# Step 2: Verify .env file
step "Step 2: Checking environment file..."
if [ -f ".env.production" ]; then
  cp .env.production .env
  success "Environment configured"
else
  error ".env.production not found!"
  exit 1
fi

# Step 3: Stop PM2 processes
step "Step 3: Stopping PM2 processes..."
pm2 stop all || true
pm2 delete all || true
success "PM2 stopped"

# Step 4: Clean old build
step "Step 4: Removing old build..."
rm -rf .next
rm -rf node_modules/.prisma
rm -rf node_modules/@prisma/client
success "Old build removed"

# Step 5: Generate Prisma Client
step "Step 5: Generating Prisma Client..."
npx prisma generate
success "Prisma Client generated"

# Step 6: Sync database
step "Step 6: Syncing database schema..."
npx prisma db push --accept-data-loss
success "Database synced"

# Step 7: Build Next.js
step "Step 7: Building Next.js application..."
npm run build
success "Application built"

# Step 8: Start PM2
step "Step 8: Starting PM2 processes..."
pm2 start ecosystem.config.js
pm2 save
success "PM2 started"

echo ""
echo "================================================"
echo -e "${GREEN}✅ Project fixed and restarted successfully!${NC}"
echo ""
echo "Check status with:"
echo "  pm2 status"
echo "  pm2 logs"
echo ""
