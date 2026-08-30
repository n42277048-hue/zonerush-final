/*
# ZoneRush Esports Tournament Schema

1. Overview
ZoneRush is a public-facing esports tournament PWA. Visitors browse live/upcoming/completed
matches, register (paid via BharatPe QR or free), and check their approval status. An admin
manages matches, approvals, broadcasts, and configuration through a password-protected panel.

2. Tables
- `app_config` (id=1 singleton): public-facing branding/payment config — app_name, logo_url,
  qr_url, upi_id, merchant_name, social_links, sheet_webhook_url. Public read; admin writes via
  edge function with service-role key.
- `admin_secrets` (id=1 singleton): server-only secrets — admin_password, telegram_bot_token,
  telegram_chat_id. NO anon access; read only by edge functions using the service role key.
- `matches`: tournament matches with match_id, title, status, type, entry_fee, winner_prize,
  prize_type, match_time, duration_minutes. Public read; admin writes via edge function.
- `match_credentials`: room_id + room_password per match. NO anon access — only revealed to
  APPROVED registrants via the `reveal-room` edge function.
- `registrations`: player signups — player_name, ff_uid, whatsapp, payment_image_link,
  approval_status, match_id. Anon can insert and select (to check own status); admin updates
  status via edge function.
- `leaderboard`: player_name, total_wins, total_earnings, rank_badge. Public read; admin writes.
- `broadcasts`: admin popup messages — message, duration_seconds, active, created_at. Public
  read; admin inserts/deactivates via edge function.

3. Security
- RLS enabled on every table.
- `app_config`, `matches`, `registrations`, `leaderboard`, `broadcasts`: anon+authenticated
  SELECT (public data) and anon+authenticated INSERT (registrations, broadcasts). Admin
  mutations go through edge functions using the service role key, which bypasses RLS.
- `admin_secrets` and `match_credentials`: NO policies for anon/authenticated — deny by default.
  Only the service role (edge functions) can read them.
- Room credentials are never exposed to the anon client directly; the `reveal-room` edge
  function checks approval status before returning them.

4. Notes
- All admin write operations (create match, approve/reject, update config, send broadcast,
  update leaderboard) are performed by edge functions using SUPABASE_SERVICE_ROLE_KEY, so no
  UPDATE/DELETE policies are needed on the anon role for those tables.
- Registrations INSERT is open to anon so unauthenticated visitors can apply.
*/

-- ===== app_config (public branding/payment config) =====
CREATE TABLE IF NOT EXISTS app_config (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  app_name text NOT NULL DEFAULT 'ZoneRush',
  logo_url text NOT NULL DEFAULT '',
  qr_url text NOT NULL DEFAULT '',
  upi_id text NOT NULL DEFAULT '',
  merchant_name text NOT NULL DEFAULT 'MR NAND KISHOR',
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb,
  sheet_webhook_url text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

INSERT INTO app_config (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_app_config" ON app_config;
CREATE POLICY "public_read_app_config" ON app_config
  FOR SELECT TO anon, authenticated USING (true);

-- ===== admin_secrets (server-only, no anon access) =====
CREATE TABLE IF NOT EXISTS admin_secrets (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  admin_password text NOT NULL DEFAULT 'admin123',
  telegram_bot_token text NOT NULL DEFAULT '',
  telegram_chat_id text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

INSERT INTO admin_secrets (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE admin_secrets ENABLE ROW LEVEL SECURITY;
-- No policies: deny-by-default. Only service role (edge functions) can read/write.

-- ===== matches =====
CREATE TABLE IF NOT EXISTS matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id text UNIQUE NOT NULL,
  title text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'UPCOMING' CHECK (status IN ('LIVE','UPCOMING','COMPLETED')),
  type text NOT NULL DEFAULT 'FREE' CHECK (type IN ('PAID','FREE')),
  entry_fee numeric NOT NULL DEFAULT 0,
  winner_prize text NOT NULL DEFAULT '',
  prize_type text NOT NULL DEFAULT 'WINNER_ONLY' CHECK (prize_type IN ('PER_KILL','WINNER_ONLY')),
  match_time timestamptz NOT NULL DEFAULT now(),
  duration_minutes integer NOT NULL DEFAULT 60,
  winner_name text NOT NULL DEFAULT '',
  prize_given text NOT NULL DEFAULT '',
  entry_type text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE matches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_matches" ON matches;
CREATE POLICY "public_read_matches" ON matches
  FOR SELECT TO anon, authenticated USING (true);

-- ===== match_credentials (hidden from anon) =====
CREATE TABLE IF NOT EXISTS match_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id text UNIQUE NOT NULL REFERENCES matches(match_id) ON DELETE CASCADE,
  room_id text NOT NULL DEFAULT '',
  room_password text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE match_credentials ENABLE ROW LEVEL SECURITY;
-- No policies: deny-by-default. Only service role can read/write.

-- ===== registrations =====
CREATE TABLE IF NOT EXISTS registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id text NOT NULL REFERENCES matches(match_id) ON DELETE CASCADE,
  player_name text NOT NULL,
  ff_uid text NOT NULL,
  whatsapp text NOT NULL DEFAULT '',
  payment_image_link text NOT NULL DEFAULT '',
  approval_status text NOT NULL DEFAULT 'PENDING' CHECK (approval_status IN ('PENDING','APPROVED','REJECTED')),
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_registrations_match_id ON registrations(match_id);
CREATE INDEX IF NOT EXISTS idx_registrations_ff_uid ON registrations(ff_uid);

ALTER TABLE registrations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_insert_registrations" ON registrations;
CREATE POLICY "public_insert_registrations" ON registrations
  FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public_read_registrations" ON registrations;
CREATE POLICY "public_read_registrations" ON registrations
  FOR SELECT TO anon, authenticated USING (true);

-- ===== leaderboard =====
CREATE TABLE IF NOT EXISTS leaderboard (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_name text NOT NULL UNIQUE,
  total_wins integer NOT NULL DEFAULT 0,
  total_earnings numeric NOT NULL DEFAULT 0,
  rank_badge text NOT NULL DEFAULT '⭐',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE leaderboard ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_leaderboard" ON leaderboard;
CREATE POLICY "public_read_leaderboard" ON leaderboard
  FOR SELECT TO anon, authenticated USING (true);

-- ===== broadcasts =====
CREATE TABLE IF NOT EXISTS broadcasts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message text NOT NULL,
  duration_seconds integer NOT NULL DEFAULT 10,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE broadcasts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_broadcasts" ON broadcasts;
CREATE POLICY "public_read_broadcasts" ON broadcasts
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_insert_broadcasts" ON broadcasts;
CREATE POLICY "public_insert_broadcasts" ON broadcasts
  FOR INSERT TO anon, authenticated WITH CHECK (true);
