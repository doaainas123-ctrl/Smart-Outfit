/**
 * Community — the shared feed. Each post shows its author avatar, a follow
 * button, the look with a meaningful name, and a like button that copies the
 * look straight into the reader's favourite outfits.
 *
 * The undertone filter defaults to the reader's own undertone; the search box
 * matches the outfit name.
 */
import { useState } from 'react';
import { CATEGORIES, OCCASIONS, STYLES, UNDERTONES } from '../models/index.js';
import ItemImage from '../components/ItemImage.jsx';
import { useLang } from '../i18n/LanguageContext.jsx';

export default function Community({ data }) {
  const [filters, setFilters] = useState({
    query: '', occasion: 'All', style: 'All', category: 'All', undertone: data.state.user.undertone
  });
  const set = (key) => (event) => setFilters((current) => ({ ...current, [key]: event.target.value }));
  const { t, label, post: show } = useLang();
  // Search is done here on the displayed (possibly Arabic) name.
  const query = filters.query.trim().toLowerCase();
  const posts = data.filterCommunity({ ...filters, query: '' })
    .map(show)
    .filter((post) => !query || post.outfitName.toLowerCase().includes(query));

  return (
    <section className="screen">
      <h1 className="h1">{t('cm.title')}</h1>

      <div className="row bar">
        <div className="field" style={{ flex: '1 1 220px' }}>
          <label htmlFor="c-q">{t('cm.search')}</label>
          <input id="c-q" className="input" value={filters.query} onChange={set('query')} placeholder={t('cm.searchPh')} />
        </div>
        {[['occasion', OCCASIONS], ['style', STYLES], ['category', CATEGORIES], ['undertone', UNDERTONES]].map(([key, options]) => (
          <div className="field" key={key}>
            <label htmlFor={`c-${key}`}>{t(key)}</label>
            <select id={`c-${key}`} className="input" value={filters[key]} onChange={set(key)}>
              <option value="All">{t('all')}</option>
              {options.map((option) => (
                <option key={option} value={option}>{label({ occasion: 'occ', category: 'cat', undertone: 'tone', style: 'style' }[key], option)}</option>
              ))}
            </select>
          </div>
        ))}
      </div>
      <p className="muted" style={{ marginTop: -12 }}>
        {t('cm.note', { tone: label('tone', data.state.user.undertone) })}
      </p>

      {posts.length === 0 ? (
        <p className="empty muted">{t('cm.none')}</p>
      ) : (
        <div className="grid grid-wide">
          {posts.map((post) => (
            <article className="card" key={post.id}>
              <div className="post-head">
                <span className="avatar" style={{ width: 40, height: 40, flex: 'none', fontSize: 17, borderColor: 'var(--color-accent)' }}>
                  {post.authorInitials}
                </span>
                <div>
                  <div style={{ fontSize: 14 }}>{post.mine ? t('cm.you', { name: post.authorName }) : post.authorName}</div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {label('occ', post.occasion)} · {label('style', post.style)} · {t('cm.tone', { tone: label('tone', post.undertone) })}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={post.mine}
                  onClick={() => data.actions.toggleFollow(post.authorName)}
                >
                  {post.mine ? t('cm.yours') : post.following ? t('cm.following') : t('cm.follow')}
                </button>
              </div>

              <div className="plate" style={{ padding: 6, margin: '16px 0 12px' }}>
                <div className="item-row">
                  {data.postPieces(post).map((piece, index) => (
                    <ItemImage key={index} item={piece} hex={data.hex(piece.color)} />
                  ))}
                </div>
              </div>

              <h3 className="h2" style={{ fontSize: 21, margin: '0 0 4px' }}>{post.outfitName}</h3>
              <div className="muted" style={{ fontSize: 12 }}>{t('likes', { n: post.likes })}</div>

              <div className="actions" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <button type="button" className="btn btn-primary" onClick={() => data.actions.likePost(post.id)}>
                  {post.liked ? t('cm.inFavs') : t('like')}
                </button>
                {post.mine ? (
                  <button type="button" className="btn btn-ghost" onClick={() => data.actions.removePost(post.id)}>
                    {t('cm.removePost')}
                  </button>
                ) : (
                  <span className="muted" style={{ fontSize: 12 }}>
                    {post.liked ? t('cm.saved') : t('cm.likeSaves')}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
