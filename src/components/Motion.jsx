/**
 * Motion — small animation helpers used across the screens.
 *
 *  useInView     true once an element scrolls into view (IntersectionObserver)
 *  RevealWords   a headline whose words rise in one by one when it is seen
 *  CountUp       a number that counts up from 0 when it is seen
 *  Parallax      moves its child slowly against the page scroll
 *  Marquee       an endless sliding row of clothing photos
 *  FanStack      cards that start stacked and fan out into the grid
 *  useScrollProgress  0 → 1 while an element travels through the screen
 *  ScrollHighlight    a statement whose words light up one by one as you scroll
 *  ZoomIn        content that grows from 92% to full size as it scrolls in
 *  StackedCards  feature cards stacked like a deck; the front card changes on a timer
 *
 * All motion is switched off when the user's system asks for reduced motion.
 */
import { useEffect, useRef, useState } from 'react';
import ItemImage from './ItemImage.jsx';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * true once the element is on screen. Uses IntersectionObserver plus a
 * scroll/resize position check as a fallback (some embedded or background
 * views never report intersections).
 */
export function useInView(threshold = 0.25) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || seen) return undefined;
    if (reduced()) { setSeen(true); return undefined; }
    const check = () => {
      const rect = node.getBoundingClientRect();
      const visible = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
      if (visible > Math.min(rect.height, window.innerHeight) * threshold) setSeen(true);
    };
    let observer;
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setSeen(true); }, { threshold });
      observer.observe(node);
    }
    const timer = setTimeout(check, 120);
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      observer?.disconnect();
      clearTimeout(timer);
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, [seen, threshold]);
  return [ref, seen];
}

/** Words are split on spaces only, so Arabic letters stay joined. "\n" makes a line break. */
export function RevealWords({ text, as: Tag = 'h1', className, style }) {
  const [ref, seen] = useInView(0.3);
  let index = 0;
  return (
    <Tag ref={ref} className={`${className || ''} reveal-words ${seen ? 'is-in' : ''}`} style={style}>
      {text.split('\n').map((line, row) => (
        <span key={row} className="reveal-line">
          {line.split(' ').map((word, w, words) => {
            const i = index++;
            // A real space after each word keeps copy-paste and screen readers correct.
            return (
              <span key={i}>
                <span className="reveal-word" style={{ transitionDelay: `${i * 90}ms` }}>{word}</span>
                {w < words.length - 1 ? ' ' : ''}
              </span>
            );
          })}
        </span>
      ))}
    </Tag>
  );
}

export function CountUp({ value, duration = 900 }) {
  const [ref, seen] = useInView(0.4);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!seen) return undefined;
    if (reduced()) { setShown(value); return undefined; }
    let frame;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      setShown(Math.round(value * (1 - Math.pow(1 - progress, 3))));   // ease-out
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    // Background tabs pause requestAnimationFrame — make sure the final value lands.
    const done = setTimeout(() => setShown(value), duration + 150);
    return () => { cancelAnimationFrame(frame); clearTimeout(done); };
  }, [seen, value, duration]);
  return <span ref={ref}>{shown}</span>;
}

export function Parallax({ children, strength = 0.08 }) {
  const ref = useRef(null);
  useEffect(() => {
    if (reduced()) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * -strength;
      node.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    };
    // rAF is paused in background tabs, so update directly there.
    const onScroll = () => { if (document.hidden) update(); else if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [strength]);
  return <div ref={ref} className="parallax">{children}</div>;
}

/** The list is drawn twice so the loop is seamless; hover pauses it. */
export function Marquee({ items, hex, reverse = false, seconds = 40, size = '' }) {
  if (!items.length) return null;
  const loop = [...items, ...items];
  return (
    <div className="marquee" aria-hidden="true">
      <div className={`marquee-track ${reverse ? 'marquee-reverse' : ''}`} style={{ animationDuration: `${seconds}s` }}>
        {loop.map((item, index) => (
          <div className={`marquee-item ${size === 'lg' ? 'marquee-lg' : ''}`} key={`${item.id}-${index}`}>
            <ItemImage item={item} hex={hex(item.color)} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function FanStack({ children, className = 'grid' }) {
  const [ref, seen] = useInView(0.3);
  return (
    <div ref={ref} className={`${className} fan ${seen ? 'is-in' : ''}`}>
      {children.map((child, index) => (
        <div className="fan-card" key={index} style={{ '--i': index, '--n': children.length }}>{child}</div>
      ))}
    </div>
  );
}

/** 0 when the element's top reaches the bottom of the screen, 1 when its bottom reaches the middle. */
export function useScrollProgress() {
  const ref = useRef(null);
  const [progress, setProgress] = useState(reduced() ? 1 : 0);
  useEffect(() => {
    if (reduced()) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const total = rect.height + window.innerHeight / 2;
      setProgress(Math.min(1, Math.max(0, (window.innerHeight - rect.top) / total)));
    };
    // rAF is paused in background tabs, so update directly there.
    const onScroll = () => { if (document.hidden) update(); else if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(frame); };
  }, []);
  return [ref, progress];
}

export function ScrollHighlight({ text, className = '' }) {
  const [ref, progress] = useScrollProgress();
  const words = text.split(' ');
  const lit = Math.round(progress * 1.25 * words.length);   // finishes a little before the end
  return (
    <p ref={ref} className={`scroll-highlight ${className}`}>
      {words.map((word, i) => (
        <span key={i}><span className={`sh-word ${i < lit ? 'is-lit' : ''}`}>{word}</span>{i < words.length - 1 ? ' ' : ''}</span>
      ))}
    </p>
  );
}

export function ZoomIn({ children }) {
  const [ref, progress] = useScrollProgress();
  const scale = 0.92 + 0.08 * Math.min(1, progress * 2);
  return <div ref={ref} className="zoom-in" style={{ transform: `scale(${scale.toFixed(3)})` }}>{children}</div>;
}

/** cards: [{ key, kicker, title, body, action, onAction }] */
export function StackedCards({ cards, seconds = 4 }) {
  const [front, setFront] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || reduced()) return undefined;
    const timer = setInterval(() => { if (!document.hidden) setFront((i) => (i + 1) % cards.length); }, seconds * 1000);
    return () => clearInterval(timer);
  }, [paused, cards.length, seconds]);
  return (
    <div className="stacked" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="stacked-tabs" role="tablist">
        {cards.map((card, i) => (
          <button key={card.key} type="button" role="tab" aria-selected={i === front}
            className={`stacked-tab ${i === front ? 'is-on' : ''}`} onClick={() => setFront(i)}>{card.kicker}</button>
        ))}
      </div>
      <div className="stacked-deck">
        {cards.map((card, i) => {
          const depth = (i - front + cards.length) % cards.length;   // 0 = front card
          return (
            <article key={card.key} className="card stacked-card" aria-hidden={depth !== 0}
              style={{ '--d': depth, zIndex: cards.length - depth }}>
              <div className="card-kicker">{card.kicker}</div>
              <h3 className="h2" style={{ margin: '6px 0 8px' }}>{card.title}</h3>
              <p className="muted" style={{ margin: '0 0 16px' }}>{card.body}</p>
              <button type="button" className="btn btn-secondary" tabIndex={depth === 0 ? 0 : -1} onClick={card.onAction}>{card.action}</button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/**
 * HorizontalScroll — the section sticks to the screen while the page scrolls,
 * and its row of cards slides sideways instead. Height = how long it sticks.
 */
export function HorizontalScroll({ children, title }) {
  const outer = useRef(null);
  const track = useRef(null);
  const [shift, setShift] = useState(0);
  const [extra, setExtra] = useState(0);
  useEffect(() => {
    if (reduced()) return undefined;
    let frame = 0;
    // Recomputed on every frame of scroll, and whenever the cards change size
    // (fonts, photos), so the sticky length is never stale.
    const update = () => {
      frame = 0;
      const box = outer.current; const node = track.current;
      if (!box || !node) return;
      const nextExtra = Math.max(0, node.scrollWidth - node.parentElement.clientWidth);
      setExtra((current) => (current === nextExtra ? current : nextExtra));
      const distance = Math.max(1, box.offsetHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, -box.getBoundingClientRect().top / distance));
      setShift(progress * nextExtra);
    };
    // rAF is paused in background tabs, so update directly there.
    const onScroll = () => { if (document.hidden) update(); else if (!frame) frame = requestAnimationFrame(update); };
    const observer = 'ResizeObserver' in window ? new ResizeObserver(onScroll) : null;
    observer?.observe(track.current);
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [children]);
  // Stick for at least 40% of a screen so the slide is visible even with few looks.
  const height = extra ? `calc(100vh + ${Math.max(extra * 1.4, 0)}px + 40vh)` : 'auto';
  const rtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
  return (
    <section ref={outer} className="hscroll" style={{ height }}>
      <div className="hscroll-sticky">
        {title}
        <div className="hscroll-window">
          <div ref={track} className="hscroll-track" style={{ transform: `translate3d(${rtl ? shift : -shift}px, 0, 0)` }}>{children}</div>
        </div>
      </div>
    </section>
  );
}

/**
 * ZoomLetter — a giant letter that grows as you scroll until the section
 * behind it appears (the section sticks to the screen meanwhile).
 *   0 → 60 %  of the scroll: the letter grows from small to huge and turns
 *              from gold into a dark shadow shape that stays behind
 *   50 → 80 % : the content fades and rises in on top of it
 */
export function ZoomLetter({ letter = 'S', children }) {
  const outer = useRef(null);
  const [p, setP] = useState(reduced() ? 1 : 0);
  useEffect(() => {
    if (reduced()) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = outer.current;
      if (!box) return;
      const distance = Math.max(1, box.offsetHeight - window.innerHeight);
      setP(Math.min(1, Math.max(0, -box.getBoundingClientRect().top / distance)));
    };
    // rAF is paused in background tabs, so update directly there.
    const onScroll = () => { if (document.hidden) update(); else if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(frame); };
  }, []);
  // Starts small, grows as you scroll, then STAYS as a large dark shape
  // behind the content (like the giant letter on the reference site).
  const grow = Math.min(1, p / 0.6);
  const eased = 1 - Math.pow(1 - grow, 3);
  const scale = 0.25 + eased * 5.75;                    // 0.25× → 6×
  const dark = Math.min(1, Math.max(0, (p - 0.25) / 0.35));   // gold → charcoal shadow
  const show = Math.min(1, Math.max(0, (p - 0.5) / 0.3));
  return (
    <section ref={outer} className="zoom-letter">
      <div className={`zoom-letter-sticky ${show > 0.2 ? 'is-dark' : ''}`}>
        <span className="zoom-letter-glyph" aria-hidden="true"
          style={{ transform: `translate(-50%, -50%) scale(${scale.toFixed(3)}) rotate(${(-8 + eased * 8).toFixed(2)}deg)` }}>
          <span className="zl-gold">{letter}</span>
          <span className="zl-shadow" style={{ opacity: dark }}>{letter}</span>
        </span>
        <div className="zoom-letter-content" style={{ opacity: show, transform: `translateY(${((1 - show) * 40).toFixed(1)}px)` }}>
          {children}
        </div>
      </div>
    </section>
  );
}

/**
 * PhotoTrail — moving the mouse over the area drops the user's clothing
 * photos under the cursor; each one lands slightly tilted and fades away.
 */
export function PhotoTrail({ items, hex, children, className = '' }) {
  const [drops, setDrops] = useState([]);
  const last = useRef({ x: 0, y: 0, i: 0, id: 0 });
  function onMove(event) {
    if (!items.length || reduced()) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left; const y = event.clientY - box.top;
    const l = last.current;
    if (Math.hypot(x - l.x, y - l.y) < 70) return;          // one photo every ~70px of movement
    l.x = x; l.y = y; l.i = (l.i + 1) % items.length; l.id += 1;
    const drop = { id: l.id, x, y, item: items[l.i], r: (Math.random() * 16 - 8).toFixed(1) };
    setDrops((current) => [...current.slice(-9), drop]);
    setTimeout(() => setDrops((current) => current.filter((d) => d.id !== drop.id)), 1400);
  }
  return (
    <div className={`trail ${className}`} onMouseMove={onMove}>
      <div className="trail-layer" aria-hidden="true">
        {drops.map((d) => (
          <div key={d.id} className="trail-photo" style={{ left: d.x, top: d.y, '--r': `${d.r}deg` }}>
            <ItemImage item={d.item} hex={hex(d.item.color)} />
          </div>
        ))}
      </div>
      <div className="trail-content">{children}</div>
    </div>
  );
}

/**
 * Orbit — the user's photos sit on a big circle that turns as you scroll
 * (the section sticks to the screen meanwhile). The children sit in the middle.
 */
export function Orbit({ items, hex, children, tags = [] }) {
  const outer = useRef(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    if (reduced()) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = outer.current;
      if (!box) return;
      const distance = Math.max(1, box.offsetHeight - window.innerHeight);
      setP(Math.min(1, Math.max(0, -box.getBoundingClientRect().top / distance)));
    };
    const onScroll = () => { if (document.hidden) update(); else if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(frame); };
  }, []);
  const ring = items.slice(0, 12);
  const turn = p * 300;                         // degrees turned over the whole scroll
  const spread = 0.55 + Math.min(1, p * 2.5) * 0.45;   // photos fly out from the centre first
  return (
    <section ref={outer} className="orbit">
      <div className="orbit-sticky">
        <div className="orbit-ring" style={{ '--spread': spread }}>
          {ring.map((item, i) => {
            // An ellipse around the statement: wide and short, like the reference.
            const angle = ((360 / ring.length) * i + turn) * (Math.PI / 180);
            const x = Math.cos(angle) * 46 * spread;      // vw
            const y = Math.sin(angle) * 42 * spread;      // vh
            const tilt = Math.sin(angle * 2) * 6;
            return (
              <div key={item.id} className="orbit-photo"
                style={{ transform: `translate(-50%, -50%) translate(${x.toFixed(2)}vw, ${y.toFixed(2)}vh) rotate(${tilt.toFixed(1)}deg)` }}>
                <ItemImage item={item} hex={hex(item.color)} />
              </div>
            );
          })}
        </div>
        {tags.map((tag, i) => {
          const angle = ((360 / tags.length) * i - turn * 0.6 + 20) * (Math.PI / 180);
          // tags ride between the text and the photo ring, never across the text
          const x = Math.cos(angle) * 44 * spread; const y = Math.sin(angle) * 40 * spread;
          return (
            <span key={tag} className="orbit-tag" style={{ transform: `translate(-50%, -50%) translate(${x.toFixed(2)}vw, ${y.toFixed(2)}vh)` }}>{tag}</span>
          );
        })}
        <div className="orbit-center">{children}</div>
      </div>
    </section>
  );
}

/**
 * StreamIn — a statement on one side; as you scroll, the photos travel in
 * from the other side, growing as they pass the middle and shrinking away
 * (the section sticks to the screen meanwhile).
 */
export function StreamIn({ items, hex, children, renderItem, finale }) {
  const outer = useRef(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    if (reduced()) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = outer.current;
      if (!box) return;
      const distance = Math.max(1, box.offsetHeight - window.innerHeight);
      setP(Math.min(1, Math.max(0, -box.getBoundingClientRect().top / distance)));
    };
    const onScroll = () => { if (document.hidden) update(); else if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(frame); };
  }, []);
  const list = items.slice(0, 10);
  const textFade = finale ? Math.max(0, 1 - Math.max(0, p - 0.78) / 0.08) : 1;
  const rtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
  return (
    <section ref={outer} className="stream">
      <div className="stream-sticky">
        <div className="stream-text" style={{ opacity: textFade }}>{children}</div>
        <div className="stream-lane" aria-hidden="true">
          {list.map((item, i) => {
            // each photo has its own slot along the scroll: 0 = far side, 1 = gone past the text
            const local = p * (list.length + 2) - i;
            const pos = 1 - local / 3;                       // 1 → right edge … 0 → middle of the lane … <0 → behind the text
            if (pos < -0.6 || pos > 1.2) return null;
            const near = 1 - Math.min(1, Math.abs(pos - 0.35) / 0.65);
            const scale = 0.45 + near * 0.75;
            const x = pos * 100;                             // % of the lane width
            const y = Math.sin(i * 1.7) * 18;                // a little up/down variety
            return (
              <div key={item.id} className="stream-photo"
                style={{ [rtl ? 'right' : 'left']: `${x.toFixed(1)}%`, transform: `translate(${rtl ? '50%' : '-50%'}, calc(-50% + ${y.toFixed(0)}px)) scale(${scale.toFixed(3)})`, opacity: Math.max(0, Math.min(1, pos + 0.6)), zIndex: Math.round(near * 10) }}>
                {renderItem ? renderItem(item) : <ItemImage item={item} hex={hex(item.color)} />}
              </div>
            );
          })}
        </div>
        {finale && (
          <div className="stream-finale" style={{ opacity: Math.max(0, (p - 0.82) / 0.15), transform: `translateY(${(Math.max(0, 1 - (p - 0.82) / 0.15) * 30).toFixed(0)}px)` }}>
            {finale}
          </div>
        )}
      </div>
    </section>
  );
}
