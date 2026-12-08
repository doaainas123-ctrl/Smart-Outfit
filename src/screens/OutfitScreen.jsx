/**
 * Outfit — the generate box (style, mood, occasion, season, outfit type,
 * accessories), the generated looks (new ones on every press of Generate)
 * with their own Clothing items / Like / Add to plan buttons, and the
 * favourite outfits below.
 *
 * "Like" and "Add to plan" both save the suggestion as an Outfit and mark it
 * favourite, so a liked look is always a favourite look (requirement).
 */
import { useEffect, useState } from 'react';
import { localIso, MOODS, OCCASIONS, SEASONS, STYLE_CHOICES, OUTFIT_SHAPES, EXTRAS_MODES } from '../models/index.js';
import { useLang } from '../i18n/LanguageContext.jsx';
import { useWeather } from '../hooks/useWeather.js';
import ItemImage from '../components/ItemImage.jsx';
import OutfitComposer from '../components/OutfitComposer.jsx';
import Mannequin from '../components/Mannequin.jsx';
import { evaluateOutfit } from '../services/colourMatchingService.js';

const todayIso = () => localIso();


export default function OutfitScreen({ data }) {
  const [request, setRequest] = useState({ occasion: 'University', style: 'Casual', mood: 'Calm', season: 'All', shape: 'Any', extras: 'Include' });
  const [result, setResult] = useState(null);
  // Looks already shown for the current choices, so Generate brings new ones each time.
  const [shown, setShown] = useState({ key: '', looks: [] });
  const [open, setOpen] = useState({});
  const [flash, setFlash] = useState({});
  const [composer, setComposer] = useState(null);   // null | { outfit: null | Outfit }
  const [planning, setPlanning] = useState({});     // outfitId -> chosen ISO date
  const [seasonByUser, setSeasonByUser] = useState(false);
  const [tryOn, setTryOn] = useState(null);   // { items, title } shown on the mannequin
  const [swapping, setSwapping] = useState(null);   // { look, item } = which piece is being replaced
  const gender = data.state.user.preferences?.gender || 'Female';
  // Coming from Home's "Try them on": jump to the favourites and open the first one.
  useEffect(() => {
    if (sessionStorage.getItem('smartOutfit.tryOn') !== '1') return;
    sessionStorage.removeItem('smartOutfit.tryOn');
    const first = data.state.outfits.find((o) => o.favourite);
    setTimeout(() => {
      const el = document.getElementById('favs');
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90, behavior: 'smooth' });
      if (first) setTryOn({ title: first.name, items: data.getOutfitItems(first.id).length ? data.getOutfitItems(first.id) : data.postPieces(first) });
    }, 350);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const { t, L, ar, label, note, lookName, formatDate } = useLang();
  const weather = useWeather();
  const set = (key) => (event) => {
    if (key === 'season') setSeasonByUser(true);
    setRequest((current) => ({ ...current, [key]: event.target.value }));
  };
  // Automation: today's weather picks the season until the user changes it.
  const autoSeason = !seasonByUser && weather.status === 'ok' ? weather.season : null;
  const effective = autoSeason ? { ...request, season: autoSeason } : request;

  function say(id, message) {
    setFlash((current) => ({ ...current, [id]: message }));
    setTimeout(() => setFlash((current) => ({ ...current, [id]: '' })), 2600);
  }
  /** Replace one piece of a generated look with another piece of the same category. */
function swapItem(suggestion, oldItem, newItem) {
  const items = suggestion.items.map((it) => (it.id === oldItem.id ? newItem : it));
  const undertone = data.state.user.undertone;
  const before = evaluateOutfit(suggestion.items, undertone);
  const after = evaluateOutfit(items, undertone);
  const id = items.map((it) => it.id).join('-');
  const next = {
    ...suggestion, id, items,
    score: Math.round(suggestion.score + (after.score - before.score) * 0.4),
    notes: [...after.notes, ...suggestion.notes.slice(before.notes.length)]
  };
  setResult((current) => ({
    ...current,
    suggestions: current.suggestions.map((s) => (s.id === suggestion.id ? next : s))
  }));
  setOpen((current) => ({ ...current, [id]: true }));
  setSwapping(null);
}

  // Generate: new looks every press; changing any choice starts afresh.
  function generate() {
    const key = ['style', 'mood', 'occasion', 'season', 'shape', 'extras'].map((k) => effective[k]).join('|');
    const before = shown.key === key ? shown.looks : [];
    const next = data.generate({ ...effective, exclude: before });
    setResult(next);
    const keys = next.suggestions.map((s) => s.key);
    setShown({ key, looks: next.cycled ? keys : [...before, ...keys] });
  }
  const sameChoices = shown.key === ['style', 'mood', 'occasion', 'season', 'shape', 'extras'].map((k) => effective[k]).join('|');

  /** A notice from the generator, in the page language. */
  const noticeText = (n) => t(`o.n.${n.code}`, {
    style: n.style ? label('style', n.style) : '',
    list: (n.categories || []).map((c) => label('cat', c)).join(ar ? '، ' : ', ')
  });

  const name = (suggestion) => lookName(suggestion);
  const missingLabel = (entry) => (entry.startsWith('or a') ? t('o.orDress') : label('cat', entry));

  const favourites = data.state.outfits.filter((outfit) => outfit.favourite);
  const message = !result
    ? t('o.pick')
    : result.missing.length
      ? t('o.missing', { list: result.missing.map(missingLabel).join(ar ? '، ' : ', ') })
      : result.suggestions.length ? '' : t('o.noMatch');

  return (
    <section className="screen">
      <h1 className="h1" style={{ fontSize: 'clamp(30px, 4.4vw, 44px)', lineHeight: 1.12 }}>{t('o.title')}</h1>

      <article className="card" style={{ padding: 28 }}>
        <h2 className="h2">{t('o.box')}</h2>
        <p className="muted" style={{ margin: '8px 0 22px' }}>
          {t('o.lead')}
        </p>
        <div className="row">
          {[
            ['style', t('style'), STYLE_CHOICES, 'style'],
            ['mood', t('mood'), MOODS, 'mood'],
            ['occasion', t('occasion'), OCCASIONS, 'occ'],
            ['season', t('season'), SEASONS, 'season'],
            ['shape', t('o.shape'), OUTFIT_SHAPES, 'shape'],
            ['extras', t('o.extras'), EXTRAS_MODES, 'extras']
          ].map(([key, title, options, table]) => (
            <div className="field" key={key}>
              <label htmlFor={`g-${key}`}>{title}</label>
              <select id={`g-${key}`} className="input" value={effective[key]} onChange={set(key)}>
                {options.map((option) => (
                  <option key={option} value={option}>{label(table, option)}</option>
                ))}
              </select>
            </div>
          ))}
          <button type="button" className="btn btn-primary" onClick={generate}>{result && sameChoices && result.suggestions.length ? t('o.more') : t('o.generate')}</button>
        </div>
        {autoSeason && (
          <p className="note" style={{ color: 'var(--color-accent-700)', margin: '14px 0 0' }}>
            ☁️ {t('o.wxSeason', { season: label('season', autoSeason), seasonDef: L.seasonDef?.[autoSeason], temp: weather.temp })}
          </p>
        )}
        {/* no dress in the wardrobe: shown right under the Generate button */}
        {!data.state.clothingItems.some((item) => item.category === 'Dress') && effective.shape === 'Any' && (
          <p className="notice-red">👗 {t('o.noDress')}</p>
        )}
      </article>

      <article className="card row-between" style={{ padding: 24 }}>
        <div>
          <h2 className="h2" style={{ fontSize: 22 }}>{t('o.own')}</h2>
          <p className="muted" style={{ margin: '6px 0 0' }}>{t('o.ownLead')}</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => setComposer({ outfit: null })}>
          {t('o.ownBtn')}
        </button>
      </article>

      {message && <p className="empty muted">{message}</p>}
      {(result?.notices || []).map((n) => (
        <p key={n.code} className={n.code === 'cycled' ? 'note' : 'notice-red'} style={n.code === 'cycled' ? { color: 'var(--color-accent-700)', margin: 0 } : { margin: 0 }}>
          {noticeText(n)}
        </p>
      ))}

      <div className="grid grid-wide">
        {(result?.suggestions || []).map((suggestion) => {
          const liked = data.state.outfits.some((outfit) => outfit.suggestionId === suggestion.id && outfit.favourite);
          return (
            <article className="card" key={suggestion.id}>
              <div className="row-between" style={{ alignItems: 'baseline' }}>
                <div>
                  <div className="card-kicker">{label('occ', suggestion.occasion)} · {label('style', suggestion.style)} · {label('mood', suggestion.mood)}</div>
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
                {open[suggestion.id] ? t('o.hideItems') : t('o.items')}
              </button>

              {open[suggestion.id] && (
                <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
                  {suggestion.items.map((item) => {
                    const isOpen = swapping && swapping.look === suggestion.id && swapping.item === item.id;
                    const choices = data.state.clothingItems.filter((other) => other.category === item.category 
                    && other.available && !suggestion.items.some((used) => used.id === other.id));
                    return (
                    <div key={item.id} style={{ borderBottom: '1px solid var(--color-divider)', paddingBottom: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <ItemImage item={item} hex={data.hex(item.color)} size="thumb" />
                        <span style={{ flex: 1, fontSize: 14 }}>{item.name}</span>
                        <span className="muted" style={{ fontSize: 12 }}>{label('cat', item.category)}</span>
                        <button type="button" className="btn btn-ghost"
                        onClick={() => setSwapping(isOpen ? null : { look: suggestion.id, item: item.id })}>
                          {isOpen ? t('cancel') : t('edit')}
                          </button>
                          </div>
                          {isOpen && (
                          <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
                            {choices.length === 0 && (
                            <span className="muted" style={{ fontSize: 12 }}>
                              {ar ? 'لا توجد قطع أخرى من هذه الفئة في خزانتك.' : 'No other pieces of this category in your wardrobe.'}
                              </span>
                              )}
                              {choices.map((other) => (
                              <button key={other.id} type="button" className="btn btn-ghost"
                              style={{ display: 'flex', alignItems: 'center', gap: 10, textAlign: 'start' }}
                              onClick={() => swapItem(suggestion, item, other)}>
                                <ItemImage item={other} hex={data.hex(other.color)} size="thumb" />
                                <span style={{ flex: 1, fontSize: 14 }}>{other.name}</span>
                                </button>
                                ))}
                          </div>                           
                          )}
                          </div>
                          );
                          })}
                </div>
              )}

              <ul className="note muted" style={{ paddingInlineStart: 18, margin: '14px 0 0' }}>
                {suggestion.notes.map((text) => <li key={text}>{note(text)}</li>)}
              </ul>

              <div className="actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => { data.actions.likeSuggestion({ ...suggestion, name: name(suggestion) }); say(suggestion.id, t('o.likedMsg')); }}
                >
                  {liked ? t('liked') : t('like')}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => { data.actions.planSuggestion({ ...suggestion, name: name(suggestion) }); say(suggestion.id, t('o.plannedMsg')); }}
                >
                  {t('o.plan')}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setTryOn({ title: name(suggestion), items: suggestion.items })}>{t('mq.try')}</button>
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
          <h2 className="h2" id="favs">{t('o.favs')}</h2>
          <p className="muted" style={{ margin: '4px 0 18px' }}>{t('o.favsLead')}</p>
          <div className="grid">
            {favourites.map((outfit) => (
              <article className="card" key={outfit.id}>
                <div className="card-kicker">{label('occ', outfit.occasion)} · {label('style', outfit.style)}</div>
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
                    <label className="muted" htmlFor={`plan-${outfit.id}`}>{t('o.whichDay')}</label>
                    <input
                      id={`plan-${outfit.id}`}
                      type="date"
                      className="input"
                      value={planning[outfit.id]}
                      onChange={(e) => setPlanning((current) => ({ ...current, [outfit.id]: e.target.value }))}
                    />
                    {data.state.plannerEntries.some((entry) => entry.date === planning[outfit.id]) && (
                      <span className="muted" style={{ fontSize: 12 }}>{t('o.replace')}</span>
                    )}
                    <div className="row">
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={!planning[outfit.id]}
                        onClick={() => {
                          data.actions.planOutfit(planning[outfit.id], outfit.id);
                          say(outfit.id, t('o.plannedFor', { day: formatDate(planning[outfit.id]) }));
                          setPlanning((current) => { const next = { ...current }; delete next[outfit.id]; return next; });
                        }}
                      >
                        {t('o.savePlan')}
                      </button>
                      <button type="button" className="btn btn-ghost"
                        onClick={() => setPlanning((current) => { const next = { ...current }; delete next[outfit.id]; return next; })}>
                        {t('cancel')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="row" style={{ marginTop: 14, gap: 6 }}>
                    <button type="button" className="btn btn-secondary"
                      onClick={() => setPlanning((current) => ({ ...current, [outfit.id]: todayIso() }))}>
                      {t('o.addPlanner')}
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => setTryOn({ title: outfit.name, items: data.getOutfitItems(outfit.id).length ? data.getOutfitItems(outfit.id) : data.postPieces(outfit) })}>{t('mq.try')}</button>
                    <button type="button" className="btn btn-ghost" onClick={() => setComposer({ outfit })}>{t('edit')}</button>
                    <button type="button" className="btn btn-ghost" onClick={() => data.actions.togglePublished(outfit.id)}>
                      {outfit.published ? t('o.unpublish') : t('o.publish')}
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => data.actions.toggleFavourite(outfit.id)}>{t('remove')}</button>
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
      {tryOn && <Mannequin items={tryOn.items} title={tryOn.title} gender={gender} hex={data.hex} onClose={() => setTryOn(null)} />}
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
