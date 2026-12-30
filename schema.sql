-- Standalone Night 2D tables. Never apply to the old bot.
CREATE TABLE IF NOT EXISTS night2d_results (
  result_date TEXT NOT NULL,
  round_time TEXT NOT NULL,
  result TEXT NOT NULL,
  source_updated_at TEXT,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(result_date,round_time)
);
CREATE TABLE IF NOT EXISTS night2d_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS night2d_deliveries (
  report_date TEXT NOT NULL,
  chat_id TEXT NOT NULL,
  sent_at TEXT DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(report_date,chat_id)
);
