/**
 * Planner — one week at a time, Sunday first, with arrows that move the
 * window a week back or forward. Each day holds at most one saved outfit.
 */
import { useState } from 'react';
import { WEEK_DAYS } from '../models/index.js';
import ItemImage from './ItemImage.jsx';

/** The seven ISO dates of the week `offset` weeks from this one. */
function weekDates(offset) {
  const start = new Date();
  start.setDate(start.getDate() - start.getDay() + offset * 7);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day.toISOString().slice(0, 10);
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
  const today = new Date().toISOString().slice(0, 10);

  return (
    <section className="screen">
      <div className="row-between">
        <h1 className="h1">Planner 🗓️</h1>
        <div className="week-nav">
          <button type="button" className="btn btn-icon" title="Previous week" onClick={() => setOffset(offset - 1)}>←</button>
          <span className="week-label">{short(dates[0])} – {short(dates[6])}</span>
          <button type="button" className="btn btn-icon" title="Next week" onClick={() => setOffset(offset + 1)}>→</button>
        </div>
      </div>

      {!state.outfits.length && (
        <p className="empty muted">Like or save an outfit first — the planner assigns your saved outfits to days.</p>
      )}

      <div className="grid-week">
        {dates.map((date, index) => {
          const entry = state.plannerEntries.find((candidate) => candidate.date === date);
          const outfit = entry && state.outfits.find((candidate) => candidate.id === entry.outfitId);
          return (
            <article className={`card day ${date === today ? 'day-today' : ''}`} key={date}>
              <div className="card-kicker">{WEEK_DAYS[index]}</div>
              <div className="muted" style={{ fontVariantNumeric: 'tabular-nums' }}>{short(date)}</div>
              <select
                className="input"
                value={outfit ? outfit.id : ''}
                onChange={(event) => (event.target.value
                  ? actions.planOutfit(date, event.target.value)
                  : actions.clearPlan(date))}
              >
                <option value="">— empty —</option>
                {state.outfits.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>{candidate.name}</option>
                ))}
              </select>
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
                  <div className="note">{outfit.occasion} · {outfit.style}</div>
                </>
              )}
            </article>
          );
        })}
      </div>

      <p className="planner-line">
        A well-planned week leads to a more confident you <span style={{ color: 'var(--color-accent-700)' }}>❤</span>
      </p>
    </section>
  );
}
