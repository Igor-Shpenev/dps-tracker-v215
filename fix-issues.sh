#!/bin/bash

set -e

echo "🔧 Fixing DPS Tracker Issues..."
echo "================================="

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}Fixing the following issues:${NC}"
echo "1. Settings page white screen error"
echo "2. Map marker hover issues"
echo "3. Duplicate Telegram notifications"
echo "4. Authentication state persistence"
echo "5. Bot message improvements"
echo ""

# Step 1: Stop PM2 processes
echo -e "${GREEN}▶ Stopping PM2 processes...${NC}"
pm2 stop all || true

# Step 2: Apply fixes
echo -e "${GREEN}▶ Applying fixes...${NC}"

# The fixes have been applied via the edit_file commands above
# This script mainly handles the restart process

# Step 3: Clear caches
echo -e "${GREEN}▶ Clearing caches...${NC}"
rm -rf .next/cache || true

# Step 4: Generate Prisma Client
echo -e "${GREEN}▶ Regenerating Prisma Client...${NC}"
npx prisma generate

# Step 5: Rebuild the application
echo -e "${GREEN}▶ Rebuilding Next.js application...${NC}"
npm run build

# Step 6: Restart PM2
echo -e "${GREEN}▶ Restarting PM2 processes...${NC}"
pm2 start ecosystem.config.js
pm2 save

echo ""
echo -e "${GREEN}✅ Fixes applied successfully!${NC}"
echo ""
echo "Check the application at: https://dpstracker.ru"
echo ""
echo "Run 'pm2 logs' to monitor the application"
