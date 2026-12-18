# Mi día y Espejo Vivo · verificación en revisión

En la rama de revisión, abrir /brain/espejo/ o el enlace «Mi día · Espejo Vivo» de Brain. La vista antigua sigue disponible. Sin cambios en la tabla del operador ni automatizaciones. El chat nuevo usa el endpoint de la fase 2 y no importa conversaciones de la vista anterior.

## Railway y TablePlus

1. Usar una copia aislada de Railway, nunca el servicio productivo. En TablePlus ejecutar el primer bloque de sql/check.sql como migrador. Exigir PostgreSQL 15+, public.users.id UUID y permisos de creación y referencia. Si el esquema no existe, ejecutar sql/001_urus_espejo.sql una vez. Si ya existe, cotejarlo antes de continuar.
2. Aplicar sql/grants.sql al rol dedicado de la fase 2. Ejecutar sql/003_learning.sql una vez como migrador. Aplicar sql/003_grants.sql con el mismo rol limitado, sustitir espejo_app en ambos archivos. No se necesita una migración 004. El seed es opcional y revierte los registros, por lo que no crea una cuenta para el navegador.
3. Con la identidad exacta de ESPEJO_DATABASE_URL, verificar las consultas siguientes. Esperar true en las comprobaciones, 12 tablas protegidas y cero perfiles sin contexto. El bloque de permisos de check.sql describe la fase 2. En fase 3 se permiten además las inserciones y actualizaciones por columna de 003_grants.sql.

```sql
SELECT current_user,current_setting('server_version_num')::int>=150000 AS version_ok,
 NOT rolsuper AND NOT rolbypassrls AS role_ok,
 has_schema_privilege('espejo','USAGE') AND NOT has_schema_privilege('espejo','CREATE') AS schema_ok
 FROM pg_roles WHERE rolname=current_user;
SELECT count(*) AS protected_tables FROM pg_class
 WHERE relnamespace='espejo'::regnamespace AND relkind='r'
 AND relrowsecurity AND relforcerowsecurity AND pg_get_userbyid(relowner)<>current_user;
SELECT count(*) AS expected_zero FROM espejo.users;
SELECT table_name,column_name FROM information_schema.column_privileges
 WHERE grantee=current_user AND table_schema='espejo' AND privilege_type='UPDATE'
 ORDER BY 1,2;
SELECT has_column_privilege('espejo.learning_lessons','goal_id','SELECT') AS lesson_ok,
 has_column_privilege('espejo.skills_tracking','practice_minutes','UPDATE') AS practice_ok,
 has_column_privilege('espejo.review_spaced_queue','applied','UPDATE') AS review_ok;
```

4. En el entorno de revisión, DATABASE_URL y ESPEJO_DATABASE_URL deben apuntar a la misma base con sus roles respectivos. Comprobar JWT_SECRET y STUDIO_PASSWORD sin exponerlos. La ruta de inicio /v1/auth/login recibe correo y contraseña individuales. Solo después se dispone del JWT. Las solicitudes a /api/chat y /api/espejo/* incluyen Bearer y x-studio-password. El JWT está en memoria de la página. Se reutiliza brain_pw de la sesión de Brain si existe. Salir limpia la vista, no cierra la sesión de Brain.
5. Con una cuenta de prueba, conversar sin metas. Guardar la cascada en tres pasos, comprobar el día, abrir el resumen, editar la acción, registrar una idea, modificar un hábito y marcar práctica. Verificar próximo repaso. Repetir con otra cuenta para confirmar separación. No registrar tokens en capturas. Solo enviar al chat llama potencialmente al modelo. El renderizado y las actualizaciones usan reglas locales del servidor. GET live puede crear la lección de hoy en la primera lectura.
6. Los tres movimientos se derivan de la acción, la práctica o meta de hoy y el repaso o hábito activo. Sin hábito se sugiere documentar el resultado. La misión usa la visión cuando falta primary_mission. La alerta señala ideas recientes de hoy o fugas registradas. «Hablar» abre texto. Ancla AM muestra el plan y permite registrar una intención. «Cerrar mi día» prepara un borrador conversacional sin escribir daily_checkouts. La voz y el cierre definitivo se reservan para la fase 5.

## Prueba local

Ejecutar node urus-core/espejo/test.cjs y node urus-core/espejo/day.test.cjs con Node 24, express, @electric-sql/pglite, puppeteer-core y CHROME_BIN apuntando a Chromium o @sparticuz/chromium en un entorno de prueba aislado. No se añaden dependencias al servidor. La segunda prueba monta los handlers reales en Express local, simula login, JWT, cuenta y LLM y usa PGlite con rol restringido. Prueba 1360 y 390 px, calibración y operación, repaso vencido, cabeceras y expiración. DAY_SHOTS=1 guarda capturas de prueba en /tmp.
