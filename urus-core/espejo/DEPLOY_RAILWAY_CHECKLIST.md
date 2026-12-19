# URUS Espejo · despliegue controlado en studio-pruebas

Guía para ejecutar tras autorización. No fusionar a main ni promover a producción. Registrar fecha, responsable, SHA, resultado y evidencia sin secretos en cada etapa. Si una comprobación falla, ir al apartado 6.

## 1. Identificar la prueba y congelar cambios

- [ ] Railway → proyecto dynamic-spirit → entorno studio-pruebas (3c5a4d63-d7b5-4850-af38-62cb4db2dd66). Servicios observados el 18 dic 2026: lucid-consideration, Postgres-ZO5C y quantum-chat-privado. No modificar el último. Si cambia el inventario, reconfirmar destino.
- [ ] En lucid-consideration → Settings → Source confirmar josuanhub/urus-backend. La rama observada era studio/pruebas. La candidata es review/espejo-fase2-d97975b. Registrar rama anterior, último deployment sano y SHA, dominio HTTPS de prueba y configuración anterior en almacén privado. Comprobar que existe opción de rollback o redeploy. No conectar la candidata hasta terminar SQL. Evitar despliegues concurrentes.
- [ ] Confirmar que DATABASE_URL y ESPEJO_DATABASE_URL apuntarán al mismo Postgres de prueba con roles distintos. Comprobar referencias internas en Railway, host y base en TablePlus. No asumir aislamiento por nombre. Si comparte base o destinos de webhooks con producción, detenerse. No activar cron ni tocar automatizaciones. Verificar Hobby, consumo actual, espacio libre y margen para dos conexiones adicionales. El precio del plan no limita la factura de inferencia.
- [ ] Programar una ventana sin escrituras de prueba. Crear dos cuentas desechables A y B por el flujo habitual, sin historia de Espejo. Reservar un presupuesto de prueba o usar un proveedor simulado en una copia. No usar cuentas personales.
- [ ] En TablePlus crear dos conexiones TLS diferenciadas al endpoint público de Postgres-ZO5C: migrador y rol limitado espejo_app. El rol debe existir antes de los GRANT. Si falta, el administrador puede ejecutar una sola vez CREATE ROLE espejo_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS; y establecer la contraseña por el canal seguro de administración, por ejemplo con la orden de psql `\password espejo_app`. No dar membresías privilegiadas. Verificar CONNECT a la base y aislamiento de public. El pool principal conserva su propio rol.

~~~sql
SELECT current_database(),current_user,inet_server_addr(),current_setting('server_version_num'),
       to_regclass('public.users'),to_regnamespace('espejo');
SELECT column_name,data_type,is_nullable FROM information_schema.columns
 WHERE table_schema='public' AND table_name='users';
SELECT conname,pg_get_constraintdef(oid) FROM pg_constraint
 WHERE conrelid='public.users'::regclass AND contype IN ('p','u');
~~~

- [ ] Exigir PostgreSQL 15 o posterior, public.users.id UUID único, email y password_hash. Ejecutar solo el primer SELECT de sql/check.sql como migrador. version_ok, create_schema y can_reference verdaderos. can_seed_on_copy solo importa para el seed en copia. Si ya existe espejo, inventariar DDL y permisos antes de omitir archivos aplicados. Ningún script de creación se debe repetir a ciegas.

## 2. Respaldo antes de cambiar tablas

En un equipo cifrado con cliente PostgreSQL del mismo major que el servidor, crear previamente el servicio libpq urus_studio_backup en ~/.pg_service.conf con host y puerto TCP de prueba, dbname, user de respaldo y TLS verificado. Contraseña en ~/.pgpass con permiso 0600. El rol de respaldo debe leer toda la base incluso con FORCE RLS. No usar el rol limitado. Comprobar que PostgreSQL local aislado tiene las extensiones de origen, incluido vector si procede. Ejecutar en Bash con usuario local capaz de crear bases. La base de restauración es local, vacía y de nombre único.

~~~bash
set -euo pipefail
umask 077
stamp=$(date -u +%Y%m%dT%H%M%SZ)
dir="$HOME/urus-backups/$stamp"
mkdir -p "$dir"
src='service=urus_studio_backup'
psql "$src" -X -v ON_ERROR_STOP=1 -c 'SELECT current_database(),current_user,version()'
pg_dump -Fc --file="$dir/pre.dump" --dbname="$src"
pg_restore --list "$dir/pre.dump" > "$dir/manifest.txt"
test -s "$dir/manifest.txt"
(cd "$dir" && shasum -a 256 pre.dump > SHA256 && shasum -a 256 -c SHA256)
export PGHOST=127.0.0.1 PGPORT=5432
unset PGSERVICE PGSERVICEFILE PGDATABASE
restore="espejo_restore_$stamp"
createdb -T template0 "$restore"
pg_restore --exit-on-error --single-transaction --no-owner --no-privileges -d "$restore" "$dir/pre.dump"
sql='SELECT count(*) FROM public.users'
psql "$src" -XAt -v ON_ERROR_STOP=1 -c "$sql" > "$dir/source.count"
psql "$restore" -XAt -v ON_ERROR_STOP=1 -c "$sql" > "$dir/restored.count"
diff -u "$dir/source.count" "$dir/restored.count"
echo "$dir"
~~~

- [ ] Confirmar salida cero, checksum válido, conteos iguales y tablas esperadas en el manifiesto. Si hay políticas ligadas a roles, preparar los roles correspondientes sin LOGIN en la copia antes de restaurar. Registrar por separado roles, permisos y variables, ya que el dump de base no respalda identidades del clúster ni Railway. No subir respaldos al repo. Conservarlos solo según la política de retención.

## 3. TablePlus · orden de instalación

Usar los archivos de urus-core/espejo/sql en el mismo SHA que la candidata. Ejecutar cada archivo completo en la conexión indicada, con autocommit y sin envolver los scripts en otra transacción. Sustituir espejo_app en las copias de permisos si el rol real difiere.

| Orden | Archivo y rol | Resultado esperado |
|---|---|---|
| 0 | check.sql, primer SELECT, migrador | Preflight del apartado 1 |
| 1 | 001_urus_espejo.sql, migrador | 12 tablas y 3 vistas |
| 2 | grants.sql, propietario | USAGE, lectura y escrituras base. Es indispensable |
| 3 | 003_learning.sql, migrador | Vínculo con meta, contenido, minutos y aplicación |
| 4 | 003_grants.sql, propietario | Permisos específicos de aprendizaje |
| 5 | 005_daily.sql, migrador | llm_reservations con RLS y su índice |
| 6 | 005_grants.sql, propietario | Reservas y cierre editable |
| 7 | check.sql, bloque intermedio desde «Después de instalar» hasta las tres vistas, sesión nueva del rol limitado | Validaciones siguientes |

- [ ] version_ok, role_ok y schema_ok verdaderos. 13 tablas con forced, separate_owner y readable verdaderos. writable verdadero salvo premade_decisions. excessive falso en todas. must_be_zero = 0. Las vistas deben abrir sin error. Revisar las columnas UPDATE contra 003_grants y 005_grants.
- [ ] Solo en una copia restaurada y aislada, ejecutar el último SELECT de check.sql y SELECT count(*) FROM espejo.llm_reservations como migrador con visibilidad completa. Ejecutar seed.sql completo y repetir ambos conteos. Deben coincidir antes y después del ROLLBACK. No usar el seed para iniciar sesión.
- [ ] Ejecutar estos controles en una sesión nueva de espejo_app. Esperar 13 políticas own_rows con USING y WITH CHECK acotadas por usuario, sin políticas permisivas extra. Los dos conteos deben dar cero.

~~~sql
SELECT tablename,policyname,qual,with_check FROM pg_policies WHERE schemaname='espejo' ORDER BY 1;
SELECT table_name,column_name FROM information_schema.column_privileges
 WHERE table_schema='espejo' AND grantee=current_user AND privilege_type='UPDATE' ORDER BY 1,2;
SELECT (SELECT count(*) FROM espejo.daily_checkouts) cierres,
       (SELECT count(*) FROM espejo.llm_reservations) reservas;
~~~

## 4. Candidata en Railway y humo de API

- [ ] Solo en lucid-consideration del entorno de prueba, configurar ESPEJO_DATABASE_URL para el rol limitado. Verificar DATABASE_URL, JWT_SECRET y STUDIO_PASSWORD sin imprimir valores. Usar ESPEJO_DAILY_CALLS=8 y ESPEJO_DAILY_TOKENS=16000. Sin ESPEJO_PROVIDER o ESPEJO_MODEL se activa modo local. Para probar topes con inferencia se requieren ambos y la clave del proveedor seleccionado según FASE5_ACEPTACION.md. No cambiar proveedor sin autorización.
- [ ] En Source seleccionar la candidata y revisar los cambios pendientes. Aplicar solo los de este servicio y entorno. Esperar SUCCESS y cotejar SHA con GitHub. Abrir el dominio de prueba en /brain/espejo/. No usar un dominio público de producción.
- [ ] En terminal Bash con curl y jq ejecutar el siguiente bloque en una sesión privada, sin registrar trazas. Introducir el origen HTTPS sin barra final. La clave de Studio y el JWT viajan juntos solo a las API protegidas. No copiar la salida de login. Sin JWT se espera 401. El estado inicial puede ser started=false.

~~~bash
set -euo pipefail
set +x
umask 077
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"; unset PASS KEY' EXIT
read -rp 'Origen HTTPS de studio-pruebas: ' ORIGIN
[[ "$ORIGIN" == https://* && "$ORIGIN" != */ ]]
login() {
  read -rp 'Correo de prueba: ' EMAIL
  read -rsp 'Contraseña individual: ' PASS; echo
  read -rsp 'Clave Studio: ' KEY; echo
  printf '%s\n%s\n' "$EMAIL" "$PASS" | jq -Rn '{email:input,password:input}' |
    curl -fsS -H 'Content-Type: application/json' --data-binary @- "$ORIGIN/v1/auth/login" > "$tmp/login"
  unset PASS
  jq -er 'select(.token|length>0) | "Authorization: Bearer "+.token' "$tmp/login" > "$tmp/headers"
  printf 'x-studio-password: %s\n' "$KEY" >> "$tmp/headers"
  unset KEY
  jq -er '.user.id' "$tmp/login"
  rm "$tmp/login"
}
api() { curl -fsS --max-time 65 -H "@$tmp/headers" -H 'Content-Type: application/json' "$@"; }
chat() {
  jq -n --arg message "$1" '{message:$message}' |
   api -H "Idempotency-Key: $(uuidgen)" --data-binary @- "$ORIGIN/api/chat" |
   jq -e 'select(.ok==true) | {mode,reason}'
}
login
test "$(curl -sS -o /dev/null -w '%{http_code}' "$ORIGIN/api/espejo/live")" = 401
api "$ORIGIN/api/espejo/live" | jq -e '{started,learning_status}'
~~~

### Topes independientes

Solo con autorización de gasto, dos cuentas nuevas, mismo día local, sin tráfico paralelo ni mensajes anteriores. Conservar la sesión Bash. Estas pruebas pueden generar hasta 10 solicitudes facturables. Si mode=local por disabled o unavailable detenerse, pues eso no demuestra agotamiento. No usar ideas como prueba del tope, ya que el freno evita inferencia.

~~~bash
# A: ocho respuestas model y la novena local.
for i in {1..8}; do chat "Responde OK $i" | jq -e '.mode=="model"'; done
chat 'Aprendí a verificar el límite' | jq -e '.mode=="local" and .reason=="budget_or_retry"'
api "$ORIGIN/api/espejo/live" | jq -e 'any(.recent[]; .event_text=="Aprendí a verificar el límite")'
# B: iniciar sesión con la segunda cuenta, todavía sin reservas.
login
payload=$(printf '%03900d' 0)
for i in {1..2}; do chat "Responde OK $payload" | jq -e '.mode=="model"'; done
chat "Responde OK $payload" | jq -e '.mode=="local" and .reason=="budget_or_retry"'
exit
~~~

Para cada UUID que devolvió login, ejecutar en TablePlus como espejo_app en una sola transacción. Sustituir el marcador por el UUID real de prueba. Nunca exponer un cliente SQL al usuario final.

~~~sql
BEGIN;
SELECT set_config('urus.user_id','UUID_DE_PRUEBA',true);
SELECT r.local_day,count(*) llamadas,sum(r.reserved_tokens) reservado,
       16000-sum(r.reserved_tokens) disponible,min(r.reserved_tokens) minimo
FROM espejo.llm_reservations r JOIN espejo.users u USING(user_id)
WHERE r.local_day=(now() AT TIME ZONE u.time_zone)::date GROUP BY r.local_day;
ROLLBACK;
~~~

- [ ] A debe tener 8 reservas. B debe tener 2 y disponible menor que minimo. Ambos con reservado ≤ 16000. La tercera solicitud larga de B excedería el presupuesto aun sin llegar a ocho llamadas. El cálculo reserva bytes UTF-8 del JSON + 256 de margen + 450 de salida. No equivale al uso facturado. Una falla del proveedor consume su reserva. El límite corresponde solo a /api/chat de Espejo. Confirmar el costo real en la consola del proveedor.

## 5. Micrófono físico y paso de fecha

- [ ] En Chrome con HTTPS, iniciar sesión como A. Definir los siete niveles si faltan. Pulsar Dictar, aceptar el aviso y permiso, pronunciar «Validar la propuesta mañana». Comprobar que el texto aparece editable sin enviarse ni generar una solicitud de chat. Borrar el borrador. Denegar permiso y confirmar que se puede escribir. La voz puede procesarse fuera del dispositivo.
- [ ] En A pulsar Cerrar mi día. Completar los seis campos con datos sintéticos, incluir un pendiente identificable y como ajuste «Llamar a las nueve». Guardar, reabrir, editar y guardar. POST /api/espejo/initiatives/pm con ambas cabeceras y cuerpo {} debe devolver remind=false y un solo cierre de hoy. Verificar que B no lo ve.
- [ ] Tras la medianoche de la zona del perfil, por defecto America/Puerto_Rico, entrar como A y pulsar Comenzar mi día. Confirmar día incrementado, fecha de ayer, los seis campos y el ajuste editado en el Ancla AM. POST /api/espejo/initiatives/am debe devolver previous del día anterior. B sin cierre debe ver previous=null. No falsificar la fecha ni modificar filas para esta aceptación en vivo. Hasta entonces dejar esta prueba pendiente.
- [ ] Verificar que expirar la sesión limpia la pantalla, que la vista anterior sigue accesible y que ningún servicio de prueba ejecutó tareas externas. No guardar en la vista antigua. No promover sin evidencia y autorización expresa.

## 6. Rollback inmediato

1. Detener el ensayo y las solicitudes. Si falla SQL, ejecutar ROLLBACK en esa sesión. Los archivos previamente confirmados permanecen aplicados. Registrar el último paso y detener la secuencia.
2. En caso de fallo de la aplicación, Railway → studio-pruebas → lucid-consideration → Deployments → despliegue sano anterior → menú de tres puntos → Rollback y confirmar. Si no se ofrece, restaurar la rama y SHA previos mediante el mecanismo de redeploy disponible. Verificar la fuente original studio/pruebas y restituir las variables anteriores, incluida la ausencia de ESPEJO_DATABASE_URL si antes no existía. Revisar cambios pendientes para evitar que una reconstrucción posterior reactive la candidata.
3. Confirmar SUCCESS, SHA anterior, login y acceso clásico. Si no es posible recuperar el servicio, mantener aislado el tráfico de prueba. No tocar main, producción, os_operator_direction ni automatizaciones.
4. Conservar esquema y registros para diagnóstico. Si hay daño confirmado de datos, verificar SHA256 del respaldo, restaurarlo en otra base vacía con extensiones y roles adecuados, validar conteos y permisos, y cambiar ambas conexiones de prueba solo con autorización. No sobrescribir la base original. Registrar las escrituras posteriores al respaldo antes de cualquier cambio de destino.

Referencias operativas: [Railway Deployment Actions](https://docs.railway.com/deployments/deployment-actions), [pg_dump](https://www.postgresql.org/docs/15/app-pgdump.html) y [pg_restore](https://www.postgresql.org/docs/15/app-pgrestore.html).

## Conversar · revisión con contexto personal

ESPEJO_PROVIDER=deepseek y ESPEJO_MODEL=deepseek-flash solo en studio-pruebas. Se usa DEEPSEEK_API_KEY del servicio. Cada mensaje al modelo incluye la misión, metas confirmadas, dos eventos recientes, pendientes y ajuste de ayer, señales de bajo retorno observadas en al menos dos fechas y extractos de hasta dos intercambios de los últimos siete días. El usuario entrega el mensaje actual. No se incluyen claves de sesión, email ni audio. El chat conserva fragmentos de texto (160 caracteres de usuario y 210 de respuesta) en memory_events con etiqueta dialogue bajo RLS. La ventana de consulta no elimina los registros. No usar para secretos.
Ideas, ancla, cierre, objetivos y lecciones funcionan sin inferencia. El presupuesto estimado de tokens puede agotarse antes de ocho mensajes. En la prueba B usar una cuenta nueva sin contexto previo. Validar que dos preguntas consecutivas mantienen el tema y que una segunda cuenta no recibe contexto de la primera. Antes de producción revisar retención y consentimiento.
