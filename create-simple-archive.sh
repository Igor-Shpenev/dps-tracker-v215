#!/bin/bash

set -e

echo "📦 Creating DPS Tracker Simple Deployment Archive"
echo "================================================="
echo ""

ARCHIVE_NAME="dps-tracker-deploy.zip"

echo "▶ Step 1: Clean old archive"
rm -f $ARCHIVE_NAME
echo "✔ Cleaned"

echo ""
echo "▶ Step 2: Create archive"
zip -r $ARCHIVE_NAME \
  src \
  public \
  prisma \
  server \
  scripts \
  package.json \
  tsconfig.json \
  next.config.js \
  tailwind.config.ts \
  postcss.config.mjs \
  components.json \
  .env.production \
  ecosystem.config.js \
  install.sh \
  quick-install.sh \
  fix-server.sh \
  DEPLOYMENT.md \
  -x "*.git*" "*.DS_Store" "node_modules/*" ".next/*" "*.log"

FILE_SIZE=$(du -h $ARCHIVE_NAME | cut -f1)
echo "✔ Archive created: $ARCHIVE_NAME ($FILE_SIZE)"

echo ""
echo "================================================="
echo "✨ Deployment archive ready!"
echo "================================================="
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
