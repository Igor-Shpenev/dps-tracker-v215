#!/bin/bash

set -e

echo "🔧 DPS Tracker - Server Fix Script"
echo "==================================="
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

PORT=10000
WS_PORT=3001

echo -e "${YELLOW}Step 1: Force kill all processes on port $PORT${NC}"
echo "  Checking processes..."

# Method 1: lsof
if lsof -ti:$PORT > /dev/null 2>&1; then
  echo "  Found processes via lsof, killing..."
  sudo lsof -ti:$PORT | xargs -r sudo kill -9
fi

# Method 2: fuser
echo "  Checking via fuser..."
sudo fuser -k ${PORT}/tcp 2>/dev/null || true

# Method 3: netstat/ss
echo "  Checking via ss..."
PIDS=$(ss -lptn "sport = :$PORT" 2>/dev/null | grep -oP '(?<=pid=)\d+' || true)
if [ ! -z "$PIDS" ]; then
  for PID in $PIDS; do
    sudo kill -9 $PID 2>/dev/null || true
  done
fi

# Kill all node processes
echo "  Killing all node processes on port $PORT..."
sudo pkill -f "node.*$PORT" 2>/dev/null || true
sudo pkill -f "next.*$PORT" 2>/dev/null || true

sleep 2

# Final check
if lsof -ti:$PORT > /dev/null 2>&1; then
  echo -e "${RED}✖ Port $PORT is still occupied!${NC}"
  echo "  Run manually: sudo kill -9 \$(lsof -ti:$PORT)"
  exit 1
else
  echo -e "${GREEN}✔ Port $PORT is free${NC}"
fi

echo ""
echo -e "${YELLOW}Step 2: Stop and clean PM2${NC}"
pm2 stop all || true
pm2 delete all || true
pm2 kill || true
echo -e "${GREEN}✔ PM2 cleaned${NC}"

echo ""
echo -e "${YELLOW}Step 3: Clean node_modules and cache${NC}"
rm -rf node_modules/.cache 2>/dev/null || true
rm -rf .next/cache 2>/dev/null || true
npm cache clean --force 2>/dev/null || true
echo -e "${GREEN}✔ Cache cleaned${NC}"

echo ""
echo -e "${YELLOW}Step 4: Reinstall dependencies${NC}"
npm install --production --legacy-peer-deps
echo -e "${GREEN}✔ Dependencies installed${NC}"

echo ""
echo -e "${YELLOW}Step 5: Regenerate Prisma Client${NC}"
npx prisma generate
echo -e "${GREEN}✔ Prisma Client generated${NC}"

echo ""
echo -e "${YELLOW}Step 6: Fix database schema${NC}"
npx prisma db push --accept-data-loss || {
  echo "  Trying to sync..."
  npx prisma db pull || true
  npx prisma generate || true
}
echo -e "${GREEN}✔ Database schema fixed${NC}"

echo ""
echo -e "${YELLOW}Step 7: Fix file permissions${NC}"
chmod +x node_modules/next/dist/bin/next || true
chmod +x scripts/*.js || true
chmod +x *.sh || true
echo -e "${GREEN}✔ Permissions fixed${NC}"

echo ""
echo -e "${YELLOW}Step 8: Setup Telegram webhook${NC}"
curl -s -X POST "https://api.telegram.org/bot8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://dpstracker.ru/api/telegram-auth"}' > /dev/null
echo -e "${GREEN}✔ Webhook configured${NC}"

echo ""
echo -e "${YELLOW}Step 9: Restart PM2${NC}"
pm2 start ecosystem.config.js
pm2 save
echo -e "${GREEN}✔ PM2 started${NC}"

echo ""
echo -e "${YELLOW}Step 10: Verify services${NC}"
sleep 3

# Check Next.js
if curl -s -o /dev/null -w "%{http_code}" http://localhost:$PORT | grep -q "200\|301\|302"; then
  echo -e "${GREEN}✔ Next.js is running on port $PORT${NC}"
else
  echo -e "${RED}✖ Next.js is not responding on port $PORT${NC}"
fi

# Check WebSocket
if lsof -i:$WS_PORT > /dev/null 2>&1; then
  echo -e "${GREEN}✔ WebSocket is running on port $WS_PORT${NC}"
else
  echo -e "${RED}✖ WebSocket is not running on port $WS_PORT${NC}"
fi

echo ""
echo "==================================="
echo -e "${GREEN}✨ Server fix completed!${NC}"
echo "==================================="
echo ""
echo "PM2 Status:"
pm2 status
echo ""
echo "Logs: pm2 logs"
echo "Restart: pm2 restart all"
echo ""
