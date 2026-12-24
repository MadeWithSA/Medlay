import { useState } from 'react';
import { useCurrency } from '../../context/CurrencyContext.jsx';
import { useUI } from '../../context/ToastContext.jsx';

const FIELDS = [['UZS', 'UZS за 1 USD'], ['AED', 'AED за 1 USD'], ['585', 'Au 585, $/г'], ['750', 'Au 750, $/г'], ['916', 'Au 916, $/г'], ['999', 'Au 999, $/г'], ['pt950', 'Pt 950, $/г']];
const OUNCE = 31.1035;
const round = (n) => Math.round(n * 100) / 100;

export default function RatesAdmin() {
  const { rates, saveRates } = useCurrency();
  const { toast } = useUI();
  const [form, setForm] = useState(rates);
  const [busy, setBusy] = useState(false);

  // Подставляет свежие значения в форму; публикуются они только по «Сохранить»
  const fetchSpot = async () => {
    setBusy(true);
    const next = { ...form };
    const got = [];
    const json = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(r.status); return r.json(); };
    try {
      const fx = await json('https://open.er-api.com/v6/latest/USD');
      next.UZS = round(fx.rates.UZS); next.AED = fx.rates.AED; got.push('валюты');
    } catch { /* источник недоступен */ }
    try {
      const gold = (await json('https://api.gold-api.com/price/XAU')).price / OUNCE;
      next['585'] = round(gold * 0.585); next['750'] = round(gold * 0.75); next['916'] = round(gold * 0.916); next['999'] = round(gold * 0.999); got.push('золото');
    } catch { /* источник недоступен */ }
    try {
      next.pt950 = round(((await json('https://api.gold-api.com/price/XPT')).price / OUNCE) * 0.95); got.push('платина');
    } catch { /* источник недоступен */ }
    setForm(next);
    toast(got.length ? `Получено: ${got.join(', ')}. Проверьте и сохраните` : 'Источники недоступны, введите вручную');
    setBusy(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    const clean = Object.fromEntries(FIELDS.map(([k]) => [k, Number(form[k])]));
    if (Object.values(clean).some((v) => !(v > 0))) { toast('Все курсы должны быть больше нуля'); return; }
    try { await saveRates(clean); toast('Курсы сохранены'); } catch (err) { toast(err.message); }
  };

  return (
    <form className="form glass admin-form narrow" onSubmit={submit}>
      {FIELDS.map(([k, label]) => <label key={k}>{label}<input type="number" step="any" min="0" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></label>)}
      <div className="row">
        <button className="btn btn-gold">Сохранить</button>
        <button type="button" className="btn btn-ghost" disabled={busy} onClick={fetchSpot}>Подтянуть свежий курс</button>
      </div>
      <p className="muted small">UZS берётся из рыночного API и может отличаться от курса ЦБ РУз.</p>
    </form>
  );
}
