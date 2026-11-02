/**
 * Mannequin — "Try on mannequin".
 *
 * As soon as the dialog opens, the outfit is sent to the server
 * (POST /api/tryon → Gemini), which returns a realistic photo of a fashion
 * mannequin wearing these exact pieces (front view). While it works a
 * loading message is shown; if it fails, the error and a "Try again" button.
 *
 * Results are kept for this browser session, so opening the same outfit
 * again is instant and does not pay for a second image.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLang } from '../i18n/LanguageContext.jsx';

/** Finished AI images, per outfit + gender. */
const aiCache = new Map();
/** Requests still running, so the same outfit is never sent twice at once
    (React StrictMode runs effects twice in development). */
const pending = new Map();

/** Ask the server for the try-on photo. Resolves to a data URL. */
function requestTryOn(key, items, gender, noServer) {
  if (aiCache.has(key)) return Promise.resolve(aiCache.get(key));
  if (pending.has(key)) return pending.get(key);
  const job = fetch('/api/tryon', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      gender,
      view: 'front',
      items: items.map(({ category, name, color, image }) => ({ category, name, color, image }))
    })
  })
    .catch(() => { throw new Error(noServer); })
    .then(async (res) => {
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || noServer);
      aiCache.set(key, json.image);
      return json.image;
    })
    .finally(() => pending.delete(key));
  pending.set(key, job);
  return job;
}

export default function Mannequin({ items, title, gender = 'Female', hex, onClose }) {
  const { t, label } = useLang();
  const male = gender === 'Male';
  const key = [title, gender, items.map((item) => item.id || item.name).join(',')].join('|');
  const hasPhotos = items.some((item) => item.image);

  const [image, setImage] = useState(() => aiCache.get(key) || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);   // "Try again" bumps this to re-run the effect

  // Generate straight away when the dialog opens (and on "Try again").
  useEffect(() => {
    if (aiCache.has(key)) { setImage(aiCache.get(key)); return undefined; }
    if (!hasPhotos) { setError(t('ai.noPhotos')); return undefined; }
    let alive = true;
    setBusy(true);
    setError('');
    requestTryOn(key, items, gender, t('ai.noServer'))
      .then((url) => { if (alive) setImage(url); })
      .catch((e) => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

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
          <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
            <div className="ai-shot">
              {image ? (
                <img src={image} alt={title} />
              ) : busy ? (
                <div className="ai-wait"><span className="ai-spin" />{t('ai.wait')}</div>
              ) : (
                <div className="ai-wait">
                  {error && <p className="notice-red" style={{ margin: 0 }}>{error}</p>}
                  {hasPhotos && (
                    <button type="button" className="btn btn-primary" onClick={() => setAttempt((n) => n + 1)}>
                      {t('ai.retry')}
                    </button>
                  )}
                </div>
              )}
            </div>
            {image && <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t('ai.success_msg')}</p>}
          </div>

          <div style={{ display: 'grid', gap: 18 }}>
            <ul className="fit-list">
              {items.map((item) => (
                <li key={item.id || item.name}>
                  <span className="colour-dot" style={{ background: hex(item.color) }} />
                  <b>{label('cat', item.category)}</b>
                  {item.name && <span className="muted">{item.name}</span>}
                </li>
              ))}
            </ul>
            <p className="muted" style={{ margin: 0, fontSize: 12 }}>{t('ai.note')}</p>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
