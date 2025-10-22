#!/bin/bash

set -e

echo "📦 Creating DPS Tracker Deployment Archive"
echo "==========================================="
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

ARCHIVE_NAME="dps-tracker-deploy.zip"

echo -e "${YELLOW}Step 1: Clean old builds${NC}"
rm -f $ARCHIVE_NAME
rm -rf deploy-temp
echo -e "${GREEN}✔ Cleaned${NC}"

echo ""
echo -e "${YELLOW}Step 2: Create temporary directory${NC}"
mkdir -p deploy-temp
echo -e "${GREEN}✔ Created${NC}"

echo ""
echo -e "${YELLOW}Step 3: Copy source files${NC}"
# Copy source directories
cp -r src deploy-temp/ || true
cp -r public deploy-temp/ || true
cp -r prisma deploy-temp/ || true
cp -r server deploy-temp/ || true
cp -r scripts deploy-temp/ || true

# Copy configuration files
cp package.json deploy-temp/
cp package-lock.json deploy-temp/ || true
cp tsconfig.json deploy-temp/ || true
cp next.config.ts deploy-temp/ || cp next.config.js deploy-temp/ || true
cp tailwind.config.ts deploy-temp/ || cp tailwind.config.js deploy-temp/ || true
cp postcss.config.mjs deploy-temp/ || cp postcss.config.js deploy-temp/ || true
cp components.json deploy-temp/ || true

# Copy deployment files
cp .env.production deploy-temp/
cp ecosystem.config.js deploy-temp/
cp install.sh deploy-temp/
cp quick-install.sh deploy-temp/
cp fix-server.sh deploy-temp/
cp DEPLOYMENT.md deploy-temp/ || true

# Make scripts executable
chmod +x deploy-temp/*.sh
chmod +x deploy-temp/scripts/*.js || true

echo -e "${GREEN}✔ Files copied${NC}"

echo ""
echo -e "${YELLOW}Step 4: Install production dependencies${NC}"
cd deploy-temp
npm install --production --legacy-peer-deps
cd ..
echo -e "${GREEN}✔ Dependencies installed${NC}"

echo ""
echo -e "${YELLOW}Step 5: Build Next.js application${NC}"
cd deploy-temp
npm run build
cd ..
echo -e "${GREEN}✔ Application built${NC}"

echo ""
echo -e "${YELLOW}Step 6: Create archive${NC}"
cd deploy-temp
zip -r ../$ARCHIVE_NAME . -x "*.git*" "node_modules/.cache/*" "*.log"
cd ..

FILE_SIZE=$(du -h $ARCHIVE_NAME | cut -f1)
echo -e "${GREEN}✔ Archive created: $ARCHIVE_NAME ($FILE_SIZE)${NC}"

echo ""
echo -e "${YELLOW}Step 7: Clean up${NC}"
rm -rf deploy-temp
echo -e "${GREEN}✔ Cleaned up${NC}"

echo ""
echo "==========================================="
echo -e "${GREEN}✨ Deployment archive ready!${NC}"
echo "==========================================="
echo ""
echo "📦 Archive: $ARCHIVE_NAME"
echo "📏 Size: $FILE_SIZE"
echo ""
echo "📤 Upload to server:"
echo "  scp $ARCHIVE_NAME dps_user@dpstracker.ru:/var/www/dps_user/data/www/dpstracker.ru/"
echo ""
echo "📝 On server run:"
echo "  unzip $ARCHIVE_NAME"
echo "  chmod +x install.sh"
echo "  ./install.sh"
echo ""
