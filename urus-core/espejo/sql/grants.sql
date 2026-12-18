-- Para la copia de prueba. Sustituir espejo_app por el rol limitado real.
GRANT USAGE ON SCHEMA espejo TO espejo_app;
GRANT SELECT ON ALL TABLES IN SCHEMA espejo TO espejo_app;
GRANT INSERT ON espejo.users,espejo.memory_events,espejo.action_energy_logs,
 espejo.idea_vault,espejo.decision_logs TO espejo_app;
