-- DATABASE_URL only. Executed as one transaction by bootstrap.js.
-- Serialize concurrent cold starts without changing the pool search_path.
SET LOCAL lock_timeout='8s';
SELECT pg_advisory_xact_lock(hashtext('urus.public.factory-market.v1'));

CREATE TABLE IF NOT EXISTS public.factory_sessions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), client_name text, company text,
 industry text, status text, transcript text, analysis jsonb, proposal jsonb,
 answers jsonb, research jsonb, diagnostic_master jsonb,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.factory_projects (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 session_id uuid REFERENCES public.factory_sessions(id), status text, current_agent text,
 deployed_url text, error_log text,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.factory_specs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 project_id uuid NOT NULL REFERENCES public.factory_projects(id),
 version text NOT NULL, spec jsonb NOT NULL, status text,
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.factory_specs ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE INDEX IF NOT EXISTS factory_specs_latest ON public.factory_specs(project_id, created_at DESC);
CREATE TABLE IF NOT EXISTS public.factory_builders (
 name text PRIMARY KEY, type text NOT NULL, active boolean DEFAULT true, priority integer DEFAULT 100
);
CREATE TABLE IF NOT EXISTS public.factory_project_memory (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), project_id uuid NOT NULL REFERENCES public.factory_projects(id),
 agent text, input jsonb, output jsonb, status text, completed_at timestamptz, created_at timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.project_brain (
 project_id uuid PRIMARY KEY REFERENCES public.factory_projects(id), business_profile jsonb,
 objectives jsonb, conversation_history jsonb, business_processes jsonb, detected_problems jsonb,
 financial_context jsonb, last_updated timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.factory_integrations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), project_id uuid NOT NULL REFERENCES public.factory_projects(id),
 tipo text NOT NULL, estado text, checklist jsonb, credenciales jsonb DEFAULT '{}',
 created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now(), UNIQUE(project_id,tipo)
);
CREATE TABLE IF NOT EXISTS public.factory_upload_mappings (
 project_id uuid REFERENCES public.factory_projects(id), table_name text, column_map jsonb,
 updated_at timestamptz DEFAULT now(), PRIMARY KEY(project_id,table_name)
);

CREATE TABLE IF NOT EXISTS public.opportunity_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_type text, severity numeric,
 action_required boolean, status text, summary text, metadata jsonb,
 source text, title text, category text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.market_intelligence (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), category text, content text, source text,
 created_at timestamptz NOT NULL DEFAULT now()
);
-- Support older four-column news tables without rewriting their data.
ALTER TABLE public.market_intelligence
 ADD COLUMN IF NOT EXISTS impact_level integer DEFAULT 0,
 ADD COLUMN IF NOT EXISTS title text,
 ADD COLUMN IF NOT EXISTS priority_score numeric,
 ADD COLUMN IF NOT EXISTS urgency_level numeric,
 ADD COLUMN IF NOT EXISTS opportunity_level numeric,
 ADD COLUMN IF NOT EXISTS signal_type text,
 ADD COLUMN IF NOT EXISTS strategic_summary text,
 ADD COLUMN IF NOT EXISTS recommended_action text,
 ADD COLUMN IF NOT EXISTS strategic_priority text,
 ADD COLUMN IF NOT EXISTS metadata jsonb,
 ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now(),
 ADD COLUMN IF NOT EXISTS rss_key text;
CREATE INDEX IF NOT EXISTS market_recent ON public.market_intelligence(created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS market_rss_unique ON public.market_intelligence(rss_key) WHERE rss_key IS NOT NULL;
CREATE TABLE IF NOT EXISTS public.market_feed_health (
 category text PRIMARY KEY, failures integer NOT NULL, retry_at timestamptz NOT NULL, reason text NOT NULL
);
