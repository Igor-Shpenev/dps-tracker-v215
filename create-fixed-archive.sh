#!/bin/bash

echo "📦 Creating FIXED deployment archive for DPS Tracker..."
echo "======================================================"

ARCHIVE_NAME="dps-tracker-fixed.zip"

# Remove old archive if exists
rm -f "$ARCHIVE_NAME"

# Create zip archive with all necessary files
zip -r "$ARCHIVE_NAME" \
  src/ \
  prisma/ \
  public/ \
  server/ \
  scripts/ \
  package.json \
  package-lock.json \
  tsconfig.json \
  next.config.js \
  tailwind.config.ts \
  postcss.config.mjs \
  components.json \
  .env.production \
  .env.production.example \
  ecosystem.config.js \
  install.sh \
  quick-install.sh \
  fix-server.sh \
  fix-schema.sh \
  FIX-COMMANDS.md \
  README.md \
  DEPLOYMENT.md \
  README-DEPLOY.md \
  FINAL-INSTRUCTIONS.md \
  ADMIN-GUIDE.md \
  WEBSOCKET-SETUP.md \
  -x "*.git*" "*.next/*" "*node_modules/*" "*.same/*" "*dist/*" "*.log" "*.db" "*.zip"

if [ -f "$ARCHIVE_NAME" ]; then
  echo ""
  echo "✅ Archive created successfully!"
  echo "📦 File: $ARCHIVE_NAME"
  echo "📊 Size: $(du -h $ARCHIVE_NAME | cut -f1)"
  echo ""
  echo "Upload this archive to your server and extract it."
else
  echo "❌ Failed to create archive"
  exit 1
fi
