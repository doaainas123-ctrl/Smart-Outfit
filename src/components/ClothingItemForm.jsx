/**
 * Add Clothing Item screen (Table 4.2) — controlled form.
 * The image field accepts a file and stores it as a data URL so that the
 * whole record still fits the JSON/localStorage design of section 4.5.
 */
import { useState } from 'react';
import { CATEGORIES, SEASONS, STYLES } from '../models/index.js';
import { COLOR_KEYS, colour } from '../services/colourMatchingService.js';

const BLANK = { name: '', category: 'Top', color: 'black', style: 'Casual', season: 'All', image: '' };

export default function ClothingItemForm({ onSubmit, onCancel, initial }) {
  const [values, setValues] = useState({ ...BLANK, ...initial });
  const [error, setError] = useState('');

  const set = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }));

  function readImage(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setValues((current) => ({ ...current, image: String(reader.result) }));
    reader.readAsDataURL(file);
  }

  function submit(event) {
    event.preventDefault();
    if (!values.name.trim()) { setError('Give the item a name so you can find it later.'); return; }
    setError('');
    onSubmit(values);
    setValues({ ...BLANK });
  }

  return (
    <form className="card" onSubmit={submit}>
      <div className="card-kicker">Add clothing item</div>
      <div className="grid" style={{ marginTop: 'var(--space-2)' }}>
        <div className="field">
          <label htmlFor="item-name">Name</label>
          <input id="item-name" className="input" value={values.name} onChange={set('name')} placeholder="White cotton shirt" />
        </div>
        <div className="field">
          <label htmlFor="item-category">Category</label>
          <select id="item-category" className="input" value={values.category} onChange={set('category')}>
            {CATEGORIES.map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="item-color">Colour</label>
          <select id="item-color" className="input" value={values.color} onChange={set('color')}>
            {COLOR_KEYS.map((key) => <option key={key} value={key}>{colour(key).label}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="item-style">Style</label>
          <select id="item-style" className="input" value={values.style} onChange={set('style')}>
            {STYLES.map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="item-season">Season</label>
          <select id="item-season" className="input" value={values.season} onChange={set('season')}>
            {SEASONS.map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="item-image">Image (optional)</label>
          <input id="item-image" className="input" type="file" accept="image/*" onChange={readImage} />
        </div>
      </div>
      {error && <p className="note" style={{ color: 'var(--color-accent-700)' }}>{error}</p>}
      <div className="row" style={{ marginTop: 'var(--space-3)' }}>
        <button type="submit" className="btn btn-primary">Save item</button>
        {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
