import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { useLang } from '../i18n/index.jsx';
import { useCurrency } from '../context/CurrencyContext.jsx';

const LANGS = [
  { code: 'ru', short: 'RU', label: 'Русский', flag: 'RU' },
  { code: 'uz', short: 'UZ', label: 'O‘zbekcha', flag: 'UZ' },
  { code: 'en', short: 'EN', label: 'English', flag: 'EN' },
];

const CURRENCIES = [
  { code: 'UZS', short: 'UZS', symbol: 'сўм', label: 'Uzbek Som' },
  { code: 'USD', short: 'USD', symbol: '$', label: 'US Dollar' },
  { code: 'AED', short: 'AED', symbol: 'د.إ', label: 'UAE Dirham' },
];

function SwitcherMenu({ icon, valueLabel, ariaLabel, items, activeValue, onSelect, align = 'right' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={`switcher ${open ? 'open' : ''}`} ref={ref}>
      <button
        type="button"
        className="switcher-btn"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((o) => !o)}
      >
        {icon}
        <span className="switcher-val">{valueLabel}</span>
        <ChevronDown size={12} className="switcher-chev" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className={`switcher-menu ${align}`}
            role="listbox"
            aria-label={ariaLabel}
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
          >
            {items.map((item) => {
              const active = item.value === activeValue;
              return (
                <button
                  type="button"
                  key={item.value}
                  role="option"
                  aria-selected={active}
                  className={`switcher-opt ${active ? 'on' : ''}`}
                  onClick={() => {
                    onSelect(item.value);
                    setOpen(false);
                  }}
                >
                  <span className="switcher-opt-badge">{item.badge}</span>
                  <span className="switcher-opt-label">{item.label}</span>
                  {active && <Check size={14} className="switcher-opt-check" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function LangCurrencySwitchers() {
  const { lang, setLang, t } = useLang();
  const { currency, setCurrency } = useCurrency();
  const curLang = LANGS.find((l) => l.code === lang) || LANGS[0];
  const curCur = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];

  return (
    <div className="switcher-group" role="group" aria-label={`${t('lang_label')} / ${t('currency_label')}`}>
      <SwitcherMenu
        icon={<Globe size={13} className="switcher-ico" />}
        valueLabel={curLang.short}
        ariaLabel={t('lang_label')}
        activeValue={lang}
        onSelect={setLang}
        items={LANGS.map((l) => ({ value: l.code, badge: l.flag, label: l.label }))}
      />
      <span className="switcher-sep" aria-hidden="true" />
      <SwitcherMenu
        icon={<span className="switcher-sym">{curCur.symbol === 'сўм' ? '' : curCur.symbol}</span>}
        valueLabel={curCur.short}
        ariaLabel={t('currency_label')}
        activeValue={currency}
        onSelect={setCurrency}
        items={CURRENCIES.map((c) => ({ value: c.code, badge: c.symbol, label: `${c.code} · ${c.label}` }))}
      />
    </div>
  );
}
