-- Sustituir espejo_app por el rol limitado.
BEGIN;
GRANT SELECT,INSERT ON espejo.llm_reservations TO espejo_app;
GRANT INSERT,UPDATE(achievements,pending,leaks,value_generated,learning,tomorrow_adjustment)
 ON espejo.daily_checkouts TO espejo_app;
COMMIT;
