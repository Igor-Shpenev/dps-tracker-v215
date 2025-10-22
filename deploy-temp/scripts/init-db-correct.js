const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function initDatabase() {
  try {
    console.log('🚀 Инициализация базы данных с корректными датами...');

    // Используем фиксированную дату в 2024 году
    const baseDate = new Date('2024-12-16T19:00:00Z');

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
        reliabilityScore: 50,
        createdAt: baseDate,
        updatedAt: baseDate
      }
    });

    console.log('✅ Создан тестовый пользователь:', testUser.username);

    // Создаем несколько тестовых меток с разным временем
    const markers = [
      {
        type: 'dps',
        subtype: 'patrol',
        lat: 55.7558,
        lng: 37.6273,
        description: 'Патруль ДПС на Тверской',
        userId: testUser.id,
        city: 'Москва',
        reliability: 85,
        createdAt: new Date(baseDate.getTime() - 30 * 60 * 1000), // 30 минут назад
        updatedAt: new Date(baseDate.getTime() - 30 * 60 * 1000)
      },
      {
        type: 'dps',
        subtype: 'post',
        lat: 55.7458,
        lng: 37.6073,
        description: 'Стационарный пост ДПС',
        userId: testUser.id,
        city: 'Москва',
        reliability: 95,
        createdAt: new Date(baseDate.getTime() - 45 * 60 * 1000), // 45 минут назад
        updatedAt: new Date(baseDate.getTime() - 45 * 60 * 1000)
      },
      {
        type: 'accident',
        lat: 55.7658,
        lng: 37.6173,
        description: 'ДТП на перекрестке',
        userId: testUser.id,
        city: 'Москва',
        reliability: 75,
        createdAt: new Date(baseDate.getTime() - 15 * 60 * 1000), // 15 минут назад
        updatedAt: new Date(baseDate.getTime() - 15 * 60 * 1000)
      },
      {
        type: 'other',
        lat: 55.7558,
        lng: 37.6073,
        description: 'Дорожные работы',
        userId: testUser.id,
        city: 'Москва',
        reliability: 50,
        createdAt: new Date(baseDate.getTime() - 60 * 60 * 1000), // 1 час назад
        updatedAt: new Date(baseDate.getTime() - 60 * 60 * 1000)
      },
      {
        type: 'dps',
        subtype: 'camera',
        lat: 55.7600,
        lng: 37.6200,
        description: 'Камера видеофиксации',
        userId: testUser.id,
        city: 'Москва',
        reliability: 100,
        createdAt: new Date(baseDate.getTime() - 2 * 60 * 60 * 1000), // 2 часа назад
        updatedAt: new Date(baseDate.getTime() - 2 * 60 * 60 * 1000)
      }
    ];

    for (const markerData of markers) {
      const marker = await prisma.marker.create({
        data: markerData
      });
      console.log(`✅ Создана метка: ${marker.type} - ${marker.description}`);
      console.log(`   Время создания: ${marker.createdAt}`);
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

    console.log('\n✨ База данных успешно инициализирована!');

    // Проверяем метки
    const checkMarkers = await prisma.marker.findMany();
    console.log(`\n📊 Всего меток в базе: ${checkMarkers.length}`);

  } catch (error) {
    console.error('❌ Ошибка инициализации базы данных:', error);
  } finally {
    await prisma.$disconnect();
  }
}

initDatabase();
