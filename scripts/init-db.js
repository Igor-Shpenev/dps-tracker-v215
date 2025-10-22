const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function initDatabase() {
  try {
    console.log('🚀 Инициализация базы данных...');

    // Создаем тестового пользователя
    const testUser = await prisma.user.upsert({
      where: { username: 'test_user' },
      update: {},
      create: {
        username: 'test_user',
        firstName: 'Тестовый',
        lastName: 'Пользователь',
        telegramId: '123456789',
        level: 1,
        totalXp: 0,
        currentXp: 0,
        rank: 'Новичок',
        reliabilityScore: 50
      }
    });

    console.log('✅ Создан тестовый пользователь:', testUser.username);

    // Создаем несколько тестовых меток
    const markers = [
      {
        type: 'dps',
        subtype: 'patrol',
        lat: 55.7558,
        lng: 37.6273,
        description: 'Патруль ДПС на Тверской',
        userId: testUser.id,
        city: 'Москва',
        reliability: 85
      },
      {
        type: 'dps',
        subtype: 'post',
        lat: 55.7458,
        lng: 37.6073,
        description: 'Стационарный пост ДПС',
        userId: testUser.id,
        city: 'Москва',
        reliability: 95
      },
      {
        type: 'accident',
        lat: 55.7658,
        lng: 37.6173,
        description: 'ДТП на перекрестке',
        userId: testUser.id,
        city: 'Москва',
        reliability: 75
      },
      {
        type: 'other',
        lat: 55.7558,
        lng: 37.6073,
        description: 'Дорожные работы',
        userId: testUser.id,
        city: 'Москва',
        reliability: 50
      }
    ];

    for (const markerData of markers) {
      const marker = await prisma.marker.create({
        data: markerData
      });
      console.log(`✅ Создана метка: ${marker.type} - ${marker.description}`);
    }

    // Создаем тестовые достижения
    const achievements = [
      {
        name: 'Первая метка',
        description: 'Создайте свою первую метку',
        icon: 'Target',
        points: 10,
        category: 'markers',
        requirement: 1,
        rarity: 'common'
      },
      {
        name: 'Картограф',
        description: 'Создайте 10 меток',
        icon: 'Star',
        points: 50,
        category: 'markers',
        requirement: 10,
        rarity: 'common'
      },
      {
        name: 'Проверяющий',
        description: 'Подтвердите 10 меток',
        icon: 'Shield',
        points: 30,
        category: 'reliability',
        requirement: 10,
        rarity: 'common'
      }
    ];

    for (const achievementData of achievements) {
      const achievement = await prisma.achievement.upsert({
        where: { name: achievementData.name },
        update: {},
        create: achievementData
      });
      console.log(`✅ Создано достижение: ${achievement.name}`);
    }

    console.log('✨ База данных успешно инициализирована!');
  } catch (error) {
    console.error('❌ Ошибка инициализации базы данных:', error);
  } finally {
    await prisma.$disconnect();
  }
}

initDatabase();
