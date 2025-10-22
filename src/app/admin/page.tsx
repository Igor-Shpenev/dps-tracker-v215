'use client';

import { useState, useEffect } from 'react';
import { Users, Activity, MessageSquare, TrendingUp, Clock, UserCheck, Send, BarChart3, Eye } from 'lucide-react';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Badge } from '../../components/ui/badge';
import { toast } from 'sonner';

interface UserStats {
  totalUsers: number;
  activeToday: number;
  activeWeek: number;
  activeMonth: number;
  newToday: number;
  newWeek: number;
  returningUsers: number;
}

interface User {
  id: string;
  username: string;
  firstName: string;
  lastName?: string;
  telegramId?: string;
  lastActive?: Date;
  createdAt: Date;
  markersCount: number;
  level: number;
}

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [stats, setStats] = useState<UserStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Авторизация админа
  const handleAdminLogin = () => {
    // Используем пароль из .env.production
    const ADMIN_PASSWORD = 'dps_admin_2025_secure'; // Захардкодим для надежности

    console.log('Attempting admin login...'); // Для отладки

    if (adminPassword === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      localStorage.setItem('adminAuth', 'true');
      loadStats();
      loadUsers();
      toast.success('Добро пожаловать в админ-панель!');
    } else {
      toast.error('Неверный пароль');
      console.error('Invalid password attempt'); // Для отладки
    }
  };

  // Добавим обработку Enter для поля пароля
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleAdminLogin();
    }
  };

  // Проверка авторизации при загрузке
  useEffect(() => {
    const isAuth = localStorage.getItem('adminAuth') === 'true';
    if (isAuth) {
      setIsAuthenticated(true);
      loadStats();
      loadUsers();
    }
  }, []);

  // Загрузка статистики
  const loadStats = async () => {
    try {
      const response = await fetch('/api/admin/stats');
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  // Загрузка пользователей
  const loadUsers = async () => {
    try {
      const response = await fetch('/api/admin/users');
      if (response.ok) {
        const data = await response.json();
        setUsers(data.users);
      }
    } catch (error) {
      console.error('Error loading users:', error);
    }
  };

  // Отправка сообщения от имени бота
  const sendBotMessage = async () => {
    if (!message.trim() || selectedUsers.length === 0) {
      toast.error('Выберите пользователей и введите сообщение');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/admin/send-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userIds: selectedUsers,
          message: message.trim()
        })
      });

      if (response.ok) {
        const data = await response.json();
        toast.success(`Сообщение отправлено ${data.sent} пользователям`);
        setMessage('');
        setSelectedUsers([]);
      } else {
        toast.error('Ошибка отправки сообщения');
      }
    } catch (error) {
      toast.error('Ошибка отправки сообщения');
    } finally {
      setLoading(false);
    }
  };

  // Выбор/снятие выбора пользователя
  const toggleUserSelection = (userId: string) => {
    setSelectedUsers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  // Выбрать всех
  const selectAll = () => {
    if (selectedUsers.length === users.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(users.map(u => u.id));
    }
  };

  // Форма авторизации
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Card className="w-full max-w-md p-6">
          <div className="text-center mb-6">
            <div className="flex justify-center mb-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-950 rounded-full">
                <Users className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              Админ-панель
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              Введите пароль администратора для доступа
            </p>
          </div>

          <div className="space-y-4">
            <Input
              type="password"
              placeholder="Пароль"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              onKeyPress={handleKeyPress}
              className="w-full"
              autoFocus
            />
            <Button
              onClick={handleAdminLogin}
              className="w-full"
            >
              Войти
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Админ-панель</h1>
            <p className="text-gray-600 dark:text-gray-400">Управление DPS Tracker</p>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setIsAuthenticated(false);
              localStorage.removeItem('adminAuth');
            }}
          >
            Выйти
          </Button>
        </div>

        {/* Statistics Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                  <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Всего пользователей</p>
                  <p className="text-2xl font-bold">{stats.totalUsers}</p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
                  <Activity className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Активных сегодня</p>
                  <p className="text-2xl font-bold">{stats.activeToday}</p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Новых за неделю</p>
                  <p className="text-2xl font-bold">{stats.newWeek}</p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                  <UserCheck className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Возвращающихся</p>
                  <p className="text-2xl font-bold">{stats.returningUsers}</p>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Activity Stats */}
        {stats && (
          <Card className="p-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Активность пользователей
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Сегодня</p>
                <p className="text-3xl font-bold text-blue-600">{stats.activeToday}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {((stats.activeToday / stats.totalUsers) * 100).toFixed(1)}% от всех
                </p>
              </div>
              <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">За неделю</p>
                <p className="text-3xl font-bold text-green-600">{stats.activeWeek}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {((stats.activeWeek / stats.totalUsers) * 100).toFixed(1)}% от всех
                </p>
              </div>
              <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">За месяц</p>
                <p className="text-3xl font-bold text-purple-600">{stats.activeMonth}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {((stats.activeMonth / stats.totalUsers) * 100).toFixed(1)}% от всех
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Bot Messaging */}
        <Card className="p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            Отправить сообщение от имени бота
          </h2>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Выбрано: <span className="font-bold">{selectedUsers.length}</span> из {users.length}
              </p>
              <Button variant="outline" size="sm" onClick={selectAll}>
                {selectedUsers.length === users.length ? 'Снять все' : 'Выбрать всех'}
              </Button>
            </div>

            <Textarea
              placeholder="Введите сообщение для пользователей..."
              value={message}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setMessage(e.target.value)}
              rows={4}
              className="resize-none"
            />

            <Button
              onClick={sendBotMessage}
              disabled={loading || selectedUsers.length === 0 || !message.trim()}
              className="w-full"
            >
              <Send className="w-4 h-4 mr-2" />
              {loading ? 'Отправка...' : `Отправить ${selectedUsers.length} пользователям`}
            </Button>
          </div>
        </Card>

        {/* Users List */}
        <Card className="p-6">
          <h2 className="text-xl font-bold mb-4">Пользователи</h2>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {users.map((user) => (
              <div
                key={user.id}
                onClick={() => toggleUserSelection(user.id)}
                className={`p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                  selectedUsers.includes(user.id)
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">
                        {user.firstName} {user.lastName || ''}
                      </p>
                      {user.username && (
                        <Badge variant="outline">@{user.username}</Badge>
                      )}
                      <Badge variant="secondary">Level {user.level}</Badge>
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-sm text-gray-600 dark:text-gray-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {user.lastActive ? new Date(user.lastActive).toLocaleDateString('ru-RU') : 'Никогда'}
                      </span>
                      <span>{user.markersCount} меток</span>
                      <span className="text-xs">
                        Регистрация: {new Date(user.createdAt).toLocaleDateString('ru-RU')}
                      </span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <input
                      type="checkbox"
                      checked={selectedUsers.includes(user.id)}
                      onChange={() => {}}
                      className="w-5 h-5 rounded border-gray-300"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
