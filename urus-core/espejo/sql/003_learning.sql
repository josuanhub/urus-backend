-- Migrador, una vez. No atribuir objetivos ficticios a lecciones antiguas.
BEGIN;
SET LOCAL lock_timeout='4s';
ALTER TABLE espejo.learning_lessons
 ADD COLUMN goal_id uuid,
 ADD FOREIGN KEY(user_id,goal_id) REFERENCES espejo.goal_hierarchy(user_id,id),
 ADD COLUMN content jsonb;
ALTER TABLE espejo.skills_tracking ADD COLUMN practice_minutes integer NOT NULL DEFAULT 0
 CHECK(practice_minutes BETWEEN 0 AND 1440);
ALTER TABLE espejo.review_spaced_queue ADD COLUMN applied boolean;
CREATE INDEX goal_open ON espejo.goal_hierarchy(user_id,level,parent_id) WHERE completed_at IS NULL;
CREATE INDEX practice_history ON espejo.skills_tracking(user_id,as_of DESC) WHERE practice_minutes>0;
CREATE INDEX lesson_habits ON espejo.habit_assignments(user_id,lesson_id);
COMMIT;
