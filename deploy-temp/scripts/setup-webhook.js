#!/usr/bin/env node

/**
 * Script to setup Telegram webhook
 * Usage: node scripts/setup-webhook.js [command]
 * Commands: set, info, delete
 */

const TELEGRAM_CONFIG = {
  BOT_TOKEN: '8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY',
  WEBHOOK_URL: 'https://dpstracker.ru/api/telegram-auth',
  DOMAIN: 'dpstracker.ru',
};

const API_URL = `https://api.telegram.org/bot${TELEGRAM_CONFIG.BOT_TOKEN}`;

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = '') {
  console.log(`${color}${message}${colors.reset}`);
}

async function setWebhook() {
  try {
    log('\n🔄 Setting webhook...', colors.cyan);
    log(`URL: ${TELEGRAM_CONFIG.WEBHOOK_URL}`, colors.blue);

    const response = await fetch(`${API_URL}/setWebhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: TELEGRAM_CONFIG.WEBHOOK_URL,
        drop_pending_updates: true,
      }),
    });

    const data = await response.json();

    if (data.ok) {
      log('✅ Webhook set successfully!', colors.green);
    } else {
      log(`❌ Failed to set webhook: ${data.description}`, colors.red);
    }

    return data;
  } catch (error) {
    log(`❌ Error setting webhook: ${error.message}`, colors.red);
    throw error;
  }
}

async function getWebhookInfo() {
  try {
    log('\n🔍 Getting webhook info...', colors.cyan);

    const response = await fetch(`${API_URL}/getWebhookInfo`);
    const data = await response.json();

    if (data.ok) {
      const info = data.result;

      log('\n📋 Webhook Information:', colors.bright);
      log(`├─ URL: ${info.url || 'Not set'}`, colors.blue);
      log(`├─ Pending updates: ${info.pending_update_count || 0}`, colors.yellow);
      log(`├─ Max connections: ${info.max_connections || 40}`, colors.cyan);

      if (info.last_error_date) {
        const errorDate = new Date(info.last_error_date * 1000);
        log(`├─ Last error: ${errorDate.toLocaleString()}`, colors.red);
        log(`└─ Error message: ${info.last_error_message}`, colors.red);
      } else {
        log(`└─ Status: No errors`, colors.green);
      }

      if (info.url === TELEGRAM_CONFIG.WEBHOOK_URL) {
        log('\n✅ Webhook is correctly configured!', colors.green);
      } else if (info.url) {
        log(`\n⚠️  Webhook URL mismatch!`, colors.yellow);
        log(`   Expected: ${TELEGRAM_CONFIG.WEBHOOK_URL}`, colors.yellow);
        log(`   Current:  ${info.url}`, colors.yellow);
      } else {
        log('\n⚠️  No webhook configured', colors.yellow);
      }
    } else {
      log(`❌ Failed to get webhook info: ${data.description}`, colors.red);
    }

    return data;
  } catch (error) {
    log(`❌ Error getting webhook info: ${error.message}`, colors.red);
    throw error;
  }
}

async function deleteWebhook() {
  try {
    log('\n🗑️  Deleting webhook...', colors.cyan);

    const response = await fetch(`${API_URL}/deleteWebhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        drop_pending_updates: true,
      }),
    });

    const data = await response.json();

    if (data.ok) {
      log('✅ Webhook deleted successfully!', colors.green);
    } else {
      log(`❌ Failed to delete webhook: ${data.description}`, colors.red);
    }

    return data;
  } catch (error) {
    log(`❌ Error deleting webhook: ${error.message}`, colors.red);
    throw error;
  }
}

async function testBot() {
  try {
    log('\n🤖 Testing bot...', colors.cyan);

    const response = await fetch(`${API_URL}/getMe`);
    const data = await response.json();

    if (data.ok) {
      const bot = data.result;
      log('\n✅ Bot Information:', colors.green);
      log(`├─ Name: ${bot.first_name}`, colors.blue);
      log(`├─ Username: @${bot.username}`, colors.blue);
      log(`├─ ID: ${bot.id}`, colors.cyan);
      log(`└─ Can join groups: ${bot.can_join_groups ? 'Yes' : 'No'}`, colors.yellow);
    } else {
      log(`❌ Failed to get bot info: ${data.description}`, colors.red);
    }

    return data;
  } catch (error) {
    log(`❌ Error testing bot: ${error.message}`, colors.red);
    throw error;
  }
}

// Main execution
async function main() {
  const command = process.argv[2] || 'info';

  log(`\n🚀 Telegram Webhook Setup Tool`, colors.bright);
  log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`, colors.cyan);

  try {
    // First test the bot
    await testBot();

    switch (command) {
      case 'set':
        await setWebhook();
        await getWebhookInfo();
        break;

      case 'info':
        await getWebhookInfo();
        break;

      case 'delete':
        await deleteWebhook();
        await getWebhookInfo();
        break;

      default:
        log(`\n❌ Unknown command: ${command}`, colors.red);
        log('\nUsage: node scripts/setup-webhook.js [command]', colors.yellow);
        log('Commands:', colors.yellow);
        log('  set    - Set webhook to production URL', colors.cyan);
        log('  info   - Get current webhook info', colors.cyan);
        log('  delete - Delete webhook', colors.cyan);
        process.exit(1);
    }

    log(`\n✨ Done!`, colors.green);
  } catch (error) {
    log(`\n❌ Fatal error: ${error.message}`, colors.red);
    process.exit(1);
  }
}

main();
