/**
 * Planner — one week at a time, Sunday first, with arrows that move the
 * window a week back or forward. Each day holds at most one saved outfit.
 */
import { useState } from 'react';
import { WEEK_DAYS, localIso } from '../models/index.js';
import ItemImage from '../components/ItemImage.jsx';
import { useLang } from '../i18n/LanguageContext.jsx';
import { RevealWords } from '../components/Motion.jsx';

/** The seven ISO dates of the week `offset` weeks from this one. */
function weekDates(offset) {
  const start = new Date();
  start.setDate(start.getDate() - start.getDay() + offset * 7);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return localIso(day);
  });
}

/** ISO date as d/m/yyyy. */
function short(iso) {
  const [year, month, day] = iso.split('-');
  return `${Number(day)}/${Number(month)}/${year}`;
}

export default function Planner({ data }) {
  const [offset, setOffset] = useState(0);
  const { state, actions } = data;
  const dates = weekDates(offset);
  const today = localIso();
  const { t, L, ar, label } = useLang();
  // In Arabic the page reads right-to-left, so "previous" points right.
  const [prevArrow, nextArrow] = ar ? ['→', '←'] : ['←', '→'];

  return (
    <section className="screen">
      <div className="row-between">
        <h1 className="h1">{t('p.title')}</h1>
        <div className="week-nav">
          <button type="button" className="btn btn-icon" title={t('p.prev')} aria-label={t('p.prev')} onClick={() => setOffset(offset - 1)}>{prevArrow}</button>
          <span className="week-label">{short(dates[0])} – {short(dates[6])}</span>
          <button type="button" className="btn btn-icon" title={t('p.next')} aria-label={t('p.next')} onClick={() => setOffset(offset + 1)}>{nextArrow}</button>
        </div>
      </div>

      {!state.outfits.length && (
        <p className="empty muted">{t('p.hint')}</p>
      )}

      <div className="grid-week">
        {dates.map((date, index) => {
          const entry = state.plannerEntries.find((candidate) => candidate.date === date);
          const outfit = entry && state.outfits.find((candidate) => candidate.id === entry.outfitId);
          return (
            <article className={`card day ${date === today ? 'day-today' : ''}`} key={date}>
              <div className="card-kicker">{L.day[index]}</div>
              <div className="muted" style={{ fontVariantNumeric: 'tabular-nums' }}>{short(date)}</div>
              {!outfit && <div className="day-empty muted">{t('p.empty')}</div>}
              {outfit && (
                <>
                  {/* the planned look itself: each clothing item's photo (or colour) */}
                  <div className="day-look">
                    {(data.getOutfitItems(outfit.id).length
                      ? data.getOutfitItems(outfit.id)
                      : data.postPieces(outfit)
                    ).map((piece, index) => (
                      <ItemImage key={piece.id || index} item={piece} hex={data.hex(piece.color)} />
                    ))}
                  </div>
                  <div className="note"><b>{outfit.name}</b><br />{label('occ', outfit.occasion)} · {label('style', outfit.style)}</div>
                  <button type="button" className="btn btn-ghost" style={{ alignSelf: 'start' }} onClick={() => actions.clearPlan(date)}>
                    {t('remove')}
                  </button>
                </>
              )}
            </article>
          );
        })}
      </div>

      <div className="planner-line">
        <RevealWords as="span" text={t('p.line')} /> <span style={{ color: 'var(--color-accent-700)' }}>❤</span>
      </div>
    </section>
  );
}
