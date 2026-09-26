/**
 * Outfit — the generate box (style + mood + occasion), the generated looks
 * with their own Clothing items / Like / Add to plan buttons, and the
 * favourite outfits below.
 *
 * "Like" and "Add to plan" both save the suggestion as an Outfit and mark it
 * favourite, so a liked look is always a favourite look (requirement).
 */
import { useState } from 'react';
import { MOODS, OCCASIONS, STYLE_CHOICES } from '../models/index.js';
import ItemImage from './ItemImage.jsx';
import OutfitComposer from './OutfitComposer.jsx';

const todayIso = () => new Date().toISOString().slice(0, 10);

/** ISO date as "Fri 25/9". */
function dayLabel(iso) {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('en-GB', { weekday: 'short' }) + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
}

export default function OutfitScreen({ data }) {
  const [request, setRequest] = useState({ occasion: 'University', style: 'Casual', mood: 'Calm', season: 'All' });
  const [result, setResult] = useState(null);
  const [open, setOpen] = useState({});
  const [flash, setFlash] = useState({});
  const [composer, setComposer] = useState(null);   // null | { outfit: null | Outfit }
  const [planning, setPlanning] = useState({});     // outfitId -> chosen ISO date
  const set = (key) => (event) => setRequest((current) => ({ ...current, [key]: event.target.value }));

  function say(id, message) {
    setFlash((current) => ({ ...current, [id]: message }));
    setTimeout(() => setFlash((current) => ({ ...current, [id]: '' })), 2600);
  }

  function name(suggestion) {
    const style = suggestion.style === 'All' ? 'look' : suggestion.style.toLowerCase();
    return `${suggestion.mood} ${style} for ${suggestion.occasion.toLowerCase()}`;
  }

  const favourites = data.state.outfits.filter((outfit) => outfit.favourite);
  const message = !result
    ? 'Pick a style and a mood, then press Generate.'
    : result.missing.length
      ? `Add at least one item in: ${result.missing.join(', ')} — a look needs a top + bottom + shoes, or a dress + shoes.`
      : result.suggestions.length ? '' : 'No combination matched those choices.';

  return (
    <section className="screen">
      <h1 className="h1" style={{ fontSize: 'clamp(30px, 4.4vw, 44px)', lineHeight: 1.12 }}>A good day to get dressed ☀️</h1>

      <article className="card" style={{ padding: 28 }}>
        <h2 className="h2">Your next outfit, waiting!! ✨</h2>
        <p className="muted" style={{ margin: '8px 0 22px' }}>
          Choose a style and a mood; every combination in your wardrobe is scored on colour harmony,
          your undertone, style and season.
        </p>
        <div className="row">
          {[['style', STYLE_CHOICES], ['mood', MOODS], ['occasion', OCCASIONS]].map(([key, options]) => (
            <div className="field" key={key}>
              <label htmlFor={`g-${key}`}>{key[0].toUpperCase() + key.slice(1)}</label>
              <select id={`g-${key}`} className="input" value={request[key]} onChange={set(key)}>
                {options.map((option) => (
                  <option key={option} value={option}>{key === 'style' && option === 'All' ? 'All styles' : option}</option>
                ))}
              </select>
            </div>
          ))}
          <button type="button" className="btn btn-primary" onClick={() => setResult(data.generate(request))}>Generate</button>
        </div>
      </article>

      <article className="card row-between" style={{ padding: 24 }}>
        <div>
          <h2 className="h2" style={{ fontSize: 22 }}>Prefer to style it yourself?</h2>
          <p className="muted" style={{ margin: '6px 0 0' }}>Pick pieces from your wardrobe and save them as your own outfit.</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => setComposer({ outfit: null })}>
          Make my own outfit ✂️
        </button>
      </article>

      {message && <p className="empty muted">{message}</p>}

      <div className="grid grid-wide">
        {(result?.suggestions || []).map((suggestion) => {
          const liked = data.state.outfits.some((outfit) => outfit.suggestionId === suggestion.id && outfit.favourite);
          return (
            <article className="card" key={suggestion.id}>
              <div className="row-between" style={{ alignItems: 'baseline' }}>
                <div>
                  <div className="card-kicker">{suggestion.occasion} · {suggestion.style} · {suggestion.mood}</div>
                  <h3 className="card-title" style={{ margin: '6px 0 0' }}>{name(suggestion)}</h3>
                </div>
                <span className="score">{suggestion.score}</span>
              </div>

              <div className="plate" style={{ padding: 6, margin: '14px 0' }}>
                <div className="item-row">
                  {suggestion.items.map((item) => (
                    <ItemImage key={item.id} item={item} hex={data.hex(item.color)} />
                  ))}
                </div>
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-block"
                onClick={() => setOpen((current) => ({ ...current, [suggestion.id]: !current[suggestion.id] }))}
              >
                {open[suggestion.id] ? 'Hide clothing items' : 'Clothing items'}
              </button>

              {open[suggestion.id] && (
                <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
                  {suggestion.items.map((item) => (
                    <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid var(--color-divider)', paddingBottom: 8 }}>
                      <ItemImage item={item} hex={data.hex(item.color)} size="thumb" />
                      <span style={{ flex: 1, fontSize: 14 }}>{item.name}</span>
                      <span className="muted" style={{ fontSize: 12 }}>{item.category}</span>
                      <button type="button" className="btn btn-ghost" onClick={() => data.actions.renameItem(item)}>Edit</button>
                    </div>
                  ))}
                </div>
              )}

              <ul className="note muted" style={{ paddingLeft: 18, margin: '14px 0 0' }}>
                {suggestion.notes.map((note) => <li key={note}>{note}</li>)}
              </ul>

              <div className="actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => { data.actions.likeSuggestion({ ...suggestion, name: name(suggestion) }); say(suggestion.id, 'Added to your favourite outfits.'); }}
                >
                  {liked ? '♥ Liked' : '♡ Like'}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => { data.actions.planSuggestion({ ...suggestion, name: name(suggestion) }); say(suggestion.id, 'Saved to favourites and planned for today.'); }}
                >
                  Add to plan
                </button>
              </div>
              {flash[suggestion.id] && (
                <p className="note" style={{ color: 'var(--color-accent-700)', margin: '10px 0 0' }}>{flash[suggestion.id]}</p>
              )}
            </article>
          );
        })}
      </div>

      {favourites.length > 0 && (
        <div>
          <hr className="hr" />
          <h2 className="h2">Favourite outfits 🤍</h2>
          <p className="muted" style={{ margin: '4px 0 18px' }}>Everything you liked here or in the community.</p>
          <div className="grid">
            {favourites.map((outfit) => (
              <article className="card" key={outfit.id}>
                <div className="card-kicker">{outfit.occasion} · {outfit.style}</div>
                <h3 className="card-title" style={{ margin: '6px 0 12px' }}>{outfit.name}</h3>
                <div className="item-row">
                  {data.getOutfitItems(outfit.id).length
                    ? data.getOutfitItems(outfit.id).map((item) => (
                        <ItemImage key={item.id} item={item} hex={data.hex(item.color)} />
                      ))
                    : data.postPieces(outfit).map((piece, index) => (
                        // looks saved from the community: the post's clothes
                        <ItemImage key={index} item={piece} hex={data.hex(piece.color)} />
                      ))}
                </div>
                {planning[outfit.id] !== undefined ? (
                  <div className="plan-pick">
                    <label className="muted" htmlFor={`plan-${outfit.id}`}>Which day?</label>
                    <input
                      id={`plan-${outfit.id}`}
                      type="date"
                      className="input"
                      value={planning[outfit.id]}
                      onChange={(e) => setPlanning((current) => ({ ...current, [outfit.id]: e.target.value }))}
                    />
                    {data.state.plannerEntries.some((entry) => entry.date === planning[outfit.id]) && (
                      <span className="muted" style={{ fontSize: 12 }}>That day already has an outfit — it will be replaced.</span>
                    )}
                    <div className="row">
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={!planning[outfit.id]}
                        onClick={() => {
                          data.actions.planOutfit(planning[outfit.id], outfit.id);
                          say(outfit.id, 'Planned for ' + dayLabel(planning[outfit.id]) + ' 🗓️');
                          setPlanning((current) => { const next = { ...current }; delete next[outfit.id]; return next; });
                        }}
                      >
                        Save to planner
                      </button>
                      <button type="button" className="btn btn-ghost"
                        onClick={() => setPlanning((current) => { const next = { ...current }; delete next[outfit.id]; return next; })}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="row" style={{ marginTop: 14, gap: 6 }}>
                    <button type="button" className="btn btn-secondary"
                      onClick={() => setPlanning((current) => ({ ...current, [outfit.id]: todayIso() }))}>
                      Add to planner
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => setComposer({ outfit })}>Edit</button>
                    <button type="button" className="btn btn-ghost" onClick={() => data.actions.togglePublished(outfit.id)}>
                      {outfit.published ? 'Unpublish' : 'Publish'}
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => data.actions.toggleFavourite(outfit.id)}>Remove</button>
                  </div>
                )}
                {flash[outfit.id] && (
                  <p className="note" style={{ color: 'var(--color-accent-700)', margin: '8px 0 0' }}>{flash[outfit.id]}</p>
                )}
              </article>
            ))}
          </div>
        </div>
      )}
      {composer && (
        <OutfitComposer
          data={data}
          outfit={composer.outfit}
          onClose={() => setComposer(null)}
          onSave={(values) => {
            if (composer.outfit) data.actions.editOutfit(composer.outfit.id, values);
            else data.actions.createOutfit(values);
            setComposer(null);
          }}
        />
      )}
    </section>
  );
}
