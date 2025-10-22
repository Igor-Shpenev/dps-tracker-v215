#!/bin/bash

echo "📦 Creating v190 deployment archive with all fixes..."
echo "===================================================="

ARCHIVE_NAME="dps-tracker-v190-fixed.zip"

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
  fix-issues.sh \
  FIX-COMMANDS.md \
  QUICK-FIX.md \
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
  echo "This archive includes:"
  echo "- Fixed authentication state persistence in Settings"
  echo "- Fixed map marker tooltip blinking issue"
  echo "- Fixed Telegram bot duplicate messages"
  echo "- Improved bot message formatting with language support"
  echo ""
  echo "Upload this archive to your server and run:"
  echo "1. unzip $ARCHIVE_NAME"
  echo "2. ./fix-issues.sh"
else
  echo "❌ Failed to create archive"
  exit 1
fi
