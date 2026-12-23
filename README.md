# MEDLAY — Haute Joaillerie (`medlay-react`)

Многостраничный React + Vite + Supabase сайт высокого ювелирного сегмента с **полным отказом от болотных цветов**: Light Mode («Porcelain Gallery & Champagne Gold») и Dark Mode («Velvet Obsidian & Liquid Gold»), 3 языками (`RU / UZ / EN`), живыми курсами валют и проб золота, последовательным видео-плейлистом на первом экране, интерактивными панорамами и админ-панелью.

## 1. Запуск в VS Code
```bash
cd medlay-react
npm install
npm run dev
```
Открой `http://localhost:5174/`.

## 2. Видео и дополнительные вырезки
- Все **3 видео** уже лежат в `public/assets/videos/`:
  - `hero-01-hydrangea.mp4`
  - `hero-02-mafia-noir.mp4`
  - `hero-03-royal-baroque.mp4`
- 4 дополнительные крупные вырезки можно положить в `public/assets/collections/extra/`:
  - `mafia-ruby-black-diamond-earrings.png`
  - `mafia-panther-brooch.png`
  - `mafia-halo-solitaire-ring.png`
  - `botanical-floral-pendant-hd.png`
  *(пока файлов нет, приложение автоматически показывает безопасные fallback-вырезки и Ken Burns poster-кадры).*

## 3. Переменные окружения (`.env`)
Скопируй `.env.example` → `.env` и заполни:
```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
VITE_ADMIN_PIN=0000
VITE_TELEGRAM_BOT_TOKEN=
VITE_TELEGRAM_CHAT_ID=
```

## 4. Настройка Supabase
1. Открой Supabase SQL Editor и выполни [`supabase/schema.sql`](supabase/schema.sql).
2. Создаются 12 таблиц с RLS, Storage-бакеты (`jewelry-media`, `hero-videos`), Realtime и seed-данные.
3. Зарегистрируй свой аккаунт на `/profile`, затем выдай роль админа:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE id = '<YOUR_USER_UUID>';
   ```
4. Также доступен вход в `/admin` по PIN из `VITE_ADMIN_PIN` (пароль НЕ хардкодится в исходниках).

## 5. Деплой на Vercel через GitHub
1. Запушь папку `medlay-react` в GitHub-репозиторий.
2. На Vercel выбери Root Directory: `medlay-react`, Build Command: `npm run build`, Output Directory: `dist`.
3. Добавь те же `VITE_*` переменные окружения в Settings → Environment Variables.
4. `vercel.json` уже содержит SPA rewrite на `/index.html` для `BrowserRouter`.
