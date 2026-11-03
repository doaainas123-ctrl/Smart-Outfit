/**
 * Smart Outfit API — Express over PostgreSQL.
 *
 *   POST /api/auth/signup   {name, email, password}  -> {token, user}
 *   POST /api/auth/signin   {email, password}        -> {token, user}
 *   GET  /api/state         (Bearer token)           -> the whole AppState of this user
 *   PUT  /api/state         (Bearer token)  AppState -> {ok: true}
 *   POST /api/product       {url}                     -> the product on a shop page (Shopping bag)
 *
 * The client keeps its single-document AppState (section 4.5); this server
 * splits it into the normalised tables of schema.sql and joins it back.
 */
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from './db.js';
import { tryOn } from './tryon.js';
import { productPreview } from './productPreview.js';
import { registerEmailRoutes } from './emailCodes.js';

const app = express();
const PORT = process.env.PORT || 4000;
const SECRET = process.env.JWT_SECRET || 'change-me';
const UNDERTONES = ['Warm', 'Cool', 'Neutral'];

app.use(cors());
app.use(express.json({ limit: '25mb' }));   // item photos travel as data URLs (try-on sends several)

/* ------------------------------------------------------------- helpers */

const validEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const issueToken = (userId) => jwt.sign({ uid: userId }, SECRET, { expiresIn: '7d' });

/** Reject requests without a valid login token; sets req.uid. */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  try {
    req.uid = jwt.verify(token, SECRET).uid;
    next();
  } catch {
    res.status(401).json({ error: 'Please sign in again.' });
  }
}

/* ---------------------------------------------------------------- auth */

app.get('/api/health', async (_req, res, next) => {
  try { await pool.query('SELECT 1'); res.json({ ok: true }); } catch (error) { next(error); }
});

app.post('/api/auth/signup', async (req, res, next) => {
  try {
    const { name = '', email = '', password = '' } = req.body || {};
    if (!name.trim()) return res.status(400).json({ error: 'Enter your name.' });
    if (!validEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });

    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) ' +
      'ON CONFLICT (email) DO NOTHING RETURNING id, name, email',
      [name.trim(), email.toLowerCase(), hash]
    );
    if (!rows.length) {
      return res.status(409).json({ error: 'An account with this email already exists — sign in instead.' });
    }
    const user = rows[0];
    res.status(201).json({ token: issueToken(user.id), user: { name: user.name, email: user.email } });
  } catch (error) { next(error); }
});

app.post('/api/auth/signin', async (req, res, next) => {
  try {
    const { email = '', password = '' } = req.body || {};
    const { rows } = await pool.query(
      'SELECT id, name, email, password_hash FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    const user = rows[0];
    if (!user) return res.status(401).json({ error: 'No account with this email — create one below.' });
    if (!(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Wrong password — try again.' });
    }
    res.json({ token: issueToken(user.id), user: { name: user.name, email: user.email } });
  } catch (error) { next(error); }
});

/* ------------------------------------------------------ GET the state */

app.get('/api/state', requireAuth, async (req, res, next) => {
  try {
    const uid = req.uid;
    const userId = String(uid);
    const [users, items, outfits, links, plans, posts, bag] = await Promise.all([
      pool.query('SELECT id, name, email, undertone, preferences FROM users WHERE id = $1', [uid]),
      pool.query('SELECT * FROM clothing_items WHERE user_id = $1 ORDER BY position', [uid]),
      pool.query('SELECT * FROM outfits WHERE user_id = $1 ORDER BY position', [uid]),
      pool.query('SELECT outfit_id, clothing_item_id FROM outfit_items WHERE user_id = $1', [uid]),
      pool.query('SELECT * FROM planner_entries WHERE user_id = $1 ORDER BY date', [uid]),
      pool.query(
        'SELECT p.*, ' +
        '  p.base_likes + (SELECT count(*) FROM post_likes l WHERE l.post_id = p.id)::int AS likes, ' +
        '  EXISTS (SELECT 1 FROM post_likes l WHERE l.post_id = p.id AND l.user_id = $1) AS liked, ' +
        '  EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = $1 AND f.author_name = p.author_name) AS following, ' +
        '  COALESCE(p.user_id = $1, FALSE) AS mine ' +
        'FROM community_posts p ORDER BY p.created_at DESC',
        [uid]
      ),
      pool.query('SELECT * FROM bag_items WHERE user_id = $1 ORDER BY position', [uid])
    ]);
    const user = users.rows[0];
    if (!user) return res.status(401).json({ error: 'Please sign in again.' });

    res.json({
      user: { id: userId, name: user.name, email: user.email, undertone: user.undertone, preferences: user.preferences },
      clothingItems: items.rows.map((r) => ({
        id: r.id, userId, name: r.name, category: r.category, color: r.color,
        style: r.style, season: r.season, image: r.image, available: r.available,
        ...(r.created_at ? { createdAt: r.created_at } : {})
      })),
      outfits: outfits.rows.map((r) => ({
        id: r.id, userId, name: r.name, occasion: r.occasion, style: r.style, mood: r.mood,
        score: r.score, notes: r.notes, favourite: r.favourite, published: r.published,
        createdAt: r.created_at.toISOString(),
        ...(r.suggestion_id ? { suggestionId: r.suggestion_id } : {}),
        ...(r.source_post_id ? { sourcePostId: r.source_post_id } : {}),
        ...(r.colors ? { colors: r.colors } : {}),
        ...(r.pieces ? { pieces: r.pieces } : {})
      })),
      outfitItems: links.rows.map((r) => ({ outfitId: r.outfit_id, clothingItemId: r.clothing_item_id })),
      plannerEntries: plans.rows.map((r) => ({ id: r.id, userId, outfitId: r.outfit_id, date: r.date, note: r.note })),
      bagItems: bag.rows.map((r) => ({
        id: r.id, userId, name: r.name, brand: r.brand, category: r.category, color: r.color, image: r.image,
        productUrl: r.product_url, price: r.price, currency: r.currency, addedAt: r.added_at
      })),
      communityPosts: posts.rows.map((r) => ({
        id: r.id, sourceOutfitId: r.source_outfit_id, authorName: r.author_name,
        authorInitials: r.author_initials, outfitName: r.outfit_name, occasion: r.occasion,
        style: r.style, category: r.category, undertone: r.undertone, colors: r.colors, pieces: r.pieces,
        likes: r.likes, liked: r.liked, following: r.following, mine: r.mine
      }))
    });
  } catch (error) { next(error); }
});

/* ------------------------------------------------------ PUT the state */

app.put('/api/state', requireAuth, async (req, res, next) => {
  const uid = req.uid;
  const state = req.body || {};
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Profile (the email is the login identity and is not changed here).
    const user = state.user || {};
    await client.query(
      'UPDATE users SET name = COALESCE($2, name), undertone = COALESCE($3, undertone), ' +
      'preferences = COALESCE($4, preferences) WHERE id = $1',
      [
        uid,
        user.name ? String(user.name) : null,
        UNDERTONES.includes(user.undertone) ? user.undertone : null,
        user.preferences ? JSON.stringify(user.preferences) : null
      ]
    );

    // Replace the wardrobe. Deleting outfits cascades to outfit_items and planner_entries.
    await client.query('DELETE FROM outfits WHERE user_id = $1', [uid]);
    await client.query('DELETE FROM clothing_items WHERE user_id = $1', [uid]);

    const itemIds = new Set();
    for (const [position, item] of (state.clothingItems || []).entries()) {
      await client.query(
        'INSERT INTO clothing_items (user_id, id, position, name, category, color, style, season, image, available, created_at) ' +
        'VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) ON CONFLICT DO NOTHING',
        [uid, item.id, position, item.name, item.category, item.color, item.style,
          item.season || 'All', item.image || '', item.available !== false, item.createdAt || null]
      );
      itemIds.add(item.id);
    }

    const outfitIds = new Set();
    for (const [position, outfit] of (state.outfits || []).entries()) {
      await client.query(
        'INSERT INTO outfits (user_id, id, position, name, occasion, style, mood, score, notes, favourite, ' +
        'published, suggestion_id, source_post_id, colors, created_at, pieces) ' +
        'VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16) ON CONFLICT DO NOTHING',
        [uid, outfit.id, position, outfit.name, outfit.occasion, outfit.style, outfit.mood || 'Calm',
          Math.round(outfit.score || 0), JSON.stringify(outfit.notes || []), !!outfit.favourite,
          !!outfit.published, outfit.suggestionId || null, outfit.sourcePostId || null,
          outfit.colors || null, outfit.createdAt || new Date(),
          outfit.pieces ? JSON.stringify(outfit.pieces) : null]
      );
      outfitIds.add(outfit.id);
    }

    for (const link of state.outfitItems || []) {
      if (!outfitIds.has(link.outfitId) || !itemIds.has(link.clothingItemId)) continue;
      await client.query(
        'INSERT INTO outfit_items (user_id, outfit_id, clothing_item_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
        [uid, link.outfitId, link.clothingItemId]
      );
    }

    for (const entry of state.plannerEntries || []) {
      if (!outfitIds.has(entry.outfitId)) continue;
      await client.query(
        'INSERT INTO planner_entries (user_id, date, id, outfit_id, note) VALUES ($1, $2, $3, $4, $5) ' +
        'ON CONFLICT (user_id, date) DO UPDATE SET id = EXCLUDED.id, outfit_id = EXCLUDED.outfit_id, note = EXCLUDED.note',
        [uid, entry.date, entry.id, entry.outfitId, entry.note || '']
      );
    }

    // Shopping bag: products the user is thinking of buying.
    await client.query('DELETE FROM bag_items WHERE user_id = $1', [uid]);
    for (const [position, item] of (state.bagItems || []).entries()) {
      await client.query(
        'INSERT INTO bag_items (user_id, id, position, name, brand, category, color, image, product_url, price, currency, added_at) ' +
        'VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) ON CONFLICT DO NOTHING',
        [uid, item.id, position, item.name || '', item.brand || '', item.category, item.color, item.image || '',
          item.productUrl || '', String(item.price || ''), item.currency || '', item.addedAt || '']
      );
    }

    // Community: the user's own posts carry a "u<id>-" prefix, so one user can
    // never overwrite another user's post.
    const posts = state.communityPosts || [];
    const prefix = 'u' + uid + '-';
    const serverId = (post) => (post.mine && !post.id.startsWith(prefix) ? prefix + post.id : post.id);

    const keep = [];
    for (const post of posts.filter((candidate) => candidate.mine)) {
      const id = serverId(post);
      keep.push(id);
      await client.query(
        'INSERT INTO community_posts (id, user_id, source_outfit_id, author_name, author_initials, outfit_name, ' +
        'occasion, style, category, undertone, colors, pieces) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) ' +
        'ON CONFLICT (id) DO UPDATE SET outfit_name = EXCLUDED.outfit_name, author_name = EXCLUDED.author_name, ' +
        'author_initials = EXCLUDED.author_initials, undertone = EXCLUDED.undertone, colors = EXCLUDED.colors, ' +
        'pieces = EXCLUDED.pieces',
        [id, uid, post.sourceOutfitId || null, post.authorName, post.authorInitials || '', post.outfitName,
          post.occasion, post.style, post.category, post.undertone, post.colors || [],
          JSON.stringify(post.pieces || [])]
      );
    }
    await client.query('DELETE FROM community_posts WHERE user_id = $1 AND NOT (id = ANY($2::text[]))', [uid, keep]);

    const liked = posts.filter((post) => post.liked).map(serverId);
    await client.query('DELETE FROM post_likes WHERE user_id = $1', [uid]);
    await client.query(
      'INSERT INTO post_likes (user_id, post_id) SELECT $1, id FROM community_posts WHERE id = ANY($2::text[]) ' +
      'ON CONFLICT DO NOTHING',
      [uid, liked]
    );

    const followed = [...new Set(posts.filter((post) => post.following && !post.mine).map((post) => post.authorName))];
    await client.query('DELETE FROM follows WHERE follower_id = $1', [uid]);
    await client.query(
      'INSERT INTO follows (follower_id, author_name) SELECT $1, unnest($2::text[]) ON CONFLICT DO NOTHING',
      [uid, followed]
    );

    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
});

/* Email verification + forgotten password (6-digit codes) */
registerEmailRoutes(app, pool);

/* AI try-on on a fashion mannequin (needs GEMINI_API_KEY in .env) */
app.post('/api/tryon', tryOn);

/* Shopping bag: read a product from a shop's product page */
app.post('/api/product', productPreview);

/* ------------------------------------------------------------- errors */

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: 'Server error — check the server console.' });
});

app.listen(PORT, () => console.log('Smart Outfit API on http://localhost:' + PORT));