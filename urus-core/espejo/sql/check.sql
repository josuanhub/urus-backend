-- TablePlus. Antes de instalar, ejecutar solo este primer bloque con el rol migrador.
SELECT current_user, current_setting('server_version_num')::integer >= 150000 AS version_ok,
 has_database_privilege(current_database(),'CREATE') AS create_schema,
 has_column_privilege('public.users','id','REFERENCES') AS can_reference,
 has_table_privilege('public.users','INSERT') AS can_seed_on_copy,
 to_regnamespace('espejo') AS existing_schema;
-- Después de instalar, ejecutar desde la conexión de ESPEJO_DATABASE_URL.
SELECT current_user,current_setting('server_version_num')::integer>=150000 AS version_ok,
 NOT rolsuper AND NOT rolbypassrls AS role_ok,
 has_schema_privilege('espejo','USAGE') AND NOT has_schema_privilege('espejo','CREATE') AS schema_ok
 FROM pg_roles WHERE rolname=current_user;
SELECT c.relname,c.relrowsecurity AND c.relforcerowsecurity AS forced,
 pg_get_userbyid(c.relowner)<>current_user AS separate_owner,
 has_table_privilege(c.oid,'SELECT') AS readable,
 has_table_privilege(c.oid,'INSERT') AS writable,
 has_table_privilege(c.oid,'DELETE,UPDATE,TRUNCATE') AS excessive
 FROM pg_class c WHERE c.relnamespace='espejo'::regnamespace AND relkind='r' ORDER BY 1;
SELECT count(*) AS must_be_zero FROM espejo.users;
SELECT * FROM espejo.efficiency LIMIT 0;
SELECT * FROM espejo.leaks LIMIT 0;
SELECT * FROM espejo.skill_compound LIMIT 0;
-- Para validar el seed, en una COPIA limpia, como migrador, ejecutar esta consulta
-- antes y después de seed.sql completo, sin envolverlo en otra transacción.
-- Ambos resultados deben ser iguales y en una copia vacía todos deben dar cero.
SELECT (SELECT count(*) FROM public.users) accounts,
 (SELECT count(*) FROM espejo.users) profiles,
 (SELECT count(*) FROM espejo.memory_events) memories,
 (SELECT count(*) FROM espejo.idea_vault) ideas,
 (SELECT count(*) FROM espejo.action_energy_logs) actions,
 (SELECT count(*) FROM espejo.decision_logs) decisions,
 (SELECT count(*) FROM espejo.goal_hierarchy) goals,
 (SELECT count(*) FROM espejo.premade_decisions) rules,
 (SELECT count(*) FROM espejo.daily_checkouts) checkouts,
 (SELECT count(*) FROM espejo.skills_tracking) skills,
 (SELECT count(*) FROM espejo.learning_lessons) lessons,
 (SELECT count(*) FROM espejo.habit_assignments) habits,
 (SELECT count(*) FROM espejo.review_spaced_queue) reviews;
