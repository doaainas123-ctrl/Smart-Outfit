/**
 * BrandsScreen — every brand in one place (opened from "See all brands"
 * under the sliding line on Home, or from the Categories menu).
 *
 *  - Search by the English or the Arabic name.
 *  - Filter by type: all, high street, sport, luxury (the `tier` in shops.js).
 *  - Each card opens the brand's own website in a new tab.
 */
import { useState } from 'react';
import BrandCard from '../components/BrandCard.jsx';
import { SHOPS } from '../data/shops.js';
import { useLang } from '../i18n/LanguageContext.jsx';

const TIERS = ['all', 'street', 'sport', 'luxury'];

export default function BrandsScreen({ onNavigate }) {
  const { t, ar } = useLang();
  const [query, setQuery] = useState('');
  const [tier, setTier] = useState('all');

  const words = query.trim().toLowerCase();
  const shown = SHOPS.filter((shop) => (tier === 'all' || shop.tier === tier)
    && (!words || shop.name.toLowerCase().includes(words) || shop.ar.includes(query.trim())));
  const count = (key) => (key === 'all' ? SHOPS.length : SHOPS.filter((shop) => shop.tier === key).length);

  return (
    <section className="screen brands-screen">
      <div>
        <h1 className="h1">{t('br.title')}</h1>
        <p className="muted" style={{ margin: '6px 0 0' }}>{t('br.lead', { n: SHOPS.length })}</p>
      </div>

      {/* search + type filter */}
      <div className="row" style={{ alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <input className="input" type="search" style={{ flex: '1 1 240px', maxWidth: 360 }} value={query}
          onChange={(event) => setQuery(event.target.value)} placeholder={t('br.search')} aria-label={t('br.search')} />
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }} role="group" aria-label={t('br.filter')}>
          {TIERS.map((key) => (
            <button key={key} type="button" className={`brand-filter ${tier === key ? 'is-on' : ''}`}
              aria-pressed={tier === key} onClick={() => setTier(key)}>
              {key === 'all' ? t('br.all') : t(`shop.tier.${key}`)} · {count(key)}
            </button>
          ))}
        </div>
      </div>

      {shown.length ? (
        <div className="brand-grid">
          {shown.map((shop) => <BrandCard key={shop.name} shop={shop} ar={ar} />)}
        </div>
      ) : (
        <p className="muted" style={{ textAlign: 'center', padding: '24px 0' }}>{t('br.none')}</p>
      )}

      <div className="card row-between" style={{ gap: 16, flexWrap: 'wrap' }}>
        <p style={{ margin: 0 }}>{t('br.found')}</p>
        <button type="button" className="btn btn-primary" onClick={() => onNavigate('Bag')}>{t('home.shop.cta')}</button>
      </div>
    </section>
  );
}
