BEGIN;
SET LOCAL lock_timeout='4s';
CREATE TABLE espejo.llm_reservations (
 user_id uuid NOT NULL REFERENCES espejo.users(user_id),
 request_id uuid NOT NULL, local_day date NOT NULL,
 reserved_tokens integer NOT NULL CHECK(reserved_tokens>0),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,request_id)
);
CREATE INDEX llm_day ON espejo.llm_reservations(user_id,local_day);
ALTER TABLE espejo.llm_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE espejo.llm_reservations FORCE ROW LEVEL SECURITY;
CREATE POLICY own_rows ON espejo.llm_reservations
 USING (user_id=nullif(current_setting('urus.user_id',true),'')::uuid)
 WITH CHECK (user_id=nullif(current_setting('urus.user_id',true),'')::uuid);
COMMIT;
