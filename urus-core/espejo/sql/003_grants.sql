-- Tras grants.sql y 003_learning.sql. Sustituir el rol de prueba.
BEGIN;
GRANT INSERT ON espejo.goal_hierarchy,espejo.skills_tracking,espejo.learning_lessons,
 espejo.habit_assignments,espejo.review_spaced_queue TO espejo_app;
GRANT UPDATE(title,target_date) ON espejo.goal_hierarchy TO espejo_app;
GRANT UPDATE(status,modified) ON espejo.habit_assignments TO espejo_app;
GRANT UPDATE(applied_at) ON espejo.learning_lessons TO espejo_app;
GRANT UPDATE(reviewed_at,applied) ON espejo.review_spaced_queue TO espejo_app;
GRANT UPDATE(practice_minutes,difficulty,score,projected_30d,projected_90d,
 projected_365d,projected_5y,assumptions) ON espejo.skills_tracking TO espejo_app;
COMMIT;
