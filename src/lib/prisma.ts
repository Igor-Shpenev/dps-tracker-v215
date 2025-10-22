import { PrismaClient } from '@prisma/client';

declare global {
  var prisma: PrismaClient | undefined;
}

const prismaClientSingleton = () => {
  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });
};

const prisma = globalThis.prisma ?? prismaClientSingleton();

export default prisma;

if (process.env.NODE_ENV !== 'production') {
  globalThis.prisma = prisma;
}

// Утилиты для работы с базой данных
export async function connectDB() {
  try {
    await prisma.$connect();
    console.log('✅ Connected to MySQL database');
    return true;
  } catch (error) {
    console.error('❌ Failed to connect to MySQL:', error);
    return false;
  }
}

export async function disconnectDB() {
  try {
    await prisma.$disconnect();
    console.log('Disconnected from MySQL database');
  } catch (error) {
    console.error('Error disconnecting from MySQL:', error);
  }
}
