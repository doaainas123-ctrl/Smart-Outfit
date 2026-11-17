/**
 * Mannequin — displays the selected outfit on a simple fashion dress form.
 *
 * Each garment photo has its plain background removed in the browser and is
 * placed in the matching body zone. No external AI service is used.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { removeBackground } from '../services/imageService.js';
import { useLang } from '../i18n/LanguageContext.jsx';

function Piece({ item, zone, hex }) {
  const [displayImage, setDisplayImage] = useState(item.image || '');

  // Prepare the clothing photo for the mannequin without calling any server API.
  useEffect(() => {
    let active = true;

    if (!item.image) {
      setDisplayImage('');
      return undefined;
    }

    removeBackground(item.image).then((cleanImage) => {
      if (active) setDisplayImage(cleanImage);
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

export default function Mannequin({
  items,
  title,
  gender = 'Female',
  hex,
  onClose
}) {
  const { t, label } = useLang();
  const male = gender === 'Male';

  const find = (category) =>
    items.find((item) => item.category === category);

  const dress = find('Dress');

  // Map each clothing category to its fixed position on the mannequin.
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
      <div
        className="dialog fit-dialog"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="row-between">
          <div>
            <div className="card-kicker">
              {t('mq.kicker')} · {t(male ? 'mq.male' : 'mq.female')}
            </div>

            <h2 className="h2" style={{ margin: '4px 0 0' }}>
              {title}
            </h2>
          </div>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
          >
            {t('close')}
          </button>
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
              <Piece
                key={zone}
                item={item}
                zone={zone}
                hex={hex}
              />
            ))}
          </div>

          <ul className="fit-list">
            {items.map((item) => (
              <li key={item.id || item.name}>
                <span
                  className="colour-dot"
                  style={{ background: hex(item.color) }}
                />

                <b>{label('cat', item.category)}</b>

                {item.name && (
                  <span className="muted">{item.name}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>,
    document.body
  );
}