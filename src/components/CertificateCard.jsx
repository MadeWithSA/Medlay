import { Copy, Printer, MapPin } from 'lucide-react';
import { useUI } from '../context/ToastContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function CertificateCard({ cert }) {
  const { toast } = useUI();
  const { t } = useLang();
  const planted = cert.status ? cert.status === 'planted' : true;
  const hasGps = cert.lat != null && cert.lng != null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/trees?cert=${cert.number}`);
      toast(t('copied'));
    } catch { toast(t('error')); }
  };
  const print = (e) => {
    const card = e.currentTarget.closest('.cert');
    if (!card) return;
    card.classList.add('printing');
    const done = () => {
      card.classList.remove('printing');
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 500);
  };
  return (
    <article className="cert">
      <p className="kicker">MEDLAY Forest</p>
      <h3 className="num">{cert.number}</h3>
      {cert.holder && <p>{cert.holder}</p>}
      <dl className="specs">
        <dt>{t('species')}</dt><dd>{cert.species || '—'}</dd>
        <dt>{t('gps')}</dt>
        <dd className="num">
          {hasGps ? <a href={`https://maps.google.com/?q=${cert.lat},${cert.lng}`} target="_blank" rel="noreferrer"><MapPin size={13} /> {cert.lat}, {cert.lng}</a> : '—'}
        </dd>
      </dl>
      <p className="muted small">{t(planted ? 'tree_planted' : 'tree_pending')}</p>
      <div className="row no-print">
        <button type="button" className="btn btn-ghost btn-sm" onClick={copy}><Copy size={14} /> {t('copy_link')}</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={print}><Printer size={14} /> {t('print')}</button>
      </div>
    </article>
  );
}
