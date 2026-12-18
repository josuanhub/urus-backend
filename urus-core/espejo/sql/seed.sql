-- Ejecutar completo en una copia de pruebas con permisos de migración.
-- Dos cuentas temporales. ROLLBACK revierte todos los datos de ejemplo.
BEGIN;
SET LOCAL search_path=pg_catalog,espejo;
SELECT set_config('urus.user_id',gen_random_uuid()::text,true),set_config('urus.second',gen_random_uuid()::text,true);
INSERT INTO public.users(id,email,password_hash)
 SELECT u,u||'@example.invalid','!' FROM (VALUES(current_setting('urus.user_id')::uuid),(current_setting('urus.second')::uuid)) s(u);
DO $demo$
DECLARE u uuid:=current_setting('urus.user_id'); d date:=date '2026-12-18';
 g uuid; s uuid; l uuid; r uuid; x record;
BEGIN
 INSERT INTO espejo.users(user_id,day_one_date,daily_anchor,primary_mission,lifecycle_dimensions)
 VALUES(u,d,'Primero vender','Validar el diagnóstico','{"negocio":true}');
 FOR x IN SELECT * FROM (VALUES
 ('vision','Independencia'),('five_year','Ingresos recurrentes'),('annual','Validar el servicio'),
 ('90_days','Cerrar un piloto'),('weekly','Presentar propuesta'),('today','Preparar demo'),('next_action','Confirmar cita')) v(lvl,title)
 LOOP
 INSERT INTO goal_hierarchy(user_id,parent_id,level,title) VALUES(u,g,x.lvl,x.title) RETURNING id INTO g;
 END LOOP;
 INSERT INTO memory_events(user_id,occurred_at,local_day,day_one_date,event_text,tags,evidence,confidence_level)
 VALUES(u,(d+time '09:00') AT TIME ZONE 'America/Puerto_Rico',d,d,'Cita confirmada','["ventas"]','{"source":"demo"}',0.9);
 INSERT INTO idea_vault(user_id,idea,urgent_pain,recurrence_count,leverage,status)
 VALUES(u,'Seguimiento de propuestas',true,3,'Plantilla','evaluating');
 INSERT INTO premade_decisions(user_id,trigger_condition,rule,principle,source)
 VALUES(u,'{"field":"trigger_state","op":"eq","value":"impulse"}','{"action":"park"}','Proteger el foco','Ejemplo') RETURNING id INTO r;
 INSERT INTO action_energy_logs(user_id,goal_id,local_day,activity,hour_type,trigger_state,hours_spent,energy_cost,return_score,revenue_generated,reusable_asset_created,leak_reason)
 VALUES(u,g,d,'Demo','sold','clarity',2,4,8,100,true,NULL),(u,NULL,d,'Distracción','consumption','impulse',0.5,2,0,0,false,'Interrupción');
 INSERT INTO decision_logs(user_id,decision,decision_type,decided_on,premade_id,metric,taken_conservative,taken_base,taken_accelerated,skipped_conservative,skipped_base,skipped_accelerated)
 VALUES(u,'Posponer nueva idea','prioridad',d,r,'Horas de foco',40,60,80,10,20,30);
 INSERT INTO daily_checkouts(user_id,local_day,achievements,pending,leaks,value_generated,learning,tomorrow_adjustment)
 VALUES(u,d,'Demo','Enviar propuesta','Interrupción','Plantilla','Validar dolor','Bloquear 30 minutos');
 INSERT INTO skills_tracking(user_id,skill,as_of,difficulty,score,projected_30d,projected_90d,projected_365d,projected_5y,assumptions)
 VALUES(u,'Ventas',d,3,40,45,55,70,85,'Ejemplo ficticio') RETURNING id INTO s;
 INSERT INTO learning_lessons(user_id,skill_snapshot_id,local_day,lesson,practice,difficulty)
 VALUES(u,s,d,'Identifica el dolor','Pregunta por el costo de esperar',3) RETURNING id INTO l;
 INSERT INTO habit_assignments(user_id,lesson_id,proposed,cadence,status) VALUES(u,l,'Registrar objeciones','Después de cada demo','accepted');
 INSERT INTO review_spaced_queue(user_id,lesson_id,due_at,interval_days,difficulty) VALUES(u,l,now()+interval '1 day',1,3);
 PERFORM set_config('urus.user_id',current_setting('urus.second'),true);
 INSERT INTO espejo.users(user_id,day_one_date) VALUES(current_setting('urus.second')::uuid,d);
 BEGIN
 INSERT INTO habit_assignments(user_id,lesson_id,proposed,cadence) VALUES(current_setting('urus.second')::uuid,l,'Cruce inválido','Diaria');
 RAISE EXCEPTION 'Falló aislamiento referencial';
 EXCEPTION WHEN foreign_key_violation THEN NULL;
 END;
 PERFORM set_config('urus.user_id',u::text,true);
END $demo$;
SELECT * FROM espejo.efficiency;
SELECT * FROM espejo.leaks;
SELECT * FROM espejo.skill_compound;
ROLLBACK;

