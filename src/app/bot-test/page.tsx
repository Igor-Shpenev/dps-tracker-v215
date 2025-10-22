'use client';

import { useState } from 'react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Loader2, Bot, CheckCircle, XCircle, Info } from 'lucide-react';

export default function BotTestPage() {
  const [loading, setLoading] = useState(false);
  const [webhookInfo, setWebhookInfo] = useState<any>(null);
  const [error, setError] = useState('');

  const checkWebhook = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/telegram-auth');
      const data = await response.json();
      setWebhookInfo(data);
    } catch (err) {
      setError('Ошибка при проверке webhook');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="w-6 h-6" />
            Тестирование Telegram бота
          </CardTitle>
          <CardDescription>
            Проверка настроек и статуса бота для авторизации
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Инструкции */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <Info className="w-5 h-5 text-blue-600 mt-0.5" />
              <div className="space-y-2">
                <p className="font-semibold text-blue-900">Как использовать бота:</p>
                <ol className="list-decimal list-inside space-y-1 text-sm text-blue-800">
                  <li>Откройте Telegram и найдите бота @YourDPSBot</li>
                  <li>Отправьте команду /start</li>
                  <li>Нажмите на кнопку авторизации в сообщении бота</li>
                  <li>Вы будете перенаправлены на страницу авторизации</li>
                </ol>
              </div>
            </div>
          </div>

          {/* Кнопка проверки */}
          <div>
            <Button
              onClick={checkWebhook}
              disabled={loading}
              className="w-full sm:w-auto"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Проверка...
                </>
              ) : (
                'Проверить статус webhook'
              )}
            </Button>
          </div>

          {/* Результаты проверки */}
          {webhookInfo && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Информация о webhook</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Статус */}
                <div className="flex items-center gap-2">
                  {webhookInfo.ok ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600" />
                  )}
                  <span className="font-semibold">
                    Статус: {webhookInfo.ok ? 'Активен' : 'Ошибка'}
                  </span>
                </div>

                {/* Webhook информация */}
                {webhookInfo.webhook && (
                  <div className="space-y-2 text-sm">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <span className="text-gray-600">URL:</span>
                        <p className="font-mono text-xs break-all">
                          {webhookInfo.webhook.url || 'Не установлен'}
                        </p>
                      </div>
                      <div>
                        <span className="text-gray-600">Ожидающих обновлений:</span>
                        <p>{webhookInfo.webhook.pending_update_count}</p>
                      </div>
                    </div>

                    {webhookInfo.webhook.last_error_message && (
                      <div className="bg-red-50 border border-red-200 rounded p-2">
                        <p className="text-red-800 text-sm">
                          Последняя ошибка: {webhookInfo.webhook.last_error_message}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Конфигурация */}
                {webhookInfo.config && (
                  <div className="border-t pt-4">
                    <p className="font-semibold mb-2">Конфигурация:</p>
                    <div className="space-y-1 text-sm">
                      <div>
                        <span className="text-gray-600">Бот:</span> @{webhookInfo.config.bot_username}
                      </div>
                      <div>
                        <span className="text-gray-600">Домен:</span> {webhookInfo.config.domain}
                      </div>
                      <div>
                        <span className="text-gray-600">Порт:</span> {webhookInfo.config.port}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Ошибка */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-800">{error}</p>
            </div>
          )}

          {/* Ссылка на бота */}
          <div className="border-t pt-4">
            <a
              href="https://t.me/YourDPSBot"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 transition-colors"
            >
              <Bot className="w-5 h-5" />
              Открыть бота в Telegram
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
