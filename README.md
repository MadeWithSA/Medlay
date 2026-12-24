# MEDLAY — ювелирный сайт на React + Vite + Supabase

Без настроек сайт работает в **демо-режиме**: каталог берётся из `src/data/seedCatalog.js`, корзина, заказы и правки админки хранятся в браузере.

## Разделы сайта
1. Главная `/`: три видео по очереди, факты о нас.
2. Каталог `/catalog`: четыре мира (Ботаника, Мафия, Рим, Ледниковый) с фоном во всю ширину экрана. При наведении (на телефоне по первому касанию) поверх украшения проявляется его отдельный PNG и цена с кнопками. Все изделия с фильтрами: `/catalog/all`.
3. О нас и деревья `/about`: деревья, конкурсы, курс доллара и золота.
4. Корзина `/cart`. 5. Избранное `/favorites`. 6. Профиль `/profile`.

Админка: надпись «© MEDLAY» внизу сайта (адрес `/admin`).

## 1. Запуск в VS Code
1. Установите [Node.js](https://nodejs.org) 20 или новее.
2. VS Code → **File → Open Folder** → `medlay-react`.
3. Terminal → New Terminal:
   ```bash
   npm install
   npm run dev
   ```
4. Откройте http://localhost:5173. Проверка production-сборки: `npm run build && npm run preview`.

## 2. Видео и дополнительные вырезки
| Файл | Куда положить |
|---|---|
| `hero-01-hydrangea.mp4`, `hero-02-mafia-noir.mp4`, `hero-03-royal-baroque.mp4` | `public/assets/videos/` |
| `mafia-ruby-black-diamond-earrings.png`, `mafia-panther-brooch.png`, `mafia-halo-solitaire-ring.png`, `botanical-floral-pendant-hd.png` | `public/assets/collections/extra/` (или в папку коллекции) |

Затем выполните `npm run scan` (также запускается перед `dev` и `build`) и перезапустите сервер. Скрипт покажет, какие файлы найдены и какие названы иначе.

Пока видео нет, первый экран показывает постер с Ken Burns и переключается каждые 8 секунд. Пока нет вырезки, вместо неё стоит заглушка «photo soon».

На телефоне горизонтальное видео обрезается по бокам, поэтому держите главное в центре кадра.

Видео сожмите для веба (H.264, 1080p, желательно до 10–15 МБ). Новые ролики добавляются в `/admin` → «Видео».

## 3. Переменные окружения
Скопируйте `.env.example` в `.env.local`:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co     # Supabase → Project Settings → API
VITE_SUPABASE_ANON_KEY=eyJ...                  # anon / publishable key, НЕ service_role
VITE_ADMIN_PIN=ваш-pin
```

**Важно о безопасности**
- Всё с префиксом `VITE_` видно любому посетителю в коде сайта. PIN — лишь дополнительный экран. Данные защищают роль `admin` и RLS.
- Telegram: локально можно использовать `VITE_TELEGRAM_BOT_TOKEN` и `VITE_TELEGRAM_CHAT_ID`. На Vercel задайте `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID` (без `VITE_`): уведомление отправит функция `api/notify.js`, и токен не попадёт в браузер.
- `/api/notify` принимает запросы без авторизации, поэтому его можно заспамить. Для большого трафика добавьте rate limit или перенесите уведомление в Database Webhook Supabase. Заказы гостей тоже не ограничены по частоте.

Как получить данные бота: создайте его у @BotFather, напишите боту любое сообщение и откройте `https://api.telegram.org/bot<TOKEN>/getUpdates`, там будет `chat.id`.

## 4. Supabase
1. Создайте проект на https://supabase.com.
2. **SQL Editor → New query**, вставьте весь `supabase/schema.sql`, нажмите **Run**.
3. Зарегистрируйтесь на сайте в разделе «Профиль» и подтвердите email.
4. Назначьте себя администратором в SQL Editor:
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```
5. Обновите страницу и откройте `/admin`.
6. В **Authentication → URL Configuration** укажите адрес сайта (Site URL).

Если после запуска схемы вы меняли `seedCatalog.js`, выполните `node scripts/gen-sql-seed.mjs`. Повторный запуск SQL не перезаписывает уже существующие строки.

## 5. Деплой на Vercel через GitHub
1. Создайте пустой репозиторий на GitHub, затем:
   ```bash
   git init
   git add .
   git commit -m "MEDLAY"
   git branch -M main
   git remote add origin https://github.com/USER/medlay-react.git
   git push -u origin main
   ```
2. https://vercel.com → **Add New → Project** → выберите репозиторий (Framework: Vite, output `dist`).
3. Добавьте переменные из раздела 3 в **Environment Variables** и нажмите **Deploy**.
4. После изменения переменных сделайте Redeploy. `vercel.json` уже настроен для React Router.

## Перед открытием продаж
- Цены, веса, караты, чистота и цвет камней в стартовых данных **демонстрационные**. Замените на реальные в `/admin`.
- Номер IGI/GIA пуст намеренно: вносите только настоящие номера.
- Сертификат дерева создаётся со статусом «Ожидает посадки». Породу и GPS вносите после фактической посадки.
- Обещания «DHL», «0% скрытых пошлин» и «IGI/GIA» должны соответствовать реальным условиям магазина.
- Онлайн-оплаты нет: заказ сохраняется, оплату вы согласуете с клиентом.
