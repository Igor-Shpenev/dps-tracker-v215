# 🚀 DPS Tracker - Deployment Guide

## 📋 Server Requirements

- **OS**: Ubuntu 22.04 LTS
- **Node.js**: 18.x or higher
- **MySQL**: 8.0 or higher
- **PM2**: Latest version
- **Domain**: dpstracker.ru (with SSL)
- **Ports**: 10000 (App), 3001 (WebSocket)

## 🗄️ Database Configuration

```bash
Database: dps_bd
User: dps_bd_user
Password: uC4rZ1tY7dTyG235S
Host: localhost
Port: 3306
```

## 🤖 Telegram Bot

```bash
Token: 8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY
Username: @YourDPSBot
Webhook: https://dpstracker.ru/api/telegram-auth
```

## 📦 Installation Steps

### 1. Upload and Extract

```bash
cd /var/www/dps_user/data/www/dpstracker.ru
wget https://your-server.com/dps-tracker-deploy.zip
unzip dps-tracker-deploy.zip
```

### 2. Switch to dps_user

```bash
su - dps_user
cd /var/www/dps_user/data/www/dpstracker.ru
```

### 3. Run Installation

**Option A: Full Install (Recommended)**
```bash
chmod +x install.sh
./install.sh
```

**Option B: Quick Install**
```bash
chmod +x quick-install.sh
./quick-install.sh
```

### 4. Verify Installation

```bash
pm2 status
pm2 logs
curl http://localhost:10000
```

## 🔧 Common Issues & Fixes

### Port 10000 is occupied

```bash
sudo lsof -ti:10000 | xargs -r sudo kill -9
```

### Permission denied

```bash
chmod +x *.sh
chmod +x node_modules/next/dist/bin/next
```

### Database connection failed

```bash
# Check MySQL service
sudo systemctl status mysql

# Test connection
mysql -u dps_bd_user -puC4rZ1tY7dTyG235S dps_bd -e "SELECT 1"
```

### Telegram webhook failed

```bash
curl -X POST "https://api.telegram.org/bot8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://dpstracker.ru/api/telegram-auth"}'
```

### Application not starting

```bash
./fix-server.sh
```

## 📊 PM2 Management

### Basic Commands

```bash
pm2 status              # View process status
pm2 logs                # View logs
pm2 logs --lines 100    # View last 100 lines
pm2 restart all         # Restart all processes
pm2 stop all            # Stop all processes
pm2 delete all          # Delete all processes
pm2 save                # Save current process list
```

### Advanced Commands

```bash
pm2 monit               # Monitor processes
pm2 describe dps-tracker-app      # Process details
pm2 flush               # Clear logs
pm2 reload all          # Zero-downtime reload
```

## 🔍 Troubleshooting

### Check Application Logs

```bash
# PM2 logs
pm2 logs dps-tracker-app
pm2 logs dps-tracker-websocket

# Application logs
tail -f logs/app-combined.log
tail -f logs/ws-combined.log
```

### Check Process Status

```bash
# PM2 processes
pm2 status

# Port usage
lsof -i:10000
lsof -i:3001

# System resources
htop
```

### Reset Everything

```bash
./fix-server.sh
```

## 🌐 Nginx Configuration (if needed)

```nginx
server {
    listen 80;
    server_name dpstracker.ru;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name dpstracker.ru;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    location / {
        proxy_pass http://localhost:10000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /socket.io/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

## 📝 Environment Variables

All environment variables are configured in `.env.production`:

- `DATABASE_URL`: MySQL connection string
- `TELEGRAM_BOT_TOKEN`: Telegram bot token
- `TELEGRAM_WEBHOOK_URL`: Webhook URL
- `JWT_SECRET`: JWT secret key
- `PORT`: Application port (10000)
- `WS_PORT`: WebSocket port (3001)

## 🔐 Security Checklist

- [ ] Change JWT_SECRET in production
- [ ] Change NEXT_PUBLIC_ADMIN_PASSWORD
- [ ] Enable firewall (UFW)
- [ ] Configure SSL certificate
- [ ] Restrict database access
- [ ] Set up regular backups
- [ ] Monitor logs for suspicious activity

## 📈 Performance Tuning

### PM2 Cluster Mode (Optional)

```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'dps-tracker-app',
    script: 'node_modules/next/dist/bin/next',
    args: 'start -H 0.0.0.0 -p 10000',
    instances: 'max',  // Use all CPU cores
    exec_mode: 'cluster'
  }]
};
```

### Database Optimization

```sql
-- Add indexes for better performance
CREATE INDEX idx_markers_timestamp ON Marker(timestamp);
CREATE INDEX idx_markers_city ON Marker(city);
CREATE INDEX idx_markers_type ON Marker(type);
CREATE INDEX idx_users_telegram ON User(telegramId);
```

## 🔄 Update Procedure

### 1. Stop Application

```bash
pm2 stop all
```

### 2. Backup Database

```bash
mysqldump -u dps_bd_user -puC4rZ1tY7dTyG235S dps_bd > backup_$(date +%Y%m%d).sql
```

### 3. Upload New Version

```bash
# Upload new files
# Run quick-install.sh
./quick-install.sh
```

### 4. Verify

```bash
pm2 status
pm2 logs
```

## 📞 Support

- GitHub: https://github.com/your-repo
- Email: admin@dpstracker.ru
- Telegram: @YourDPSBot

## ✅ Post-Installation Checklist

- [ ] Application accessible at https://dpstracker.ru
- [ ] Telegram bot authentication works
- [ ] WebSocket connection active
- [ ] Database migrations completed
- [ ] PM2 processes running
- [ ] Logs are being written
- [ ] Webhook configured correctly
- [ ] SSL certificate valid

---

**Last Updated**: October 2025
**Version**: v188
