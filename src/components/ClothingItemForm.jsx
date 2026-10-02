/**
 * Add Clothing Item screen (Table 4.2) — controlled form.
 * The image field accepts a file and stores it as a data URL so that the
 * whole record still fits the JSON/localStorage design of section 4.5.
 */
import { useState } from 'react';
import { CATEGORIES, SEASONS, STYLE_CHOICES } from '../models/index.js';
import { COLOR_KEYS, colour } from '../services/colourMatchingService.js';
import { prepareItemImage, detectColour, IMAGE_WIDTH, IMAGE_HEIGHT } from '../services/imageService.js';
import { useLang } from '../i18n/LanguageContext.jsx';

const BLANK = { name: '', category: 'Top', color: 'black', style: 'Casual', season: 'All', image: '' };

export default function ClothingItemForm({ onSubmit, onCancel, initial }) {
  const [values, setValues] = useState({ ...BLANK, ...initial });
  const [error, setError] = useState('');
  const [detected, setDetected] = useState('');   // colour read from the photo
  const { t, label, msg } = useLang();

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
      setError(msg(problem.message));
    }
  }

  function submit(event) {
    event.preventDefault();
    if (!values.name.trim()) { setError(t('f.needName')); return; }
    setError('');
    onSubmit(values);
    setValues({ ...BLANK });
    setDetected('');
  }

  return (
    <form className="card" onSubmit={submit}>
      <div className="card-kicker">{t('f.kicker')}</div>
      <div className="grid" style={{ marginTop: 'var(--space-2)' }}>
        <div className="field">
          <label htmlFor="item-name">{t('name')}</label>
          <input id="item-name" className="input" value={values.name} onChange={set('name')} placeholder={t('f.namePh')} />
        </div>
        <div className="field">
          <label htmlFor="item-category">{t('category')}</label>
          <select id="item-category" className="input" value={values.category} onChange={set('category')}>
            {CATEGORIES.map((option) => <option key={option} value={option}>{label('cat', option)}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="item-color">{t('colour')}</label>
          <select id="item-color" className="input" value={values.color} onChange={set('color')}>
            {COLOR_KEYS.map((key) => <option key={key} value={key}>{label('color', key)}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="item-style">{t('style')}</label>
          <select id="item-style" className="input" value={values.style} onChange={set('style')}>
            {STYLE_CHOICES.map((option) => (
              <option key={option} value={option}>{label('style', option)}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="item-season">{t('season')}</label>
          <select id="item-season" className="input" value={values.season} onChange={set('season')}>
            {SEASONS.map((option) => <option key={option} value={option}>{label('season', option)}</option>)}
          </select>
        </div>
      </div>

      <div className="row" style={{ alignItems: 'center', gap: 20, marginTop: 'var(--space-4)' }}>
        <div className="upload-frame">
          {values.image
            ? <img src={values.image} alt={t('f.preview')} />
            : <span className="muted" style={{ fontSize: 12 }}>{t('f.preview')}<br />3 : 4</span>}
        </div>
        <div className="field" style={{ flex: '1 1 240px' }}>
          <label htmlFor="item-image">{t('f.photo')}</label>
          <input id="item-image" className="input" type="file" accept="image/jpeg,image/png,image/webp" onChange={readImage} />
          <p className="muted" style={{ fontSize: 12, lineHeight: 1.6, margin: '8px 0 0' }}>
            {t('f.hint', { w: IMAGE_WIDTH, h: IMAGE_HEIGHT })}
          </p>
          {detected && (
            <p className="note" style={{ color: 'var(--color-accent-700)', margin: '8px 0 0' }}>
              {t('f.detected', { c: label('color', detected) })}
            </p>
          )}
          {values.image && (
            <button type="button" className="btn btn-ghost" style={{ alignSelf: 'flex-start', marginTop: 6 }}
              onClick={() => { setValues((current) => ({ ...current, image: '' })); setDetected(''); }}>
              {t('f.removePhoto')}
            </button>
          )}
        </div>
      </div>
      {error && <p className="note" style={{ color: 'var(--color-accent-700)' }}>{error}</p>}
      <div className="row" style={{ marginTop: 'var(--space-3)' }}>
        <button type="submit" className="btn btn-primary">{t('f.save')}</button>
        {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel}>{t('cancel')}</button>}
      </div>
    </form>
  );
}
