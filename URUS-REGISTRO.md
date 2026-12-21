> **Continuidad vigente** · [Leer y actualizar aquí la dirección y el registro principal de URUS](https://github.com/josuanhub/urus-backend/blob/studio/pruebas/URUS-REGISTRO.md). Esta rama conserva el historial técnico de Studio 1.1. No fusionarla en producción.

# Studio 1.1 · 21 diciembre 2026 · Publicada y verificada en producción

main e441aaa863a680a4e7ef30c7d7e05382f86e532d mediante avance sin forzar desde 8a230b54f. Railway 3c2df254-7171-4435-9257-4b863a667752 SUCCESS. HTML y engineering.js v17 idénticos a la candidata. Salud e441aaa86 con 11 controles, IA, GitHub, BD, operador, inicio de sesión, repositorio y alineación de pruebas confirmados. Sin sesión, access, engineering/status y engineering/files devolvieron 401. Respaldo de código en studio/respaldo-1-0-8a230b54f.

Respaldo lógico pg_dump de Postgres antes de publicar, servicio privado studio-respaldo-20261221 en production, volumen studio-backup-20261221 (500 MB), /archive/studio11/urus.dump de 16701318 bytes y checksum. Railway c0c992b3-9f9c-4945-937c-a0244a032a1f. SHA256 correcto. pg_restore sin propietarios ni privilegios en PostgreSQL 17 temporal con vector, sin escucha TCP. Lectura confirmada de studio_production.studio_engineering_jobs y public.studio_conversations. Servidor temporal apagado y BACKUP_VERIFIED. Sin reinicio automático, sin dominio ni proxy. Referencias PG retiradas de la configuración activa tras la copia. Revisar el 20 de enero de 2027. No eliminar sin autorización. No es un respaldo de roles globales o variables de Railway.

Pendiente de paridad. En producción perfiles estándar y sin token remoto dedicado. No copiar credenciales desde pruebas ni habilitar STUDIO_EDIT_BRANCH en producción. Falta aceptación conversacional autenticada de ambos objetivos y comprobación de replay de usuario en producción. Pruebas en fff4fbf1f. No fusionar esta rama de registro.

---

# Studio 1.1 · 21 diciembre 2026 · Preparación verificada tras autorización del cierre

Josuan autorizó el cierre, condicionado a respaldar la base antes de publicar. Railway rechazó el respaldo manual por requerir Pro. La recuperación a un punto en el tiempo está desactivada. Última copia observada del 12 de diciembre. Se solicitó decisión sobre almacenamiento privado para pg_dump. No se cambió el plan.

Ramas studio/integracion-04 y studio/despliegue-pruebas avanzadas sin forzar a fff4fbf1fd11e915541c4efdea6551ade7a50c6d. Railway SUCCESS en pruebas, 11 controles, IA, BD, GitHub, perfiles y replay correctos. Producción sigue en 8a230b54f con acceso de operador y perfiles estándar. No trasladar el token de pruebas. El conector no permite leer el paquete de perfiles ni emitir un token de producción.

Respaldo de código studio/respaldo-1-0-8a230b54f y candidata studio/candidata-1-1-e441aaa86 comprobados. Se verificaron los ocho archivos de la candidata frente a GitHub. Suite local de Studio y Business Scan con los ocho archivos completos, 65/65 en Node 18 y 24. Navegación local correcta de 320 a 1440 px, recuperación de errores y aprobación simulada. La primera ejecución con server.js todavía en 1.0 falló en el aislamiento del historial y se repitió con el archivo correcto.

Antes de mover main resolver respaldo y configuración de producción. No fusionar esta rama de bitácora.

---

# RELEVO VIGENTE · Studio 1.1 · 21 diciembre 2026

Leer este registro completo desde studio/revision-coordinacion-compuesta-20261221. Fuente de continuidad técnica en GitHub. No se ha verificado una copia completa de esta bitácora en PostgreSQL.

Última comprobación: main 8a230b54fa87145b1c62cd7634b62479334302c2, candidata e441aaa863a680a4e7ef30c7d7e05382f86e532d accesible, un commit por delante, ocho archivos. No fusionar la rama de revisión. En pruebas se validó fff4fbf1f con nueve perfiles y registros remotos. La candidata consolidada con protecciones de producción pasó pruebas locales, no se ha publicado. No confundir ambos resultados.

Próximo paso: confirmar con Josuán si autoriza el respaldo nuevo de Postgres y la publicación en producción. El mensaje «antes de hacerlo» pide guardar el relevo primero y deja la continuación abierta. No se ha creado respaldo nuevo ni modificado producción. El último respaldo observado era del 12 de diciembre. Verificar estado actual antes de actuar. Producción carecía de perfiles personalizados y token remoto. Acordar alcance y no trasladar credenciales de pruebas.

Con autorización, comprobar respaldo y versión previa recuperables, revalidar candidata y padre, publicar únicamente el cambio verificado sin forzar. Verificar despliegue, acceso, aislamiento, IA, historial, RUN/GOVERN/REPLAY/AUDIT y registrar resultados. Evitar repetir trabajo validado si los archivos siguen iguales. Responder breve para ahorrar créditos.

---

# Candidata Studio 1.1 · preparada para autorización

Commit de GitHub e441aaa863a680a4e7ef30c7d7e05382f86e532d creado sin mover ramas, árbol 6c8faacaa01781b65882a3f2c9f3d0a999b8fd5c, padre 8a230b54fa87145b1c62cd7634b62479334302c2. Comparación contra main: un commit, solo los ocho archivos previstos. Verificados los ocho blobs remotos. El commit sin rama puede caducar, conservar la receta inferior. Se repitieron 62/62 pruebas en Node 18 y 24 y ensayo aislado 1.0 → 1.1 → 1.0 con replay correcto.

Producción continúa en 8a230b54f SUCCESS, redespliegue disponible. Postgres de producción muestra un respaldo del 12 de diciembre. Falta respaldo actualizado y confirmar el alcance de publicación con perfiles estándar y registros locales. No copiar el token de pruebas. Antes de mover main verificar padre, autorización y respaldo. Usar avance directo sin forzar, nunca fusionar la rama de revisión. Esta candidata no se desplegó en Railway.

# Studio 1.1 · Aceptación aislada y preparación de publicación · 21 diciembre 2026

Los ocho blobs de la candidata local coinciden con la receta anterior. main y el despliegue activo de urus-backend en producción siguen en 8a230b54fa87145b1c62cd7634b62479334302c2. Sin cambios pendientes en Railway al consultar. Despliegue 415551f8-1f16-449a-a415-3af5f0097515 disponible para redespliegue. Es una referencia de código, no una copia de datos.

Ensayo local en proceso sin credenciales reales, Express en loopback, PGlite temporal, proveedores y GitHub simulados y fetch externo bloqueado. Se montaron los controladores de producción de Studio 1.0, candidata 1.1 y 1.0 nuevamente sobre la misma base de prueba. En los tres pasos el acceso básico fue rechazado (401), el operador mal configurado falló cerrado (503), operador válido obtuvo 200 y tarea desconocida 400. Se ejecutó trazabilidad. La candidata leyó el trabajo y eventos de 1.0 y al regresar 1.0 pudo leer los de 1.1. Esquema studio_production, sin tabla de trabajos en public. No se ensayó restaurar una base real ni se desplegó la candidata consolidada en Railway.

Pendientes del bloque de publicación: producción tiene operador pero faltan URUS_ROLE_PACK_V1 y STUDIO_RAILWAY_PROJECT_TOKEN. No reutilizar el token de pruebas. Acordar configuración separada o aceptar perfiles estándar y registros locales. Antes de publicar verificar respaldo recuperable de datos, repetir validación aislada de la candidata exacta en infraestructura de pruebas si está disponible y reconfirmar main. Solo tras autorización específica de producción aplicar los ocho archivos verificados en un cambio atómico sobre la base confirmada. Nunca fusionar toda la rama de revisión. Revisar salud, autenticación, historial y permisos después de publicar. Si falla, recuperar versión anterior y revertir el cambio de código de forma coordinada. Sin modificaciones a producción ni credenciales en esta sesión.

# Studio 1.1 · Consolidación local · 21 diciembre 2026

Candidata local reproducible, sin modificar main ni desplegar. La revisión desde integración cambia ocho archivos más el registro. Respecto a fff4fbf1f solo avanzó el registro. No fusionar la rama completa. Producción conserva autenticación de operador, studio_production y controles específicos de integración.

Reproducir sobre main 8a230b54fa87145b1c62cd7634b62479334302c2 (M), con ancestro de trabajo 26023b00123c2ded37c18f8a35894f26662ddcdf (B) y revisión fff4fbf1fd11e915541c4efdea6551ade7a50c6d (R). Para server.js, services/studio-engineering.js y public/studio/engineering.js usar git merge-file -p M B R por archivo. En server.js comprobar que solo cambia el filtro de proyecto y parámetros del historial. Para services/studio-live.js conservar M y sustituir mount(sub,pool,generate,repo); por mount(sub,pool,generate,repo,undefined,()=>({db:state.db,ai:state.ai,checks:state.checks}));. Tomar de R los otros cuatro archivos listados, incluido index.html con v17. Verificar blobs con git hash-object.

- public/studio/engineering.js ff0cb88cbbde2c5391a5e33e8079b948ecbda6ef
- public/studio/index.html 69d4e1f48d9063a599a7a6bbc2f11fb531e2f06f
- server.js 42a27976e724003c72e11bfee413c35fcbbf1745
- services/studio-dialog.js 1b23ff3175a41a9fefb397d9bbef1309bdcade5e
- services/studio-engineering.js aad53c7c4d552e9ec4009af17b7012b73e374868
- services/studio-live.js cc57d87236da8d2c9fec2ff6abd10929a3961d3c
- services/studio-observability.js a959448286336bf8411ff2834c06c54c8db9e27d
- test/studio-coordination.test.cjs 4c31202805800fe788557ce4c815afe54847e51b

Copia selectiva local con dependencias de Studio de M. node --test test/studio-engineering.test.cjs test/studio-coordination.test.cjs 62/62 en Node 18 y 24. test/studio-local-smoke.cjs pasó Chromium 320/390/680/850/1100/1440, PGlite, autenticación, recuperación, rechazo de aprobación inválida, idempotencia y replay. Primer intento incompleto por faltar recursos de Brain en la copia. Repetido con originales de M, sin modificar Brain. GitHub simulado y HTTP externo bloqueado en navegador. No certifica operación real de producción.

Pendientes: validar candidata aislada con protecciones de producción, verificar perfiles y alcance de registros por entorno, cerrar aceptación y reversión. Publicar solo con autorización explícita y comprobar tras publicación. No transferir secreto de pruebas. Configuración de servicio de pruebas puede restablecer versión anterior.

# 21 diciembre 2026 · Lectura remota confirmada en pruebas

La captura de Josuán a las 17:12 confirma que Studio consultó Railway · despliegue actual (fff4fbf1f), revisó 28 líneas sin llamar al modelo y mostró el evento Servicio iniciado a las 21:07:13.218 UTC. Queda cerrado el pendiente de acceso remoto para este despliegue. Solo se muestran eventos reconocidos. GitHub sigue leyendo studio/integracion-04 @ 26023b001. Verificar la revisión activa tras futuros cambios de configuración. Sin cambios en producción.

# Railway · 21 diciembre 2026 · comprobación parcial

Variable STUDIO_RAILWAY_PROJECT_TOKEN presente en lucid-consideration / studio-pruebas. Al aplicar configuración volvió 26023b001. Restaurado fff4fbf1f mediante edbdd6e2-a63a-4832-8f16-14b03a2ef1a4 SUCCESS. Salud pública con 11 controles, IA, BD y replay ok. No se autorizó la nueva sesión privada. Falta verificar origen remoto con el botón Railway. La rama habitual no cambió. Producción intacta.

# Validación en pruebas · fff4fbf1f

Railway SUCCESS. /studio-live-health confirmó 11 controles, db, ai, replay, repository y feature ok. GitHub lee otra revisión por diseño. Tras recargar e iniciar sesión se recuperaron el informe compuesto anterior y la consulta de registros de GENERAL. Nueva consulta de capacidades y Railway confirmó versión, nueve perfiles, 11 controles y alternativa local, 8 eventos y 2 controles sin bloqueos. Pendiente STUDIO_RAILWAY_PROJECT_TOKEN de studio-pruebas en lucid-consideration. Verificar origen remoto real con botón Railway tras configuración y confirmar que la revisión sigue activa. No publicar en producción.

# Studio 1.1 · revisión fff4fbf1f · 21 diciembre 2026

Seis archivos comprobados contra GitHub. Controles de arranque y resultados de herramientas en el contexto del modelo, consulta de registros con alternativa local e independencia de GitHub, conservación de hasta 20000 caracteres por mensaje en los ocho turnos de la pestaña. No implica persistencia entre dispositivos. 61/61 en Node 18 y 24. Chromium local con servicios simulados comprobó recarga, aislamiento y limpieza. Railway remoto con respuestas simuladas, sin token disponible en lucid-consideration. No crear credenciales sin permiso. Despliegue de pruebas 9f839d14-ee4b-419f-ad39-234adcf01a3c solicitado. Producción intacta.

# Validación autenticada · 21 diciembre 2026

RUN c6cc460d en studio-pruebas, 3 consultas iniciadas, 15 eventos, 4 controles, 0 bloqueos. Respondió capacidades y análisis de Business Scan en un turno sin modificar código. Despliegue cb68dd641, 9 perfiles cargados, GitHub studio/integracion-04 @ 26023b001, 163 archivos permitidos. La narración del modelo aún dice que no verificó salud, distinguir evidencia de arranque y lectura estática. Pendientes recarga de historial, registros remotos y verificación funcional de Business Scan en fase posterior. Sin autorización de producción.

# 21 diciembre 2026 · Studio 1.1 en studio-pruebas

lucid-consideration · despliegue puntual e77e2f0f-425f-49c9-afa6-6400b3a255ed de cb68dd641. Anterior 75388767-b0c7-41ba-81e1-c91f78f58fdd. Rama habitual intacta. /studio-live-health confirmó db, ai, replay, repository y feature ok, 11 controles, perfiles y acceso activos. GitHub different-version porque Studio lee studio/integracion-04. Sin STUDIO_RAILWAY_PROJECT_TOKEN, solo registros locales. Acceso privado confirmado. Pendiente sesión autenticada para repetir encargo compuesto de Business Scan en lectura y verificar historial. Sin cambios en producción ni credenciales.

# Studio 1.1 · revisión del 21 diciembre 2026

Rama studio/revision-coordinacion-compuesta-20261221 desde 67b5f3b. Registro limitado a esta rama. Consultar también el relevo de studio/pruebas sobre Studio 1.0.

- 5f2d30e · parche revisado de coordinación. Suite original test/studio-engineering.test.cjs con QuickJS 0.32.0 y Node 24.24.0, 43/43 antes y después. Se añaden seis casos aprobados en test/studio-coordination.test.cjs con proveedor y repositorio simulados. Sin despliegues.
- b374377 · primeras regresiones. d2ab951 y 5604349 · indicadores independientes de objetivos, versión del despliegue separada de la rama de trabajo, estado de perfiles y evidencia parcial cuando falla GitHub o se agota el presupuesto. Se mantiene aprobación humana. La coordinación depende de los indicadores del modelo.
- cffbdff y 117ca49 · identificación del historial recuperado y descarte de respuestas tardías al cambiar de proyecto o limpiar. aa10c1e · regresiones ampliadas.
- 190fc96 · solo la consulta de /v1/studio/conversations/last en server.js. En PGlite temporal la misma sesión devolvía mensajes de A y B para ambos proyectos. Ahora devuelve solo A para A, B para B y nada para C. 078d79b · prueba del filtro y conservación de studioAuth.
- Resultado local sobre copia selectiva de la rama: node --test test/studio-engineering.test.cjs test/studio-coordination.test.cjs, 58/58 sin omisiones en Node 18.20.8 y 24.24.0 (43 originales y 15 nuevas). QuickJS 0.32.0. Chromium local con HTTP simulado: 320, 375, 768, 1024 y 1440 px sin desbordamiento horizontal de página, cambio de proyecto y limpieza durante carga. Sin alteraciones de credenciales, gobernanza, producción o despliegues.
- Se probó la carga de nueve perfiles sintéticos y el contrato de ejecución. No se amplió la lista de perfiles autorizados por la estrategia. Registros de Railway con transporte simulado y alternativa local. No se verificaron conexiones reales de esta versión.
- Siguiente paso bajo autorización específica de despliegue: validar esta revisión en entorno aislado con sesión autenticada, modelo real, perfiles configurados, lectura de GitHub y registros remotos de Railway. Repetir el encargo compuesto del relevo sin modificar Business Scan, verificar fuentes y versión, recargar y comprobar RUN, GOVERN, REPLAY y AUDIT. No fusionar ni publicar.

---

# Estado vigente · 21 diciembre 2026 · Paso 04 parcial

[Studio QA](https://brain-qa-staging.up.railway.app/studio/) · Railway urus-brain-qa / staging / brain-qa · studio/qa-04 fijada a 3a537b18789b3ea629a7589f3b3b0e16b1413bc1 · despliegue 83a1f363-b701-42e6-9a79-024cf36050c6 SUCCESS. /studio/health confirmó 11 controles de sintaxis y trazabilidad y versión 3a537b187. Pantalla de acceso verificada. Esquema urus_qa comprobado al iniciar. Acceso con URUS_TEST_PASSWORD existente, sin cambios de credenciales. Catálogo local limitado, pruebas predefinidas, sin modelos externos ni escritura en GitHub. Los 20 archivos de la integración se comprobaron contra el commit 7997386. El ensayo aislado no despliega esa rama completa.

Siguiente acción · prueba con sesión de QA, ejecutar pruebas y consultar historial tras recargar. Después validar la integración completa con conexiones restringidas antes de proponer producción. Mi Día y main permanecen intactos.

# Seguimiento · 21 diciembre 2026 · Paso 04 en curso

Paso 02. Base activa de pruebas f71bcbb, producción d97975b y línea avanzada 992cc27. No fusionar ramas enteras. Confirmar base y esquema efectivos antes de habilitar la aplicación completa.
Paso 03. Integración local y commit 7997386612f209235453609bd52d9c6d8dd6712a. 34 pruebas Studio y cuatro suites Mi Día aprobadas, Chromium y PGlite con sustitutos de servicios. Factory avanzada aplazada.
Paso 04. Ensayo separado en urus-brain-qa, conservando el simulador de Brain y sin credenciales de producción. Origen anterior codex/memoria-direccion-skills @ 9b231f8ce23efc282bc87e88a3ed38a84929ccfd. La prueba de panel y trazabilidad no certifica proveedores externos ni el servidor monolítico. Pendiente de validación. No publicar en main.

# URUS · Registro de fases y producción

**21 diciembre 2026 · Fase 1 Enterprise · Paso 01 de la secuencia técnica cerrado en alcance local.** La auditoría global de infraestructura continúa. Próximo paso 02. Última versión de producción observada en Railway para urus-backend en esta revisión, main d97975b. Ningún despliegue en esta sesión.

## Regla de cierre

Al abrir sesión, leer este registro y contrastarlo con GitHub y Railway. Al cerrar, añadir una entrada con evidencia. Conservar el historial. Actualización manual. La Dirección Maestra v1.0 rige la fase. Mantener separados los avances locales, de pruebas y de producción.

Para una corrección destinada a producción, solo marcar RESUELTA cuando haya una prueba que reproduzca el problema, cambio revisado, pruebas aprobadas, plan de reversión, autorización expresa del fundador, despliegue identificado y comprobación del resultado en producción. Si algo falla, detener, registrar el bloqueo y decidir la reversión según el plan autorizado. Nunca publicar para cerrar una jornada. Toda sesión deja un resultado verificable o un bloqueo concreto y su siguiente acción.

## Secuencia de trabajo

|Paso|Resultado exigido|Estado|
|---|---|---|
|01|Auditar Studio avanzado y gobernanza|Auditoría local cerrada · validación en línea pendiente|
|02|Mapear ramas, rutas, servicios y bases por entorno sin exponer secretos|En curso · confirmar conexiones y permisos|
|03|Localizar Business Scan, entrevista y World|Pendiente de prueba de acceso y persistencia|
|04|Comparar las dos implementaciones Factory|Pendiente de trazar usos y dependencias|
|05|Inventariar lo que se conserva|Incluir Brain, Mi Día, Studio y funciones de producción|
|06|Preparar integración reversible|Pendiente · evitar sustituir la versión activa a ciegas|
|07|Validar en pruebas|Acceso, diagnóstico, propuesta, rechazo, aprobación, historial y regresiones|
|08|Publicar con autorización y comprobar|Pendiente · registrar versión y resultado|
|09|Demostrar Enterprise con una empresa|Desde comprensión y diagnóstico hasta operación privada supervisada|

## 21 diciembre · 01 · Studio

Repositorio josuanhub/urus-backend. [Código auditado](https://github.com/josuanhub/urus-backend/tree/57a731a0215ac80580016f5d5e921665a2292f80) en studio/pruebas. Railway, dynamic-spirit, studio-pruebas, lucid-consideration. El historial del 17 diciembre 01:33 UTC muestra esa revisión en estado REMOVED. La versión activa observada f71bcbb corresponde a fix/studio-factory-market-fb79175. El enlace Studio del Brain activo apunta a producción. La pantalla de acceso directa de pruebas no acredita la versión avanzada.

**Evidencia local.** Copia selectiva del código, Node 24.24.0, quickjs-emscripten 0.32.0, node --test test/studio-engineering.test.cjs. 34 aprobadas, 0 fallidas, 0 omitidas. Sintaxis comprobada en servicios Studio, interfaz engineering.js y módulos de urus-core descargados. Pruebas controladas con sustitutos para operaciones externas. Sin cambios en datos, configuración, main ni despliegues.

|Control|Evidencia y límite|
|---|---|
|RUN|Encargos, límites, cancelación, comprobaciones aisladas y corrección. Falta prueba con proveedores reales.|
|GOVERN|El servidor exige operador configurado y STUDIO_EDIT_BRANCH igual a studio/pruebas. Al aprobar valida estado, hash, autorización y pruebas. Crea studio/revision-… con base comprobada. Aprobar no publica. Confirmar configuración efectiva antes de habilitar el flujo.|
|REPLAY|La interfaz reconstruye eventos guardados sin volver a invocar IA. Falta recorrer un encargo persistido después de recargar.|
|AUDIT|Historial técnico y eventos de aprobación y commit en código. Falta verificar persistencia, permisos y trazabilidad completa en Railway.|

Archivos clave en esa revisión — urus-core/routes.js, urus-core/studio-auth.js, services/studio-engineering.js, services/studio-governance.js, services/studio-git.js y public/studio/engineering.js. La evidencia es específica de Studio y no certifica gobernanza empresarial completa.

**Próxima acción.** Paso 02. Confirmar qué servicio atiende cada ruta, conexión y permisos por entorno antes de restaurar Studio. Conservar Mi Día. Elegir una validación aislada con autorización antes de desplegar.

## Plantilla para añadir al historial

Fecha y fase · objetivo · entorno y versión inicial · cambio o diagnóstico · evidencia y pruebas · autorización y alcance · versión publicada y despliegue · verificación posterior · reversión · estado y bloqueo · próxima acción.

## Anexo · Resultados de la ejecución local del 21 de diciembre

- limita alcance y detecta material sensible
- rechaza anclas ambiguas y rutas ajenas
- creación explícita y aplicación exacta
- QuickJS no tiene objetos del servidor y detiene bucles
- corrige en el segundo intento y conserva los casos
- límite y cancelación
- GitHub solo crea referencias de revisión tras verificar la base
- Jarvis prioriza el controlador y la decisión; el ejemplo nuevo no arrastra archivos
- diagnosticar no invoca un modelo ni entrega archivos para commit
- los ajustes conservan el cambio original y verifican la nueva versión
- el fallo del proveedor no filtra la instrucción o la clave
- inventario coteja hashes, separa omisiones y resuelve dependencias
- Railway separa fuentes y descarta texto y credenciales
- Studio relee el HTML real en bloques literales y verifica dos archivos
- explicación con IA sin parche ni segunda consulta
- un pedido de lectura no permite abrir archivos fuera del alcance
- rechaza IDs realmente duplicados y scripts rotos
- DeepSeek recupera una respuesta truncada con contexto reducido
- sin saldo conserva evidencia y evita reintentar
- chat de texto valida entrada y no envía adjuntos
- registra proveedor y rechaza una propuesta de varios archivos sin pruebas para cada uno
- la orden completa prioriza Studio y descarta una respuesta copiada sin consultar IA
- bloquea un cambio del micrófono aunque tenga una prueba válida
- corrige una desviación y exige una segunda revisión antes de presentar
- sin veredicto válido no permite aprobar ni supera el presupuesto
- la auditoría recibe todo el motor protegido y el resumen editable
- ejecutor de pruebas acepta únicamente tareas conocidas y detecta regresiones
- la estrategia no obtiene herramientas ni puede cambiar la aprobación
- la clasificación conserva los campos protegidos y los eventos anteriores
- Studio prepara un cambio en el emisor editable, comprueba la propuesta y no guarda en GitHub
- profundiza conserva el inventario y permanece en solo lectura
- una aclaración vacía no genera consultas y una aprobación textual no es una herramienta
- instrucción compuesta recorre inspección, pruebas, propuesta y revisión en un encargo
- cinco consultas cubren coordinación y una corrección revisada sin aprobar
