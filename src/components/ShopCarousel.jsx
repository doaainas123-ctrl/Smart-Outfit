/**
 * ShopCarousel — the shops in the Home hero.
 *
 * Five shops at a time: one big tile in the middle with two small tiles on
 * each side. Every 7 seconds the line moves on by one shop, so a new brand
 * takes the big middle spot together with a new friendly invitation line.
 * Hovering or focusing pauses it; the arrows step by hand; clicking a small
 * tile brings that shop to the middle; the big tile opens the shop's own
 * website in a new tab.
 *
 * The brand image is the shop's own site icon, loaded live from its domain
 * (nothing is copied into the project); if it fails, the first letter shows.
 */
import { useEffect, useState } from 'react';
import { SHOPS } from '../data/shops.js';
import { useLang } from '../i18n/LanguageContext.jsx';

const INTERVAL = 7000;
const INVITES = 6;
const icon = (shop, size) => `https://www.google.com/s2/favicons?domain=${new URL(shop.url).hostname}&sz=${size}`;

function Logo({ shop, size }) {
  return (
    <span className="shop-logo">
      <span className="shop-mono" aria-hidden="true">{shop.name.replace(/[^A-Za-z]/g, '').slice(0, 1)}</span>
      {/* hidden until it has loaded, so a slow or blocked icon never shows a broken image */}
      <img src={icon(shop, size)} alt="" loading="lazy" style={{ opacity: 0 }}
        onLoad={(event) => { event.currentTarget.style.opacity = 1; }}
        onError={(event) => { event.currentTarget.style.display = 'none'; }} />
    </span>
  );
}

export default function ShopCarousel() {
  const { t, ar } = useLang();
  const count = SHOPS.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const at = (offset) => SHOPS[(index + offset + count) % count];
  const step = (by) => setIndex((current) => (current + by + count) % count);

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => { if (!document.hidden) step(1); }, INTERVAL);
    return () => clearInterval(timer);
  }, [paused]);   // eslint-disable-line react-hooks/exhaustive-deps

  const big = at(0);
  const name = (shop) => (ar ? shop.ar : shop.name);
  const small = (offset, area) => {
    const shop = at(offset);
    return (
      <button key={`${area}-${shop.name}`} type="button" className="shop-card shop-small" style={{ gridArea: area }}
        onClick={() => step(offset)} title={name(shop)}>
        <Logo shop={shop} size={64} />
        <span className="shop-name">{name(shop)}</span>
      </button>
    );
  };

  return (
    <section className="shop-hero" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="shop-stage">
        {small(-2, 'a')}
        {small(-1, 'b')}
        <a key={`big-${big.name}`} className="shop-card shop-big" style={{ gridArea: 'big' }}
          href={big.url} target="_blank" rel="noopener noreferrer">
          <Logo shop={big} size={128} />
          <span className="shop-name">{name(big)}</span>
          <span className="shop-invite">{t(`shop.invite.${index % INVITES}`)}</span>
          <span className="shop-visit">{t('shop.visit')} {ar ? '↖' : '↗'}</span>
        </a>
        {small(1, 'c')}
        {small(2, 'd')}
      </div>

      <div className="shop-controls">
        <button type="button" className="btn btn-icon" aria-label={t('p.prev')} onClick={() => step(-1)}>{ar ? '→' : '←'}</button>
        <div className="shop-progress">
          {!paused && <div className="shop-timer" key={`timer-${index}`} style={{ animationDuration: `${INTERVAL}ms` }} />}
        </div>
        <span className="muted shop-count">{index + 1} / {count}</span>
        <button type="button" className="btn btn-icon" aria-label={t('p.next')} onClick={() => step(1)}>{ar ? '←' : '→'}</button>
      </div>
      <p className="muted" style={{ fontSize: 12, margin: 0, textAlign: 'center' }}>{t('shop.note')}</p>
    </section>
  );
}
