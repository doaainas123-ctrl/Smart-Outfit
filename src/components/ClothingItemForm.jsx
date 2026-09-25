/**
 * Add Clothing Item screen (Table 4.2) — controlled form.
 * The image field accepts a file and stores it as a data URL so that the
 * whole record still fits the JSON/localStorage design of section 4.5.
 */
import { useState } from 'react';
import { CATEGORIES, SEASONS, STYLES } from '../models/index.js';
import { COLOR_KEYS, colour } from '../services/colourMatchingService.js';
import { prepareItemImage, detectColour, IMAGE_WIDTH, IMAGE_HEIGHT } from '../services/imageService.js';

const BLANK = { name: '', category: 'Top', color: 'black', style: 'Casual', season: 'All', image: '' };

export default function ClothingItemForm({ onSubmit, onCancel, initial }) {
  const [values, setValues] = useState({ ...BLANK, ...initial });
  const [error, setError] = useState('');
  const [detected, setDetected] = useState('');   // colour read from the photo

  const set = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }));

  /** Fit the chosen photo into the standard 600x800 frame, then preview it. */
  async function readImage(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const image = await prepareItemImage(file);
      // Read the garment's colour from the photo and pre-select it.
      const color = await detectColour(image);
      setValues((current) => ({ ...current, image, color }));
      setDetected(color);
      setError('');
    } catch (problem) {
      setError(problem.message);
    }
  }

  function submit(event) {
    event.preventDefault();
    if (!values.name.trim()) { setError('Give the item a name so you can find it later.'); return; }
    setError('');
    onSubmit(values);
    setValues({ ...BLANK });
    setDetected('');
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
      </div>

      <div className="row" style={{ alignItems: 'center', gap: 20, marginTop: 'var(--space-4)' }}>
        <div className="upload-frame">
          {values.image
            ? <img src={values.image} alt="Preview" />
            : <span className="muted" style={{ fontSize: 12 }}>Photo preview<br />3 : 4</span>}
        </div>
        <div className="field" style={{ flex: '1 1 240px' }}>
          <label htmlFor="item-image">Photo (optional)</label>
          <input id="item-image" className="input" type="file" accept="image/jpeg,image/png,image/webp" onChange={readImage} />
          <p className="muted" style={{ fontSize: 12, lineHeight: 1.6, margin: '8px 0 0' }}>
            Best result: a <b>portrait photo (3:4)</b> of the single item, centred on a plain light background.
            JPG or PNG, up to 10 MB — it is resized to {IMAGE_WIDTH} × {IMAGE_HEIGHT} px automatically.
          </p>
          {detected && (
            <p className="note" style={{ color: 'var(--color-accent-700)', margin: '8px 0 0' }}>
              🎨 Colour detected from the photo: <b>{colour(detected).label}</b> — change it above if it isn't right.
            </p>
          )}
          {values.image && (
            <button type="button" className="btn btn-ghost" style={{ alignSelf: 'flex-start', marginTop: 6 }}
              onClick={() => { setValues((current) => ({ ...current, image: '' })); setDetected(''); }}>
              Remove photo
            </button>
          )}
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
