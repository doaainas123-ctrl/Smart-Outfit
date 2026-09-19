/**
 * Profile — the user's photo (initial), name, email and undertone, the five
 * counters (items, favourite outfits, days planned, likes, followers) and
 * "My community": the outfits this user has published to the feed.
 */
import { STYLES, UNDERTONES } from '../models/index.js';
import { COLOR_KEYS } from '../services/colourMatchingService.js';
import { Swatch } from './Onboarding.jsx';

export default function ProfileScreen({ data, onSignOut }) {
  const { state, actions, stats, myPosts } = data;
  const initial = (state.user.name || '?').slice(0, 1).toUpperCase();

  const counters = [
    { label: 'Items', value: stats.items },
    { label: 'Favourites', value: stats.favourites },
    { label: 'Days planned', value: stats.planned },
    { label: 'Likes', value: stats.likes },
    { label: 'Followers', value: stats.followers }
  ];

  return (
    <section className="screen">
      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <span className="avatar avatar-lg">{initial}</span>
        <div style={{ flex: '1 1 260px', display: 'grid', gap: 12 }}>
          <div className="field">
            <label htmlFor="p-name">Name</label>
            <input id="p-name" className="input" value={state.user.name} onChange={(event) => actions.updateUser({ name: event.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="p-email">Email</label>
            <input id="p-email" className="input" value={state.user.email} onChange={(event) => actions.updateUser({ email: event.target.value })} />
          </div>
          <div className="field">
            <label>Undertone</label>
            <div className="row" style={{ gap: 18, marginTop: 6 }}>
              {UNDERTONES.map((option) => (
                <label className="radio" key={option}>
                  <input
                    type="radio"
                    name="undertone"
                    checked={state.user.undertone === option}
                    onChange={() => actions.updateUser({ undertone: option })}
                  />
                  <span className="dot" />{option}
                </label>
              ))}
            </div>
          </div>
          <div className="field">
            <label>Favourite colours</label>
            <div className="row" style={{ gap: 8, marginTop: 6 }}>
              {COLOR_KEYS.map((key) => {
                const current = state.user.preferences.favouriteColors || [];
                return (
                  <Swatch
                    key={key}
                    colorKey={key}
                    selected={current.includes(key)}
                    onToggle={() => actions.updateUser({
                      preferences: {
                        ...state.user.preferences,
                        favouriteColors: current.includes(key) ? current.filter((k) => k !== key) : [...current, key]
                      }
                    })}
                  />
                );
              })}
            </div>
          </div>
          <div className="field">
            <label htmlFor="p-style">Preferred style</label>
            <select
              id="p-style"
              className="input"
              value={state.user.preferences.favouriteStyle}
              onChange={(event) => actions.updateUser({ preferences: { ...state.user.preferences, favouriteStyle: event.target.value } })}
            >
              {STYLES.map((option) => <option key={option}>{option}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="statband">
        {counters.map((counter) => (
          <div key={counter.label}>
            <div className="big" style={{ fontSize: 30 }}>{counter.value}</div>
            <div className="muted kicker" style={{ fontSize: 12, letterSpacing: '.1em', marginTop: 4 }}>{counter.label}</div>
          </div>
        ))}
      </div>

      <div>
        <h2 className="h2">My community</h2>
        <p className="muted" style={{ margin: '4px 0 18px' }}>The outfits you have published to the feed.</p>
        {myPosts.length === 0 ? (
          <p className="empty muted">You have not published an outfit yet — publish one from your favourites.</p>
        ) : (
          <div className="grid">
            {myPosts.map((post) => (
              <article className="card" key={post.id}>
                <div className="card-kicker">{post.occasion} · {post.style}</div>
                <h3 className="card-title" style={{ margin: '6px 0 12px' }}>{post.outfitName}</h3>
                <div className="strip">
                  {post.colors.map((key, index) => (
                    <div key={`${key}-${index}`} style={{ background: data.hex(key), height: 52, outline: '1px solid var(--color-divider)' }} />
                  ))}
                </div>
                <div className="muted" style={{ fontSize: 12, marginTop: 12 }}>
                  {post.likes} {post.likes === 1 ? 'like' : 'likes'}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <div>
        <hr className="hr" />
        <button type="button" className="btn btn-primary" onClick={onSignOut}>Sign out</button>
      </div>
    </section>
  );
}
