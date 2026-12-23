-- Safe to run again. Run by hand against the database DATABASE_URL points at.
CREATE TABLE IF NOT EXISTS connect_leads (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  name       text NOT NULL,
  phone      text NOT NULL,
  city       text NOT NULL,
  state      text NOT NULL,
  pincode    text NOT NULL,
  source     text
);

CREATE INDEX IF NOT EXISTS connect_leads_created_at_idx ON connect_leads (created_at);

-- For a table made before this column existed, such as the one shared with itarang.com.
-- Optional, with no default, so itarang.com's own inserts keep working.
ALTER TABLE connect_leads ADD COLUMN IF NOT EXISTS source text;
