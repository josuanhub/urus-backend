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

## Fase 3 · aprendizaje aplicado

En una copia de revisión con el esquema de fase 1 y permisos de fase 2, ejecutar **sql/003_learning.sql** una vez como migrador y luego **sql/003_grants.sql** con el rol real. No ejecutar seed en producción. No se añaden tareas programadas ni se altera el historial de Mi Día. Los permisos nuevos permiten inserciones en las cinco tablas de esta fase y actualizaciones únicamente en las columnas explícitas. Verificarlos con information_schema.column_privileges. Se conservan las políticas RLS y las claves compuestas.

Las rutas siguientes llevan el prefijo /api/espejo y la misma autenticación doble de fase 2. No enviar user_id. Las operaciones de escritura y la preparación de la lección adquieren el mismo bloqueo transaccional por usuario que el chat.

| Método y ruta | Entrada o salida |
|---|---|
| GET /goals | goals, una cascada activa completa. Si hay varias, elige la próxima acción con vencimiento más cercano, desempata por creación e ID. |
| PUT /goals | Reemplaza los títulos y fechas de la cascada seleccionada conservando sus IDs. Si no existe una completa inicia los siete niveles y el perfil. No borra ramas anteriores. |
| GET /live | Prepara una sola lección por día local al consultar. Expone goals, priority, lesson, active_habits, next_review y learning_status. |
| PATCH /habits/:id | Usar lesson.habit_id. Cuerpo {"status":"accepted"}, {"status":"modified","modified":"Anotar un costo antes de cotizar"} o {"status":"discarded"}. |
| POST /reviews/:id | Usar lesson.review_id o next_review.id si due es verdadero. Cuerpo {"applied":true,"minutes":18} o {"applied":false}. Devuelve practice y next_review de esa lección. |

Ejemplo de PUT /api/espejo/goals

```json
{"goals":[
 {"level":"vision","title":"Independencia económica"},
 {"level":"five_year","title":"Vivir de URUS"},
 {"level":"annual","title":"Validar el servicio"},
 {"level":"90_days","title":"Piloto Business Scan"},
 {"level":"weekly","title":"Presentar la propuesta"},
 {"level":"today","title":"Preparar la reunión"},
 {"level":"next_action","title":"Validar con Santiago el costo del problema"}
]}
```

Enviar los siete niveles en orden. target_date admite AAAA-MM-DD o null. Puede reutilizarse la respuesta de GET /goals. Editar un título mantiene la identidad del objetivo y actualiza el texto de aplicación al leer. Sin una rama completa se devuelve needs_goals. Si ya hay una lección anterior para otro objetivo o sin dueño de meta, existing_lesson_other_goal evita reasignarla o duplicarla durante ese día.

La biblioteca utiliza reglas locales, patrones de los últimos siete días, acción, misión y práctica. No llama a modelos. El contenido queda fijado en la primera lectura de cada día. La primera entrada de la cola permite informar la aplicación de inmediato. Un éxito sube un nivel y duplica el intervalo entre 2 y 90 días. Un fallo explícito baja un nivel y vuelve a un día. La dificultad se limita a 1–10. Una respuesta ausente continúa pendiente. Las repeticiones ya respondidas o prematuras devuelven 409. Un ID de otro usuario devuelve 404.

Las proyecciones representan un escenario de constancia, no una medición de capacidad. El índice inicial de práctica es cero. Cada día practicado cierra el 1% de la distancia hasta 100 una sola vez por habilidad. Se acumulan minutos declarados. Si f es la fracción de días practicados en los últimos 30, el índice simulado a n días es 100 − (100 − índice actual) × 0.99^(n × f). Horizontes de 30, 90, 365 y 1826 días. El primer mes usa una ventana completa, por lo que las proyecciones iniciales son conservadoras. El alta de una habilidad sin práctica cuenta como base cero en la media.

Ejecutar node urus-core/espejo/test.cjs con PGlite disponible. Incluye learning.test.cjs, usa JWT ya simulado en los handlers y no llama a proveedores externos. La prueba de cambio de día mueve únicamente fechas de los datos temporales en memoria.
