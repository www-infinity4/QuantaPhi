-- Apply only to the separately approved quant-events D1, not Wallet or quant-ai.
CREATE INDEX IF NOT EXISTS idx_events_user_export
  ON events (user_id, created_at_ms DESC, id DESC);
