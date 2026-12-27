-- user_id is the Neon Auth user id, taken from the session on the server.
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id         text PRIMARY KEY,
  full_name       text NOT NULL,
  age             integer NOT NULL,
  height_cm       integer NOT NULL,
  health_dna      jsonb NOT NULL DEFAULT '{}'::jsonb,
  body_weight_log jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

-- Accounts that passed the human check on our sign-up route.
CREATE TABLE IF NOT EXISTS verified_signups (
  user_id     text PRIMARY KEY,
  verified_at timestamptz NOT NULL DEFAULT now()
);

-- AI calls per user per UTC day.
CREATE TABLE IF NOT EXISTS ai_usage (
  user_id text NOT NULL,
  day     date NOT NULL,
  count   integer NOT NULL,
  PRIMARY KEY (user_id, day)
);
