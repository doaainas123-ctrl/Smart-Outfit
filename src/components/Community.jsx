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
import ItemImage from './ItemImage.jsx';

export default function Community({ data }) {
  const [filters, setFilters] = useState({
    query: '', occasion: 'All', style: 'All', category: 'All', undertone: data.state.user.undertone
  });
  const set = (key) => (event) => setFilters((current) => ({ ...current, [key]: event.target.value }));
  const posts = data.filterCommunity(filters);

  return (
    <section className="screen">
      <h1 className="h1">Community 🌷</h1>

      <div className="row bar">
        <div className="field" style={{ flex: '1 1 220px' }}>
          <label htmlFor="c-q">Search outfits</label>
          <input id="c-q" className="input" value={filters.query} onChange={set('query')} placeholder="outfit name" />
        </div>
        {[['occasion', OCCASIONS], ['style', STYLES], ['category', CATEGORIES], ['undertone', UNDERTONES]].map(([key, options]) => (
          <div className="field" key={key}>
            <label htmlFor={`c-${key}`}>{key[0].toUpperCase() + key.slice(1)}</label>
            <select id={`c-${key}`} className="input" value={filters[key]} onChange={set(key)}>
              <option>All</option>
              {options.map((option) => <option key={option}>{option}</option>)}
            </select>
          </div>
        ))}
      </div>
      <p className="muted" style={{ marginTop: -12 }}>
        Undertone is pre-set to your own ({data.state.user.undertone}); the search box matches outfit names.
      </p>

      {posts.length === 0 ? (
        <p className="empty muted">No shared outfits match this search.</p>
      ) : (
        <div className="grid grid-wide">
          {posts.map((post) => (
            <article className="card" key={post.id}>
              <div className="post-head">
                <span className="avatar" style={{ width: 40, height: 40, flex: 'none', fontSize: 17, borderColor: 'var(--color-accent)' }}>
                  {post.authorInitials}
                </span>
                <div>
                  <div style={{ fontSize: 14 }}>{post.mine ? `${post.authorName} (you)` : post.authorName}</div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {post.occasion} · {post.style} · {post.undertone} undertone
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={post.mine}
                  onClick={() => data.actions.toggleFollow(post.authorName)}
                >
                  {post.mine ? 'Your post' : post.following ? 'Following' : 'Follow'}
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
              <div className="muted" style={{ fontSize: 12 }}>{post.likes} {post.likes === 1 ? 'like' : 'likes'}</div>

              <div className="actions" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <button type="button" className="btn btn-primary" onClick={() => data.actions.likePost(post.id)}>
                  {post.liked ? '♥ In favourites' : '♡ Like'}
                </button>
                {post.mine ? (
                  <button type="button" className="btn btn-ghost" onClick={() => data.actions.removePost(post.id)}>
                    Remove post
                  </button>
                ) : (
                  <span className="muted" style={{ fontSize: 12 }}>
                    {post.liked ? 'Saved to your favourite outfits' : 'A like saves it to your favourites'}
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
