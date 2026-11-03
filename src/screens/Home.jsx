/**
 * Home — the dashboard.
 *  1. Hero: the user's own pieces (a grid of up to 6) beside the headline,
 *     which reveals word by word.
 *  1b. "Shop the brand you love": the brands as two sliding lines of logos
 *     (each opens the shop's website) + a button to the Bag.
 *  2. Automatic insights: today's weather, wardrobe gaps with shop links,
 *     and pieces not worn for 30 days.
 *  4. Counters that fan out and count up.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import ItemImage from '../components/ItemImage.jsx';
import { CATEGORIES, localIso } from '../models/index.js';
import { CountUp, FanStack, HorizontalScroll, Marquee, Orbit, PhotoTrail, StreamIn, Parallax, RevealWords, ScrollHighlight, StackedCards, ZoomIn } from '../components/Motion.jsx';
import { useLang } from '../i18n/LanguageContext.jsx';
import { useWeather } from '../hooks/useWeather.js';
import {
  categoryMix, colourStory, forgottenItems, mostVersatile, possibleLooks, tipOfTheDay, trendingPosts, undertonePalette, unusedItems,
  wardrobeGaps, weatherKey, weekPlan
} from '../services/insights.js';

const TIPS = 7;

/** The seven local dates of this week, Sunday first. */
function thisWeek() {
  const start = new Date();
  start.setDate(start.getDate() - start.getDay());
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return localIso(d); });
}
import { SHOPS, SHOPS_FOR_GAP, shopByName } from '../data/shops.js';
import { WORLD_STYLES } from '../data/worldStyles.js';

/** A shop's logo from Google's site-icon service (same source as ShopCarousel). */
const brandIcon = (shop) => `https://www.google.com/s2/favicons?domain=${new URL(shop.url).hostname}&sz=256`;

const CARD = 176;          // one brand card (160px) + the 16px gap
const SPEED = 0.07;        // slow drift: px per millisecond (~70px a second)
const JUMP = CARD * 3;     // one arrow press moves three brands

/**
 * BrandStrip — all the brands as one endless sliding line of brand-image
 * cards. It drifts on its own (the other way in Arabic) and pauses while the
 * mouse is over it. The two arrows under it glide three brands back or
 * forward, to see the choices faster. Each card shows the brand's logo big
 * with its name under it and opens the shop's own website in a new tab.
 * The list is shown twice so the loop has no gap; the second copy is hidden
 * from screen readers and the Tab key.
 */
function BrandStrip({ shops, ar }) {
  const track = useRef(null);
  const pos = useRef(0);       // how far the line has moved, in px
  const jump = useRef(0);      // what is left of an arrow glide, in px
  const paused = useRef(false);
  const loop = [...shops, ...shops];

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(now - last, 50);
      last = now;
      if (!still && !paused.current) pos.current += SPEED * dt;
      if (jump.current) {
        const step = still || Math.abs(jump.current) < 1 ? jump.current : jump.current * (1 - 0.88 ** (dt / 16));
        pos.current += step;
        jump.current -= step;
      }
      const half = track.current ? track.current.scrollWidth / 2 : 0;
      if (half) pos.current = ((pos.current % half) + half) % half;
      if (track.current) track.current.style.transform = `translateX(${ar ? pos.current : -pos.current}px)`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ar]);

  const hold = (on) => () => { paused.current = on; };
  const arrow = { width: 44, height: 44, borderRadius: '50%', fontSize: 18 };

  return (
    <div onMouseEnter={hold(true)} onMouseLeave={hold(false)} onFocus={hold(true)} onBlur={hold(false)}
      style={{ display: 'grid', gap: 12 }}>
      <div className="marquee">
        <div ref={track} style={{ display: 'flex', width: 'max-content', gap: 16, padding: '8px 0', willChange: 'transform' }}>
          {loop.map((shop, index) => {
            const copy = index >= shops.length;
            return (
              <a key={`${shop.name}-${index}`} className="card" href={shop.url} target="_blank" rel="noopener noreferrer"
                aria-hidden={copy || undefined} tabIndex={copy ? -1 : undefined} title={ar ? shop.ar : shop.name}
                style={{ flex: 'none', width: 160, padding: '18px 12px 14px', display: 'grid', justifyItems: 'center', gap: 12,
                  textDecoration: 'none', color: 'inherit', background: '#fff' }}>
                <span className="shop-logo" style={{ width: 112, height: 112, borderRadius: 16 }}>
                  <span className="shop-mono" aria-hidden="true" style={{ fontSize: 48 }}>{shop.name.replace(/[^A-Za-z]/g, '').slice(0, 1)}</span>
                  {/* hidden until it has loaded, so a slow or blocked image never shows as broken */}
                  <img src={brandIcon(shop)} alt="" loading="lazy" style={{ opacity: 0, width: 80, height: 80 }}
                    onLoad={(event) => { event.currentTarget.style.opacity = 1; }}
                    onError={(event) => { event.currentTarget.style.display = 'none'; }} />
                </span>
                <span style={{ fontSize: 15, textAlign: 'center', lineHeight: 1.3 }}>{ar ? shop.ar : shop.name}</span>
              </a>
            );
          })}
        </div>
      </div>

      {/* the arrows: back / forward three brands (the row flips by itself in Arabic) */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 14 }}>
        <button type="button" className="btn btn-icon" style={arrow} aria-label={ar ? 'البراندات السابقة' : 'Previous brands'}
          onClick={() => { jump.current -= JUMP; }}>{ar ? '→' : '←'}</button>
        <button type="button" className="btn btn-icon" style={arrow} aria-label={ar ? 'البراندات التالية' : 'Next brands'}
          onClick={() => { jump.current += JUMP; }}>{ar ? '←' : '→'}</button>
      </div>
    </div>
  );
}

// Receives category navigation so Home cards can open Women, Men, or Kids pages
export default function Home({
  data,
  onNavigate,
  onCategoryNavigate
}) {
  const { state, stats } = data;
  const { t, L, ar, label, note, lookName, post: showPost } = useLang();
  const weather = useWeather();
  const hour = new Date().getHours();
  const greeting = t(hour < 12 ? 'home.morning' : hour < 18 ? 'home.afternoon' : 'home.evening');
  const gaps = wardrobeGaps(state.clothingItems);
  const prefs = state.user.preferences || {};

  // Automation 1 — outfit of the day: generated on load from the user's style + today's weather.
  const [otdIndex, setOtdIndex] = useState(0);
  const otd = useMemo(() => data.generate({
    style: prefs.favouriteStyle || 'All', mood: 'Calm', occasion: 'EveryDay',
    season: weather.status === 'ok' ? weather.season : 'All', shape: 'Any', extras: 'Auto'
  }), [data.generate, prefs.favouriteStyle, weather.status, weather.season]);   // eslint-disable-line react-hooks/exhaustive-deps
  const look = otd.suggestions.length ? otd.suggestions[otdIndex % otd.suggestions.length] : null;
  const [otdMsg, setOtdMsg] = useState('');

  // Automation 2 — plan the rest of the week in one tap.
  const week = thisWeek();
  const today = localIso();
  const planned = state.plannerEntries.map((entry) => entry.date);
  const freeDays = week.filter((date) => date >= today && !planned.includes(date));
  const [weekMsg, setWeekMsg] = useState('');
  function planWeek() {
    const requests = weekPlan(week, planned, {
      today, style: prefs.favouriteStyle || 'All', season: weather.status === 'ok' ? weather.season : 'All'
    });
    const used = new Set();
    const plans = requests.map(({ date, request }) => {
      const result = data.generate(request);
      // pick the best look not used earlier this week
      const suggestion = result.suggestions.find((s) => !used.has(s.items.map((i) => i.id).join())) || result.suggestions[0];
      if (!suggestion) return null;
      used.add(suggestion.items.map((i) => i.id).join());
      return { date, suggestion, name: lookName(suggestion) };
    }).filter(Boolean);
    data.actions.autoPlanWeek(plans);
    setWeekMsg(t('wk.done', { n: plans.length }));
  }

  // Automation 3 — wardrobe analysis.
  const colours = colourStory(state.clothingItems).slice(0, 6);
  const mix = categoryMix(state.clothingItems, CATEGORIES);
  const maxMix = Math.max(1, ...mix.map((m) => m.count));
  const versatile = mostVersatile(state);
  const unused = unusedItems(state);
  const trending = trendingPosts(state.communityPosts).map(showPost);
  const tip = tipOfTheDay(TIPS);
  const looksCount = possibleLooks(state.clothingItems);
  // Lookbook = saved favourites + fresh ideas generated automatically (one per occasion & mood).
  const saved = state.outfits.filter((o) => o.favourite).slice(0, 10);
  const ideas = useMemo(() => {
    const out = []; const seen = new Set();
    [['EveryDay', 'Bright'], ['University', 'Calm'], ['Work', 'Bold'], ['Gathering', 'Soft'], ['Travel', 'Energetic'], ['Sport', 'Energetic'], ['Gathering', 'Bold'], ['Work', 'Calm']]
      .forEach(([occasion, mood]) => {
        const result = data.generate({ occasion, mood, style: 'All', season: 'All', shape: 'Any', extras: 'Auto' });
        const pick = result.suggestions.find((s) => !seen.has(s.items.map((i) => i.id).join()));
        if (pick) { seen.add(pick.items.map((i) => i.id).join()); out.push(pick); }
      });
    return out;
  }, [data.generate]);   // eslint-disable-line react-hooks/exhaustive-deps
  const lookbook = [
    ...saved.map((outfit) => ({
      kind: 'saved', key: outfit.id, outfit,
      pieces: data.getOutfitItems(outfit.id).length ? data.getOutfitItems(outfit.id) : data.postPieces(outfit),
      title: outfit.name, occasion: outfit.occasion, style: outfit.style, score: outfit.score
    })),
    ...ideas.map((s) => ({
      kind: 'idea', key: s.id, suggestion: s, pieces: s.items,
      title: lookName(s), occasion: s.occasion, style: s.style, score: s.score
    }))
  ];
  const [lbSaved, setLbSaved] = useState({});
  const forgotten = forgottenItems(state);
  const tone = state.user.undertone;
  const palette = undertonePalette(tone, state.clothingItems);

  const counters = [
    { label: t('count.items'), value: stats.items, hint: t('count.itemsHint') },
    { label: t('count.favs'), value: stats.favourites, hint: t('count.favsHint') },
    { label: t('count.planned'), value: stats.planned, hint: t('count.plannedHint') },
    { label: t('count.shared'), value: data.myPosts.length, hint: t('count.sharedHint') }
  ];

  const shopLink = (name) => {
    const shop = shopByName(name);
    return (
      <a key={name} className="btn btn-ghost btn-sm" href={shop.url} target="_blank" rel="noopener noreferrer">
        {ar ? shop.ar : shop.name}
      </a>
    );
  };

  return (
    <section className="screen">
      {/* Main editorial hero: the user's own wardrobe first, beside the headline */}
      <div className="split home-fashion-hero">
        <Parallax strength={0.05}>
          <div className="rail">
            <div
              className="muted kicker"
              style={{ textAlign: 'center', marginBottom: 12 }}
            >
              {t('home.yourWardrobe')}
            </div>

            {/* The user's pieces as a grid: up to 6 tiles; with more, the last tile is "+N" and opens the wardrobe */}
            {state.clothingItems.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px 10px' }}>
                <p className="muted" style={{ margin: '0 0 14px' }}>{t('home.empty')}</p>
                <button type="button" className="btn btn-secondary" onClick={() => onNavigate('Wardrobe')}>
                  {t('home.openWardrobe')}
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
                {(state.clothingItems.length > 6 ? state.clothingItems.slice(0, 5) : state.clothingItems).map((item) => (
                  <button key={item.id} type="button" title={item.name} onClick={() => onNavigate('Wardrobe')}
                    style={{ appearance: 'none', border: 0, background: 'none', padding: 0, cursor: 'pointer' }}>
                    <ItemImage item={item} hex={data.hex(item.color)} />
                  </button>
                ))}
                {state.clothingItems.length > 6 && (
                  <button type="button" onClick={() => onNavigate('Wardrobe')} className="card"
                    style={{ display: 'grid', placeItems: 'center', alignContent: 'center', gap: 4, cursor: 'pointer', padding: 8 }}>
                    <span className="display" style={{ fontSize: 34, margin: 0 }}>+{state.clothingItems.length - 5}</span>
                    <span className="muted" style={{ fontSize: 13 }}>{t('home.openWardrobe')}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </Parallax>

        <div>
          <div className="muted kicker">
            {t('home.greet', { greeting, name: state.user.name })}
          </div>

          <RevealWords
            as="h1"
            className="display"
            text={t('home.title')}
          />

          <p className="muted lead">
            {t('home.lead', {
              n: stats.items,
              tone: L.tone[tone] || tone,
              toneDef: L.toneDef?.[tone]
            })}
          </p>

          <div className="row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onNavigate('Outfit')}
            >
              {t('home.generate')}
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onNavigate('Wardrobe')}
            >
              {t('home.openWardrobe')}
            </button>
          </div>
        </div>
      </div>

      {/* Retail section: the brands, then a way into the Bag to try their pieces on */}
      <div className=" home-fashion-hero2">

          <RevealWords
            as="h1"
            className="display"
            text={t('Shop the brand you love, but OUTFIT THEM FIRST!!')}
          />
           <ZoomIn>
        <div className="rail">
          <div className="muted kicker" style={{ textAlign: 'center' }}>{t('TRY IT BEFORE YOU BUY IT')}</div>
          {/* The brands: one sliding line of brand images, all the shops */}
          <BrandStrip ar={ar} shops={SHOPS} />
        </div>
      </ZoomIn>

          <p className="muted lead">
            {t('Send any piece from your favourite brands to your bag, then try it on the mannequin next to clothes you already own')}
          </p>

          <div className="row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onNavigate('Bag')}
            >
              {t('Open my bag')}
            </button>
          </div>
        </div>




      {/* Fashion category section used by the navigation dropdown */}
      <section className="home-categories" id="home-categories">
        <div className="home-section-heading">
          <div className="muted kicker">Explore</div>
          <h2 className="h2">Shop by Category</h2>
        </div>

        <div className="home-category-grid">
          {/* Opens the Women category page when the card is clicked */}
          <article
            className="home-category-card home-category-women"
            id="category-women"
            onClick={() => onCategoryNavigate?.('Women')}
            role="button"
            tabIndex={0}
          >            <span className="home-category-number">01</span>
            <div>
              <h3>Women</h3>
              <p>Elegant everyday styles and curated looks.</p>
            </div>
          </article>

          {/* Opens the Men category page when the card is clicked */}
          <article
            className="home-category-card home-category-men"
            id="category-men"
            onClick={() => onCategoryNavigate?.('Men')}
            role="button"
            tabIndex={0}
          >            <span className="home-category-number">02</span>
            <div>
              <h3>Men</h3>
              <p>Modern essentials with a refined finish.</p>
            </div>
          </article>

          {/* Opens the Kids category page when the card is clicked */}
          <article
            className="home-category-card home-category-kids"
            id="category-kids"
            onClick={() => onCategoryNavigate?.('Kids')}
            role="button"
            tabIndex={0}
          >            <span className="home-category-number">03</span>
            <div>
              <h3>Kids</h3>
              <p>Comfortable pieces with playful style.</p>
            </div>
          </article>
        </div>
      </section>


      {/* Possible outfits: a big counting number */}
      {looksCount > 0 && (
        <section className="possible">
          <div className="muted kicker">{t('pl.kicker')}</div>
          <div className="possible-num"><CountUp value={looksCount} duration={1600} /></div>
          <p className="possible-line">{t('pl.line', { n: looksCount })}</p>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('Outfit')}>{t('pl.cta')} ✨</button>
        </section>
      )}

      {/* Try favourites on the fashion mannequin */}
      <section className="card mq-promo">
        <div className={`mq mq-mini ${state.user.preferences?.gender === 'Male' ? 'mq-male' : 'mq-female'}`} aria-hidden="true">
          <span className="mq-head" /><span className="mq-neck" /><span className="mq-body" />
          <span className="mq-leg mq-leg-l" /><span className="mq-leg mq-leg-r" /><span className="mq-stand" />
        </div>
        <div>
          <div className="card-kicker">{t('mq.kicker')}</div>
          <h2 className="h2" style={{ margin: '6px 0 8px' }}>{t('mq.homeTitle')}</h2>
          <p className="muted" style={{ margin: '0 0 16px' }}>{t('mq.homeLead')}</p>
          <button type="button" className="btn btn-primary" onClick={() => { sessionStorage.setItem('smartOutfit.tryOn', '1'); onNavigate('Outfit'); }}>
            {t('mq.homeCta')} 🧍
          </button>
        </div>
      </section>

      {/* Outfit of the day (automatic) */}
      <section className="card otd">
        <div className="otd-text">
          <div className="card-kicker">{t('otd.kicker')}</div>
          {look ? (
            <>
              <h2 className="h2" style={{ margin: '8px 0 6px' }}>{lookName(look)}</h2>
              <p className="muted" style={{ margin: '0 0 14px' }}>{t('otd.lead')}</p>
              <div className="otd-score"><span className="score"><CountUp value={look.score} /></span><span className="muted">/ 100</span></div>
              <ul className="note muted" style={{ paddingInlineStart: 18, margin: '12px 0 16px' }}>
                {look.notes.slice(0, 3).map((text) => <li key={text}>{note(text)}</li>)}
              </ul>
              <div className="row" style={{ gap: 8 }}>
                <button type="button" className="btn btn-primary" onClick={() => { data.actions.planSuggestion({ ...look, name: lookName(look) }); setOtdMsg(t('o.plannedMsg')); }}>{t('otd.planToday')}</button>
                <button type="button" className="btn btn-secondary" onClick={() => { data.actions.likeSuggestion({ ...look, name: lookName(look) }); setOtdMsg(t('o.likedMsg')); }}>{t('like')}</button>
                {otd.suggestions.length > 1 && (
                  <button type="button" className="btn btn-ghost" onClick={() => { setOtdIndex((i) => i + 1); setOtdMsg(''); }}>{t('otd.another')} ↻</button>
                )}
              </div>
              {otdMsg && <p className="note" style={{ color: 'var(--color-accent-700)', margin: '10px 0 0' }}>{otdMsg}</p>}
            </>
          ) : (
            <p className="muted" style={{ margin: '10px 0 0' }}>{t('otd.empty')}</p>
          )}
        </div>
        {look && (
          <div className="otd-look" key={look.id}>
            {look.items.map((item, i) => (
              <div className="otd-piece" key={item.id} style={{ '--i': i }}>
                <ItemImage item={item} hex={data.hex(item.color)} />
                <span className="muted">{label('cat', item.category)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Dark manifesto band: words light up as you scroll */}
      <PhotoTrail className="manifesto" items={state.clothingItems} hex={data.hex}>
        <ScrollHighlight text={t('man.text')} />
        {state.clothingItems.length > 0 && <p className="trail-hint">{t('man.hint')}</p>}
      </PhotoTrail>

      {/* Orbit: the photos turn in a circle as you scroll */}
      {state.clothingItems.length >= 4 && (
        <Orbit items={state.clothingItems} hex={data.hex}
          tags={['Casual', 'Formal', 'Sporty', 'Classic'].map((s) => label('style', s))}>
          <div className="muted kicker">{t('orb.kicker')}</div>
          <h2 className="display" style={{ margin: '8px 0' }}>{t('orb.title')} <span className="orbit-accent">{t('orb.accent')}</span></h2>
          <p className="muted" style={{ margin: '0 0 18px' }}>{t('orb.lead', { n: state.clothingItems.length })}</p>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('Outfit')}>{t('orb.cta')} ✨</button>
        </Orbit>
      )}

      {/* Stream: statement on one side, photos travel in from the other */}
      {(
        <StreamIn
          items={WORLD_STYLES.map((w) => ({ ...w, id: w.file }))}
          hex={data.hex}
          renderItem={(w) => (
            <figure className="world-card" style={{ background: w.tint }}>
              <img src={w.photo} alt={ar ? w.ar : w.en} loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
              <figcaption><b>{ar ? w.ar : w.en}</b><span>{ar ? w.placeAr : w.place}</span></figcaption>
            </figure>
          )}
          finale={<h2 className="display stream-end">{t('str.end')}</h2>}>
          <h2 className="display stream-title">{t('str.a')} <span className="orbit-accent">{t('str.b')}</span> {t('str.c')}</h2>
          <p className="muted" style={{ maxWidth: '36ch', margin: '14px 0 0' }}>{t('str.lead')}</p>
        </StreamIn>
      )}

      {/* Big sliding words band */}
      <div className="word-band" aria-hidden="true">
        <div className="word-track">
          {[0, 1, 2, 3].map((k) => <span key={k}>{t('band.words')}</span>)}
        </div>
      </div>

      {/* Seasons: cards stack on top of each other as you scroll (pure CSS sticky) */}
      <section className="seasons">
        <div className="seasons-head">
          <div className="muted kicker">{t('sea.kicker')}</div>
          <RevealWords as="h2" className="display" style={{ fontSize: 'clamp(32px, 4.8vw, 56px)' }} text={t('sea.title')} />
        </div>
        {['Spring', 'Summer', 'Autumn', 'Winter'].map((season, i) => {
          const pieces = state.clothingItems.filter((item) => item.season === season || item.season === 'All');
          return (
            <article key={season} className={`season-card season-${season.toLowerCase()}`} style={{ '--i': i }}>
              <div className="season-text">
                <span className="season-num">0{i + 1}</span>
                <h3 className="display" style={{ fontSize: 'clamp(30px, 4vw, 52px)', margin: 0 }}>{label('season', season)}</h3>
                <p style={{ margin: '10px 0 6px' }}>{t(`sea.${season}`)}</p>
                <p className="muted" style={{ margin: '0 0 18px' }}>{t('sea.line', { n: pieces.length })}</p>
                <button type="button" className="btn btn-primary" onClick={() => onNavigate('Outfit')}>{t('sea.cta')} →</button>
              </div>
              <div className="season-pieces">
                {pieces.slice(0, 6).map((item) => <ItemImage key={item.id} item={item} hex={data.hex(item.color)} />)}
              </div>
            </article>
          );
        })}
      </section>

      {/* Lookbook: sticks while you scroll, the looks slide sideways */}
      {lookbook.length > 0 ? (
        <HorizontalScroll title={(
          <div className="hscroll-head">
            <div className="muted kicker">{t('lb.kicker')}</div>
            <h2 className="display" style={{ fontSize: 'clamp(30px, 4.4vw, 46px)', margin: '6px 0 0' }}>{t('lb.title')} {ar ? '←' : '→'}</h2>
            <p className="muted" style={{ margin: '6px 0 0' }}>{t('lb.of', { n: saved.length, total: lookbook.length })} · ♥ {t('lb.saved')} / ✨ {t('lb.idea')}</p>
          </div>
        )}>
          {lookbook.map((look, i) => (
            <article className={`card lb-card ${look.kind === 'idea' ? 'lb-idea' : ''}`} key={look.key} style={{ '--r': `${(i % 2 ? 1 : -1) * 1.2}deg` }}>
              <span className="lb-num">{String(i + 1).padStart(2, '0')}</span>
              <span className={`tag ${look.kind === 'idea' ? 'tag-accent' : 'tag-outline'}`} style={{ justifySelf: 'start' }}>
                {look.kind === 'idea' ? '✨ ' + t('lb.idea') : '♥ ' + t('lb.saved')}
              </span>
              <div className="lb-pieces">
                {look.pieces.slice(0, 4).map((piece, k) => <ItemImage key={k} item={piece} hex={data.hex(piece.color)} />)}
              </div>
              <div className="card-kicker">{label('occ', look.occasion)} · {label('style', look.style)}</div>
              <h3 className="card-title" style={{ margin: '4px 0 0' }}>{look.title}</h3>
              <div className="row-between" style={{ alignItems: 'center', marginTop: 10 }}>
                {look.score ? <span className="score" style={{ fontSize: 22 }}>{look.score}</span> : <span />}
                {look.kind === 'idea' && (
                  lbSaved[look.key]
                    ? <span className="muted" style={{ fontSize: 12 }}>♥ {t('lb.saved')}</span>
                    : <button type="button" className="btn btn-secondary btn-sm"
                      onClick={() => { data.actions.likeSuggestion({ ...look.suggestion, name: look.title }); setLbSaved((c) => ({ ...c, [look.key]: true })); }}>
                      {t('lb.save')}
                    </button>
                )}
              </div>
            </article>
          ))}
          <article className="card lb-card lb-end" key="more">
            <span className="lb-end-mark">→</span>
            <h3 className="h2" style={{ margin: 0 }}>{t('lb.more')}</h3>
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('Outfit')}>{t('home.generate')}</button>
          </article>
        </HorizontalScroll>
      ) : (
        <p className="empty muted">{t('lb.empty')}</p>
      )}

      {/* Colours that love you (automatic, from the undertone) */}
      <section className="tone-band">
        <div>
          <div className="muted kicker">{t('ut.kicker')}</div>
          <h2 className="h2" style={{ margin: '6px 0 0' }}>{t('ut.title', { tone: L.tone[tone] || tone, toneDef: L.toneDef?.[tone] })}</h2>
        </div>
        <div className="tone-swatches">
          {palette.map((c, i) => (
            <div key={c.key} className={`tone-swatch ${c.owned ? 'is-owned' : ''}`} style={{ '--i': i }}>
              <span className="tone-circle" style={{ background: data.hex(c.key) }} />
              <span className="tone-name">{label('color', c.key)}</span>
              <span className="muted tone-state">{c.owned ? '✓ ' + t('ut.owned') : t('ut.missing')}</span>
            </div>
          ))}
        </div>
      </section>

      {/* My pieces: one big line, sliding endlessly (pauses on hover), zooming in on scroll */}
      <ZoomIn>
        <div className="rail">
          <div className="muted kicker" style={{ textAlign: 'center' }}>{t('home.rail')}</div>
          {state.clothingItems.length === 0
            ? <p className="muted" style={{ textAlign: 'center', padding: '30px 10px' }}>{t('home.empty')}</p>
            : state.clothingItems.length >= 4
              ? <Marquee items={state.clothingItems} hex={data.hex} size="lg" seconds={Math.max(28, state.clothingItems.length * 4)} />
              : (
                <div className="piece-line">
                  {state.clothingItems.map((item) => (
                    <div className="marquee-item marquee-lg" key={item.id}><ItemImage item={item} hex={data.hex(item.color)} /></div>
                  ))}
                </div>
              )}
        </div>
      </ZoomIn>

      {/* Your week (automatic planning) */}
      <section className="week-band">
        <div className="row-between" style={{ alignItems: 'flex-end' }}>
          <div>
            <div className="muted kicker">{t('wk.kicker')}</div>
            <h2 className="h2" style={{ margin: '6px 0 4px' }}>{t('wk.title')}</h2>
            <p className="muted" style={{ margin: 0 }}>{weekMsg || t('wk.lead', { n: freeDays.length })}</p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="btn btn-primary" disabled={!freeDays.length || !otd.suggestions.length} onClick={planWeek}>{t('wk.auto')}</button>
            <button type="button" className="btn btn-ghost" onClick={() => onNavigate('Planner')}>{t('wk.open')}</button>
          </div>
        </div>
        <div className="week-strip">
          {week.map((date, i) => {
            const entry = state.plannerEntries.find((e) => e.date === date);
            const outfit = entry && state.outfits.find((o) => o.id === entry.outfitId);
            const pieces = outfit ? data.getOutfitItems(outfit.id) : [];
            return (
              <div key={date} className={`week-day ${date === today ? 'is-today' : ''} ${date < today ? 'is-past' : ''}`} style={{ '--i': i }}>
                <div className="card-kicker">{L.day[i]}</div>
                <div className="muted" style={{ fontSize: 12 }}>{Number(date.slice(8))}/{Number(date.slice(5, 7))}</div>
                {outfit ? (
                  <div className="week-look">
                    {pieces.slice(0, 3).map((item) => <ItemImage key={item.id} item={item} hex={data.hex(item.color)} />)}
                  </div>
                ) : date < today ? <div className="week-free week-gone">—</div> : <div className="week-free">{t('wk.free')}</div>}
              </div>
            );
          })}
        </div>
      </section>

      {/* See · Wear · Plan · Share: stacked cards, the front card changes every 4 s */}
      <div className="split features">
        <div>
          <div className="muted kicker">{t('feat.kicker')}</div>
          <RevealWords as="h2" className="display" style={{ fontSize: 'clamp(32px, 4.6vw, 48px)' }} text={t('feat.wearTitle')} />
        </div>
        <StackedCards cards={[
          { key: 'see', kicker: t('feat.see'), title: t('feat.seeTitle'), body: t('feat.seeBody'), action: t('feat.seeCta'), onAction: () => onNavigate('Wardrobe') },
          { key: 'wear', kicker: t('feat.wear'), title: t('feat.wearTitle'), body: t('feat.wearBody'), action: t('feat.wearCta'), onAction: () => onNavigate('Outfit') },
          { key: 'plan', kicker: t('feat.plan'), title: t('feat.planTitle'), body: t('feat.planBody'), action: t('feat.planCta'), onAction: () => onNavigate('Planner') },
          { key: 'share', kicker: t('feat.share'), title: t('feat.shareTitle'), body: t('feat.shareBody'), action: t('feat.shareCta'), onAction: () => onNavigate('Community') }
        ]} />
      </div>

      {(weather.status === 'ok' || gaps.length > 0 || forgotten.length > 0) && (
        <div className="grid grid-wide insights">
          {weather.status === 'ok' && (
            <article className="card insight">
              <div className="card-kicker">{t('wx.kicker')} · {t(weatherKey(weather.code))}</div>
              <div className="big"><CountUp value={weather.temp} />°</div>
              <p style={{ margin: 0 }}>
                {t('wx.line', { temp: weather.temp, season: L.season[weather.season], seasonDef: L.seasonDef?.[weather.season] })}
              </p>
              <p className="muted" style={{ margin: 0 }}>{t(`wx.tip.${weather.season}`)}</p>
              <button type="button" className="btn btn-secondary" style={{ alignSelf: 'start' }} onClick={() => onNavigate('Outfit')}>
                {t('wx.cta')}
              </button>
            </article>
          )}

          {gaps.length > 0 && (
            <article className="card insight">
              <div className="card-kicker">{t('gap.kicker')}</div>
              {gaps.map((gap) => (
                <div key={gap} className="gap-row">
                  <p style={{ margin: 0 }}>{t(`gap.${gap}`)}</p>
                  <div className="row" style={{ gap: 6, alignItems: 'center' }}>
                    <span className="muted" style={{ fontSize: 12 }}>{t('gap.shopAt')}</span>
                    {SHOPS_FOR_GAP[gap].map(shopLink)}
                  </div>
                </div>
              ))}
            </article>
          )}

          {forgotten.length > 0 && (
            <article className="card insight">
              <div className="card-kicker">{t('old.kicker')}</div>
              <p style={{ margin: 0 }}>{t('old.line', { n: forgotten.length })}</p>
              <div className="item-row">
                {forgotten.slice(0, 4).map((item) => (
                  <ItemImage key={item.id} item={item} hex={data.hex(item.color)} />
                ))}
              </div>
              <div className="row-between" style={{ alignItems: 'center' }}>
                <span className="muted" style={{ fontSize: 12 }}>{t('old.note')}</span>
                <button type="button" className="btn btn-secondary" onClick={() => onNavigate('Outfit')}>{t('old.cta')}</button>
              </div>
            </article>
          )}
        </div>
      )}

      {/* Wardrobe analysis (automatic) */}
      {state.clothingItems.length > 0 && (
        <section className="analysis">
          <div>
            <div className="muted kicker">{t('an.kicker')}</div>
            <RevealWords as="h2" className="display" style={{ fontSize: 'clamp(30px, 4.2vw, 44px)' }} text={t('an.title')} />
          </div>
          <div className="grid grid-wide">
            <article className="card">
              <div className="card-kicker">{t('an.colours')}</div>
              <div className="colour-bar">
                {colours.map((c) => <span key={c.key} style={{ flex: c.count, background: data.hex(c.key) }} title={label('color', c.key)} />)}
              </div>
              <div className="colour-list">
                {colours.map((c) => (
                  <div key={c.key} className="colour-row">
                    <span className="colour-dot" style={{ background: data.hex(c.key) }} />
                    <span style={{ flex: 1 }}>{label('color', c.key)}</span>
                    <span className="muted" style={{ fontVariantNumeric: 'tabular-nums' }}>{c.pct}%</span>
                  </div>
                ))}
              </div>
            </article>
            <article className="card">
              <div className="card-kicker">{t('an.mix')}</div>
              <div className="mix">
                {mix.map((m) => (
                  <div key={m.category} className="mix-row">
                    <span className="mix-label">{label('cat', m.category)}</span>
                    <span className="mix-track"><span className="mix-fill" style={{ '--w': `${(m.count / maxMix) * 100}%` }} /></span>
                    <span className="muted" style={{ fontVariantNumeric: 'tabular-nums', minWidth: '2ch', textAlign: 'end' }}>{m.count}</span>
                  </div>
                ))}
              </div>
            </article>
            <article className="card">
              <div className="card-kicker">{t('an.versatile')}</div>
              {versatile ? (
                <div className="versatile">
                  <div style={{ width: 96, flex: 'none' }}><ItemImage item={versatile.item} hex={data.hex(versatile.item.color)} /></div>
                  <div>
                    <h3 className="card-title" style={{ margin: '0 0 6px' }}>{versatile.item.name}</h3>
                    <p className="muted" style={{ margin: 0 }}>{t('an.versatileLine', { n: versatile.count })}</p>
                  </div>
                </div>
              ) : <p className="muted" style={{ margin: 0 }}>{t('an.noVersatile')}</p>}
              <hr className="hr" style={{ margin: '6px 0' }} />
              <div className="card-kicker">{t('an.unused')}</div>
              <p style={{ margin: 0 }}>{unused.length ? t('an.unusedLine', { n: unused.length }) : t('an.allUsed')}</p>
              {unused.length > 0 && (
                <div className="item-row">{unused.slice(0, 4).map((item) => <ItemImage key={item.id} item={item} hex={data.hex(item.color)} />)}</div>
              )}
            </article>
          </div>
        </section>
      )}

      {/* Trending in the community (automatic: most liked) */}
      {trending.length > 0 && (
        <section className="trending">
          <div className="row-between" style={{ alignItems: 'flex-end' }}>
            <div className="muted kicker">{t('tr.kicker')}</div>
            <button type="button" className="btn btn-ghost" onClick={() => onNavigate('Community')}>{t('tr.cta')} {ar ? '←' : '→'}</button>
          </div>
          <div className="grid grid-wide">
            {trending.map((p, rank) => (
              <article className="card trend-card" key={p.id}>
                <span className="trend-rank">{rank + 1}</span>
                <div className="item-row">
                  {data.postPieces(p).map((piece, i) => <ItemImage key={i} item={piece} hex={data.hex(piece.color)} />)}
                </div>
                <h3 className="card-title" style={{ margin: '12px 0 4px' }}>{p.outfitName}</h3>
                <div className="row-between" style={{ alignItems: 'center' }}>
                  <span className="muted" style={{ fontSize: 13 }}>{p.authorName} · {t('likes', { n: p.likes })}</span>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => data.actions.likePost(p.id)}>{p.liked ? t('cm.inFavs') : t('like')}</button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Tip of the day (changes daily) */}
      <section className="tip">
        <div className="muted kicker">{t('tip.kicker')}</div>
        <ScrollHighlight className="tip-text" text={t(`tip.${tip}`)} />
      </section>

      <hr className="hr" />
      <FanStack className="grid grid-4">
        {counters.map((counter) => (
          <article className="card" key={counter.label}>
            <div className="card-kicker">{counter.label}</div>
            <div className="big"><CountUp value={counter.value} /></div>
            <div className="muted">{counter.hint}</div>
          </article>
        ))}
      </FanStack>


      {/* Closing band */}
      <section className="end-band">
        <RevealWords as="h2" className="display" text={t('end.title')} />
        <p className="muted" style={{ margin: '10px 0 22px' }}>{t('end.lead')}</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('Outfit')}>{t('home.generate')}</button>
          <button type="button" className="btn btn-secondary" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>↑</button>
        </div>
      </section>
    </section>
  );
}
