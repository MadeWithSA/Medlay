// Приоритет «якорных» изделий внутри каждого стиля
const PRIORITY = {
  'mafia-noir': ['maf-01', 'maf-08', 'maf-02', 'maf-05', 'maf-03', 'maf-04', 'maf-07', 'maf-09', 'maf-06'],
  botanical: ['bot-06', 'bot-04', 'bot-03', 'bot-07', 'bot-10', 'bot-08', 'bot-05', 'bot-09', 'bot-01', 'bot-02', 'bot-11'],
  'royal-baroque': ['bar-04', 'bar-05', 'bar-01', 'bar-06', 'bar-09', 'bar-02', 'bar-03', 'bar-08', 'bar-07', 'bar-10'],
  'midnight-glacier': ['glac-03', 'glac-04', 'glac-05', 'glac-09', 'glac-06', 'glac-08', 'glac-10', 'glac-01', 'glac-07', 'glac-02'],
  tropical: ['trop-01', 'trop-06', 'trop-02', 'trop-03', 'trop-05', 'trop-04'],
};

// Завершить образ: сначала ручные related_ids из админки, затем тот же стиль, дополняющие типы впереди
export function completeTheLook(product, all, limit = 6) {
  const manual = (product.related_ids || []).map((id) => all.find((p) => p.id === id)).filter(Boolean);
  const order = PRIORITY[product.collection] || [];
  const rank = (p) => {
    const i = order.indexOf(p.id);
    return (i < 0 ? 50 : i) + (p.type === product.type ? 100 : 0) - (p.line === product.line && product.collection === 'botanical' ? 20 : 0);
  };
  const auto = all
    .filter((p) => p.collection === product.collection && p.id !== product.id && p.in_stock && !manual.includes(p))
    .sort((a, b) => rank(a) - rank(b));
  return [...manual, ...auto].slice(0, limit);
}

// Похожие по форме и камням из других коллекций
export function similarAcross(product, all, limit = 4) {
  const score = (p) =>
    (p.type === product.type ? 4 : 0) +
    p.stones.filter((s) => product.stones.includes(s)).length * 2 -
    Math.abs(p.base_price_usd - product.base_price_usd) / 5000;
  return all.filter((p) => p.collection !== product.collection && p.in_stock).sort((a, b) => score(b) - score(a)).slice(0, limit);
}
