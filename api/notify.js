// Vercel Function: токен бота остаётся на сервере и не попадает в браузер.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return res.status(204).end();
  const text = String(req.body?.text || '').slice(0, 1500);
  if (!text) return res.status(400).end();
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text }),
  });
  return res.status(r.ok ? 200 : 502).end();
}
