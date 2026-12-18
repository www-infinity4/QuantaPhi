-- #1110 Synthetic SQLite pilot only. No browser collection.
-- A trusted collector supplies consent, human classification and verified receipts.
-- Use opaque per-day visitor keys shared across tabs. Never derive them from device traits.
CREATE TABLE IF NOT EXISTS events(
 day TEXT NOT NULL,
 event_id TEXT NOT NULL,
 visitor TEXT NOT NULL CHECK(length(visitor)>0),
 card TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('view','like','comment','share','share_tap')),
 receipt TEXT,
 PRIMARY KEY(day,event_id),
 CHECK(kind IN ('view','share_tap') OR length(coalesce(receipt,''))>0)
);
CREATE UNIQUE INDEX IF NOT EXISTS one_like ON events(day,visitor,card) WHERE kind='like';
CREATE UNIQUE INDEX IF NOT EXISTS confirmed ON events(kind,receipt) WHERE receipt IS NOT NULL;
CREATE VIEW IF NOT EXISTS daily AS
 SELECT day,count(DISTINCT CASE WHEN kind='view' THEN visitor END) AS daily_browsers,
 sum(kind='view') AS views,sum(kind='like') AS likes,sum(kind='comment') AS comments,
 sum(kind='share_tap') AS share_taps,sum(kind='share') AS confirmed_shares
 FROM events GROUP BY day;
