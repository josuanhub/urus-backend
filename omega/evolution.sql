BEGIN;
SET LOCAL search_path TO omega_a33;

-- 1. Predicciones personales contrastables (hipótesis, no certezas)
CREATE TABLE IF NOT EXISTS ms_omega_predictions (
  id BIGSERIAL PRIMARY KEY,
  prediction_id TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL,
  learning_level SMALLINT NOT NULL DEFAULT 1 CHECK (learning_level IN (1, 2, 3)),
  domain TEXT NOT NULL DEFAULT 'general',
  hypothesis_text TEXT NOT NULL,
  basis_evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
  confidence_level TEXT NOT NULL DEFAULT 'low' CHECK (confidence_level IN ('low', 'medium', 'high')),
  target_window_end TIMESTAMPTZ NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'verified', 'falsified', 'inconclusive', 'expired')),
  observed_outcome TEXT NULL,
  resolved_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_omega_predictions_user_status
  ON ms_omega_predictions (user_id, status, created_at DESC);

-- 2. Puntos ciegos y retos de entrenamiento de identidad
CREATE TABLE IF NOT EXISTS ms_omega_identity_drills (
  id BIGSERIAL PRIMARY KEY,
  drill_id TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL,
  identity_facet TEXT NOT NULL,
  blind_spot_summary TEXT NOT NULL,
  challenge_prompt TEXT NOT NULL,
  observable_criterion TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'in_progress', 'completed', 'dismissed')),
  user_evidence TEXT NULL,
  completed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_omega_identity_drills_user_status
  ON ms_omega_identity_drills (user_id, status, created_at DESC);

-- 3. Evaluación independiente (exige evaluador distinto al autor)
CREATE TABLE IF NOT EXISTS ms_omega_independent_reviews (
  id BIGSERIAL PRIMARY KEY,
  review_id TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('recommendation', 'prediction', 'strategy_version', 'research_brief')),
  target_id TEXT NOT NULL,
  author_agent TEXT NOT NULL,
  reviewer_agent TEXT NOT NULL,
  verdict TEXT NOT NULL CHECK (verdict IN ('approve', 'revise', 'reject', 'rollback')),
  findings TEXT NOT NULL,
  required_changes JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (author_agent <> reviewer_agent)
);

CREATE INDEX IF NOT EXISTS idx_omega_reviews_target
  ON ms_omega_independent_reviews (user_id, target_type, target_id, created_at DESC);

COMMIT;
CREATE TABLE IF NOT EXISTS omega_a33.progress(
 id bigserial PRIMARY KEY, kind text NOT NULL, facet text NOT NULL, note text NOT NULL,
 achieved int, planned int, created timestamptz DEFAULT now(),
 day date DEFAULT (now() AT TIME ZONE 'America/Puerto_Rico')::date);
CREATE UNIQUE INDEX IF NOT EXISTS daily_baseline ON omega_a33.progress(day) WHERE kind='calibration';
CREATE UNIQUE INDEX IF NOT EXISTS unique_baseline ON omega_a33.progress(facet) WHERE kind='calibration';
ALTER TABLE omega_a33.ms_omega_identity_drills ADD COLUMN IF NOT EXISTS difficulty int DEFAULT 1;
ALTER TABLE omega_a33.memory ADD COLUMN IF NOT EXISTS review_at timestamptz;
ALTER TABLE omega_a33.memory ADD COLUMN IF NOT EXISTS outcome text;
CREATE TABLE IF NOT EXISTS omega_a33.policy(id int PRIMARY KEY CHECK(id=1),enabled boolean DEFAULT false, muted timestamptz);
INSERT INTO omega_a33.policy(id) VALUES(1) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS omega_a33.strategies(id bigserial PRIMARY KEY, style text NOT NULL, reason text NOT NULL, created timestamptz DEFAULT now());
INSERT INTO omega_a33.strategies(id,style,reason) VALUES(0,'equilibrio','Inicio') ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS omega_a33.audits(turn_id bigint PRIMARY KEY REFERENCES omega_a33.turns(id) ON DELETE CASCADE, version bigint REFERENCES omega_a33.strategies(id), plan jsonb NOT NULL,result text, outcome text, audit jsonb, reviewed timestamptz);
CREATE TABLE IF NOT EXISTS omega_a33.inbox(slot text PRIMARY KEY, message text NOT NULL,created timestamptz DEFAULT now(),seen boolean DEFAULT false);
CREATE TABLE IF NOT EXISTS omega_a33.cadence(slot text PRIMARY KEY,reason text NOT NULL,updated timestamptz DEFAULT now());
ALTER TABLE omega_a33.ms_omega_predictions ADD COLUMN IF NOT EXISTS strategy_id bigint REFERENCES omega_a33.strategies(id);
ALTER TABLE omega_a33.ms_omega_predictions ADD COLUMN IF NOT EXISTS probability smallint CHECK(probability BETWEEN 1 AND 99);
ALTER TABLE omega_a33.progress ADD COLUMN IF NOT EXISTS effort int CHECK(effort>=0);
ALTER TABLE omega_a33.strategies ADD COLUMN IF NOT EXISTS source_id bigint REFERENCES omega_a33.strategies(id);
ALTER TABLE omega_a33.policy ADD COLUMN IF NOT EXISTS research_topic text;
ALTER TABLE omega_a33.inbox ADD COLUMN IF NOT EXISTS sources jsonb DEFAULT '[]'::jsonb;
ALTER TABLE omega_a33.ms_omega_identity_drills ADD COLUMN IF NOT EXISTS cycle_days int CHECK(cycle_days IN (3,5,7));
CREATE UNIQUE INDEX IF NOT EXISTS single_active_cycle ON omega_a33.ms_omega_identity_drills(user_id) WHERE cycle_days IS NOT NULL AND status='assigned';
ALTER TABLE omega_a33.policy ADD COLUMN IF NOT EXISTS founder_activation boolean DEFAULT false;
UPDATE omega_a33.policy SET enabled=true, founder_activation=true WHERE founder_activation IS NOT TRUE;
CREATE TABLE IF NOT EXISTS omega_a33.portfolio(
 id bigserial PRIMARY KEY, turn_id bigint UNIQUE REFERENCES omega_a33.turns(id) ON DELETE CASCADE,
 project text NOT NULL, evidence text NOT NULL, metric text, amount numeric, target numeric, review date, created timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS portfolio_project ON omega_a33.portfolio(lower(project),id DESC);
