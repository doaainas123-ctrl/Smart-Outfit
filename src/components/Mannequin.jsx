/**
 * Mannequin — "try it on".
 *
 * 1. Free view: each garment photo (background removed) is placed on its body
 *    zone over a soft mannequin silhouette that follows the user's gender.
 *      Outerwear → behind the top · Top → chest · Bottom → legs
 *      Dress → chest to knees · Shoes → feet · Accessory → beside the shoulder
 * 2. AI view: "Generate realistic mannequin" sends the outfit to the server
 *    (/api/tryon → Gemini) and shows the photo it creates. Front / Side / Back
 *    make the other views. Results are kept for this session (instant + free
 *    the second time). "Back to mannequin" returns to the free view.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { removeBackground } from '../services/imageService.js';
import { useLang } from '../i18n/LanguageContext.jsx';

/** AI images made in this session, per outfit + gender + view. */
const aiCache = new Map();

function Piece({ item, zone, hex }) {
  const [displayImage, setDisplayImage] = useState(item.image || '');

  useEffect(() => {
    let active = true;
    if (!item.image) { setDisplayImage(''); return undefined; }
    removeBackground(item.image).then((cleanImage) => { if (active) setDisplayImage(cleanImage); });
    return () => { active = false; };
  }, [item.image]);

  return (
    <div className={`fit-piece fit-${zone}`} title={item.name}>
      {displayImage
        ? <img src={displayImage} alt={item.name || ''} className={`fit-img fit-img-${zone}`} />
        : <span className="fit-swatch" style={{ background: hex(item.color) }} />}
    </div>
  );
}

export default function Mannequin({ items, title, gender = 'Female', hex, onClose }) {
  const { t, label } = useLang();
  const male = gender === 'Male';
  const find = (category) => items.find((item) => item.category === category);
  const dress = find('Dress');

  const zones = [
    ['coat', find('Outerwear')],
    ['legs', dress ? null : find('Bottom')],
    ['dress', dress],
    ['top', dress ? null : find('Top')],
    ['feet', find('Shoes')],
    ['acc', find('Accessory')]
  ].filter(([, item]) => item);

  // ---- AI try-on state ----
  const cacheKey = (v) => [title, gender, v, items.map((i) => i.id || i.name).join(',')].join('|');
  const [view, setView] = useState('front');
  const [ai, setAi] = useState('');          // data URL of the AI photo, '' = free mannequin
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function generate(nextView = view) {
    setView(nextView);
    setError('');
    const cached = aiCache.get(cacheKey(nextView));
    if (cached) { setAi(cached); return; }
    setBusy(true);
    try {
      const res = await fetch('/api/tryon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gender,
          view: nextView,
          items: items.map(({ category, name, color, image }) => ({ category, name, color, image }))
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || t('ai.noServer'));
      aiCache.set(cacheKey(nextView), json.image);
      setAi(json.image);
    } catch (e) {
      setError(e.message === 'Failed to fetch' ? t('ai.noServer') : e.message);
    } finally {
      setBusy(false);
    }
  }

  return createPortal(
    <div className="dialog-backdrop" onClick={onClose}>
      <div className="dialog fit-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="row-between">
          <div>
            <div className="card-kicker">{t('mq.kicker')} · {t(male ? 'mq.male' : 'mq.female')}</div>
            <h2 className="h2" style={{ margin: '4px 0 0' }}>{title}</h2>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose}>{t('close')}</button>
        </div>

        <div className="fit-stage">
          {busy ? (
            <div className="ai-shot">
              <div className="ai-wait"><span className="ai-spin" />{t('ai.wait')}</div>
            </div>
          ) : ai ? (
            <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
              <div className="ai-shot"><img src={ai} alt={title} /></div>
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t('ai.success_msg')}</p>
              <button type="button" className="btn btn-secondary" onClick={() => setAi('')}>{t('ai.back_to_mannequin')}</button>
            </div>
          ) : (
            <div className={`fit-form ${male ? 'fit-male' : 'fit-female'}`}>
              <div className="fit-body" aria-hidden="true">
                <span className="fb-head" />
                <span className="fb-neck" />
                <span className="fb-torso" />
                <span className="fb-arm fb-arm-left" />
                <span className="fb-arm fb-arm-right" />
                <span className="fb-leg fb-l" />
                <span className="fb-leg fb-r" />
                <span className="fb-base" />
              </div>
              {zones.map(([zone, item]) => <Piece key={zone} item={item} zone={zone} hex={hex} />)}
            </div>
          )}

          <div style={{ display: 'grid', gap: 18 }}>
            <div className="ai-box">
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => generate(view)}>
                {busy ? t('ai.busy') : t('ai.go')}
              </button>
              <div className="row" style={{ gap: 6 }}>
                {['front', 'side', 'back'].map((v) => (
                  <button key={v} type="button" disabled={busy}
                    className={`ai-view ${view === v && ai ? 'ai-view-on' : ''}`} onClick={() => generate(v)}>
                    {t('ai.' + v)}
                  </button>
                ))}
              </div>
              {error && <p className="notice-red" style={{ margin: 0 }}>{error}</p>}
              <p className="muted" style={{ margin: 0, fontSize: 12 }}>{t('ai.note')}</p>
            </div>
            <ul className="fit-list">
              {items.map((item) => (
                <li key={item.id || item.name}>
                  <span className="colour-dot" style={{ background: hex(item.color) }} />
                  <b>{label('cat', item.category)}</b>
                  {item.name && <span className="muted">{item.name}</span>}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
