import { NextRequest, NextResponse } from 'next/server';
import { sendSSEUpdate } from '../../../lib/sse-manager';

export async function POST(request: NextRequest) {
  try {
    const { type, data, connectionId } = await request.json();

    // Обрабатываем различные типы обновлений
    switch (type) {
      case 'marker:create':
        sendSSEUpdate('marker:new', data);
        break;

      case 'marker:update':
        sendSSEUpdate('marker:update', data);
        break;

      case 'marker:delete':
        sendSSEUpdate('marker:delete', data);
        break;

      case 'marker:confirm':
        sendSSEUpdate('marker:confirmation', data);
        break;

      case 'user:location':
        sendSSEUpdate('user:location', {
          ...data,
          connectionId
        });
        break;

      default:
        sendSSEUpdate(type, data);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error processing update:', error);
    return NextResponse.json(
      { error: 'Failed to process update' },
      { status: 500 }
    );
  }
}
