-- Smart Outfit — PostgreSQL schema.
-- One table per class of the class diagram (Table 4.1), plus the likes and
-- follows of the community. Every wardrobe row is owned by a user and is
-- removed with that user (ON DELETE CASCADE).

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  undertone     TEXT NOT NULL DEFAULT 'Neutral' CHECK (undertone IN ('Warm', 'Cool', 'Neutral')),
  preferences   JSON NOT NULL DEFAULT '{"favouriteStyle":"Casual","favouriteColors":[],"community":false,"onboarded":false}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- User 1 — * ClothingItem
CREATE TABLE IF NOT EXISTS clothing_items (
  user_id   INT  NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  id        TEXT NOT NULL,
  position  INT  NOT NULL DEFAULT 0,
  name      TEXT NOT NULL,
  category  TEXT NOT NULL CHECK (category IN ('Top', 'Bottom', 'Dress', 'Shoes', 'Outerwear', 'Accessory')),
  color     TEXT NOT NULL,
  style     TEXT NOT NULL,
  season    TEXT NOT NULL DEFAULT 'All',
  image     TEXT NOT NULL DEFAULT '',
  available BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (user_id, id)
);

-- User 1 — * Outfit
CREATE TABLE IF NOT EXISTS outfits (
  user_id        INT  NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  id             TEXT NOT NULL,
  position       INT  NOT NULL DEFAULT 0,
  name           TEXT NOT NULL,
  occasion       TEXT NOT NULL,
  style          TEXT NOT NULL,
  mood           TEXT NOT NULL DEFAULT 'Calm',
  score          INT  NOT NULL DEFAULT 0,
  notes          JSONB NOT NULL DEFAULT '[]',
  favourite      BOOLEAN NOT NULL DEFAULT FALSE,
  published      BOOLEAN NOT NULL DEFAULT FALSE,
  suggestion_id  TEXT,
  source_post_id TEXT,
  colors         TEXT[],
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

-- Outfit * — * ClothingItem, through the OutfitItem association class
CREATE TABLE IF NOT EXISTS outfit_items (
  user_id          INT  NOT NULL,
  outfit_id        TEXT NOT NULL,
  clothing_item_id TEXT NOT NULL,
  PRIMARY KEY (user_id, outfit_id, clothing_item_id),
  FOREIGN KEY (user_id, outfit_id)        REFERENCES outfits (user_id, id)        ON DELETE CASCADE,
  FOREIGN KEY (user_id, clothing_item_id) REFERENCES clothing_items (user_id, id) ON DELETE CASCADE
);

-- User 1 — * PlannerEntry, PlannerEntry * — 1 Outfit, one entry per day
CREATE TABLE IF NOT EXISTS planner_entries (
  user_id   INT  NOT NULL,
  date      TEXT NOT NULL CHECK (date ~ '^\d{4}-\d{2}-\d{2}$'),
  id        TEXT NOT NULL,
  outfit_id TEXT NOT NULL,
  note      TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (user_id, date),
  FOREIGN KEY (user_id, outfit_id) REFERENCES outfits (user_id, id) ON DELETE CASCADE
);

-- User 1 — * BagItem (the shopping bag: products the user has not bought yet)
CREATE TABLE IF NOT EXISTS bag_items (
  user_id     INT  NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  id          TEXT NOT NULL,
  position    INT  NOT NULL DEFAULT 0,
  name        TEXT NOT NULL,
  brand       TEXT NOT NULL DEFAULT '',
  category    TEXT NOT NULL CHECK (category IN ('Top', 'Bottom', 'Dress', 'Shoes', 'Outerwear', 'Accessory')),
  color       TEXT NOT NULL,
  image       TEXT NOT NULL DEFAULT '',
  product_url TEXT NOT NULL DEFAULT '',
  price       TEXT NOT NULL DEFAULT '',
  currency    TEXT NOT NULL DEFAULT '',
  added_at    TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (user_id, id)
);

-- Outfit 1 — 0..1 CommunityPost (user_id NULL = demo post seeded below)
CREATE TABLE IF NOT EXISTS community_posts (
  id               TEXT PRIMARY KEY,
  user_id          INT REFERENCES users (id) ON DELETE CASCADE,
  source_outfit_id TEXT,
  author_name      TEXT NOT NULL,
  author_initials  TEXT NOT NULL DEFAULT '',
  outfit_name      TEXT NOT NULL,
  occasion         TEXT NOT NULL,
  style            TEXT NOT NULL,
  category         TEXT NOT NULL,
  undertone        TEXT NOT NULL,
  colors           TEXT[] NOT NULL DEFAULT '{}',
  base_likes       INT NOT NULL DEFAULT 0,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- The clothes of a post (name, category, colour, photo) so the feed can show them.
ALTER TABLE community_posts ADD COLUMN IF NOT EXISTS pieces JSONB NOT NULL DEFAULT '[]';
-- Looks saved from a post keep a copy of its clothes.
ALTER TABLE outfits ADD COLUMN IF NOT EXISTS pieces JSONB;

CREATE TABLE IF NOT EXISTS post_likes (
  user_id INT  NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  post_id TEXT NOT NULL REFERENCES community_posts (id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, post_id)
);

CREATE TABLE IF NOT EXISTS follows (
  follower_id INT  NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  PRIMARY KEY (follower_id, author_name)
);

-- Demo community feed (safe to run more than once).
INSERT INTO community_posts (id, author_name, author_initials, outfit_name, occasion, style, category, undertone, colors, base_likes) VALUES
  ('c1', 'Lama A.', 'L', 'Quiet campus morning',    'University', 'Casual',  'Top',       'Warm',    '{beige,brown,white}', 34),
  ('c2', 'Reem S.', 'R', 'Interview, second round', 'Work',       'Formal',  'Outerwear', 'Cool',    '{navy,white,black}',  58),
  ('c3', 'Nora K.', 'N', 'Olive evening gathering', 'Gathering',  'Classic', 'Bottom',    'Warm',    '{olive,camel,brown}', 21),
  ('c4', 'Hind M.', 'H', 'Sunday run and errands',  'Sport',      'Sporty',  'Shoes',     'Neutral', '{grey,white,blue}',   12),
  ('c5', 'Sara Y.', 'S', 'Airport in three layers', 'Travel',     'Casual',  'Outerwear', 'Cool',    '{black,grey,pink}',   46),
  ('c6', 'Jood T.', 'J', 'Golden hour lecture',     'University', 'Classic', 'Top',       'Warm',    '{camel,white,brown}', 29)
ON CONFLICT (id) DO NOTHING;
ALTER TABLE clothing_items ADD COLUMN IF NOT EXISTS created_at TEXT;