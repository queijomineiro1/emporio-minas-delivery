
-- Add earn_rules to uai_coin_config
ALTER TABLE uai_coin_config
  ADD COLUMN IF NOT EXISTS earn_rules jsonb NOT NULL DEFAULT '{
    "purchase": {"enabled": true, "coins_per_real": 1},
    "referral": {"enabled": false, "coins": 50},
    "signup": {"enabled": false, "coins": 20},
    "review": {"enabled": false, "coins": 10},
    "birthday": {"enabled": false, "coins": 30},
    "spending_goal": {"enabled": false, "threshold": 500, "coins": 100}
  }'::jsonb;

-- Create referral_codes table
CREATE TABLE IF NOT EXISTS referral_codes (
  id serial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code text UNIQUE NOT NULL,
  uses integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE referral_codes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage referral_codes" ON referral_codes FOR ALL TO public
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users view own referral code" ON referral_codes FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own referral code" ON referral_codes FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Authenticated lookup codes" ON referral_codes FOR SELECT TO authenticated
  USING (true);

-- Add birthday to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS birthday date NULL;

-- Add referral_code to orders for tracking
ALTER TABLE orders ADD COLUMN IF NOT EXISTS referral_code text NULL DEFAULT '';
