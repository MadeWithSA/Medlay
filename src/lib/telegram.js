// Уведомление не обязательно: ошибки не должны ломать оформление заказа
export async function notifyOrder(order) {
  const text = [
    `MEDLAY: новый заказ ${order.number}`,
    `${order.customer.name}, ${order.customer.phone}`,
    `${order.customer.city}, ${order.customer.address}`,
    ...order.items.map((i) => `• ${i.name} × ${i.qty} (${i.alloy}${i.size ? ', ' + i.size : ''})`),
    `Итого: $${order.total_usd}`,
  ].join('\n');
  try {
    if (import.meta.env.DEV) {
      const token = import.meta.env.VITE_TELEGRAM_BOT_TOKEN;
      const chat = import.meta.env.VITE_TELEGRAM_CHAT_ID;
      if (token && chat) {
        await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text }),
        });
      }
      return;
    }
    await fetch('/api/notify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
  } catch (e) {
    console.warn('Telegram:', e.message);
  }
}
