/**
 * Mannequin — "try it on" as a styled outfit board on a dress form.
 *
 * Each garment photo is shown WHOLE (never cut or recoloured) and placed on
 * its body zone over a soft mannequin silhouette. mix-blend-mode: multiply
 * removes the white photo background, so the pieces look laid on the form.
 *   Outerwear → behind the top · Top → chest · Bottom → legs
 *   Dress → chest to knees · Shoes → feet · Accessory → beside the shoulder
 * The silhouette follows the gender from the preferences form.
 * Items without a photo are shown as a soft block in their colour.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { removeBackground } from '../services/imageService.js';

/** AI images made in this session, per outfit + view (so a second open is instant and free). */
import { useLang } from '../i18n/LanguageContext.jsx';

function Piece({ item, zone, hex }) {
  const [displayImage, setDisplayImage] = useState(item.image || '');

  useEffect(() => {
    let active = true;

    if (!item.image) {
      setDisplayImage('');
      return;
    }

    removeBackground(item.image).then((cleanImage) => {
      if (active) {
        setDisplayImage(cleanImage);
      }
    });

    return () => {
      active = false;
    };
  }, [item.image]);

  return (
    <div className={`fit-piece fit-${zone}`} title={item.name}>
      {displayImage ? (
        <img
          src={displayImage}
          alt={item.name || ''}
          className={`fit-img fit-img-${zone}`}
        />
      ) : (
        <span
          className="fit-swatch"
          style={{ background: hex(item.color) }}
        />
      )}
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

          {zones.map(([zone, item]) => (
            <Piece key={zone} item={item} zone={zone} hex={hex} />
          ))}
        </div>
          <div style={{ display: 'grid', gap: 18 }}>
          <div className="ai-box">
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => generate(view)}>
              {busy ? t('ai.busy') : t('ai.go')}
            </button>
            <div className="row" style={{ gap: 6 }}>
              {['front', 'side', 'back'].map((v) => (
                <button key={v} type="button" disabled={busy}
                  className={`ai-view ${view === v && ai ? 'ai-view-on' : ''}`} onClick={() => generate(v)}>{t('ai.' + v)}</button>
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
