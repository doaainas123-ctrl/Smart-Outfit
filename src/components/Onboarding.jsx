/**
 * Onboarding — a small preferences form shown once after login/register:
 * preferred style, favourite colours and skin undertone. The answers are
 * written to the user profile (preferences.onboarded = true) and appear on
 * the Profile page by default.
 */
import { useState } from 'react';
import { STYLES, UNDERTONES } from '../models/index.js';
import { COLOR_KEYS, colour } from '../services/colourMatchingService.js';

/** Round swatch button; selected = accent ring. */
export function Swatch({ colorKey, selected, onToggle }) {
  const entry = colour(colorKey);
  return (
    <button
      type="button"
      title={entry.label}
      onClick={onToggle}
      style={{
        width: 34, height: 34, borderRadius: '50%', cursor: 'pointer', background: entry.hex,
        border: `2px solid ${selected ? 'var(--color-accent-700)' : 'var(--color-surface)'}`,
        outline: `1px solid ${selected ? 'var(--color-accent-700)' : 'var(--color-divider)'}`,
        transform: selected ? 'scale(1.08)' : 'none'
      }}
    />
  );
}

export default function Onboarding({ user, onFinish }) {
  const [style, setStyle] = useState(user.preferences.favouriteStyle || 'Casual');
  const [colors, setColors] = useState(user.preferences.favouriteColors || []);
  const [undertone, setUndertone] = useState(user.undertone || 'Neutral');

  const toggle = (key) =>
    setColors((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));

  return (
    <main className="app" style={{ display: 'grid', placeItems: 'center', minHeight: '80vh' }}>
      <div style={{ width: 'min(480px, 100%)' }}>
        <div className="muted kicker" style={{ textAlign: 'center' }}>Almost there</div>
        <h1 className="h1" style={{ textAlign: 'center', margin: '10px 0 6px' }}>Tell us your taste</h1>
        <p className="muted" style={{ textAlign: 'center', margin: '0 0 24px' }}>
          Three quick questions — they shape every suggestion and appear in your profile.
        </p>

        <div className="card" style={{ display: 'grid', gap: 20 }}>
          <div className="field">
            <label>Which style do you prefer?</label>
            <div className="row" style={{ gap: 16, marginTop: 6 }}>
              {STYLES.map((option) => (
                <label className="radio" key={option}>
                  <input type="radio" name="ob-style" checked={style === option} onChange={() => setStyle(option)} />
                  <span className="dot" />{option}
                </label>
              ))}
            </div>
          </div>

          <div className="field">
            <label>Favourite colours — pick any</label>
            <div className="row" style={{ gap: 8, marginTop: 6 }}>
              {COLOR_KEYS.map((key) => (
                <Swatch key={key} colorKey={key} selected={colors.includes(key)} onToggle={() => toggle(key)} />
              ))}
            </div>
            <p className="muted" style={{ fontSize: 12, margin: '8px 0 0' }}>
              {colors.length ? colors.map((key) => colour(key).label).join(' · ') : 'Nothing picked yet — that is fine too.'}
            </p>
          </div>

          <div className="field">
            <label>Your skin undertone</label>
            <div className="row" style={{ gap: 16, marginTop: 6 }}>
              {UNDERTONES.map((option) => (
                <label className="radio" key={option}>
                  <input type="radio" name="ob-undertone" checked={undertone === option} onChange={() => setUndertone(option)} />
                  <span className="dot" />{option}
                </label>
              ))}
            </div>
          </div>

          <hr className="hr" style={{ margin: 0 }} />
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => onFinish({ favouriteStyle: style, favouriteColors: colors, undertone })}
          >
            Save and continue
          </button>
        </div>
      </div>
    </main>
  );
}
