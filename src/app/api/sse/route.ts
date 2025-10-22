import { NextRequest } from 'next/server';
import { addConnection, removeConnection } from '../../../lib/sse-manager';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const city = searchParams.get('city') || 'all';
  const userId = searchParams.get('userId');

  // Создаем уникальный ID для соединения
  const connectionId = `${Date.now()}-${Math.random()}`;

  // Создаем ReadableStream для SSE
  const stream = new ReadableStream({
    start(controller) {
      // Сохраняем контроллер для последующей отправки сообщений
      addConnection(connectionId, controller);

      // Отправляем начальное сообщение
      const welcomeMessage = `data: ${JSON.stringify({
        type: 'connected',
        connectionId,
        city,
        timestamp: new Date().toISOString()
      })}\n\n`;
      controller.enqueue(new TextEncoder().encode(welcomeMessage));

      // Отправляем heartbeat каждые 30 секунд
      const heartbeatInterval = setInterval(() => {
        try {
          const heartbeat = `data: ${JSON.stringify({
            type: 'heartbeat',
            timestamp: new Date().toISOString()
          })}\n\n`;
          controller.enqueue(new TextEncoder().encode(heartbeat));
        } catch (error) {
          clearInterval(heartbeatInterval);
          removeConnection(connectionId);
        }
      }, 30000);

      // Обработка закрытия соединения
      request.signal.addEventListener('abort', () => {
        clearInterval(heartbeatInterval);
        removeConnection(connectionId);
        controller.close();
      });
    },

    cancel() {
      // Очистка при закрытии соединения
      removeConnection(connectionId);
    }
  });

  // Возвращаем SSE response с правильными заголовками
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no', // Важно для nginx!
    },
  });
}
