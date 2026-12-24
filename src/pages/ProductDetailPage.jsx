import { useState } from 'react';
import { useParams } from 'react-router-dom';
import DiamondLoupe from '../components/DiamondLoupe.jsx';
import ProductCard, { FavButton, Img } from '../components/ProductCard.jsx';
import NotFound from '../components/NotFound.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useUI } from '../context/ToastContext.jsx';
import { useWorld } from '../context/ThemeContext.jsx';
import { useLang } from '../i18n/index.jsx';
import { ALLOYS, priceFor, purityLabel } from '../lib/rates.js';
import { hdImage } from '../lib/supabase.js';
import { completeTheLook, similarAcross } from '../lib/recommendations.js';

function Detail({ product }) {
  const { products, collections, addToCart } = useStore();
  const { rates, money } = useCurrency();
  const { toast, open } = useUI();
  const { t, L, lang } = useLang();
  const isRing = product.type === 'ring';
  const isChain = product.type === 'necklace';
  const [alloy, setAlloy] = useState(product.alloy);
  const [size, setSize] = useState(isRing ? '17' : isChain ? '45 cm' : '');
  const [box, setBox] = useState('classic');
  const [engraving, setEngraving] = useState('');
  const look = completeTheLook(product, products);
  const [pick, setPick] = useState(look[0]?.id);
  const price = priceFor(product, alloy, rates);
  const partner = look.find((p) => p.id === pick);
  const collection = collections.find((c) => c.slug === product.collection);
  // Скидка на комплект действует для предметов одной коллекции (ручные related_ids могут быть из другой)
  const sameSet = partner?.collection === product.collection;

  const options = { alloy, size, box, engraving };
  const buySet = () => {
    if (addToCart(product.id, options) && addToCart(partner.id)) toast(t('added'));
  };

  return (
    <>
      <section className="section pdp">
        <div>
          <DiamondLoupe src={hdImage(product)} alt={L(product, 'name')} />
          <figure className="pdp-scene">
            <img src={collection?.bg} alt={collection?.name} />
            <figcaption>{t('scene_view')} · {collection?.name}</figcaption>
          </figure>
        </div>
        <div className="pdp-info">
          <p className="kicker">{collection?.name}{product.line !== collection?.name && ` · ${product.line}`}</p>
          <h1>{L(product, 'name')}</h1>
          <p className="muted">{L(product, 'desc')}</p>
          <p className="price big num">{money(price.total)}</p>

          <fieldset><legend>{t('choose_metal')}</legend>
            <div className="chips">
              {Object.entries(ALLOYS).map(([k, a]) => (
                <button type="button" key={k} className={alloy === k ? 'on' : ''} onClick={() => setAlloy(k)}><i style={{ background: a.color }} />{a[lang]}</button>
              ))}
            </div>
          </fieldset>
          {(isRing || isChain) && (
            <fieldset><legend>{t(isRing ? 'ring_size' : 'chain_length')}</legend>
              <div className="chips">
                {(isRing ? ['15.5', '16', '16.5', '17', '17.5', '18', '19', '20', '21'] : ['40 cm', '45 cm', '50 cm', '55 cm']).map((s) => (
                  <button type="button" key={s} className={size === s ? 'on' : ''} onClick={() => setSize(s)}>{s}</button>
                ))}
              </div>
            </fieldset>
          )}
          <div className="form grid-2">
            <label>{t('box')}
              <select value={box} onChange={(e) => setBox(e.target.value)}>{['classic', 'velvet', 'wood'].map((b) => <option key={b} value={b}>{t(`box_${b}`)}</option>)}</select>
            </label>
            <label>{t('engraving')}<input maxLength={30} value={engraving} onChange={(e) => setEngraving(e.target.value)} /></label>
          </div>

          <div className="row">
            <button type="button" className="btn btn-world" disabled={!product.in_stock} onClick={() => addToCart(product.id, options) && toast(t('added'))}>{t('add')}</button>
            <FavButton id={product.id} />
            <button type="button" className="btn btn-ghost" onClick={() => open('concierge', { productId: product.id })}>{t('concierge')}</button>
          </div>

          <h4>{t('breakdown')}</h4>
          <dl className="specs num">
            <dt>{purityLabel(ALLOYS[alloy].purity)}: {price.weight} g × ${rates[ALLOYS[alloy].purity]}</dt><dd>{money(price.metal)}</dd>
            <dt>{t('stones_work')}</dt><dd>{money(price.craft)}</dd>
            <dt><b>{t('total')}</b></dt><dd><b>{money(price.total)}</b></dd>
          </dl>
          <h4>{t('certificate')}</h4>
          <dl className="specs">
            <dt>{t('stones')}</dt><dd>{product.stones.map((s) => t(s)).join(', ')}</dd>
            <dt>{t('cut')}</dt><dd>{product.cut}</dd>
            <dt>{t('color')}</dt><dd>{product.color}</dd>
            <dt>{t('clarity')}</dt><dd>{product.clarity}</dd>
            <dt>{t('carat')}</dt><dd>{product.carat} ct</dd>
            <dt>{t('cert_no')}</dt><dd>{product.cert_no || t('cert_later')}</dd>
          </dl>
        </div>
      </section>

      {look.length > 0 && (
        <section className="section">
          <h2>{t('look_title')}</h2>
          <div className="bundle glass">
            <Img src={product.image} alt={L(product, 'name')} />
            <span>+</span>
            {partner && <Img src={partner.image} alt={L(partner, 'name')} />}
            <div>
              <select value={pick} onChange={(e) => setPick(e.target.value)}>{look.map((p) => <option key={p.id} value={p.id}>{L(p, 'name')}</option>)}</select>
              {partner && <p className="num">{t('set_total')}: <b>{money((price.total + Number(partner.base_price_usd)) * (sameSet ? 0.95 : 1))}</b></p>}
              <button type="button" className="btn btn-world" disabled={!partner} onClick={buySet}>{sameSet ? t('buy_set') : t('add')}</button>
            </div>
          </div>
          <div className="grid">{look.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}
      <section className="section">
        <h2>{t('similar_title')}</h2>
        <div className="grid">{similarAcross(product, products).map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </section>
    </>
  );
}

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { products } = useStore();
  const product = products.find((p) => p.slug === slug);
  useWorld(product?.collection);
  // key сбрасывает выбор металла и размера при переходе к другому изделию
  return product ? <Detail key={product.id} product={product} /> : <NotFound />;
}
