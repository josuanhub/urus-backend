# URUS Enterprise · Continuidad de Business Scan
22 de diciembre de 2026 · Josuán Rivera Bayón · MS-Ω / A33

## Dirección que se conserva
Rige URUS-MASTER-DIRECTION.md del 15 de diciembre. Un producto Enterprise, entorno privado configurado por organización sobre una plataforma común. El aislamiento multitenant se debe demostrar antes de abrir acceso. Gobierno transversal RUN, GOVERN, REPLAY y AUDIT. World es la entrada, Brain es privado, ambos comparten motor. Studio hace ingeniería y Factory construye después de aprobación. GovTech queda para después.

## Decisión comercial
Diagnóstico asistido inicial que puede regalarse → piloto pagado de una operación → Enterprise. Hipótesis de precio interno de piloto $750 acreditable a $4,000 de instalación y $750/mes ($13,000 primer año). Validar con compradores. Las simulaciones con perfiles sintéticos no son ventas. Buscar especialmente organizaciones con 50–100 empleados y retrasos diarios, sin limitar el diagnóstico por sector o país. Medir 10 conversaciones, 5 problemas concretos, 3 demos, 2 propuestas, 1 piloto pagado como metas. La prioridad es mostrar evidencia y vender, sin ampliar Studio.

## Ruta y límites
- B1 en pruebas. Hitos previos bb491e4 World, ea0e2f9 entrevista, d86d126 voz simulada, 5ac3fba adaptación. Café Cuatro Sombras con conversación simulada, otros ejemplos La Factoría y Ogilvy. Voz física pendiente.
- B2 investigación. Base 5ac3fba9777e6dfe1c8d70cd4dda095dffc23486, rama studio/despliegue-pruebas. Revisión prevista studio/scan-b2-20261222. Identificar empresa, consultar fuentes operacionales y contrastar identidad. Crossway produjo un diagnóstico superficial con directorio y ubicación dudosa. Validar reservas y reglas antes de inferir problemas. Aceptar tanto mejorar procesos como crear una capacidad aún inexistente, incluso fuera del giro. Santiago puede pedir contabilidad, protocolos o algo totalmente diferente. Nada de imponerle un problema.
- B3 Orión. Verificar el loop anterior, permisos y trazas. Coordinar selectivamente investigación, modelo de negocio y operaciones, economía, ingeniería y gobernanza con revisión crítica. Verificar ejecución real antes de declarar agentes activos.
- B4 Tras la portada del mundo pasar a conversación libre por texto y voz. Preguntar solo por huecos, admitir desconocidos y terminar sin bucle. Adjuntos Excel/PDF con aislamiento pendiente. Informe institucional de seis páginas con resumen, mapa actual, riesgos y pérdidas, impacto económico, operación futura con controles y piloto. Distinguir tiempo liberado de ahorro real. Precios solo internos. Revisar saltos de impresión.
- B5 probar Crossway, agencia y Santiago con necesidad nueva. Comprobar móvil, micrófono, privacidad y PDF. Cerrar con demostración reproducible. C piloto real de una operación autorizada, comprobable y aislada.
- Hunter (services/hunter/brain.js) y Scout (urus-scout-agent/lib/scout.loop.js) corresponden a mercado y distribución. Estudiar reutilización de señales en lectura. Mantener desactivados WhatsApp, publicaciones, campañas y comentarios Moltbook. No modificar el chat original de Orión.

## Relevo
Lee este documento y la dirección maestra en docs/direccion-urus de josuanhub/urus-backend. Contrasta GitHub y Railway dynamic-spirit / studio-pruebas / lucid-consideration antes de continuar. Si falta el cierre de B2, revisa primero los commits de la rama de revisión. No tocar main ni producción. Registrar pruebas reales, simulaciones y pendientes por separado.

## B2 · 22 diciembre · Evidencia técnica

Revisión [e10ab6283](https://github.com/josuanhub/urus-backend/commit/e10ab628348bc071457021cae165826bc828f8ca) en studio/scan-b2-20261222 y studio/despliegue-pruebas. Solo entorno de pruebas. Sin cambios en producción.

- Investigación inicial en dos consultas en paralelo, básica de identidad y avanzada de operación, con dominio opcional. Se envían datos públicos de identificación, nunca el relato privado en estas búsquedas. Hasta ocho resultados ordenados por coincidencia, dominio, términos operativos y ubicación. Se deduplican enlaces y se avisa si falla una consulta. Se muestran extractos y el usuario confirma hasta cinco fuentes. Es búsqueda por extractos, sin rastreo completo de páginas. Mayor consumo potencial por búsqueda avanzada. No confundir coincidencia con identidad verificada.
- Conversación libre de mejora o creación. Se conservan fuentes al volver, se pide citar hechos, identificar contradicciones y diseñar entradas, resultado, revisión humana y prueba reversible. Máximo tres aclaraciones. El diagnóstico propone, Factory aún no ejecuta.
- 17/17 pruebas Node locales del conjunto Scan y proveedor. Ocho recorridos Chromium con datos simulados en 390 y 1280 px, dos solicitudes (facturas y nueva biblioteca de protocolos), cierre directo, límite, desconocido y manual. Se comprobó transmisión del objetivo nuevo, seis hojas y ocultación de precios. No demuestran calidad del modelo real.
- Pendiente en sesión autenticada de pruebas validar búsqueda pública y respuesta de IA real con Crossway, luego petición de creación libre. Verificar citas, conflictos de ubicación, preguntas, PDF, fallo de proveedor y costes antes de ampliar. No declarar agente activado. Siguiente fase B3 solo después de validar B2.

Railway confirmó SUCCESS para e10ab628348bc071457021cae165826bc828f8ca en studio-pruebas. [Abrir Brain en pruebas](https://lucid-consideration-studio-pruebas.up.railway.app/brain/).

## Corrección B2 · Identidad de la empresa · 22 diciembre 2026

Commit 678e4adb269991b36a0eced6c2ab897db3d95633 en studio/despliegue-pruebas. Sustituye e10ab6283 para continuar. La captura de URUS en Arecibo mostró homónimos extranjeros y una universidad. Ahora se exige nombre y ciudad o nombre y dominio aportado. Es un filtro textual conservador que puede omitir fuentes válidas o dejar coincidencias ambiguas. El usuario confirma las fuentes. Sin coincidencias se entra directamente a la conversación sin atribuir datos web. También se pueden omitir los resultados. 18 pruebas Node y 12 recorridos Chromium simulados, incluidos cuatro de entrevista sin fuentes hasta las seis hojas. Falta verificar con el proveedor real en sesión autenticada. Producción intacta.

## Scan · Validación parcial B2 y revisión B3 · 22 diciembre 2026

[30060de20](https://github.com/josuanhub/urus-backend/commit/30060de2007f3ff33570b65da410f0e8307f6cab) en studio/scan-b3-20261222, hijo de 678e4adb2 (corrección posterior a e10ab6283). Siete archivos cotejados con GitHub. Sin fusión, despliegue ni cambios de producción.

- Real en lucid-consideration / studio-pruebas, SUCCESS 678e4adb2. Crossway Puerto Rico devolvió ocho candidatos con homónimos. Tras elegir Facebook Montehiedra y Fresha Hatillo, la IA citó ambas fuentes, distinguió sedes y dejó el vínculo pendiente. Petición ficticia de biblioteca de protocolos para Hatillo con aprobación gerencial, cierre directo, seis secciones. Sin medición de coste real. La rama de revisión corrige la etiqueta demasiado afirmativa y permite simular casos cuando no hay historial. La identidad sigue requiriendo confirmación humana.
- B3 opcional en /scans/world privado. El loop original de Moltbook depende de historial y enrutamiento propio. Se preservó intacto. Adaptación de roles en scan-orion.js con el proveedor existente, sin ejecución externa. Orión selecciona uno o dos perfiles, se comprueba que las citas aparezcan en el material, LYRA contrasta evidencia y filtra propuestas, Orión sintetiza. Cuatro o cinco llamadas lógicas, máximo diez intentos de proveedor con respaldo. Traza de roles en el borrador, consumo si se informa. No implica agentes activos en Railway.
- Local, 14 pruebas Node aprobadas en scan-assist, scan-research, scan-orion y analysis-provider, incluidos rechazo de citas y fallos simulados. Chromium con datos simulados, cierre normal y con Orión, PDF de seis páginas en ambos, sin traza interna en la impresión de Orión.
- Siguiente paso sujeto a autorización específica para desplegar solo en pruebas. Repetir identidad ambigua y creación libre, probar aclaraciones y revisar PDF con contenido real. Verificar perfiles, discrepancias, trazas, latencia, errores y coste con proveedor real antes de cerrar B3 o avanzar a B4.

## B3 desplegado y probado · 22 diciembre 2026

Autorización exclusiva de pruebas. Avance directo de studio/despliegue-pruebas desde 678e4adb2 a 30060de2007f3ff33570b65da410f0e8307f6cab. Railway dynamic-spirit / studio-pruebas / lucid-consideration SUCCESS 1a61e45f-8b96-42d0-855b-3eb21ed9e672. Sin cambios en producción.

Prueba autenticada con IA real. Crossway Puerto Rico mostró ocho candidatos sin marcar, incluidos homónimos etiquetados como coincidencia textual. Selección manual de Facebook Montehiedra y Fresha Hatillo. Caso ficticio de biblioteca de protocolos solo para Hatillo. Traza de cierre DeepSeek ORION → VORLAN → MIRA → LYRA → ORION, 5 llamadas, 4974 tokens del diagnóstico, sin incluir investigación ni conversación inicial. Seis secciones, dos fuentes, simulación de tres casos y regla propuesta de bloqueo sin aprobación o ante sedes ajenas. Sin publicar protocolos. No se guardó expediente.

Validación de un recorrido. Pendiente probar selección con otro objetivo, aclaraciones, impresión real y coste facturado. Revisar precisión de fuentes (el informe dijo «solo directorios» pese a incluir Facebook) y evitar sugerir vínculo entre sedes sin confirmar. No extender la evidencia a los demás perfiles.

## Scan · Revisión de la entrevista y del informe · 22 diciembre 2026

[43f1f29e0](https://github.com/josuanhub/urus-backend/commit/43f1f29e03d59a1a24517736a7d1f91784fdfee1) en studio/scan-b3-20261222. Pendiente de autorización para nuevo despliegue en pruebas. Railway sigue en 30060de20. Producción intacta.

Reproducido en Chromium con datos simulados URUS / Arecibo, sin fuentes. Antes, dos respuestas podían cerrar sin especialistas. Ahora hay revisión previa editable, hasta seis aclaraciones según vacíos y elección explícita de informe con Orión o borrador simple. Panel inicial con aportes, citas y reservas. PDF incluye equipo, límites de LYRA y recomendaciones aceptadas. Los roles dependen del caso. No implica que MIRA y VORLAN participen siempre.

15 pruebas Node aprobadas. Recorrido local simulado con dos respuestas, corrección, informe y anchos 390/1280 sin desbordamiento horizontal. PDF de muestra de seis páginas comprobado por extracción de texto. Pendiente probar en Railway con IA real, revisar profundidad de preguntas, caso sin datos y paginación de informes extensos.

## Scan · Prueba real URUS Arecibo · 22 diciembre 2026

Autorizado y desplegado 43f1f29e03d59a1a24517736a7d1f91784fdfee1 en studio/despliegue-pruebas. Railway lucid-consideration / studio-pruebas SUCCESS 985b0390-8be9-4729-b277-4af48b26f1cc. Producción intacta.

Caso ficticio de propuestas comerciales, IA real, sin fuentes externas confirmadas. Tras dos respuestas siguió preguntando por responsable y escalado. Tercera respuesta y revisión manual. Incorporó corrección de usar propuestas ficticias y revisar cada viernes. Panel visible y seis secciones imprimibles. DeepSeek ORION → VORLAN → DEX → LYRA → ORION, 5 llamadas y 3957 tokens del cierre. Sin guardar expediente ni enviar mensajes. Pendiente verificar paginación física con texto real y evitar la referencia genérica a casos históricos cuando el usuario exige solo simulaciones.

## Informe ejecutivo · 22 diciembre 2026
[518b51bf7](https://github.com/josuanhub/urus-backend/commit/518b51bf781bdac26198498f431e3c6b1a33c103) desplegado con autorización en studio/despliegue-pruebas, Railway studio-pruebas / lucid-consideration SUCCESS 7eed22fa-9cf1-41b8-b572-de0b93f4f26d. Producción intacta.
Portada y resumen al inicio, equipo plegado, descarga PDF mediante PDFKit en ruta privada sin caché, impresión y texto por separado. Diagramas de pasos y comparación de tiempos solo cuando hay datos. 17 pruebas Node aprobadas, Chromium simulado 390/1280, PDF local de seis páginas con extracción de texto. Prueba real URUS Arecibo con caso ficticio de seguimiento: DEX, REX-4 y LYRA, panel cerrado, seis secciones, evento de descarga confirmado. Paginación del archivo remoto no inspeccionada. Puede haber continuaciones para contenido largo.

## Toro Verde · 22 diciembre 2026
Prueba externa en 518b51bf7 con Toro Verde, Orocovis, dominio aportado toroverdepr.com, ocho candidatos, tres fuentes seleccionadas. Caso hipotético 12:50 p. m. para inicio deseado a la 1:00. SINDRA y DEX con LYRA. PDF original de seis páginas descargado. Acertó al descartar garantía, omitió el margen de 30 minutos que figura en https://toroverdepr.com/es/tour/family-package/reserve y repitió texto. Se entregó por separado una revisión editorial, sin atribuirla al motor. Sin entrevista con la empresa.
[f3450de02](https://github.com/josuanhub/urus-backend/commit/f3450de025266be5b3c154b797548dc1d51e6d38) en studio/scan-b3-20261222. Hasta dos búsquedas adicionales por identidad incompleta, confirmación manual si no hay resultados, revisión de reglas y criterios de decisión. 19 pruebas Node y recorrido local simulado sin fuentes. Sin desplegar estas mejoras. Próximo paso con autorización de pruebas: repetir mismo caso y comprobar si recupera la regla omitida, contrasta el margen y distingue hipótesis. No se ha validado el nuevo análisis con IA real. Producción intacta.

## Scan integral y Enterprise multiempresa · 22 diciembre 2026

Josuán aprobó inteligencia, diagnóstico y validación local juntos. Una plataforma compartida configurable por compañía, sin una aplicación por cliente. Preservar la estética aprobada. [e313f579f](https://github.com/josuanhub/urus-backend/commit/e313f579fde5e3b502f374ac2bc8b9d1ba43b576), hijo de f3450de02, rama studio/scan-b3-20261222. Doce archivos cotejados. Sin despliegue, fusión ni cambios en producción. Último despliegue de pruebas registrado 518b51bf7.

- Investigación ampliada de canales y experiencia, hasta seis consultas iniciales con recuperación de identidad. Hasta nueve aclaraciones según vacíos, revisión manual y cierre explícito. Orión selecciona especialistas y prepara ocho áreas. Validación de citas literales, dos o tres opciones, escenarios, alternativa simple, espacio privado y hoja a 30/60/90 días. LYRA revisa y puede exigir una corrección, después bloquea discrepancias pendientes. El cierre ampliado abarca 6 a 9 llamadas lógicas, hasta 18 intentos con respaldo. No equivale a verificar la veracidad de cada inferencia.
- Informe ampliado de doce secciones, manteniendo versión breve de seis y la estética. Puede haber hojas de continuación. La propuesta Enterprise no crea conexiones ni un espacio real.
- Nuevo adaptador opcional de expedientes por compañía mediante tools.resolveScanTenant, que debe verificar sesión y membresía en servidor. Sin ese adaptador se conserva exclusivamente el uso interno tras studio-auth, sin asignar registros anteriores a clientes. No habilitar acceso de empresas aún. Pendientes autenticación real por empresa, políticas de base de datos, límites por compañía y pruebas integrales de memoria, archivos, tareas, credenciales y auditoría.
- 28 pruebas locales Node de Scan y proveedor, incluidas simulaciones de turismo, taller y distribución. Prueba PostgreSQL local PGlite con dos empresas y el mismo ID, versiones y registro interno separados. Chromium simulado a 390 y 1280 px, PDF de 12 páginas y regresión de seis. Sin IA real en esta versión.
- Siguiente paso sujeto a autorización específica de despliegue solo en pruebas. Evaluar Toro Verde sin revelar el resultado esperado, contrastar fuentes, cobertura, errores, consumo, latencia y PDF con datos extensos. No presentar la validación local como aceptación comercial.

## Toro Verde · cierre real en pruebas · 22 diciembre 2026

Railway studio-pruebas SUCCESS c29346f9cfa8bd136c1a83a9cf7d17d89558d969. Se verificó la corrección previa 1f66aa83b. Fallos de esquema en LYRA y AURION, finalización incompleta y respaldo HTTP 429. Ajustes db69104 y c29346f en scan-orion.js y regresión. Mismos proveedores y credenciales, recuperación acotada de formato en pruebas. 13 pruebas locales de Orión. Un cierre integral real exitoso tras los ajustes en Brain con cuatro fuentes seleccionadas y petición neutral, sin datos internos. Se visualizaron las 12 secciones. Hipótesis obtenidas sin sugerirlas al modelo: lista por tour, recordatorios condicionados y promoción aventura con restaurante. LYRA advirtió mezcla de reseñas en la tercera fuente. Falta separar esa atribución, comprobar PDF real y repetibilidad antes de publicar. Sin despliegue en producción ni alta de clientes. No confundir un cierre exitoso con aislamiento multiempresa validado.

## 23 de diciembre de 2026 · Retomar aquí · Enterprise y prueba de viabilidad

Leer primero URUS-MASTER-DIRECTION.md en docs/direccion-urus. Mantener la definición consolidada 1.2. El cliente solicita, delega, autoriza y comprueba. URUS recomienda, construye, opera y propone mejoras. No pasar la construcción al cliente. La meta inmediata es entregar un trabajo recurrente verificable por empresa.

### Evidencia y límites

- Brain completó un diagnóstico real de Toro Verde en pruebas según el registro anterior. No demuestra operación Enterprise.
- studio/enterprise-alta-privada, revisión 185a4596c361918bed2daae9655dc10bd08f0b16. Alta, sesiones, invitaciones, tareas, solicitudes, panel del fundador y coordinación de Orión con tareas, solicitudes y objetivos recientes. Pruebas locales con dos empresas y proveedor simulado. La aprobación crea una tarea. Falta ejecutar el trabajo. No se demostró transferencia integral del Scan, memoria documental con permisos, conectores por empresa, operación recurrente, cobro o aislamiento integral. Verificar el despliegue vigente antes de afirmar disponibilidad.
- studio/hunter-scout-mercado añade análisis temático de fuentes públicas. Una señal de mercado no equivale a un comprador. La venta directa puede comenzar con una demostración asistida. No esperar a la prospección automática.

### Prueba propuesta, pendiente de realizar

**Miro.** Mapear quién compra, quién usa, qué trabajo delega, qué documentos y reglas requiere, quién autoriza, qué ocurre si falla, qué resultado recibe y qué se mide. Completar los nueve bloques del Canvas y marcar confirmado, supuesto o pendiente. Contrastar con el último caso real del empresario, frecuencia, tiempo, errores y coste. Admitir también capacidades nuevas sin proceso previo.

**Figma.** Prototipo con datos ficticios. Pantallas y acciones para probar sin ayuda del moderador.

1. Aceptar invitación y confirmar empresa, rol y objetivo.
2. Contar libremente cómo trabaja. Corregir lo que URUS entendió y autorizar catálogo y política comercial.
3. Pedir en el chat privado una cotización con 15 % de descuento. Mostrar cálculo, fuente y versión de la política.
4. Bloquear el envío por superar el límite ficticio del 10 %. Permitir ajustar al 10 % o remitir a un aprobador autorizado. Probar también rechazo, dato faltante y usuario sin permiso.
5. Mostrar resultado, responsable, historial y comprobante simulado. Repetir sin duplicar. Cuando haya excepciones repetidas, mostrar la mejora propuesta, su alcance y precio adicional. Probar aceptar, aplazar y rechazar la cotización. Mantener la operación contratada si se rechaza.
6. Alternativa para Santiago si valida esa prioridad. Buscar un protocolo vigente, citar la versión, preparar un cambio y solicitar revisión antes de sustituirlo. Sin datos de residentes.

**Evaluación propuesta.** Probar con cinco dueños. Registrar por persona la tarea, si la completó sin ayuda, dónde dudó, qué cree que se ejecutó, qué pagaría y qué compromiso acepta. Meta exploratoria de cuatro de cinco que entiendan el control y completen el recorrido, y un comprador dispuesto a acordar un piloto pagado con alcance y fecha. Si nadie se compromete, revisar trabajo y oferta. Un prototipo comprueba comprensión. Solo el piloto real comprueba ejecución y valor recurrente.

**Cierre técnico posterior.** Verificar fuentes y permisos entre dos organizaciones, proveedor real, operación normal y excepción, aprobación, rechazo, revocación, registro y reintento sin duplicar efectos. Comparar con la situación inicial y verificar uso en un segundo ciclo. Mantener los criterios previos. No usar información sensible ni activar envíos en la demostración.

**Siguiente paso para otro chat.** Usar este guion para validar el recorrido con un comprador. Registrar evidencia y decidir qué trabajo terminar. No abrir más módulos por defecto. No se han creado tableros ni prototipos en las herramientas externas. El fundador indicó no tocar código.

### 23 de diciembre de 2026 · Aclaración comercial del fundador

El dueño utiliza su IA y las automatizaciones contratadas. Puede solicitar mejoras y decidir sobre propuestas. No edita ni desarrolla el software. Las modificaciones que propone URUS son de pago adicional. URUS presenta alcance y precio antes de construir. La autorización de una tarea cotidiana no equivale a aceptar una cotización. Tras la aceptación comercial, URUS implementa, verifica y activa el cambio con los permisos acordados. El importe mensual y la modalidad de cobro de las ampliaciones siguen por validar. Este flujo comercial es el objetivo, no una capacidad ya verificada.

### 23 de diciembre · Punto de reanudación para el próximo chat

Petición actual de documentación y planificación únicamente. No tocar código, producción ni desplegar sin nueva instrucción. Leer esta entrada y la dirección maestra consolidada antes de proponer cambios. No reiniciar el diseño. Conservar la prueba Miro/Figma descrita arriba, pendiente. Añadir a la prueba dos decisiones distintas, contratar la integración inicial con la mensualidad visible y aceptar o rechazar una mejora cotizada aparte.

**Estado verificado en GitHub.** studio/pruebas en 91e59649c contiene URUS-REGISTRO.md con cierre de Studio 1.1. Studio 1.2 queda reservado para errores y reintentos acotados, nueve perfiles, historial remoto y verificación RUN/GOVERN/REPLAY/AUDIT. La gobernanza de una operación del cliente sí debe probarse desde el primer piloto, aunque Studio 1.2 espere. Referencias separadas de revisión: studio/despliegue-pruebas c29346f9c (Scan), studio/enterprise-alta-privada 185a4596c (alta y Orión), studio/hunter-scout-mercado 1e6682712 (mercado). No asumir que las ramas están integradas o desplegadas. Verificar diferencias y versión activa antes de consolidar. No mover claves entre entornos.

**Estimación de planificación, sin auditoría completa.** Un ingeniero a tiempo completo, un proceso frecuente, un conector con API disponible, datos ficticios al inicio, acceso y comprador disponibles. Etapas secuenciales, jornadas de trabajo. Sin plazo contractual.

1. 2–3 días. Comparar ramas y reutilización, elegir con un dueño el trabajo recurrente, documentar entrada, resultado, límites, excepción y medición inicial. Probar recorrido y precio. Candidato ilustrativo de cotización o documentos, sin fijar sector.
2. 4–7 días. Integrar invitación, identidad, permisos y aislamiento de sesiones, expedientes, archivos, memoria, búsquedas y trabajos programados. Verificar que no haya acceso cruzado entre dos empresas, incluso con identificadores iguales.
3. 5–8 días. Pasar del Business Scan al Canvas y perfil confirmado. Conectar el chat privado con fuentes autorizadas y actualizables, fechas, versiones, citas y correcciones. Distinguir hechos, inferencias y desconocidos. Probar en sesión nueva. Mantener privado Brain.
4. 5–10 días. Activar un plugin y conector por empresa con credenciales separadas y revocables. Configurar una automatización por evento u horario. Verificar ejecución, límites, aprobación, rechazo, reintentos sin duplicación y registro. Un resultado real comprobable, más allá de crear una tarea.
5. 4–7 días. Probar proveedor real, aislamiento integral, fallo y recuperación, costes, soporte, cobro acordado y dos ciclos con el comprador. Comparar tiempo, errores y trabajo completado. Registrar una sugerencia de ampliación con evidencia y precio que el dueño pueda rechazar sin perder lo contratado.

Total orientativo 20–35 jornadas de ingeniería, 4–7 semanas de dedicación completa, más esperas externas y tiempo de observar ciclos reales. Reestimar tras etapa 1. Excluye catálogo completo de plugins, automatización de todas las áreas, desarrollo ilimitado, facturación autoservicio completa y certificaciones sectoriales. No hay porcentaje fiable de avance.

**Cómo escalar la misma plataforma.** Catálogo común de plugins versionados. Cada organización habilita solo lo contratado. El conector da acceso limitado a un sistema. El workflow define disparador, reglas, responsable y acción. El agente usa las fuentes y herramientas autorizadas. Registrar empresa, usuario, permisos, versión, entrada, aprobación, resultado y coste. Revocar acceso también para tareas ya en cola. Separar configurar una regla contratada de desarrollar una ampliación. URUS implementa los cambios de pago tras aceptación. No entrenar un modelo propio por cliente como requisito.

**Siguiente decisión.** Validar con un comprador qué tarea delegaría todas las semanas y qué resultado justificaría renovar. Probar el caso con datos de ejemplo antes de abrir acceso real. No hacer depender la primera venta de Hunter, Scout, un nuevo panel ni la entrega completa de Studio 1.2.

## 23 diciembre 2026 · Enterprise A · Gobernanza transversal

[Plan aprobado A–D](URUS-ENTERPRISE-MVP.md). Canvas se integra como conocimiento interno del perfil en B, sin aplicación separada. Scan investiga, el dueño confirma y el chat de Orión usa información autorizada. Mantener Studio 1.2 en espera. No desplegar sin autorización.

[03d3c1829](https://github.com/josuanhub/urus-backend/commit/03d3c18292afa281c43697d52e3d34202f8260f2) en studio/enterprise-gobernanza-a-20261223, desde 185a4596c. Cuatro archivos verificados. Se conserva la identidad multiempresa. En el ciclo original hay nueve perfiles contando a Orión, selección e instrucciones específicas para AURION, MIRA y VORLAN, comunicación entre rondas. Enterprise coordina mediante scan-orion y LYRA. No se alteró ese ciclo ni Studio. No asumir equivalencia entre ambos.

Primera operación controlada de servidor, decisión sobre el informe de Orión y creación atómica de tarea interna. RUN guarda objetivo, organización, autor y pasos del informe. GOVERN verifica rol, vigencia, versión de acceso y contenido registrado. Una revocación invalida las propuestas previas incluso tras reactivar. Informes sin comprobante requieren análisis nuevo. REPLAY administrativo lee eventos sin ejecutar acciones. AUDIT registra política, actor, decisiones, bloqueos y vínculo con tarea. El acceso del fundador se registra como autoridad compartida, sin identificar a una persona. No es evidencia inmutable ni auditoría completa de acciones externas.

14/14 pruebas Node locales (13 Orión + 1 integración Enterprise con PGlite y modelo simulado), con dos empresas, denegación por rol, revocación, reactivación, rechazo, alteración de propuesta, doble aprobación e historial sin nuevas llamadas. Sintaxis de interfaz verificada. Sin cambios remotos en PostgreSQL ni despliegue. Pendientes prueba visual y concurrencia real, revocación durante ejecución, identidad individual del fundador, retención e integridad del registro. Antes de C aplicar estas reglas también a cada herramienta, cotización y efecto externo. No confundir tarea creada con operación cumplida.

## 23 diciembre 2026 · Enterprise B + C + D en revisión

Dirección del fundador: posicionar URUS como capa transversal de gobernanza para agentes propios y de terceros. Enterprise es el primer caso de uso. La futura API por uso deberá aplicar RUN, GOVERN, REPLAY y AUDIT. La aspiración de una valoración de mil millones USD es estratégica. Sin precio, demanda ni valoración validados. La API pública queda fuera de esta entrega.

[Revisión f3390a3ee](https://github.com/josuanhub/urus-backend/commit/f3390a3eefb73fafb3b2906bc79f32ad96c02522) sobre 03d3c1829 en studio/enterprise-gobernanza-a-20261223. Siete archivos verificados. Sin fusión, despliegue ni cambios en producción.

- B. Administrador revisa extracto de Scan, confirma perfil y conversa con historial limitado por empresa, autor y revisión. Puede llevar el objetivo a la deliberación existente. El chat aconseja sin ejecutar. Sin vigilancia proactiva en segundo plano.
- C. Primer conector interno de archivo PDF en Postgres compartido con separación por organización. Desconectar invalida borradores y conserva archivos históricos. Cotización en centavos USD con política de 10 %, excepción explícita, copia de control, decisión única y registro consultable sin repetir efectos. Sin conector externo ni catálogo de plugins todavía.
- D. Interfaz Enterprise y flujo de ampliación con precio del fundador, aceptación o rechazo. Sin cobro ni desarrollo automático. Nuevas tablas ent_work, ent_snapshot y ent_archive solo probadas localmente.
- Validación local: CHECK_PDF=1 UI_TEST=$PWD/tests/enterprise-browser.cjs node --test tests/enterprise.test.js test/scan-orion.test.cjs con PGlite, PDFKit, pdftotext, Puppeteer y @sparticuz/chromium. 14/14 con modelo simulado, navegador incluido. Dos empresas ficticias, dos ciclos cada una, PDF de 1080 y 1020 USD sobre 1200, bloqueos por rol, cruce de empresa, revocación, rechazo, repetición y contenido alterado. No son pruebas con compradores.
- Pendiente antes de cierre: revisar concurrencia en PostgreSQL, permisos, retención y trazas, probar proveedor real y alta con Scan en Railway de pruebas previa autorización, validar con comprador dos ciclos y acordar primer sistema externo si se requiere. D sigue abierta. No publicar ni habilitar API externa.

## 23 diciembre 2026 · Enterprise E/F/G en studio-pruebas

Aprobación conjunta. Revisión studio/enterprise-gobernanza-a-20261223, commit 016bd46c549f7936ac3e2380017dfe82e718fb71, once archivos cotejados. Railway dynamic-spirit, lucid-consideration, despliegue puntual 30b81b0f-5dde-4784-9543-fe065c9bff38 SUCCESS. Anterior f3390a3ee. No se cambió rama de despliegue ni producción.

- E. Siete mandatos especializados de Enterprise adaptados a los roles originales. Orión elige uno o dos, el segundo recibe aportes previos, LYRA revisa y Orión intenta una síntesis por objetivo. Perfil declarado separado de la pregunta, consulta externa voluntaria a Tavily solo con texto público explícito. Sin resultados se informa la limitación. No se modificó el consejo de Moltbook. Chat con tareas pendientes, historial acotado y recomendaciones al consultar. No hay vigilancia continua.
- F. Ambos paneles en blanco, oro y grafito, conversación, perfil, texto TXT/MD breve, dictado según navegador, decisiones, administración, cotización de ampliaciones y auditoría. Conector de archivo interno. Google sigue pendiente. El fundador conserva clave compartida, el acceso por rol individual sigue pendiente.
- G. Auditoría por empresa y accesos del fundador, prevención de nuevas tareas manuales abiertas idénticas tras recortar extremos y normalizar mayúsculas. No se eliminaron duplicados previos. API pública, verificación de concurrencia real, controles generales de conectores externos y cierre comercial pendientes.
- 15/15 pruebas locales, PGlite, Chromium, extracción PDF y modelo/búsqueda simulados. Repetición local con objetivo URUS y Glean simulado. Pendiente comprobar paneles remotos autenticados y validar calidad, cobertura y atribución de fuentes con modelo real. Próxima prueba: objetivo anterior con búsqueda autorizada «Glean agent governance site:glean.com». No aprobar producción.

## 23 diciembre 2026 · Decisión aprobada antes de iniciar la consolidación conversacional

Josuán aprueba una corrida conjunta sobre studio/enterprise-gobernanza-a-20261223, base prevista 8e260eb83. Auditar primero los nueve perfiles originales contando a Orión, distinguir instrucciones propias y genéricas. Preservar roles, personalidades y prompts sin sustituirlos. Los prompts faltantes los escribirá Josuán tras el inventario. Conservar la separación empresarial, RUN, GOVERN, REPLAY y AUDIT. Mantener blanco y oro, las nueve secciones del empresario y los indicadores Empresas, Orión activo y Por cotizar del fundador. Vistas independientes, conversaciones persistentes, respuestas breves ampliables, voz y dictado, investigación autorizada e identificación de participantes. Explicar bloqueos de LYRA, permitir correcciones sin aprobar informes rechazados. Probar ambos paneles y registrar versiones y pendientes. Última prueba real en studio-pruebas: revisión de LYRA sin resolver, causa concreta no conservada. Sin fusión ni producción. Esta entrada registra alcance, no resultados. Consultar URUS-ENTERPRISE-MVP.md para el último avance.

## 23 diciembre 2026 · Consolidación conversacional guardada en revisión

Commit [010efb90b](https://github.com/josuanhub/urus-backend/commit/010efb90b9d085de2648ab694a6d5cff98263944), studio/enterprise-gobernanza-a-20261223 sobre 8e260eb83. Doce archivos verificados. Sin despliegue ni fusión. Railway de pruebas sigue en la última versión conocida 8e260eb83. No tocar producción.

Auditoría de routes/controllers/moltbook.controller.js intacto. ORION tiene instrucciones de embajador propias. getAgentSystemPrompt distingue AURION, MIRA y VORLAN. KAIOS, SINDRA, DEX, REX-4 y LYRA usan el genérico en ese controlador. Solicitar a Josuán sus cinco textos originales antes de incorporarlos. Conservar los nueve roles. Enterprise conserva sus mandatos operativos separados, incluida la revisión de LYRA. No se unificaron los dos motores.

Vistas independientes en los dos paneles, tres indicadores originales y cotizaciones separadas. Hilos privados por organización y miembro. Hasta 100 hilos recientes, 60 respuestas visibles y 6 de contexto por hilo y revisión del perfil. Dictado y síntesis de navegador, lectura automática optativa, pausa y parada. Respuestas breves ampliables, búsqueda pública con texto y consentimiento explícitos desde chat, traspaso manual a especialistas para evitar compartir sin revisión. Selección de uno a cuatro especialistas en Enterprise. Próximos rechazos sin resolver de LYRA conservan una objeción limitada para administrador, sin informe aprobable. Reintento manual sin heredar consentimiento externo. No recupera causas antiguas.

17/17 tests locales con PGlite, Chromium, PDF y proveedores simulados. Incluyen hilo aislado, dos paneles, cuatro aportes, rechazo y bloqueo de aprobación. Comando CHECK_PDF=1 UI_TEST=$PWD/tests/enterprise-browser.cjs node --test tests/enterprise.test.js test/scan-orion.test.cjs. Pendiente permiso específico para desplegar el commit en studio-pruebas, probar micrófono y audio en dispositivo, repetir comparación con Glean con servicios reales y comprobar objeciones. No afirmar validación comercial ni audio en vivo.

## 23 diciembre 2026 · Consolidación desplegada en pruebas

Autorización específica recibida. Commit 010efb90b9d085de2648ab694a6d5cff98263944 desplegado puntualmente en dynamic-spirit / studio-pruebas / lucid-consideration. Railway e7c4fd23-40d2-4efd-92db-162b38050508 SUCCESS. Arranque confirmado en 8080. Anterior 692a7a8e-4a72-4721-b3bb-7ccfee57b292. 17/17 pruebas locales repetidas con navegador y proveedores simulados. Sin fusión ni producción. No repetir despliegue. Próximo paso: sesión autenticada para comprobar voz, hilos y comparación Glean con búsqueda consentida, proveedor real y revisión LYRA. Cinco prompts originales pendientes del fundador.
