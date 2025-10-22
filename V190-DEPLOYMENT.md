# 🚀 DPS Tracker v190 - Fixed Deployment

## 📋 What's Fixed in v190

1. **Settings Page Authentication Display** ✅
   - Fixed white screen error
   - Properly shows user profile when authenticated
   - Shows login button when not authenticated

2. **Map Marker Tooltips** ✅
   - Fixed blinking/flickering tooltips
   - Improved hover detection
   - Better tooltip positioning and styling

3. **Telegram Bot Notifications** ✅
   - Fixed duplicate message issue
   - Added 60-second cooldown deduplication
   - Improved message reliability

4. **Bot Message Improvements** ✅
   - Added language support (Russian/English)
   - Removed coordinates from messages
   - Smart location descriptions (near intersection, on street, etc.)
   - Added clickable link to website
   - Proper time formatting in user's language

## 📥 Deployment Steps

### 1. Upload Archive to Server

```bash
# On your local machine
scp dps-tracker-v190-fixed.zip dps_user@your-server:/var/www/dps_user/data/www/dpstracker.ru/
```

### 2. Connect to Server

```bash
ssh dps_user@your-server
cd /var/www/dps_user/data/www/dpstracker.ru
```

### 3. Backup Current Version (Optional)

```bash
cp -r . ../backup-$(date +%Y%m%d-%H%M%S)
```

### 4. Extract New Version

```bash
# Remove old files (keep .env.production if customized)
rm -rf src/ scripts/ public/ server/ prisma/

# Extract new version
unzip -o dps-tracker-v190-fixed.zip
```

### 5. Run Fix Script

```bash
chmod +x fix-issues.sh
./fix-issues.sh
```

The script will:
- Stop PM2 processes
- Clear caches
- Regenerate Prisma Client
- Rebuild Next.js application
- Restart PM2 processes

### 6. Verify Deployment

```bash
# Check PM2 status
pm2 status

# Monitor logs
pm2 logs --lines 50

# Check if both processes are running
curl -I http://localhost:10000  # Should return HTTP response
lsof -i:3001                     # Should show WebSocket server
```

## 🌐 Test the Application

1. **Open website**: https://dpstracker.ru

2. **Test Fixed Features**:
   - Click Settings icon - should open without white screen
   - Hover over map markers - tooltips should not flicker
   - Check Telegram bot notifications - should receive only one message per event
   - Login and check Settings - should show your profile info

3. **Test Language Support**:
   - Change language in settings
   - Check that bot messages come in selected language
   - Verify location descriptions are properly formatted

## 🔧 Troubleshooting

### If Settings Page Still Shows Error

```bash
# Check for JavaScript errors
pm2 logs dps-tracker --lines 100 | grep -i error

# Rebuild application
npm run build
pm2 restart dps-tracker
```

### If Tooltips Still Flicker

Clear browser cache:
- Chrome: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
- Firefox: Ctrl+F5 (Windows) or Cmd+Shift+R (Mac)

### If Bot Sends Duplicate Messages

```bash
# Restart WebSocket server
pm2 restart dps-tracker-ws

# Check for multiple webhook registrations
curl https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getWebhookInfo
```

### If Authentication Not Working

```bash
# Check session handling
pm2 logs dps-tracker | grep -i auth

# Verify database connection
npx prisma db push
```

## 📊 Expected Behavior After Fix

✅ **Settings Page**: Opens smoothly, shows user info or login button
✅ **Map Markers**: Hover tooltips appear stable without flickering
✅ **Telegram Bot**: Sends one notification per event with proper formatting
✅ **Language Support**: Messages in user's selected language
✅ **Location Descriptions**: Smart descriptions without coordinates

## 🆘 Need Help?

If issues persist after deployment:

1. **Revert to backup** (if created):
   ```bash
   rm -rf ./*
   cp -r ../backup-*/* ./
   pm2 restart all
   ```

2. **Contact support**: support@same.new

3. **Check logs** for specific errors:
   ```bash
   pm2 logs --lines 200 > debug-logs.txt
   ```

---

**Version**: v190
**Date**: October 2025
**Status**: Production Ready with Critical Fixes
