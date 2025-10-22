
                                                               ║
             🚀 DPS TRACKER v214 - DEPLOYMENT                 ║
                                                               ║

 СТАТУС: Production Ready




  Домен:          dpstracker.ru
  Порт:           10000
  Путь:           /var/www/dps_user/data/www/dpstracker.ru
  Пользователь:   dps_user
  
  База данных:    MySQL (dps_bd)
  DB User:        dps_bd_user
  DB Password:    uC4rZ1tY7dTyG235S
  Таблиц:         11
  Достижений:     10



 БЫСТРАЯ УСТАНОВКА (3 ШАГА)

  1. Распаковать:
     unzip dps-tracker-v214.zip
     cd deploy-v214

  2. Запустить установку:
     bash install.sh

  3. Проверить:
     bash diagnose.sh

  ✅ Готово! Приложение доступно на https://dpstracker.ru




  📖 РАЗВЕРТЫВАНИЕ-v214.md      - Полная инструкция
  ⚡ QUICK-START-v214.md         - Быстрый старт
  📝 КОМАНДЫ-v214.txt            - Шпаргалка команд
  📋 README-DEPLOY-v214.md       - Развертывание
  🗄️ MYSQL-SETUP.md              - Настройка MySQL



 ЧТО ВКЛЮЧЕНО

  ✅ Production build (.next папка)
  ✅ Все исходные файлы (src/)
  ✅ MySQL схема и миграции (prisma/)
  ✅ Deployment скрипты (scripts/)
  ✅ Автоматическая установка (install.sh)
  ✅ Быстрая установка (quick-install.sh)
  ✅ Полная диагностика (diagnose.sh)
  ✅ WebSocket сервер (server/)
  ✅ PM2 конфигурация (ecosystem.config.js)
  ✅ Production окружение (.env.production)




  install.sh         - Полная автоматическая установка
  quick-install.sh   - Быстрая установка
  diagnose.sh        - Диагностика системы




  ✅ Остановка процессов на порту 10000
  ✅ Резервное копирование старой версии
  ✅ Проверка системных зависимостей
  ✅ Копирование файлов в рабочую директорию
  ✅ Настройка MySQL базы данных
  ✅ Установка зависимостей (production)
  ✅ Применение миграций (11 таблиц)
  ✅ Инициализация данных (10 достижений)
  ✅ Настройка Telegram webhook
  ✅ Запуск через PM2
  ✅ Полная диагностика




  PM2:
    pm2 status              # Статус процессов
    pm2 logs                # Логи
    pm2 restart all         # Перезапуск

  База данных:
    npm run db:studio       # Prisma Studio
    mysql -udps_bd_user -puC4rZ1tY7dTyG235S dps_bd

  Проверка:
    curl http://localhost:10000/api/health
    curl https://dpstracker.ru/api/health



 РЕШЕНИЕ ПРОБЛЕМ

  Порт занят:
    sudo kill -9 $(sudo lsof -ti:10000)
    pm2 delete all
    bash install.sh

  MySQL не подключается:
    sudo systemctl restart mysql
    mysql -udps_bd_user -puC4rZ1tY7dTyG235S dps_bd

  Webhook не работает:
    curl "https://api.telegram.org/bot8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY/getWebhookInfo"



 ВАЖНО

  ❌ НЕ запускать от root!
  ✅ Использовать пользователя: dps_user
  
  ❌ НЕ использовать npm install без --production
  ✅ Всегда: npm install --production --legacy-peer-deps
  
  ❌ НЕ удалять папку .next
  ✅ Production build уже включен в архив




  1. Запустите диагностику:   bash diagnose.sh
  2. Проверьте логи:          pm2 logs
  3. Проверьте MySQL:         mysql -udps_bd_user -p dps_bd
  4. Проверьте процессы:      pm2 status



 ЧЕКЛИСТ УСПЕШНОЙ УСТАНОВКИ

  [ ] PM2 процессы запущены (2 процесса)
  [ ] Порт 10000 занят приложением
  [ ] MySQL подключение работает
  [ ] В базе 11 таблиц
  [ ] 10 достижений в таблице achievements
  [ ] Приложение открывается: https://dpstracker.ru
  [ ] Health endpoint работает
  [ ] Telegram webhook настроен
  [ ] Бот отвечает на /start
  [ ] Диагностика прошла успешно




