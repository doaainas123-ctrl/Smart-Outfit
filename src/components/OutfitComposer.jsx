/**
 * OutfitComposer — "make your own outfit" and "edit outfit".
 *
 * A dialog listing the wardrobe by category; the user taps one item per
 * category (tap again to remove it). The look must have shoes plus a top and
 * bottom, or a dress. The live score uses the same colour rules as the
 * generator, so a hand-made look is judged the same way.
 */
import { useMemo, useState } from 'react';
import { CATEGORIES, OCCASIONS, STYLE_CHOICES } from '../models/index.js';
import { evaluateOutfit } from '../services/colourMatchingService.js';
import { checkLook } from '../services/wardrobeRepository.js';
import ItemImage from './ItemImage.jsx';

export default function OutfitComposer({ data, outfit, onClose, onSave }) {
  const startIds = outfit ? data.getOutfitItems(outfit.id).map((item) => item.id) : [];
  const [itemIds, setItemIds] = useState(startIds);
  const [name, setName] = useState(outfit ? outfit.name : '');
  const [occasion, setOccasion] = useState(outfit ? outfit.occasion : 'EveryDay');
  const [style, setStyle] = useState(outfit ? outfit.style : 'All');
  const [error, setError] = useState('');

  const wardrobe = data.state.clothingItems;
  const chosen = itemIds.map((id) => wardrobe.find((item) => item.id === id)).filter(Boolean);
  const preview = useMemo(
    () => (chosen.length >= 2 ? evaluateOutfit(chosen, data.state.user.undertone) : null),
    [itemIds, data.state.user.undertone]   // eslint-disable-line react-hooks/exhaustive-deps
  );

  /** One item per category: picking a new one replaces the old one. */
  function toggle(item) {
    setError('');
    setItemIds((current) => {
      if (current.includes(item.id)) return current.filter((id) => id !== item.id);
      const sameCategory = wardrobe.filter((other) => other.category === item.category).map((other) => other.id);
      // a dress replaces top + bottom, and the other way round
      const clash = item.category === 'Dress' ? ['Top', 'Bottom'] : ['Top', 'Bottom'].includes(item.category) ? ['Dress'] : [];
      const clashIds = wardrobe.filter((other) => clash.includes(other.category)).map((other) => other.id);
      return [...current.filter((id) => !sameCategory.includes(id) && !clashIds.includes(id)), item.id];
    });
  }

  function save() {
    const problem = checkLook(chosen);
    if (problem) { setError(problem); return; }
    onSave({ name: name.trim() || chosen.map((item) => item.name).join(' + '), itemIds, occasion, style });
  }

  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div className="dialog composer" onClick={(event) => event.stopPropagation()}>
        <div className="row-between">
          <h2 className="h2">{outfit ? 'Edit outfit ✏️' : 'Make your own outfit ✂️'}</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
        </div>

        <div className="row">
          <div className="field" style={{ flex: '1 1 220px' }}>
            <label htmlFor="c-name">Outfit name</label>
            <input id="c-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Friday coffee look" />
          </div>
          <div className="field">
            <label htmlFor="c-occ">Occasion</label>
            <select id="c-occ" className="input" value={occasion} onChange={(e) => setOccasion(e.target.value)}>
              {OCCASIONS.map((option) => <option key={option}>{option}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="c-style">Style</label>
            <select id="c-style" className="input" value={style} onChange={(e) => setStyle(e.target.value)}>
              {STYLE_CHOICES.map((option) => <option key={option} value={option}>{option === 'All' ? 'All styles' : option}</option>)}
            </select>
          </div>
        </div>

        {wardrobe.length === 0 && <p className="empty muted">Your wardrobe is empty — add items first 👗</p>}

        {CATEGORIES.map((category) => {
          const items = wardrobe.filter((item) => item.category === category);
          if (!items.length) return null;
          return (
            <div key={category}>
              <div className="card-kicker" style={{ marginBottom: 8 }}>{category}</div>
              <div className="pick-grid">
                {items.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    className={`pick ${itemIds.includes(item.id) ? 'pick-on' : ''}`}
                    onClick={() => toggle(item)}
                    title={item.name}
                  >
                    <ItemImage item={item} hex={data.hex(item.color)} />
                    <span className="pick-name">{item.name}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}

        <div className="composer-foot">
          <div style={{ flex: 1, minWidth: 0 }}>
            {preview
              ? <div className="note"><span className="score" style={{ fontSize: 22 }}>{preview.score}</span> · {preview.notes[0]}</div>
              : <div className="muted">Pick at least two items to see the score.</div>}
            {error && <p className="note" style={{ color: 'var(--color-accent-700)', margin: '6px 0 0' }}>{error}</p>}
          </div>
          <button type="button" className="btn btn-primary" onClick={save}>{outfit ? 'Save changes' : 'Save outfit'}</button>
        </div>
      </div>
    </div>
  );
}
