# URUS Espejo · revisión de fase 2

Implementación para Node 18 y PostgreSQL 15+. Sin cambios de interfaz, cron ni automatizaciones. No desplegar hasta validar la copia y el rol. La línea de montaje en server.js usa el middleware authRequired existente. Sin ESPEJO_DATABASE_URL no se registra ninguna ruta nueva.

## TablePlus y Railway

1. En una copia privada, como migrador, ejecutar el primer bloque de sql/check.sql. Se esperan version_ok, create_schema, can_reference y can_seed_on_copy verdaderos y existing_schema nulo para instalar. Si ya existe, comparar con sql/001_urus_espejo.sql y no repetir la instalación.
2. Ejecutar sql/001_urus_espejo.sql completo una vez. Con conexión de migrador y autocommit, ejecutar el último SELECT de check.sql, luego sql/seed.sql completo y repetir el SELECT. Exigir conteos idénticos, dos filas de eficiencia, una de fugas y una de habilidades durante el ejemplo. Si hay error emitir ROLLBACK y revisar. Nunca probar el seed sobre datos reales.
3. Usar un rol de aplicación separado de los dueños, sin superusuario, BYPASSRLS, acceso a otros roles privilegiados ni creación de objetos. Aplicar sql/grants.sql como propietario tras sustituir el nombre del rol. El archivo no crea credenciales. Conectar TablePlus con la identidad exacta de ESPEJO_DATABASE_URL y ejecutar solo el bloque intermedio de check.sql. Exigir version_ok, role_ok y schema_ok verdaderos, 12 tablas con forced, separate_owner y readable verdaderos, excessive falso y writable solo en users, memory_events, action_energy_logs, decision_logs e idea_vault. Cero perfiles sin contexto y tres consultas de vista sin error. La conexión principal DATABASE_URL debe poder leer id y email de public.users.
4. En pruebas, configurar ESPEJO_DATABASE_URL para la misma base con ese rol y TLS apropiado. El pool añade hasta dos conexiones. No usar el rol administrador de Railway. Los UUID provienen del JWT de /v1/auth/login y se contrastan con la cuenta por id y email en el pool principal. Studio por sí solo no identifica a nadie. El servidor no toma el UUID del cuerpo. En cada transacción de Espejo usa un cliente reservado y set_config local. No dar acceso SQL a clientes finales. El rol de aplicación puede establecer el contexto y debe permanecer exclusivamente en el backend.

## Contrato de pruebas

Enviar x-studio-password o x-os-brain-key y Authorization Bearer con el JWT individual en ambas rutas. GET /api/espejo/live devuelve started=false hasta el primer chat. Después entrega profile, calibrating, calibration_days_remaining (incluye hoy), focus, recent, daily, leaks, skills, ideas y decisions. brake pertenece al evento de chat, no persiste entre solicitudes. Día local de Puerto Rico desde primer POST. Calibración del día 1 al 7 por defecto.

POST /api/chat recibe JSON con message e Idempotency-Key UUID en cabecera. Reutilizar la misma clave y mensaje al reintentar. El servidor genera una si falta. La deduplicación cubre escrituras con evidencia, no llamadas a modelos. Si falla la respuesta tras guardar, devuelve 503 con transaction_committed. No reenviar a /v1/urus/chat, que conserva su conducta previa. El nuevo chat usa la cadena fast de Brain y comparte con los proveedores configurados el mensaje, misión, foco y hasta cuatro extractos del mismo usuario. La idea aparcada devuelve el freno local sin inferencia.

Ejemplos de entrada separados por punto y coma o salto de línea

- Construí 2 horas con claridad energía 4 retorno 8
- Idea: automatizar una propuesta
- Decisión: piloto 12 meses (USD) tomar: 100/200/300 omitir: 0/50/100
- Aprendí a pedir evidencia antes de estimar

El extractor local produce objetos kind, quote, data y confidence. Las puntuaciones son heurísticas. No interpreta toda formulación libre. Una actividad incompleta queda como action_pending y una decisión sin seis cifras permanece en memoria. El orden es conservador, base y acelerado. No genera pronósticos. Los ingresos y activos de actividades usan los valores por defecto de fase 1 (0 y falso), no mediciones verificadas. El freno aparca ideas explícitas sin cambiar metas. La calibración ajusta el contexto de respuesta.

## Datos anteriores y validación

sql/preview.sql solo lee la última revisión del operador en una transacción de lectura del mantenedor. No hay vínculo de propietario en la tabla. Antes de migrar hay que comprobar titularidad y fecha, revisar cada candidato y conservar la revisión de origen. No se publica ninguna ruta de importación.

Ejecutar node urus-core/espejo/test.cjs con @electric-sql/pglite 0.6.3 disponible para pruebas locales. No se añade al runtime. La prueba usa PGlite y simula pool, cuenta y respuesta de modelo. En staging verificar además que clave Studio sola, JWT ausente o vencido y JWT sin clave Studio den 401, que dos cuentas vean datos distintos y que los chats anteriores y /v1/os-brain/direction sigan respondiendo. La integración real con Railway, login y proveedores queda pendiente.
