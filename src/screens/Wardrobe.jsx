/**
 * Wardrobe — the clothing items, the "add new item" form and the filters.
 */
import { useState } from 'react';
import { CATEGORIES, SEASONS, STYLES } from '../models/index.js';
import ClothingItemForm from '../components/ClothingItemForm.jsx';
import ItemImage from '../components/ItemImage.jsx';
import { useLang } from '../i18n/LanguageContext.jsx';

export default function Wardrobe({ data }) {
  const [filters, setFilters] = useState({ query: '', category: 'All', style: 'All', season: 'All' });
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);   // the item being edited, or null
  const { t, label } = useLang();
  // The repository filters by category / style / season; the text search is
  // done here so it also matches Arabic colour names.
  const query = filters.query.trim().toLowerCase();
  const items = data.filterWardrobe({ ...filters, query: '' }).filter((item) => !query
    || item.name.toLowerCase().includes(query)
    || item.color.includes(query)
    || label('color', item.color).toLowerCase().includes(query));
  const set = (key) => (event) => setFilters((current) => ({ ...current, [key]: event.target.value }));
  function startEdit(item) {
    setAdding(false);
    setEditing(item);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  return (
    <section className="screen">
      <div className="row-between">
        <div>
          <h1 className="h1">{t('w.title')}</h1>
          <p className="muted" style={{ margin: '6px 0 0' }}>
            {t('w.shown', { n: items.length, total: data.state.clothingItems.length })}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => { setEditing(null); setAdding((value) => !value); }}>
          {adding ? t('w.closeForm') : t('w.add')}
        </button>
      </div>

      {adding && (
        <ClothingItemForm
          onSubmit={(values) => { data.actions.addItem(values); setAdding(false); }}
          onCancel={() => setAdding(false)}
        />
      )}
      {editing && (
  <ClothingItemForm
    key={editing.id}
    initial={{
      name: editing.name, category: editing.category, color: editing.color,
      style: editing.style, season: editing.season, image: editing.image
    }}
    onSubmit={(values) => { data.actions.updateItem(editing.id, values); setEditing(null); }}
    onCancel={() => setEditing(null)}
  /> 
  )}

      <div className="row bar">
        <div className="field" style={{ flex: '1 1 200px' }}>
          <label htmlFor="w-q">{t('w.filter')}</label>
          <input id="w-q" className="input" value={filters.query} onChange={set('query')} placeholder={t('w.filterPh')} />
        </div>
        {[['category', CATEGORIES], ['style', STYLES], ['season', SEASONS]].map(([key, options]) => (
          <div className="field" key={key}>
            <label htmlFor={`w-${key}`}>{t(key)}</label>
            <select id={`w-${key}`} className="input" value={filters[key]} onChange={set(key)}>
              {key === 'season' ? null : <option value="All">{t('all')}</option>}
              {options.map((option) => <option key={option} value={option}>{label(key === 'category' ? 'cat' : key, option)}</option>)}
            </select>
          </div>
        ))}
      </div>

      {items.length === 0 ? (
        <p className="empty muted">{t('w.none')}</p>
      ) : (
        <div className="grid">
          {items.map((item) => (
            <article className="card" key={item.id} style={{ opacity: item.available ? 1 : 0.5 }}>
              <div className="plate" style={{ padding: 6 }}>
                <ItemImage item={item} hex={data.hex(item.color)} />
              </div>
              <h3 className="card-title" style={{ margin: '12px 0 8px' }}>{item.name}</h3>
              <div className="row" style={{ gap: 6 }}>
                <span className="tag tag-outline">{label('cat', item.category)}</span>
                <span className="tag tag-neutral">{label('style', item.style)}</span>
                <span className="tag tag-accent">{label('season', item.season)}</span>
              </div>
              <div className="actions" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="btn btn-ghost" onClick={() => data.actions.toggleAvailability(item.id)}>
                  {item.available ? t('w.laundry') : t('w.available')}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => startEdit(item)}>{t('edit')}</button>
                <button type="button" className="btn btn-ghost" onClick={() => data.actions.deleteItem(item.id)}>{t('delete')}</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
