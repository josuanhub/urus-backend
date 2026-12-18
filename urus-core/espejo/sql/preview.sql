-- Solo mantenedor autorizado. No se concede al rol de la aplicación.
-- Asignar propietario únicamente tras verificar por separado la revisión elegida.
BEGIN READ ONLY;
SELECT rev,saved_at,jsonb_build_object(
 'day',doc->>'day','daily_anchor',doc->>'mantra','mission_candidate',doc->>'goal',
 'vision',doc->>'vision','tasks_for_review',doc->'tasks',
 'lesson_candidate',doc->>'study','practice',doc->>'apply',
 'checkout_candidate',doc->>'result','source_rev',rev
) AS candidate FROM public.os_operator_direction ORDER BY rev DESC LIMIT 1;
ROLLBACK;
