/**
 * Bag — the Shopping bag: products the user is thinking of buying.
 *
 *  1. Add: paste a product link (the server reads the shop's page) or upload
 *     a screenshot. The user checks name, category and colour, then saves.
 *  2. Each product shows how many pieces of the wardrobe it goes with and
 *     whether its colour suits the user's undertone.
 *  3. Try on: the product + matching wardrobe pieces on the mannequin.
 *     Buy: opens the shop's product page. I bought it: moves it to the wardrobe.
 *  4. Try links (Phase 2): a shop's "Try on" button opens the app with the
 *     product; it appears here ready to check, and saving opens the try-on.
 */
import { useEffect, useState } from 'react';
import { CATEGORIES, newId } from '../models/index.js';
import { COLOR_KEYS, scoreUndertone } from '../services/colourMatchingService.js';
import { detectColour, prepareItemImage } from '../services/imageService.js';
import {
  fetchProduct, guessCategory, matchingPieces, photoFromDataUrl, productFromTryLink, takePendingTry
} from '../services/productService.js';
import ItemImage from '../components/ItemImage.jsx';
import BagTryOn from '../components/BagTryOn.jsx';
import { useLang } from '../i18n/LanguageContext.jsx';

/** Error from /api/product -> text key. */
function errorKey(error) {
  if (error.status === 400) return 'bag.err.url';
  if (error.status === 422) return 'bag.err.notFound';
  if (error.status === 502) return 'bag.err.blocked';
  return 'ai.noServer';
}

export default function Bag({ data }) {
  const { t, label, note, msg } = useLang();
  const bag = data.state.bagItems || [];
  const wardrobe = data.state.clothingItems;
  const gender = data.state.user.preferences?.gender || 'Female';

  const [link, setLink] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState(null);       // the product being checked before saving
  const [tryOn, setTryOn] = useState(null);       // bag item open in the try-on picker
  const [incoming, setIncoming] = useState('');   // brand name while a try-link product loads

  // A product sent by a shop's "Try on" button (try link): load it as a draft.
  // Not cancelled on unmount: takePendingTry() hands the product over only once.
  useEffect(() => {
    const link = takePendingTry();
    if (!link) return;
    const brand = link.brand || t('bag.shop');
    setIncoming(brand);
    setError('');
    productFromTryLink(link)
      .then(async (product) => {
        const color = COLOR_KEYS.includes(product.color) ? product.color : await detectColour(product.image);
        const category = CATEGORIES.includes(product.category)
          ? product.category
          : guessCategory(product.name, product.categoryText, product.productUrl);
        setDraft({
          name: product.name, brand: product.brand, price: product.price, currency: product.currency,
          productUrl: product.productUrl, image: product.image, color, category, fromBrand: product.brand || brand
        });
      })
      .catch((problem) => setError(t(problem.status === 400 ? 'bag.err.tryLink' : errorKey(problem))))
      .finally(() => setIncoming(''));
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  /** Paste a link -> server reads the page -> draft to check. */
  async function addFromLink(event) {
    event.preventDefault();
    if (!link.trim()) return;
    setLoading(true);
    setError('');
    setDraft(null);
    try {
      const product = await fetchProduct(link);
      const image = await photoFromDataUrl(product.image);
      const color = await detectColour(image);
      setDraft({
        name: product.name, brand: product.brand, price: product.price, currency: product.currency,
        productUrl: product.url, image, color,
        category: guessCategory(product.name, product.category, product.url)
      });
    } catch (problem) {
      setError(t(errorKey(problem)));
    } finally {
      setLoading(false);
    }
  }

  /** Upload a screenshot -> draft to check (keeps the typed link for "Buy"). */
  async function addFromScreenshot(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    try {
      const image = await prepareItemImage(file);
      const color = await detectColour(image);
      const productUrl = /^https?:\/\//i.test(link.trim()) ? link.trim() : '';
      setDraft({
        name: '', brand: '', price: '', currency: '', productUrl, image, color,
        category: guessCategory(file.name, productUrl)
      });
    } catch (problem) {
      setError(msg(problem.message));
    }
  }

  function saveDraft(event) {
    event.preventDefault();
    if (!draft.name.trim()) { setError(t('bag.needName')); return; }
    if (draft.fromBrand) {
      // From a shop's button: save (once — the button may be pressed twice) and go straight to the try-on.
      const existing = draft.productUrl && bag.find((item) => item.productUrl === draft.productUrl);
      const item = existing || { ...draft, id: newId() };
      if (!existing) data.actions.addBagItem(item);
      setTryOn(item);
    } else {
      data.actions.addBagItem(draft);
    }
    setDraft(null);
    setLink('');
    setError('');
  }

  const set = (key) => (event) => setDraft((current) => ({ ...current, [key]: event.target.value }));

  return (
    <section className="screen">
      <div>
        <h1 className="h1">{t('bag.title')}</h1>
        <p className="muted" style={{ margin: '6px 0 0' }}>{t('bag.lead')}</p>
      </div>

      {/* ---- add a product ---- */}
      <form className="card" onSubmit={addFromLink}>
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <div className="field" style={{ flex: '1 1 320px' }}>
            <label htmlFor="bag-link">{t('bag.linkLabel')}</label>
            <input
              id="bag-link" className="input" type="url" dir="ltr" value={link}
              onChange={(event) => setLink(event.target.value)} placeholder="https://www.zara.com/…"
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading || !link.trim()}>
            {loading ? t('bag.fetching') : t('bag.fetch')}
          </button>
        </div>
        <div className="row" style={{ alignItems: 'center', gap: 10, marginTop: 12 }}>
          <span className="muted">{t('bag.or')}</span>
          <label className="btn btn-ghost" style={{ cursor: 'pointer' }}>
            {t('bag.screenshot')}
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={addFromScreenshot} />
          </label>
        </div>
        {error && !draft && <p className="notice-red">{error}</p>}
      </form>

      {/* Shows a loading indicator while an item arrives from the extension. */}
      {incoming && (
        <div className="card loading-wait" style={{ justifyItems: 'start' }}>
          <span className="loading-spin" />
          {t('bag.incoming', { brand: incoming })}
        </div>
      )}

      {/* ---- check the details before saving ---- */}
      {draft && (
        <form className="card" onSubmit={saveDraft}>
          {draft.fromBrand && (
            <div style={{ marginBottom: 10 }}><span className="tag tag-accent">{t('bag.fromBrand', { brand: draft.fromBrand })}</span></div>
          )}
          <div className="card-kicker">{t('bag.review')}</div>
          <div className="row" style={{ alignItems: 'flex-start', gap: 20, marginTop: 'var(--space-2)' }}>
            <div className="upload-frame"><img src={draft.image} alt={draft.name} /></div>
            <div className="grid" style={{ flex: '1 1 320px' }}>
              <div className="field">
                <label htmlFor="bag-name">{t('name')}</label>
                <input id="bag-name" className="input" value={draft.name} onChange={set('name')} />
              </div>
              <div className="field">
                <label htmlFor="bag-brand">{t('bag.brand')}</label>
                <input id="bag-brand" className="input" value={draft.brand} onChange={set('brand')} />
              </div>
              <div className="field">
                <label htmlFor="bag-category">{t('category')}</label>
                <select id="bag-category" className="input" value={draft.category} onChange={set('category')}>
                  {CATEGORIES.map((option) => <option key={option} value={option}>{label('cat', option)}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="bag-color">{t('colour')}</label>
                <select id="bag-color" className="input" value={draft.color} onChange={set('color')}>
                  {COLOR_KEYS.map((key) => <option key={key} value={key}>{label('color', key)}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="bag-price">{t('bag.price')}</label>
                <input id="bag-price" className="input" dir="ltr" value={[draft.price, draft.currency].filter(Boolean).join(' ')}
                  onChange={(event) => setDraft((current) => ({ ...current, price: event.target.value, currency: '' }))} />
              </div>
            </div>
          </div>
          {error && <p className="notice-red">{error}</p>}
          <div className="row" style={{ marginTop: 'var(--space-3)' }}>
            <button type="submit" className="btn btn-primary">{t(draft.fromBrand ? 'bag.saveTry' : 'bag.save')}</button>
            <button type="button" className="btn btn-ghost" onClick={() => { setDraft(null); setError(''); }}>{t('cancel')}</button>
          </div>
        </form>
      )}

      {/* ---- the bag ---- */}
      {bag.length === 0 ? (
        <p className="empty muted">{t('bag.empty')}</p>
      ) : (
        <div className="grid">
          {bag.map((item) => {
            const matches = matchingPieces(item, wardrobe).length;
            const tone = scoreUndertone([item.color], data.state.user.undertone);
            const kicker = [item.brand, [item.price, item.currency].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
            return (
              <article className="card" key={item.id}>
                <div className="plate" style={{ padding: 6 }}>
                  <ItemImage item={item} hex={data.hex(item.color)} />
                </div>
                {kicker && <div className="card-kicker" style={{ marginTop: 12 }}>{kicker}</div>}
                <h3 className="card-title" style={{ margin: kicker ? '6px 0 8px' : '12px 0 8px' }}>{item.name}</h3>
                <div className="row" style={{ gap: 6 }}>
                  <span className="tag tag-outline">{label('cat', item.category)}</span>
                  <span className="tag tag-neutral">{label('color', item.color)}</span>
                </div>
                <p className="muted" style={{ fontSize: 13, margin: '10px 0 0' }}>
                  {t('bag.goesWith', { n: matches })} · {note(tone.reason)}
                </p>
                <div className="actions" style={{ justifyContent: 'space-between' }}>
                  <button type="button" className="btn btn-primary" onClick={() => setTryOn(item)}>{t('bag.tryOn')}</button>
                  {item.productUrl && (
                    <a className="btn btn-ghost" href={item.productUrl} target="_blank" rel="noopener noreferrer">
                      {t('bag.buy', { brand: item.brand || t('bag.shop') })}
                    </a>
                  )}
                </div>
                <div className="actions" style={{ justifyContent: 'space-between', marginTop: 8 }}>
                  <button type="button" className="btn btn-ghost" onClick={() => data.actions.bagItemBought(item.id)}>{t('bag.bought')}</button>
                  <button type="button" className="btn btn-ghost" onClick={() => data.actions.removeBagItem(item.id)}>{t('remove')}</button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {tryOn && <BagTryOn data={data} bagItem={tryOn} gender={gender} onClose={() => setTryOn(null)} />}
    </section>
  );
}
