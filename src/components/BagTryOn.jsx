/**
 * BagTryOn — put together a look from the Shopping bag AND the wardrobe,
 * then try it on the mannequin.
 *
 * 1. Picker: every Bag item is listed (they may come from different shops),
 *    then the wardrobe by category. The item the user pressed "Try on" for is
 *    selected, plus the wardrobe pieces that match it best
 *    (productService.suggestPieces). Tap to add or remove — one piece per
 *    category, a dress replaces top + bottom. The live score uses the same
 *    colour rules as the generator.
 * 2. "Try on mannequin" opens the Mannequin dialog (Gemini) with every
 *    chosen piece — e.g. a shirt from one shop + a skirt from another + your shoes.
 */
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CATEGORIES } from '../models/index.js';
import { evaluateOutfit } from '../services/colourMatchingService.js';
import { suggestPieces } from '../services/productService.js';
import ItemImage from './ItemImage.jsx';
import Mannequin from './Mannequin.jsx';
import { useLang } from '../i18n/LanguageContext.jsx';

/** Categories that cannot be worn together with a piece of `category`. */
function blocked(category) {
  if (category === 'Dress') return ['Dress', 'Top', 'Bottom'];
  if (category === 'Top' || category === 'Bottom') return [category, 'Dress'];
  return [category];
}

export default function BagTryOn({ data, bagItem, gender, onClose }) {
  const { t, label, note } = useLang();
  const wardrobe = data.state.clothingItems.filter((item) => item.available !== false);
  // Every Bag item; the pressed one is included even if the state has not caught up yet.
  const bagState = data.state.bagItems || [];
  const bag = bagState.some((item) => item.id === bagItem.id) ? bagState : [bagItem, ...bagState];
  const pool = [...bag, ...wardrobe];

  const [itemIds, setItemIds] = useState(
    () => [bagItem.id, ...suggestPieces(bagItem, wardrobe, data.state.user.undertone).map((item) => item.id)]
  );
  const [trying, setTrying] = useState(false);

  const chosen = itemIds.map((id) => pool.find((item) => item.id === id)).filter(Boolean);
  const chosenFromBag = chosen.filter((item) => bag.includes(item));
  const preview = useMemo(
    () => (chosen.length >= 2 ? evaluateOutfit(chosen, data.state.user.undertone) : null),
    [itemIds, data.state.user.undertone]   // eslint-disable-line react-hooks/exhaustive-deps
  );

  /** One piece per category (Bag or wardrobe); a dress replaces top + bottom and the other way round. */
  function toggle(item) {
    setItemIds((current) => {
      if (current.includes(item.id)) return current.filter((id) => id !== item.id);
      const clash = blocked(item.category);
      const clashIds = pool.filter((other) => clash.includes(other.category)).map((other) => other.id);
      return [...current.filter((id) => !clashIds.includes(id)), item.id];
    });
  }

  const title = chosenFromBag.length === 1 ? chosenFromBag[0].name : t('bag.lookTitle');

  if (trying) {
    return <Mannequin items={chosen} title={title} gender={gender} hex={data.hex} onClose={() => setTrying(false)} />;
  }

  // A plain function (not a component), so the buttons are not re-created on every render.
  const renderPick = (item) => (
    <button
      type="button"
      key={item.id}
      className={`pick ${itemIds.includes(item.id) ? 'pick-on' : ''}`}
      onClick={() => toggle(item)}
      title={item.name}
    >
      <ItemImage item={item} hex={data.hex(item.color)} />
      <span className="pick-name">{item.name}</span>
      {item.brand && <span className="pick-name muted" style={{ fontSize: 11 }}>{item.brand}</span>}
    </button>
  );

  return createPortal(
    <div className="dialog-backdrop" onClick={onClose}>
      <div className="dialog composer" onClick={(event) => event.stopPropagation()}>
        <div className="row-between">
          <div>
            <h2 className="h2">{t('bag.pickTitle')}</h2>
            <p className="muted" style={{ margin: '4px 0 0' }}>{t('bag.pickLead')}</p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose}>{t('close')}</button>
        </div>

        <div>
          <div className="card-kicker" style={{ marginBottom: 8 }}>{t('bag.fromBag')}</div>
          <div className="pick-grid">
            {bag.map(renderPick)}
          </div>
        </div>

        {wardrobe.length === 0 && <p className="empty muted">{t('bag.noWardrobe')}</p>}

        {CATEGORIES.map((category) => {
          const items = wardrobe.filter((item) => item.category === category);
          if (!items.length) return null;
          return (
            <div key={category}>
              <div className="card-kicker" style={{ marginBottom: 8 }}>{t('bag.yourWardrobe')} · {label('cat', category)}</div>
              <div className="pick-grid">
                {items.map(renderPick)}
              </div>
            </div>
          );
        })}

        <div className="composer-foot">
          <div style={{ flex: 1, minWidth: 0 }}>
            {preview
              ? <div className="note"><span className="score" style={{ fontSize: 22 }}>{preview.score}</span> · {note(preview.notes[0])}</div>
              : <div className="muted">{t(chosen.length ? 'bag.pickMore' : 'bag.pickNone')}</div>}
          </div>
          <button type="button" className="btn btn-primary" disabled={!chosen.length} onClick={() => setTrying(true)}>
            {t('bag.tryNow')}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
