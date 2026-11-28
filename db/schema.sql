PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS photographers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  aliases_json TEXT NOT NULL DEFAULT '[]',
  board TEXT NOT NULL CHECK (board IN ('red', 'black', 'both')),
  regions_json TEXT NOT NULL DEFAULT '[]',
  price_display TEXT NOT NULL DEFAULT '价格待询',
  price_raw_json TEXT NOT NULL DEFAULT '[]',
  avatar_url TEXT,
  source_red_rows_json TEXT NOT NULL DEFAULT '[]',
  source_black_rows_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours'))
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  photographer_id TEXT NOT NULL,
  board TEXT NOT NULL CHECK (board IN ('red', 'black')),
  content TEXT NOT NULL,
  column_label TEXT,
  source_row INTEGER,
  source_origin TEXT NOT NULL DEFAULT 'tencent_sheet',
  created_at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours')),
  FOREIGN KEY (photographer_id) REFERENCES photographers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS social_links (
  id TEXT PRIMARY KEY,
  photographer_id TEXT NOT NULL,
  platform TEXT NOT NULL,
  handle_or_url TEXT NOT NULL,
  is_url INTEGER NOT NULL DEFAULT 0,
  label TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours')),
  FOREIGN KEY (photographer_id) REFERENCES photographers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS media_assets (
  id TEXT PRIMARY KEY,
  photographer_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('avatar', 'profile', 'fail', 'showcase', 'chat')),
  url TEXT NOT NULL,
  caption TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours')),
  FOREIGN KEY (photographer_id) REFERENCES photographers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sync_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL,
  source TEXT NOT NULL,
  summary_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now', '+8 hours'))
);

CREATE INDEX IF NOT EXISTS idx_photographers_board ON photographers(board);
CREATE INDEX IF NOT EXISTS idx_photographers_name ON photographers(name);
CREATE INDEX IF NOT EXISTS idx_reviews_pg ON reviews(photographer_id, board);
CREATE INDEX IF NOT EXISTS idx_social_pg ON social_links(photographer_id);
CREATE INDEX IF NOT EXISTS idx_media_pg ON media_assets(photographer_id, kind);
