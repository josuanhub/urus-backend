# URUS Espejo · aceptación de las fases 1–5

Rama review/espejo-fase2-d97975b. Estado de revisión local. No hay orden de despliegue, merge, migración en Railway ni activación de cron. Esta guía sustituye las instrucciones parciales de versiones anteriores para el cierre y los permisos.

## 1 · Antes de ejecutar SQL

- [ ] Confirmar que se está en la rama revisada y comparar con el main vigente. Conservar la revisión anterior de servidor y frontend para revertir. Revisar que el montaje esté condicionado a ESPEJO_DATABASE_URL.
- [ ] Usar una copia aislada sin tráfico de clientes, sin webhooks ni tareas productivas. Verificar en TablePlus nombre de entorno, host, base y usuario de cada conexión. Crear respaldo y comprobar su restauración en una base separada. No copiar secretos ni datos personales al repositorio.
- [ ] Separar migrador, cuenta del backend que puede leer public.users y rol de Espejo sin propiedad, superusuario, BYPASSRLS, privilegios heredados elevados ni acceso SQL de clientes. Revisar membresías del rol. En la conexión de migrador ejecutar primero la primera sentencia y solo después las demás si public.users existe.

~~~sql
SELECT current_database(),current_user,inet_server_addr(),current_setting('server_version_num')::int AS version,
 to_regclass('public.users') AS users_table,to_regnamespace('espejo') AS existing_schema;
SELECT has_database_privilege(current_database(),'CREATE') AS create_schema,
 has_column_privilege('public.users','id','REFERENCES') AS fk_ok,
 has_table_privilege('public.users','INSERT') AS seed_ok;
SELECT column_name,data_type,is_nullable,column_default FROM information_schema.columns
 WHERE table_schema='public' AND table_name='users' ORDER BY ordinal_position;
SELECT table_name FROM information_schema.tables WHERE table_schema='espejo' ORDER BY 1;
~~~

- [ ] Exigir versión ≥ 150000, id UUID con PK o UNIQUE, email y password_hash presentes. CREATE y REFERENCES para instalación nueva. INSERT solo para el seed en copia. Si el esquema ya existe, comparar DDL, columnas, índices, permisos y políticas con los archivos antes de avanzar. Ante divergencias detenerse. Las migraciones no se repiten.
- [ ] Confirmar que DATABASE_URL y ESPEJO_DATABASE_URL apuntan a la misma base, con TLS adecuado y capacidad para dos conexiones adicionales del pool de Espejo. Comprobar JWT_SECRET y STUDIO_PASSWORD sin imprimirlos. No definir la conexión dedicada en producción durante esta revisión.

## 2 · Ensayo en TablePlus

Solo en copia autorizada. Directorio urus-core/espejo/sql. Sustituir espejo_app por el rol real en los tres archivos de permisos. Ejecutar cada archivo completo con autocommit y sin transacción envolvente. Ante error usar ROLLBACK y revisar el archivo antes de continuar.

1. [ ] 001_urus_espejo.sql para esquema vacío. En instalación anterior verificada omitirlo.
2. [ ] grants.sql para el rol limitado. Ejecutarlo antes de crear llm_reservations.
3. [ ] 003_learning.sql y 003_grants.sql. Si la copia ya tiene fase 3 comprobada, omitir los pasos aplicados.
4. [ ] 005_daily.sql y 005_grants.sql. La fase 4 no requiere DDL.
5. [ ] Solo en copia, como migrador, ejecutar el último SELECT de check.sql y contar también SELECT count(*) FROM espejo.llm_reservations. Ejecutar seed.sql completo y repetir ambos conteos. Exigir conteos idénticos y ROLLBACK completo. No ejecutar el seed en producción.
6. [ ] Con la identidad de ESPEJO_DATABASE_URL abrir sesión nueva y ejecutar lo siguiente.

~~~sql
SELECT current_user,NOT rolsuper AND NOT rolbypassrls AS safe_role,
 has_schema_privilege('espejo','USAGE') AND NOT has_schema_privilege('espejo','CREATE') AS schema_ok
 FROM pg_roles WHERE rolname=current_user;
SELECT c.relname,c.relrowsecurity AND c.relforcerowsecurity AS forced,
 pg_get_userbyid(c.relowner)<>current_user AS separate_owner,
 has_table_privilege(c.oid,'SELECT') AS readable,
 has_table_privilege(c.oid,'INSERT') AS writable,
 has_table_privilege(c.oid,'UPDATE,DELETE,TRUNCATE') AS excess_table_grants
 FROM pg_class c WHERE c.relnamespace='espejo'::regnamespace AND c.relkind='r' ORDER BY 1;
SELECT tablename,policyname,qual,with_check FROM pg_policies WHERE schemaname='espejo' ORDER BY 1;
SELECT table_name,string_agg(column_name,', ' ORDER BY column_name) AS editable
 FROM information_schema.column_privileges WHERE grantee=current_user AND table_schema='espejo'
 AND privilege_type='UPDATE' GROUP BY 1 ORDER BY 1;
SELECT (SELECT count(*) FROM espejo.users) profiles,
 (SELECT count(*) FROM espejo.daily_checkouts) checkouts,
 (SELECT count(*) FROM espejo.llm_reservations) reservations,
 (SELECT count(*) FROM espejo.efficiency) efficiency,
 (SELECT count(*) FROM espejo.leaks) leaks,
 (SELECT count(*) FROM espejo.skill_compound) skills;
~~~

- [ ] safe_role y schema_ok verdaderos. 13 tablas con forced, separate_owner y readable verdaderos. INSERT en todas salvo premade_decisions. Sin UPDATE global, DELETE ni TRUNCATE. Actualizaciones por columna solo las concedidas por 003_grants y 005_grants. Verificar las 13 políticas own_rows sobre user_id y urus.user_id en USING y WITH CHECK. Sin contexto, seis ceros en el último resultado.
- [ ] Confirmar que el rol de Espejo no tiene acceso a la tabla del operador ni puede asumir un rol de migración. La variable de sesión es confiable solo dentro del backend autenticado.

## 3 · Contratos internos y costos

Todas las rutas de Espejo requieren Authorization Bearer del usuario autenticado y x-studio-password. Nunca tomar el usuario de la carga. El UUID procede del JWT cotejado con public.users y se pasa con set_config local en cada transacción. El usuario solo ve su propio día local. El inicio de sesión individual se hace en /v1/auth/login.

| Método y ruta | Comportamiento |
|---|---|
| POST /api/espejo/initiatives/am | anchor, priority, local_day y previous del día natural anterior, o null. La pantalla muestra los seis campos sin reenviarlos automáticamente al modelo. |
| POST /api/espejo/initiatives/practice | due con el primer repaso vencido o null. La primera lectura de live con metas crea la lección. |
| POST /api/espejo/initiatives/pm | checkout de hoy y remind. No sustituye la confirmación humana. |
| PUT /api/espejo/checkout | local_day de PM en formato AAAA-MM-DD y seis textos no vacíos de hasta 1200 caracteres. achievements, pending, leaks, value_generated, learning, tomorrow_adjustment. Mismo día actualiza una fila. Fecha desfasada devuelve 409. |
| POST /api/chat | message y cabecera Idempotency-Key UUID estable por reintento. Una reserva por clave. El texto externo no se guarda en el registro de consumo. |

Los tres disparadores operan bajo demanda y no envían notificaciones. Para cron futuro usar un ejecutor privado con identidad delegada vigente por cuenta y secretos en un almacén seguro. Sugerencia de horarios locales 07:00, 13:00 y 20:00. Deduplicar entregas por usuario, clase, fecha y, para repasos, id. No pasar JWT en URL, no guardar tokens personales en el cron y no usar la conexión de migración. No hay programador ni entregas externas activos.

La fase 5 evita la cadena fast con reintentos para el chat de Espejo. Sin ESPEJO_PROVIDER y ESPEJO_MODEL válidos trabaja en modo local. Al habilitar inferencia elegir explícitamente un único proveedor compatible, modelo, política de datos y límite de salida. deepseek usa DEEPSEEK_API_KEY, groq usa STUDIO_GROQ_KEY o GROQ_API_KEY y openai usa OPENAI_API_KEY. Verificar compatibilidad con max_tokens antes de activar. No se cambia la selección de los demás servicios.

ESPEJO_DAILY_CALLS por defecto 8, máximo configurable 100. ESPEJO_DAILY_TOKENS por defecto 16000, máximo configurable 200000. Cero o valor inválido desactiva inferencia. Se reserva bajo bloqueo de usuario antes de salir a red. Costo presupuestado = bytes UTF-8 del arreglo de mensajes serializado + 256 de margen + 450 de salida. Esta es una estimación conservadora, no el contador facturado del proveedor ni un tope monetario. Validar el tokenizador y fijar también el límite de gasto en el proveedor. Una petición HTTP como máximo, sin reintentos, 25 s de espera. Los fallos consumen reserva. Al agotar el presupuesto queda el extractor determinista. El límite cubre solo /api/chat de Espejo. Revisar retención de reservas y cierres antes de escalar.

Con inferencia activa salen el mensaje, el número de día, la calibración, misión, foco y hasta cuatro extractos recientes. No incluir secretos. La voz requiere acción y consentimiento del usuario, contexto seguro y soporte Web Speech. El navegador puede usar reconocimiento remoto. La app no almacena audio ni envía automáticamente la transcripción. Si se exige procesamiento estrictamente local, mantener el dictado desactivado en el navegador.

## 4 · Puentes futuros sin acoplamiento

Contratos propuestos v1. No hay sincronización activa. Autorización por operación y cuenta, consentimiento explícito por destino, datos mínimos, registro sin contenido sensible, request_id para deduplicar y rechazo si la identidad no coincide.

| Destino | Datos permitidos mediante adaptador futuro | Condición |
|---|---|---|
| URUS Brain | lectura de day_number, priority.goal_id, title y next_review.due_at | Sesión individual. No combinar memoria compartida ni importar automáticamente os_operator_direction. |
| Studio | apertura del panel con sesión verificada, estado de disponibilidad y código de error | No transportar JWT o claves en enlaces. La clave compartida no identifica al usuario. |
| Factory | propuesta con goal_id, project_ref, alcance aprobado y request_id | Confirmación antes de crear trabajo. Devolver referencia y estado, sin ejecutar despliegues. |
| Human Blueprint | sugerencia opcional con dimensión, hipótesis y procedencia | Consentimiento revocable. Sin exportar el diario, sin inferir diagnósticos ni modificar metas automáticamente. |

## 5 · Pruebas y decisión de merge

- [x] Entorno local de revisión con Node 24, PGlite y Chromium. Ejecutar node urus-core/espejo/test.cjs y node urus-core/espejo/day.test.cjs con las dependencias de prueba de FASE4.md. Sin proveedores reales. Las fechas se simulan alterando exclusivamente fixtures de prueba.
- [x] Conteos tras seed, RLS multiusuario, rechazo cruzado, identidad ausente, metas, aprendizaje, repaso, hábitos, consumo, duplicado y fallo simulado. Navegador de escritorio y móvil con login y voz simulados, días 1–7 y 8, PM → AM, cambio de cuenta y sesión expirada.
- [ ] Ensayar la rama en un entorno aislado con la versión de Node del despliegue y PostgreSQL real. Verificar /brain/espejo/, rutas montadas, cuenta inexistente, clave sola, JWT ausente o vencido y JWT sin clave deben denegar acceso. En sesión expirada se limpian chat y campos. No mostrar mensajes de otro usuario.
- [ ] Dos cuentas reales de prueba. Validar la cascada, práctica, día 7 y 8, PM editable, paso por medianoche local, AM vacío sin cierre del día previo y UI con micrófono concedido, rechazado y ausente. Sin polling ni solicitudes de inferencia en apertura, cierre o repaso.
- [ ] En copia con respuestas simuladas probar solicitudes simultáneas por usuario y reintento por UUID. Comprobar sum(reserved_tokens) y count(*) agrupados por usuario y local_day. Con límite 0 verificar operación local. Solo con aprobación adicional probar una llamada real acotada y revisar privacidad, gasto y latencia.
- [ ] Confirmar acceso clásico a Mi Día, chat anterior y Studio. Revisar diff final contra main, conflictos, secretos, salud de Railway, presupuesto y restauración del respaldo. Sin escrituras a os_operator_direction ni cambios de automatizaciones.
- [ ] Si falla una verificación, detener la promoción. Revertir a la versión anterior o retirar el montaje dedicado y ocultar la entrada nueva. Preservar los datos, no borrar el esquema. Sin señal de aceptación y orden expresa de despliegue no migrar producción ni fusionar a main.
