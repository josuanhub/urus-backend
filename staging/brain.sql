BEGIN;
CREATE SCHEMA IF NOT EXISTS urus_qa;
SET LOCAL search_path TO urus_qa;
CREATE TABLE IF NOT EXISTS os_projects (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text UNIQUE NOT NULL, name text NOT NULL,
 description text DEFAULT '', instructions text DEFAULT '', default_agent text, status text DEFAULT 'active',
 created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
INSERT INTO os_projects(slug,name) VALUES ('demo','Proyecto de prueba') ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS os_runs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), project_id uuid REFERENCES os_projects(id) ON DELETE SET NULL,
 intent text NOT NULL,status text,plan jsonb,events jsonb DEFAULT '[]',result jsonb,error text,
 created_at timestamptz DEFAULT now(),updated_at timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS jarvis_memory (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),content text NOT NULL,type text,source text,agent text,
 metadata jsonb DEFAULT '{}',embedding text,created_at timestamptz DEFAULT now());
COMMIT;
