#!/bin/bash

set -e

echo "⚡ Quick Install - DPS Tracker"
echo "=============================="
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Check user
if [ "$USER" = "root" ]; then
  echo -e "${RED}✖ Do not run as root!${NC}"
  echo "  Switch to dps_user first"
  exit 1
fi

echo -e "${GREEN}▶ Step 1: Kill port 10000${NC}"
sudo lsof -ti:10000 | xargs -r sudo kill -9 || true

echo -e "${GREEN}▶ Step 2: Stop PM2${NC}"
pm2 stop all || true
pm2 delete all || true

echo -e "${GREEN}▶ Step 3: Install dependencies${NC}"
npm install --production --legacy-peer-deps

echo -e "${GREEN}▶ Step 4: Fix imports${NC}"
node scripts/fix-imports.js || true

echo -e "${GREEN}▶ Step 5: Setup environment${NC}"
cp .env.production .env

echo -e "${GREEN}▶ Step 6: Generate Prisma${NC}"
npx prisma generate
npx prisma db push --accept-data-loss || true

echo -e "${GREEN}▶ Step 7: Set permissions${NC}"
chmod +x node_modules/next/dist/bin/next || true
chmod +x *.sh || true

echo -e "${GREEN}▶ Step 8: Setup webhook${NC}"
curl -s -X POST "https://api.telegram.org/bot8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://dpstracker.ru/api/telegram-auth"}' > /dev/null

echo -e "${GREEN}▶ Step 9: Start PM2${NC}"
pm2 start ecosystem.config.js
pm2 save

echo ""
echo -e "${GREEN}✨ Quick install complete!${NC}"
echo ""
pm2 status
echo ""
echo "Visit: https://dpstracker.ru"
echo ""
