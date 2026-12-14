'use strict';

const { randomBytes, randomUUID } = require('node:crypto');

const MAX_ATTEMPTS = 3;

module.exports = function revealDB(pool) {
  let schema;
  function init() {
    schema ??= pool.query(`
      CREATE TABLE IF NOT EXISTS reveal_workspaces (
        id serial PRIMARY KEY,
        name text NOT NULL,
        pixel_key text NOT NULL UNIQUE,
        origin text NOT NULL,
        mode text NOT NULL CHECK (mode IN ('mock', 'real')),
        leads_used integer NOT NULL DEFAULT 0,
        leads_limit integer NOT NULL DEFAULT 25 CHECK (leads_limit > 0),
        plan text NOT NULL DEFAULT 'free',
        created_at timestamptz NOT NULL DEFAULT now(),
        CHECK (leads_used BETWEEN 0 AND leads_limit)
      );

      CREATE TABLE IF NOT EXISTS reveal_visitors (
        id serial PRIMARY KEY,
        workspace_id integer NOT NULL REFERENCES reveal_workspaces(id) ON DELETE CASCADE,
        session_id uuid NOT NULL,
        page_path text NOT NULL,
        ip_address inet,
        company_name text,
        company_domain text,
        company_confidence text,
        enrichment_status text NOT NULL DEFAULT 'pending'
          CHECK (enrichment_status IN ('pending','matched','unmatched','quota_exceeded','failed')),
        draft_status text NOT NULL DEFAULT 'none'
          CHECK (draft_status IN ('none','pending','ready','failed')),
        ai_draft_message text,
        attempts integer NOT NULL DEFAULT 0,
        available_at timestamptz NOT NULL DEFAULT now(),
        lease_id uuid,
        lease_until timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (workspace_id, session_id, page_path)
      );

      CREATE INDEX IF NOT EXISTS reveal_visitors_pending
        ON reveal_visitors (available_at, id)
        WHERE enrichment_status = 'pending' OR draft_status = 'pending';
      CREATE INDEX IF NOT EXISTS reveal_visitors_workspace_recent
        ON reveal_visitors (workspace_id, id DESC);
    `).catch(error => {
      schema = null;
      throw error;
    });
    return schema;
  }

  const leaseMatches = 'id = $1 AND lease_id = $2 AND lease_until > now()';

  async function createWorkspace({ name, origin, mode }) {
    await init();
    const { rows } = await pool.query(`
      INSERT INTO reveal_workspaces (name, origin, mode, pixel_key)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, origin, mode, pixel_key, leads_used, leads_limit, plan`,
    [name, origin, mode, randomBytes(24).toString('hex')]);
    return rows[0];
  }

  async function track({ key, origin, sessionId, pagePath, ip, mode }) {
    await init();
    const { rows } = await pool.query(`
      WITH workspace AS (
        SELECT id FROM reveal_workspaces WHERE pixel_key = $1 AND origin = $2 AND mode = $6
      ), inserted AS (
        INSERT INTO reveal_visitors (workspace_id, session_id, page_path, ip_address)
        SELECT id, $3, $4, $5 FROM workspace
        ON CONFLICT (workspace_id, session_id, page_path) DO NOTHING
        RETURNING id
      )
      SELECT EXISTS (SELECT FROM workspace) AS accepted, EXISTS (SELECT FROM inserted) AS inserted`,
    [key, origin, sessionId, pagePath, ip, mode]);
    return rows[0];
  }

  async function claim(mode) {
    await init();
    const { rows } = await pool.query(`
      WITH next AS (
        SELECT v.id
        FROM reveal_visitors v JOIN reveal_workspaces w ON w.id = v.workspace_id
        WHERE w.mode = $1 AND v.available_at <= now()
          AND (v.lease_until IS NULL OR v.lease_until <= now())
          AND (v.enrichment_status = 'pending' OR v.draft_status = 'pending')
        ORDER BY v.id LIMIT 1
        FOR UPDATE OF v SKIP LOCKED
      )
      UPDATE reveal_visitors v
      SET lease_id = $2, lease_until = now() + interval '10 minutes', attempts = v.attempts + 1
      FROM next, reveal_workspaces w
      WHERE v.id = next.id AND w.id = v.workspace_id
      RETURNING v.*, host(v.ip_address) AS lookup_ip, w.leads_used, w.leads_limit, w.origin, w.name AS workspace_name`,
    [mode, randomUUID()]);
    return rows[0];
  }

  async function match(job, company) {
    // Lock the leased event first. The quota update locks its workspace and rechecks the limit.
    await pool.query(`
      WITH selected AS (
        SELECT id, workspace_id FROM reveal_visitors
        WHERE ${leaseMatches} AND enrichment_status = 'pending' FOR UPDATE
      ), counted AS (
        UPDATE reveal_workspaces w SET leads_used = leads_used + 1
        FROM selected s
        WHERE w.id = s.workspace_id AND w.leads_used < w.leads_limit
        RETURNING w.id
      )
      UPDATE reveal_visitors v SET
        enrichment_status = CASE WHEN counted.id IS NULL THEN 'quota_exceeded' ELSE 'matched' END,
        draft_status = CASE WHEN counted.id IS NULL THEN 'none' ELSE 'pending' END,
        company_name = CASE WHEN counted.id IS NOT NULL THEN $3 END,
        company_domain = CASE WHEN counted.id IS NOT NULL THEN $4 END,
        company_confidence = CASE WHEN counted.id IS NOT NULL THEN $5 END,
        ip_address = NULL, lease_id = NULL, lease_until = NULL, attempts = 0
      FROM selected LEFT JOIN counted ON counted.id = selected.workspace_id
      WHERE v.id = selected.id`,
    [job.id, job.lease_id, company.name, company.domain, company.confidence]);
  }

  async function finish(job, status, message = null) {
    const isDraft = job.draft_status === 'pending';
    const column = isDraft ? 'draft_status' : 'enrichment_status';
    await pool.query(`
      UPDATE reveal_visitors SET ${column} = $3, ai_draft_message = $4,
        ip_address = NULL, lease_id = NULL, lease_until = NULL
      WHERE ${leaseMatches}`, [job.id, job.lease_id, status, message]);
  }

  async function retry(job) {
    if (job.attempts >= MAX_ATTEMPTS) return finish(job, 'failed');
    await pool.query(`
      UPDATE reveal_visitors SET available_at = now() + ($3 * interval '1 second'),
        lease_id = NULL, lease_until = NULL
      WHERE ${leaseMatches}`, [job.id, job.lease_id, job.attempts * 5]);
  }

  async function listVisitors(workspaceId) {
    await init();
    const { rows: [row] } = await pool.query(`
      SELECT w.id, w.name, w.origin, w.mode, w.leads_used, w.leads_limit, w.plan,
        COALESCE((
          SELECT jsonb_agg(to_jsonb(recent) ORDER BY recent.id DESC)
          FROM (
            SELECT id, page_path, company_name, company_domain, company_confidence,
                   enrichment_status, draft_status, ai_draft_message, created_at
            FROM reveal_visitors WHERE workspace_id = w.id ORDER BY id DESC LIMIT 100
          ) recent
        ), '[]'::jsonb) AS visitors
      FROM reveal_workspaces w WHERE w.id = $1`, [workspaceId]);
    if (!row) return null;
    const { visitors, ...workspace } = row;
    return { workspace, visitors };
  }

  return { init, createWorkspace, track, claim, match, finish, retry, listVisitors };
};
