-- URUS Espejo 001 | PostgreSQL 15+ | ejecutar completo una vez.
-- Requiere public.users del backend. Si existe espejo, aborta sin sobrescribir.
BEGIN;
SET LOCAL lock_timeout='4s';
CREATE SCHEMA espejo;
SET LOCAL search_path=pg_catalog,espejo;

-- Extensión 1:1 de la cuenta, sin credenciales. Alta explícita en el día uno.
CREATE TABLE espejo.users (
 user_id uuid PRIMARY KEY REFERENCES public.users(id),
 day_one_date date NOT NULL,
 calibration_days integer NOT NULL DEFAULT 7 CHECK(calibration_days>=0),
 daily_anchor text, primary_mission text,
 lifecycle_dimensions jsonb NOT NULL DEFAULT '{}' CHECK(jsonb_typeof(lifecycle_dimensions)='object'),
 time_zone text NOT NULL DEFAULT 'America/Puerto_Rico',
 UNIQUE(user_id,day_one_date)
);

CREATE TABLE espejo.goal_hierarchy (
 user_id uuid NOT NULL REFERENCES espejo.users(user_id),
 id uuid NOT NULL DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,id),
 title text NOT NULL, target_date date, completed_at timestamptz,
 level text NOT NULL CHECK(level IN ('vision','five_year','annual','90_days','weekly','today','next_action')),
 parent_id uuid,
 parent_level text GENERATED ALWAYS AS (CASE level
 WHEN 'five_year' THEN 'vision' WHEN 'annual' THEN 'five_year' WHEN '90_days' THEN 'annual'
 WHEN 'weekly' THEN '90_days' WHEN 'today' THEN 'weekly' WHEN 'next_action' THEN 'today' END) STORED,
 CHECK((level='vision')=(parent_id IS NULL)),
 UNIQUE(user_id,id,level),
 FOREIGN KEY(user_id,parent_id,parent_level) REFERENCES espejo.goal_hierarchy(user_id,id,level)
);

CREATE TABLE espejo.memory_events (
 user_id uuid NOT NULL REFERENCES espejo.users(user_id),
 id uuid NOT NULL DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,id),
 occurred_at timestamptz NOT NULL DEFAULT now(), local_day date NOT NULL, day_one_date date NOT NULL,
 FOREIGN KEY(user_id,day_one_date) REFERENCES espejo.users(user_id,day_one_date),
 day_number integer GENERATED ALWAYS AS (local_day-day_one_date+1) STORED CHECK(day_number>0),
 event_text text NOT NULL, tags jsonb NOT NULL DEFAULT '[]' CHECK(jsonb_typeof(tags)='array'),
 evidence jsonb NOT NULL CHECK(jsonb_typeof(evidence)='object' AND evidence<>'{}'),
 confidence_level numeric NOT NULL CHECK(confidence_level BETWEEN 0 AND 1),
 jarvis_memory_id uuid, UNIQUE(user_id,jarvis_memory_id)
);
CREATE INDEX events_day ON espejo.memory_events(user_id,day_number,occurred_at);

CREATE TABLE espejo.idea_vault (
 user_id uuid NOT NULL REFERENCES espejo.users(user_id),
 id uuid NOT NULL DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,id),
 idea text NOT NULL, urgent_pain boolean, pain_detail text,
 recurrence_count integer NOT NULL DEFAULT 0 CHECK(recurrence_count>=0), leverage text,
 status text NOT NULL DEFAULT 'parked' CHECK(status IN ('parked','evaluating','active','discarded'))
);
CREATE INDEX idea_filter ON espejo.idea_vault(user_id,status,urgent_pain,recurrence_count);

CREATE TABLE espejo.premade_decisions (
 user_id uuid NOT NULL REFERENCES espejo.users(user_id),
 id uuid NOT NULL DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,id),
 trigger_condition jsonb NOT NULL CHECK(jsonb_typeof(trigger_condition)='object' AND trigger_condition ?& ARRAY['field','op','value']),
 rule jsonb NOT NULL CHECK(jsonb_typeof(rule)='object' AND rule ? 'action'),
 principle text NOT NULL, source text, enabled boolean NOT NULL DEFAULT true
);

CREATE TABLE espejo.action_energy_logs (
 user_id uuid NOT NULL REFERENCES espejo.users(user_id),
 id uuid NOT NULL DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,id),
 local_day date NOT NULL, activity text NOT NULL, goal_id uuid,
 FOREIGN KEY(user_id,goal_id) REFERENCES espejo.goal_hierarchy(user_id,id),
 hour_type text NOT NULL CHECK(hour_type IN ('construction','position','sold','consumption')),
 trigger_state text NOT NULL CHECK(trigger_state IN ('clarity','urgency','boredom','impulse','fatigue')),
 hours_spent numeric(6,3) NOT NULL CHECK(hours_spent>0 AND hours_spent<=24),
 energy_cost smallint NOT NULL CHECK(energy_cost BETWEEN 1 AND 10),
 return_score smallint NOT NULL CHECK(return_score BETWEEN 0 AND 10),
 revenue_generated numeric(14,2) NOT NULL DEFAULT 0 CHECK(revenue_generated BETWEEN 0 AND 999999999999.99),
 reusable_asset_created boolean NOT NULL DEFAULT false,
 leak_reason text CHECK(length(trim(leak_reason))>0)
);
CREATE INDEX action_day ON espejo.action_energy_logs(user_id,local_day);

CREATE TABLE espejo.decision_logs (
 user_id uuid NOT NULL REFERENCES espejo.users(user_id),
 id uuid NOT NULL DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,id),
 decision text NOT NULL, decision_type text NOT NULL, decided_on date NOT NULL,
 premade_id uuid, FOREIGN KEY(user_id,premade_id) REFERENCES espejo.premade_decisions(user_id,id),
 metric text NOT NULL, -- misma unidad para los seis resultados a 12 meses
 taken_conservative numeric NOT NULL, taken_base numeric NOT NULL, taken_accelerated numeric NOT NULL,
 skipped_conservative numeric NOT NULL, skipped_base numeric NOT NULL, skipped_accelerated numeric NOT NULL,
 was_taken boolean, actual_result numeric, observed_on date, reflection text,
 CHECK((actual_result IS NULL)=(observed_on IS NULL)),
 CHECK(observed_on IS NULL OR (was_taken IS NOT NULL AND observed_on>=decided_on))
);
COMMENT ON TABLE espejo.decision_logs IS 'Horizonte de las seis proyecciones: 12 meses desde decided_on.';

CREATE TABLE espejo.daily_checkouts (
 user_id uuid NOT NULL REFERENCES espejo.users(user_id),
 id uuid NOT NULL DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,id),
 local_day date NOT NULL, achievements text, pending text, leaks text, value_generated text,
 learning text, tomorrow_adjustment text, UNIQUE(user_id,local_day)
);

CREATE TABLE espejo.skills_tracking (
 user_id uuid NOT NULL REFERENCES espejo.users(user_id),
 id uuid NOT NULL DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,id),
 skill text NOT NULL, as_of date NOT NULL, difficulty smallint NOT NULL CHECK(difficulty BETWEEN 1 AND 10),
 score numeric NOT NULL CHECK(score BETWEEN 0 AND 100),
 projected_30d numeric CHECK(projected_30d BETWEEN 0 AND 100),
 projected_90d numeric CHECK(projected_90d BETWEEN 0 AND 100),
 projected_365d numeric CHECK(projected_365d BETWEEN 0 AND 100),
 projected_5y numeric CHECK(projected_5y BETWEEN 0 AND 100),
 assumptions text, UNIQUE(user_id,skill,as_of)
);
CREATE TABLE espejo.learning_lessons (
 user_id uuid NOT NULL REFERENCES espejo.users(user_id),
 id uuid NOT NULL DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,id),
 skill_snapshot_id uuid NOT NULL, FOREIGN KEY(user_id,skill_snapshot_id) REFERENCES espejo.skills_tracking(user_id,id),
 local_day date NOT NULL, lesson text NOT NULL, practice text NOT NULL, applied_at timestamptz,
 difficulty smallint NOT NULL CHECK(difficulty BETWEEN 1 AND 10), UNIQUE(user_id,local_day)
);
CREATE TABLE espejo.habit_assignments (
 user_id uuid NOT NULL REFERENCES espejo.users(user_id),
 id uuid NOT NULL DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,id),
 lesson_id uuid NOT NULL, FOREIGN KEY(user_id,lesson_id) REFERENCES espejo.learning_lessons(user_id,id),
 proposed text NOT NULL, modified text, cadence text NOT NULL,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','modified','discarded')),
 CHECK(status<>'modified' OR coalesce(length(trim(modified)),0)>0)
);
CREATE TABLE espejo.review_spaced_queue (
 user_id uuid NOT NULL REFERENCES espejo.users(user_id),
 id uuid NOT NULL DEFAULT gen_random_uuid(), created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,id),
 lesson_id uuid NOT NULL, FOREIGN KEY(user_id,lesson_id) REFERENCES espejo.learning_lessons(user_id,id),
 due_at timestamptz NOT NULL, interval_days integer NOT NULL CHECK(interval_days>=0),
 difficulty smallint NOT NULL CHECK(difficulty BETWEEN 1 AND 10),
 reviewed_at timestamptz, recall_score smallint CHECK(recall_score BETWEEN 0 AND 5),
 UNIQUE(user_id,lesson_id,due_at)
);
CREATE INDEX reviews_due ON espejo.review_spaced_queue(user_id,due_at) WHERE reviewed_at IS NULL;

-- Contexto por transacción desde backend autenticado. Sin contexto no hay filas.
-- Usar rol limitado sin BYPASSRLS ni privilegios de propietario. No dar SQL libre a clientes.
DO $rls$
DECLARE t text;
BEGIN
 FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='espejo' LOOP
  EXECUTE format('ALTER TABLE espejo.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('ALTER TABLE espejo.%I FORCE ROW LEVEL SECURITY',t);
  EXECUTE format($p$CREATE POLICY own_rows ON espejo.%I
    USING (user_id=nullif(current_setting('urus.user_id',true),'')::uuid)
    WITH CHECK (user_id=nullif(current_setting('urus.user_id',true),'')::uuid)$p$,t);
 END LOOP;
END $rls$;

CREATE VIEW espejo.efficiency WITH (security_invoker=true) AS
 SELECT user_id,local_day,hour_type,sum(hours_spent) hours_total,sum(revenue_generated) revenue,
 round(sum(revenue_generated)/sum(hours_spent),2) revenue_per_hour,
 round(sum(revenue_generated)/sum(energy_cost),2) revenue_per_energy_point,
 round(sum(return_score*hours_spent)/sum(hours_spent),2) weighted_return
 FROM espejo.action_energy_logs GROUP BY user_id,local_day,hour_type;

-- Solo fugas identificadas explícitamente.
CREATE VIEW espejo.leaks WITH (security_invoker=true) AS
 SELECT user_id,local_day,trigger_state,leak_reason,sum(hours_spent) lost_hours,sum(energy_cost) energy_points
 FROM espejo.action_energy_logs WHERE leak_reason IS NOT NULL GROUP BY user_id,local_day,trigger_state,leak_reason;

-- Media simple de últimas mediciones por habilidad. NULL si falta alguna proyección.
CREATE VIEW espejo.skill_compound WITH (security_invoker=true) AS
 WITH latest AS (SELECT DISTINCT ON(user_id,skill) * FROM espejo.skills_tracking ORDER BY user_id,skill,as_of DESC)
 SELECT user_id,count(*) skills,round(avg(score),2) current_score,
 CASE WHEN count(projected_30d)=count(*) THEN round(avg(projected_30d),2) END AS projected_30d,
 CASE WHEN count(projected_90d)=count(*) THEN round(avg(projected_90d),2) END AS projected_90d,
 CASE WHEN count(projected_365d)=count(*) THEN round(avg(projected_365d),2) END AS projected_365d,
 CASE WHEN count(projected_5y)=count(*) THEN round(avg(projected_5y),2) END AS projected_5y
 FROM latest GROUP BY user_id;
COMMIT;

