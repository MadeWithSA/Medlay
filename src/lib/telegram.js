export async function sendTelegramOrderAlert(order, currencyLabel = 'UZS') {
  const token = import.meta.env.VITE_TELEGRAM_BOT_TOKEN;
  const chatId = import.meta.env.VITE_TELEGRAM_CHAT_ID;
  if (!token || !chatId) return false;

  const lines = [
    `💎 *Новый заказ MEDLAY*`,
    `ID: \`${order.order_number}\``,
    `Клиент: ${order.customer_name}`,
    `Телефон: ${order.customer_phone}`,
    `Город: ${order.customer_city}`,
    `Доставка: ${order.delivery_method}`,
    `Сумма: *$${order.total_usd}* (${currencyLabel})`,
    `Дерево: \`${order.tree_cert_code || '-'}\``,
  ];

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join('\n'),
        parse_mode: 'Markdown',
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
