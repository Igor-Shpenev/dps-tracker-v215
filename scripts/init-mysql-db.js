const mysql = require('mysql2/promise');
const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

// Читаем .env.production
const envPath = path.join(__dirname, '..', '.env.production');
if (!fs.existsSync(envPath)) {
  console.error('❌ Файл .env.production не найден!');
  console.log('📁 Ожидаемый путь:', envPath);
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, 'utf-8');
const envVars = {};
envContent.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    envVars[match[1].trim()] = match[2].trim().replace(/["']/g, '');
  }
});

if (!envVars.DATABASE_URL) {
  console.error('❌ DATABASE_URL не найден в .env.production');
  process.exit(1);
}

// Парсим DATABASE_URL: mysql://user:password@host:port/database
const dbUrlMatch = envVars.DATABASE_URL.match(/mysql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
if (!dbUrlMatch) {
  console.error('❌ Неверный формат DATABASE_URL');
  console.log('Формат должен быть: mysql://user:password@host:port/database');
  process.exit(1);
}

const DB_CONFIG = {
  host: dbUrlMatch[3],
  port: parseInt(dbUrlMatch[4]),
  user: dbUrlMatch[1],
  password: dbUrlMatch[2],
  database: dbUrlMatch[5]
};

console.log('📋 Конфигурация БД:');
console.log(`   Host: ${DB_CONFIG.host}:${DB_CONFIG.port}`);
console.log(`   Database: ${DB_CONFIG.database}`);
console.log(`   User: ${DB_CONFIG.user}`);

// Устанавливаем DATABASE_URL для Prisma
process.env.DATABASE_URL = envVars.DATABASE_URL;

const prisma = new PrismaClient();



async function checkDatabaseConnection() {
  console.log('🔍 Проверка подключения к MySQL...');
  try {
    const connection = await mysql.createConnection(DB_CONFIG);
    console.log('✅ Подключение к MySQL успешно установлено');
    await connection.end();
    return true;
  } catch (error) {
    console.error('❌ Ошибка подключения к MySQL:', error.message);
    console.log('\n💡 Убедитесь, что:');
    console.log('   - MySQL сервер запущен');
    console.log('   - База данных "dps_bd" создана');
    console.log('   - Пользователь "dps_bd_user" существует и имеет права');
    return false;
  }
}

async function seedAchievements() {
  console.log('🌱 Добавление достижений...');

  const achievements = [
    // Новичок
    { name: 'first_marker', description: 'Добавить первую метку', icon: '🎯', points: 10, category: 'markers', requirement: 1, rarity: 'common' },
    { name: 'navigator', description: 'Добавить 10 меток', icon: '🗺️', points: 50, category: 'markers', requirement: 10, rarity: 'common' },

    // Активность
    { name: 'active_user', description: 'Использовать приложение 7 дней подряд', icon: '📱', points: 100, category: 'activity', requirement: 7, rarity: 'rare' },
    { name: 'early_bird', description: 'Добавить метку до 6 утра', icon: '🌅', points: 25, category: 'activity', requirement: 1, rarity: 'common' },

    // Надежность
    { name: 'trusted_scout', description: 'Достичь рейтинга надежности 80%', icon: '⭐', points: 75, category: 'reliability', requirement: 80, rarity: 'rare' },
    { name: 'legend', description: 'Достичь рейтинга надежности 95%', icon: '👑', points: 200, category: 'reliability', requirement: 95, rarity: 'legendary' },

    // Подтверждения
    { name: 'verifier', description: 'Подтвердить 10 меток', icon: '✅', points: 30, category: 'confirmations', requirement: 10, rarity: 'common' },
    { name: 'expert_verifier', description: 'Подтвердить 50 меток', icon: '🔍', points: 150, category: 'confirmations', requirement: 50, rarity: 'epic' },

    // Специальные
    { name: 'night_owl', description: 'Добавить 5 меток после полуночи', icon: '🦉', points: 50, category: 'special', requirement: 5, rarity: 'rare' },
    { name: 'explorer', description: 'Добавить метки в 5 разных городах', icon: '🌍', points: 100, category: 'special', requirement: 5, rarity: 'epic' }
  ];

  for (const achievement of achievements) {
    try {
      await prisma.achievement.upsert({
        where: { name: achievement.name },
        update: {},
        create: achievement
      });
      console.log(`  ✓ Достижение "${achievement.name}" добавлено`);
    } catch (error) {
      console.error(`  ✗ Ошибка добавления достижения "${achievement.name}":`, error.message);
    }
  }

  console.log('✅ Достижения добавлены');
}

async function main() {
  console.log('🚀 Инициализация MySQL базы данных для DPS Tracker\n');

  // Проверка подключения
  const connected = await checkDatabaseConnection();
  if (!connected) {
    process.exit(1);
  }

  try {
    console.log('\n📦 Применение миграций Prisma...');
    console.log('💡 Выполните команду: npx prisma migrate deploy\n');

    // Добавление начальных данных
    await seedAchievements();

    console.log('\n✅ База данных успешно инициализирована!');
    console.log('\n📝 Следующие шаги:');
    console.log('   1. Запустите: npx prisma migrate deploy');
    console.log('   2. Запустите: npm run dev');
    console.log('   3. Откройте приложение в браузере\n');

  } catch (error) {
    console.error('❌ Ошибка инициализации:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
