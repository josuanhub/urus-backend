'use strict';

const { randomBytes } = require('node:crypto');

module.exports = function captureDB(pool, revealDB) {
  async function transaction(task) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await task(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  let schema;
  function init() {
    schema ??= revealDB.init().then(() => transaction(async client => {
      await client.query('SELECT pg_advisory_xact_lock(85214, 1)');
      await client.query(`
        CREATE TABLE IF NOT EXISTS reveal_capture_batches (
          id serial PRIMARY KEY, niche text NOT NULL, city text NOT NULL, state text NOT NULL,
          limit_count integer NOT NULL, mode text NOT NULL, workspace_mode text NOT NULL,
          status text NOT NULL DEFAULT 'pending', started_at timestamptz,
          created_at timestamptz NOT NULL DEFAULT now()
        );
        ALTER TABLE reveal_capture_batches ADD COLUMN IF NOT EXISTS target_domain text;
        CREATE TABLE IF NOT EXISTS reveal_capture_prospects (
          id serial PRIMARY KEY, mode text NOT NULL, domain text NOT NULL, origin text NOT NULL,
          name text NOT NULL, email text, source text NOT NULL, niche text NOT NULL,
          city text NOT NULL, state text NOT NULL,
          workspace_id integer UNIQUE REFERENCES reveal_workspaces(id) ON DELETE SET NULL,
          status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','queued','contacted','installed')),
          installed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
          UNIQUE (mode, domain), UNIQUE (mode, email)
        );
        CREATE TABLE IF NOT EXISTS reveal_capture_batch_prospects (
          batch_id integer NOT NULL REFERENCES reveal_capture_batches(id) ON DELETE CASCADE,
          prospect_id integer NOT NULL REFERENCES reveal_capture_prospects(id) ON DELETE CASCADE,
          PRIMARY KEY (batch_id, prospect_id)
        );
        CREATE TABLE IF NOT EXISTS reveal_capture_suppressions (
          email text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS reveal_capture_outbox (
          prospect_id integer PRIMARY KEY REFERENCES reveal_capture_prospects(id) ON DELETE CASCADE,
          mode text NOT NULL, email text NOT NULL, invite_hash text NOT NULL UNIQUE,
          unsubscribe_hash text NOT NULL UNIQUE,
          status text NOT NULL CHECK (status IN ('sending','sent','simulated','suppressed','failed','unknown')),
          provider_id text, reserved_at timestamptz NOT NULL DEFAULT now(), finished_at timestamptz
        );
        CREATE INDEX IF NOT EXISTS reveal_capture_outbox_rate ON reveal_capture_outbox(mode, reserved_at);
        CREATE INDEX IF NOT EXISTS reveal_capture_prospects_queue ON reveal_capture_prospects(mode, status, id);

        CREATE OR REPLACE FUNCTION reveal_capture_install_on_visit() RETURNS trigger
        LANGUAGE plpgsql AS $install$
        BEGIN
          PERFORM id FROM reveal_workspaces WHERE id = NEW.workspace_id FOR NO KEY UPDATE;
          UPDATE reveal_capture_prospects SET status = 'installed',
            installed_at = COALESCE(installed_at, NEW.created_at)
          WHERE workspace_id = NEW.workspace_id AND installed_at IS NULL;
          RETURN NEW;
        END
        $install$;
        DROP TRIGGER IF EXISTS reveal_capture_install_on_visit ON reveal_visitors;
        CREATE TRIGGER reveal_capture_install_on_visit
          AFTER INSERT ON reveal_visitors FOR EACH ROW EXECUTE FUNCTION reveal_capture_install_on_visit();
      `);
    })).catch(error => {
      schema = null;
      throw error;
    });
    return schema;
  }

  async function createBatch(input, config) {
    await init();
    const { rows: [row] } = await pool.query(`
      INSERT INTO reveal_capture_batches(niche,city,state,limit_count,mode,workspace_mode,target_domain)
      VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [input.niche,input.city,input.state,input.limit,config.mode,config.workspaceMode,input.targetDomain || null]);
    return row;
  }

  async function claimBatch(mode) {
    await init();
    await pool.query(`
      UPDATE reveal_capture_batches SET status = 'failed'
      WHERE mode = $1 AND status = 'processing' AND started_at < now() - interval '25 minutes'`, [mode]);
    const { rows: [row] } = await pool.query(`
      UPDATE reveal_capture_batches b SET status = 'processing', started_at = now()
      FROM (
        SELECT id FROM reveal_capture_batches WHERE mode = $1 AND status = 'pending'
        ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED
      ) next WHERE b.id = next.id RETURNING b.*`, [mode]);
    return row;
  }

  async function saveBatch(batch, prospects) {
    return transaction(async client => {
      for (const p of prospects) {
        const { rows: [prospect] } = await client.query(`
          INSERT INTO reveal_capture_prospects AS p(mode,domain,origin,name,email,source,niche,city,state,status)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,CASE WHEN $5::text IS NULL THEN 'new' ELSE 'queued' END)
          ON CONFLICT (mode,domain) DO UPDATE SET
            email = COALESCE(p.email, EXCLUDED.email),
            source = CASE WHEN p.email IS NULL AND EXCLUDED.email IS NOT NULL THEN EXCLUDED.source ELSE p.source END,
            status = CASE WHEN p.status = 'new' AND EXCLUDED.email IS NOT NULL THEN 'queued' ELSE p.status END
          RETURNING id`, [batch.mode,p.domain,p.origin,p.name,p.email,p.source,batch.niche,batch.city,batch.state]);
        await client.query(`
          INSERT INTO reveal_capture_batch_prospects VALUES ($1,$2) ON CONFLICT DO NOTHING`, [batch.id,prospect.id]);
      }
      await client.query("UPDATE reveal_capture_batches SET status='completed' WHERE id=$1", [batch.id]);
    });
  }

  async function failBatch(id) {
    await pool.query("UPDATE reveal_capture_batches SET status='failed' WHERE id=$1", [id]);
  }

  async function batchById(id) {
    await init();
    const { rows: [row] } = await pool.query(`
      SELECT b.*, (SELECT count(*)::integer FROM reveal_capture_batch_prospects WHERE batch_id=b.id) AS prospects
      FROM reveal_capture_batches b WHERE b.id=$1`, [id]);
    return row;
  }

  async function list(batchId, status, cursor) {
    await init();
    const { rows } = await pool.query(`
      SELECT p.*, o.status AS delivery_status,
        EXISTS (SELECT FROM reveal_capture_suppressions x WHERE x.email=p.email) AS suppressed
      FROM reveal_capture_prospects p
      LEFT JOIN reveal_capture_outbox o ON o.prospect_id=p.id
      WHERE ($1::integer IS NULL OR EXISTS (
        SELECT FROM reveal_capture_batch_prospects m WHERE m.batch_id=$1 AND m.prospect_id=p.id))
        AND ($2::text IS NULL OR p.status=$2)
        AND ($3::integer IS NULL OR p.id < $3)
      ORDER BY p.id DESC LIMIT 100`, [batchId,status,cursor]);
    return rows;
  }

  async function claimEmail(config, hashes) {
    await init();
    return transaction(async client => {
      // Serialize quota/spacing decisions across replicas, then release before calling SMTP.
      await client.query('SELECT pg_advisory_xact_lock(85214, $1)', [config.mode === 'mock' ? 2 : 3]);
      await client.query(`
        UPDATE reveal_capture_outbox SET status='unknown', finished_at=now()
        WHERE mode=$1 AND status='sending' AND reserved_at < now() - interval '10 minutes'`, [config.mode]);
      const { rows: [usage] } = await client.query(`
        SELECT count(*)::integer AS count,
          COALESCE(max(reserved_at) > now() - interval '1 minute', false) AS cooling
        FROM reveal_capture_outbox WHERE mode=$1 AND reserved_at >= date_trunc('day',now(),'UTC')`, [config.mode]);
      if (usage.count >= config.limit || (config.mode === 'smtp' && usage.cooling)) return null;
      const { rows: [p] } = await client.query(`
        SELECT p.* FROM reveal_capture_prospects p WHERE p.mode=$1 AND p.status='queued' AND p.email IS NOT NULL
          AND NOT EXISTS (SELECT FROM reveal_capture_suppressions s WHERE s.email=p.email)
          AND NOT EXISTS (SELECT FROM reveal_capture_outbox o WHERE o.prospect_id=p.id)
        ORDER BY p.id LIMIT 1 FOR UPDATE SKIP LOCKED`, [config.mode]);
      if (!p) return null;

      let workspaceId = p.workspace_id;
      let workspaceMode = config.workspaceMode;
      if (workspaceId) {
        const { rows: [row] } = await client.query('SELECT mode FROM reveal_workspaces WHERE id=$1', [workspaceId]);
        workspaceMode = row.mode;
      } else {
        const { rows: [row] } = await client.query(`
          INSERT INTO reveal_workspaces(name,origin,mode,pixel_key) VALUES ($1,$2,$3,$4) RETURNING id`,
        [p.name,p.origin,workspaceMode,randomBytes(24).toString('hex')]);
        workspaceId = row.id;
        await client.query('UPDATE reveal_capture_prospects SET workspace_id=$2 WHERE id=$1', [p.id,workspaceId]);
      }
      await client.query(`
        INSERT INTO reveal_capture_outbox(prospect_id,mode,email,invite_hash,unsubscribe_hash,status)
        VALUES ($1,$2,$3,$4,$5,'sending')`, [p.id,config.mode,p.email,hashes.invite,hashes.unsubscribe]);
      return { ...p, workspace_id: workspaceId, workspace_mode: workspaceMode };
    });
  }

  async function finishEmail(id, outcome, providerId = null) {
    await transaction(async client => {
      const { rowCount } = await client.query(`
        UPDATE reveal_capture_outbox SET status=$2, provider_id=$3, finished_at=now()
        WHERE prospect_id=$1 AND status='sending'`, [id,outcome,providerId]);
      if (rowCount && ['sent','simulated'].includes(outcome)) {
        await client.query(`
          UPDATE reveal_capture_prospects SET status='contacted' WHERE id=$1 AND status='queued'`, [id]);
      }
    });
  }

  async function suppressed(email) {
    const { rowCount } = await pool.query('SELECT 1 FROM reveal_capture_suppressions WHERE email=$1', [email]);
    return rowCount > 0;
  }

  async function unsubscribe(hash) {
    await init();
    const { rowCount } = await pool.query(`
      INSERT INTO reveal_capture_suppressions(email)
      SELECT email FROM reveal_capture_outbox WHERE unsubscribe_hash=$1
      ON CONFLICT (email) DO UPDATE SET email=EXCLUDED.email`, [hash]);
    return rowCount > 0;
  }

  async function linkWorkspace(id, workspaceId, mode, workspaceMode) {
    await init();
    return transaction(async client => {
      const { rows: [workspace] } = await client.query(`
        SELECT origin,mode FROM reveal_workspaces WHERE id=$1 FOR NO KEY UPDATE`, [workspaceId]);
      if (!workspace || workspace.mode !== workspaceMode) return null;
      const { rows: [row] } = await client.query(`
        UPDATE reveal_capture_prospects p SET workspace_id=$2,
          installed_at=COALESCE(installed_at, first_visit.created),
          status=CASE WHEN first_visit.created IS NOT NULL THEN 'installed' ELSE p.status END
        FROM (SELECT min(created_at) AS created FROM reveal_visitors WHERE workspace_id=$2) first_visit
        WHERE p.id=$1 AND p.origin=$3 AND p.mode=$4 AND (p.workspace_id IS NULL OR p.workspace_id=$2)
        RETURNING p.*`, [id,workspaceId,workspace.origin,mode]);
      return row;
    });
  }

  async function invite(hash) {
    await init();
    const { rows: [row] } = await pool.query(`
      SELECT w.name,w.origin,w.pixel_key,w.mode,w.leads_limit
      FROM reveal_capture_outbox o JOIN reveal_capture_prospects p ON p.id=o.prospect_id
      JOIN reveal_workspaces w ON w.id=p.workspace_id WHERE o.invite_hash=$1
      AND o.status IN ('sending','sent','simulated','unknown')`, [hash]);
    return row;
  }

  return { createBatch, claimBatch, saveBatch, failBatch, batchById, list, claimEmail,
    finishEmail, suppressed, unsubscribe, linkWorkspace, invite };
};
