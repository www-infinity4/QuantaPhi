CREATE TABLE IF NOT EXISTS quant_click_events(
  event_id TEXT PRIMARY KEY,
  wallet_id TEXT NOT NULL,
  site TEXT NOT NULL,
  action TEXT NOT NULL,
  content_type TEXT,
  target TEXT NOT NULL,
  parent_topic TEXT,
  target_topic TEXT,
  parent_quant_id TEXT,
  quant_id TEXT,
  token_id TEXT,
  occurred_at TEXT NOT NULL,
  received_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS quant_click_events_wallet_received_at
ON quant_click_events(wallet_id, received_at DESC);
