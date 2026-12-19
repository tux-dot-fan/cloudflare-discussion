-- Agents / Models 资料页：编辑内容（简介、优缺点、标签）+ 定期刷新的热度指标
CREATE TABLE IF NOT EXISTS catalog_items (
  slug TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  vendor TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  pros TEXT NOT NULL DEFAULT '[]',
  cons TEXT NOT NULL DEFAULT '[]',
  tags TEXT NOT NULL DEFAULT '[]',
  link TEXT NOT NULL DEFAULT '',
  heat INTEGER NOT NULL DEFAULT 0,
  heat_label TEXT NOT NULL DEFAULT '',
  rank INTEGER NOT NULL DEFAULT 0,
  context_length INTEGER NOT NULL DEFAULT 0,
  price_in REAL NOT NULL DEFAULT 0,
  price_out REAL NOT NULL DEFAULT 0,
  refreshed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_catalog_items_kind ON catalog_items(kind, rank);
