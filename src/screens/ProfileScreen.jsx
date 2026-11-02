/**
 * Profile — the user's photo (initial), name, email and undertone, the five
 * counters (items, favourite outfits, days planned, likes, followers) and
 * "My community": the outfits this user has published to the feed.
 */
import { STYLES, UNDERTONES } from '../models/index.js';
import { COLOR_KEYS } from '../services/colourMatchingService.js';
import { Swatch } from './Onboarding.jsx';
import ItemImage from '../components/ItemImage.jsx';
import { CountUp } from '../components/Motion.jsx';
import { useLang } from '../i18n/LanguageContext.jsx';

export default function ProfileScreen({ data, onSignOut }) {
  const { state, actions, stats, myPosts } = data;
  const initial = (state.user.name || '?').slice(0, 1).toUpperCase();
  const { t, label } = useLang();

  const counters = [
    { label: t('pr.items'), value: stats.items },
    { label: t('pr.favs'), value: stats.favourites },
    { label: t('pr.days'), value: stats.planned },
    { label: t('pr.likes'), value: stats.likes },
    { label: t('pr.followers'), value: stats.followers }
  ];

  return (
    <section className="screen">
      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <span className="avatar avatar-lg">{initial}</span>
        <div style={{ flex: '1 1 260px', display: 'grid', gap: 12 }}>
          <div className="field">
            <label htmlFor="p-name">{t('name')}</label>
            <input id="p-name" className="input" value={state.user.name} onChange={(event) => actions.updateUser({ name: event.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="p-email">{t('email')}</label>
            <input id="p-email" className="input" value={state.user.email} onChange={(event) => actions.updateUser({ email: event.target.value })} />
          </div>
          <div className="field">
            <label>{t('undertone')}</label>
            <div className="row" style={{ gap: 18, marginTop: 6 }}>
              {UNDERTONES.map((option) => (
                <label className="radio" key={option}>
                  <input
                    type="radio"
                    name="undertone"
                    checked={state.user.undertone === option}
                    onChange={() => actions.updateUser({ undertone: option })}
                  />
                  <span className="dot" />{label('tone', option)}
                </label>
              ))}
            </div>
          </div>
          <div className="field">
            <label>{t('pr.colours')}</label>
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
            <label htmlFor="p-style">{t('pr.style')}</label>
            <select
              id="p-style"
              className="input"
              value={state.user.preferences.favouriteStyle}
              onChange={(event) => actions.updateUser({ preferences: { ...state.user.preferences, favouriteStyle: event.target.value } })}
            >
              {STYLES.map((option) => <option key={option} value={option}>{label('style', option)}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="statband">
        {counters.map((counter) => (
          <div key={counter.label}>
            <div className="big" style={{ fontSize: 30 }}><CountUp value={counter.value} /></div>
            <div className="muted kicker" style={{ fontSize: 12, letterSpacing: '.1em', marginTop: 4 }}>{counter.label}</div>
          </div>
        ))}
      </div>

      <div>
        <h2 className="h2">{t('pr.community')}</h2>
        <p className="muted" style={{ margin: '4px 0 18px' }}>{t('pr.communityLead')}</p>
        {myPosts.length === 0 ? (
          <p className="empty muted">{t('pr.none')}</p>
        ) : (
          <div className="grid">
            {myPosts.map((post) => (
              <article className="card" key={post.id}>
                <div className="card-kicker">{label('occ', post.occasion)} · {label('style', post.style)}</div>
                <h3 className="card-title" style={{ margin: '6px 0 12px' }}>{post.outfitName}</h3>
                <div className="item-row">
                  {data.postPieces(post).map((piece, index) => (
                    <ItemImage key={index} item={piece} hex={data.hex(piece.color)} />
                  ))}
                </div>
                <div className="muted" style={{ fontSize: 12, marginTop: 12 }}>
                  {t('likes', { n: post.likes })}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <div>
        <hr className="hr" />
        <button type="button" className="btn btn-primary" onClick={onSignOut}>{t('pr.signOut')}</button>
      </div>
    </section>
  );
}
