const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixDates() {
  try {
    console.log('🔧 Исправление дат в базе данных...\n');

    // Корректная дата - сейчас минус несколько минут
    const now = new Date('2024-12-16T20:00:00Z');

    // Обновляем все метки
    const markers = await prisma.marker.findMany();

    for (let i = 0; i < markers.length; i++) {
      const marker = markers[i];
      // Устанавливаем время создания с разницей в несколько минут
      const newDate = new Date(now.getTime() - i * 5 * 60 * 1000); // Каждая метка на 5 минут старше

      await prisma.marker.update({
        where: { id: marker.id },
        data: {
          createdAt: newDate,
          updatedAt: newDate
        }
      });

      console.log(`✅ Обновлена метка ${marker.type}: ${newDate.toISOString()}`);
    }

    console.log('\n✨ Даты успешно исправлены!');

    // Проверяем результат
    const updatedMarkers = await prisma.marker.findMany({
      take: 3
    });

    console.log('\n📍 Проверка обновленных меток:');
    updatedMarkers.forEach(marker => {
      console.log(`- ${marker.type}: ${marker.createdAt}`);
      console.log(`  Timestamp: ${new Date(marker.createdAt).getTime()}`);
    });

  } catch (error) {
    console.error('❌ Ошибка:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixDates();
