// Хранилище активных SSE соединений
const connections = new Map<string, ReadableStreamDefaultController>();

// Функция для отправки события всем подключенным клиентам
export function broadcastUpdate(data: any) {
  const message = `data: ${JSON.stringify(data)}\n\n`;

  connections.forEach((controller, id) => {
    try {
      controller.enqueue(new TextEncoder().encode(message));
    } catch (error) {
      // Соединение закрыто, удаляем из списка
      connections.delete(id);
    }
  });
}

// Добавление нового соединения
export function addConnection(id: string, controller: ReadableStreamDefaultController) {
  connections.set(id, controller);
}

// Удаление соединения
export function removeConnection(id: string) {
  connections.delete(id);
}

// Получение количества активных соединений
export function getConnectionCount() {
  return connections.size;
}

// Helper функция для отправки обновлений из других API endpoints
export function sendSSEUpdate(type: string, data: any) {
  broadcastUpdate({
    type,
    data,
    timestamp: new Date().toISOString()
  });
}
