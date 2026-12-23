# URUS · Dirección maestra y continuidad de ejecución

**Marco Simbiótico MS-Ω / A33 · Josuán Rivera Bayón · Corte del 22 de diciembre de 2026**

Punto de entrada permanente en josuanhub/urus-backend, rama docs/direccion-urus, archivo URUS-MASTER-DIRECTION.md. Leer la última revisión de esta rama al retomar. La rama documental puede contener código antiguo. Comprobar siempre las ramas técnicas antes de trabajar.

## 1. Mandato y alcance de las decisiones

La Dirección Maestra aprobada del 15 de diciembre de 2026 rige la compañía. Esta consolidación incorpora el borrador comercial 1.2 del 22 de diciembre, la propuesta de continuidad del 19, los acuerdos posteriores sobre el diagnóstico y el estado técnico conocido. Guardar este documento no aprueba todas las hipótesis, precios, gastos ni despliegues. Solo Josuán cambia la dirección estratégica. Conservar el historial de decisiones.

**Promesa al cliente: Tu empresa con su propia inteligencia artificial, trabajando para ti y bajo tu control.**

URUS es una compañía de infraestructura de inteligencia simbiótica. Su categoría comercial propuesta es inteligencia empresarial y gobernanza de agentes de IA. Un producto, URUS Enterprise, con capacidades modulares y un entorno privado personalizado por organización. El cliente delega trabajo, fija límites y comprueba resultados. URUS identifica problemas, diseña, construye y opera soluciones bajo supervisión humana.

**Objetivo inmediato:** demostrar con un comprador que existe un trabajo frecuente por el que pagaría y que URUS puede mejorarlo con evidencia. El diagnóstico es la entrada comercial. El primer cierre Enterprise exige una operación útil gobernada y medible. No abrir otra línea de producto para resolver cada petición.

## 2. Qué controla URUS y por qué tendría valor

Un modelo produce análisis o contenido. Un agente utiliza contexto, herramientas y permisos para perseguir un objetivo. Orión coordina especialistas. La organización conserva la autoridad sobre la ejecución. El punto estratégico está entre la intención y la acción en los sistemas conectados. El alcance real se limita a las operaciones que pasan por URUS.

- **RUN** registra objetivo, organización, actor, versión, entradas autorizadas, límites, pasos y resultado.
- **GOVERN** comprueba identidad, rol, herramienta, política, topes, destinatario y autorización antes de ejecutar. Permitir, bloquear o escalar. Vincular la aprobación al contenido exacto y volver a pedirla si cambia.
- **REPLAY** reconstruye lo sucedido sin repetir pagos, envíos, escrituras ni llamadas innecesarias.
- **AUDIT** conserva quién propuso, quién aprobó, qué ocurrió, cuándo y con qué evidencia. El registro resistente a alteraciones es un requisito pendiente de demostrar.

Gobernanza transversal para personas, agentes propios o externos y modelos compatibles. Un registro de texto aprobado no acredita por sí solo control de acciones. A largo plazo interesa ofrecer esta capacidad mediante API, una vez probada dentro del producto.

## 3. Arquitectura de destino

Una plataforma multitenant con interfaz común, identidad visual y módulos configurables. Alta de cada empresa con su espacio, administradores, reglas, fuentes y operación contratada. Compartir código, catálogo, motor de modelos, componentes visuales y actualizaciones generales. Aislar datos, archivos, memoria, índices, políticas, credenciales, tareas, consumo y auditoría en servidor, almacenamiento y herramientas. Validar aislamiento incluso ante accesos directos y procesos en segundo plano. Infraestructura dedicada opcional más adelante.

| Componente | Responsabilidad |
|---|---|
| Enterprise | Entorno del cliente. Inicio y alertas, inteligencia, mapa de empresa, agentes, operaciones, aplicaciones, documentos, indicadores, aprobaciones, auditoría y configuración. Habilitar inicialmente solo lo necesario para el piloto. |
| Core | Razonamiento, modelos, memoria, investigación, herramientas y selección de capacidades. |
| Orión | Coordinar especialistas, contrastar evidencia, resolver discrepancias y comunicar conclusiones. Preservar su chat original. |
| Brain | Espacio privado del fundador para investigación, expedientes, revisión y decisiones. Separar datos personales, Shadow y El Árbol. |
| Business Scan | Nombre de trabajo del diagnóstico. Un único motor de conversación, investigación, análisis y prescripción. |
| World | Entrada pública futura al mismo motor. Conservar invitaciones privadas. Antes de abrir, probar aislamiento de sesiones, límites de costo y abuso, y separación de Brain. |
| Factory | Taller interno que configura módulos reutilizables en Enterprise. Cada empresa conserva sus datos. Reutilizar solo componentes permitidos, con versiones y permisos. |
| Studio | Ingeniería, revisión, pruebas, cambios autorizados, despliegue y verificación. Mantener salvo bloqueos concretos del piloto. |
| Workflows y conectores | Integrar los sistemas existentes y ejecutar operaciones con políticas, límites, seguimiento y recuperación ante errores. |
| Governance | Control transversal durante todo el ciclo. GovTech es expansión institucional futura. |

## 4. Recorrido de una empresa

1. **Comprender.** Identificar la empresa, ubicación, interlocutor y permisos. Confirmar la entidad correcta. Conversar por texto o voz con consentimiento. Evitar entrevistas rígidas.
2. **Investigar.** Buscar web oficial, servicios, mercado, competidores, reseñas y entidades relacionadas. Conservar URL, fecha, fragmento, calidad y contradicciones. Preguntar solo por vacíos importantes. No inferir pérdidas internas por señales públicas.
3. **Diagnosticar.** Cruzar conversación, fuentes públicas y documentos autorizados. Mapear personas, tareas, tiempos, herramientas, transferencias, excepciones y controles. Buscar costos, retrasos, retrabajo, ventas detenidas, dependencia del dueño, experiencia del cliente, riesgos operacionales y uso de IA.
4. **Prescribir.** Ordenar oportunidades por impacto, confianza, costo, esfuerzo y riesgo. Considerar simplificar, eliminar, automatizar o mantener revisión humana. Recomendar una prioridad y explicar qué dato cambiaría la decisión.
5. **Autorizar.** Acordar problema, alcance, fuentes, frecuencia, responsable, presupuesto, límites, criterios de éxito y condiciones de parada.
6. **Construir.** Factory configura el módulo o agente. Studio verifica los cambios y las integraciones.
7. **Verificar.** Probar casos normales, errores, permisos, efectos duplicados, costo y resultado frente a la línea base.
8. **Aprovisionar.** Entregar el espacio privado con usuarios, herramientas y políticas acordadas.
9. **Operar.** Medir volumen, tiempo, errores, costos, bloqueos y utilidad recurrente. Detectar cambios, proponer mejoras, probar y obtener aprobación para cambios sensibles. Conservar reversión y memoria técnica.

### Conocimiento y documentación

Construir progresivamente el Business Model Canvas con segmentos de clientes, propuesta de valor, canales, relaciones, ingresos, recursos, actividades, socios y costos. Cada afirmación debe distinguir lo observado, lo declarado, lo estimado y lo desconocido. El empresario puede corregir la interpretación.

Primeros formatos previstos: Excel, CSV y PDF. Después Word, imágenes con OCR y audio autorizado. Registrar archivo, hoja, celda o página, fecha y origen. Validar formatos y totales, evitar ejecución de macros, tratar documentos como datos, minimizar información sensible y acordar retención y envío a proveedores. No aceptar expedientes confidenciales reales hasta validar permisos y aislamiento. La función de adjuntar de otro módulo no demuestra análisis documental en Scan.

## 5. Orión y los nueve perfiles originales

| Perfil | Función empresarial propuesta | Evidencia actual |
|---|---|---|
| ORION | Coordinar, sintetizar y conversar | Síntesis observada |
| AURION | Estrategia y lógica | Consultado en vivo |
| MIRA | Personas y adopción | Consultado en vivo |
| VORLAN | Organización y responsabilidades | Consultado en vivo |
| KAIOS | Alternativas y oportunidades | Catálogo |
| SINDRA | Experiencia y comunicación | Catálogo |
| DEX | Viabilidad e ingeniería | Catálogo |
| REX-4 | Datos, estructura y cálculos | Catálogo |
| LYRA | Documentación, evidencia y propuestas | Catálogo |

El controlador marca los nueve como activos. Solo tres especialistas tienen selección e instrucciones propias visibles en esa ruta. Completar los cinco restantes con instrucciones, herramientas, límites y pruebas. No confundir estos perfiles con los roles de Studio. Convocar solo los necesarios por caso, limitar rondas y costo, contrastar resultados y escalar discrepancias. El ciclo de dos rondas observado no demuestra operación autónoma continua. Scan todavía consulta al modelo por separado. Falta conectarlo a Orión.

## 6. Entrega comercial y experiencia visual

El dueño debe poder explicar cómo funciona su empresa, dónde pierde valor y cómo operaría mejor. La conversación privada usa la identidad oscura de URUS, acentos dorados, esfera de Orión, voz, texto y evidencia visible. Dirección visual propuesta, aún sin implementar por completo. Informe institucional claro, tipografía legible, verde petróleo, acentos dorados y mapas específicos de la empresa. PDF de seis páginas con anexos opcionales.

1. **Resumen ejecutivo.** Decisión, hallazgo principal, evidencia y prioridad.
2. **Operación actual.** Canvas resumido y mapa visual con responsables, fuentes, tiempos y cuellos de botella.
3. **Puntos ciegos.** Hallazgos documentados, costos, riesgos y automatizaciones posibles. Buscar tres si la evidencia lo permite, sin inventar hallazgos.
4. **Impacto económico.** Línea base, supuestos, sensibilidad, costo inicial y recurrente, valor neto y plazo de recuperación. Separar ahorro monetario, capacidad liberada e ingresos potenciales.
5. **Operación optimizada.** Comparación antes/después, esquema de la herramienta, maqueta personalizada, controles, aprobaciones y trazabilidad. Identificar cualquier prototipo conceptual.
6. **Propuesta y piloto.** Alcance, exclusiones, entregables, responsables, inversión, calendario, métricas, criterio para continuar o detenerse y autorización.

Una maqueta explica la intervención. Un prototipo funcional procesa datos de prueba. Un piloto trabaja con un proceso real autorizado. Hoy Scan prepara un encargo editable para Factory. Falta validar la calidad de construcción, integración y seguridad antes de prometer una plataforma lista.

### Caso ficticio reproducible · Taller Norte

120 cotizaciones al mes × 20 minutos = 40 horas. Buscar tarifas consume 19 minutos por caso, 38 horas mensuales y 95 % del tiempo. El copiado consume 1 minuto. Se declararon cuatro precios desactualizados detectados antes del envío. No hay pérdida de ventas demostrada. La primera hipótesis de automatizar el copiado cambia al conocer la distribución del tiempo.

Probar una lista vigente, preparar el borrador y exigir revisión del encargado. Al bajar hipotéticamente a 8 minutos por caso se liberarían 24 horas mensuales. A $25/h serían $600 de capacidad al mes. Menos $150 mensuales de servicio y $900 de implementación, el valor neto teórico del primer año es $4,500 y la recuperación teórica es de dos meses. A 16 minutos por caso serían 8 horas mensuales y un balance de −$300 el primer año. Las cifras son ilustrativas. Comparar tres casos iniciales y ampliar la muestra antes de generalizar. Bloquear el envío si falta autorización. Registrar errores además de minutos.

## 7. Estrategia comercial y validación pendiente

Diagnóstico contratable por separado → implementación de una prioridad → servicio recurrente Enterprise. La mensualidad se justifica con trabajo útil y resultados medibles. Segmento y precios abiertos. Cotizaciones es una hipótesis. Otros candidatos son protocolos, facturas, propuestas de agencia e inventario. No asumir el problema por el sector ni inventar datos de un prospecto.

Hipótesis de precio en USD mencionadas en la conversación: diagnóstico $350–1,500, implementación $1,500–7,500, mensualidad $299–999 para empresas pequeñas y desde $1,500 para operaciones complejas. Evaluar hasta tres diagnósticos iniciales gratuitos o subvencionados a cambio de retroalimentación y permiso separado para documentar resultados. Ningún rango acredita demanda o margen. Presupuestar consumo, soporte y trabajo humano antes de cotizar.

**Propuesta breve para una reunión:** «Muéstrame un proceso que te esté costando tiempo o dinero. Vamos a identificar dónde se atasca, qué vale corregirlo y qué puedes delegar sin perder el control. Te entrego el diagnóstico y tú decides si probamos la solución». Pedir un caso anonimizado, una medida inicial y una siguiente cita. Usar la narrativa El punto ciego en conferencias. Preservar el enfoque de fundador.

**Simulación solicitada, pendiente.** El antecedente recuperado es MiroFish con 40 perfiles sintéticos de Puerto Rico para comparar discursos. No demuestra demanda. Para evaluar la oferta comparar diagnóstico pagado, diagnóstico subvencionado y piloto directo con los mismos perfiles. Registrar objeciones, confianza, precio, urgencia, intención de compartir datos y disposición a contratar. Contrastar con compradores reales y un compromiso observable. Si nadie aporta un caso o acepta un siguiente paso, revisar la oferta antes de añadir funciones.

## 8. Estado comprobado y límites

| Referencia | Evidencia y límites |
|---|---|
| main · e441aaa863a680a4e7ef30c7d7e05382f86e532d | Referencia GitHub comprobada. Captura anterior de producción coincide. Sin nueva validación funcional de producción. |
| studio/integracion-04 y studio/despliegue-pruebas · 5f049ecb2137bfcf3bd946286aca23c886518e71 | GitHub y último despliegue Railway SUCCESS en dynamic-spirit / studio-pruebas / lucid-consideration. |
| A · 982187b, bb53d5b y 5f049ec | Corrección de proveedor, tablas de mensajes y auditoría en pruebas. OpenAI devolvió 429. DeepSeek respondió en vivo con tres especialistas, dos rondas y message_approved. Respaldo OpenAI comprobado con simulación local, disponibilidad real pendiente. |
| B · 172741e y siguientes | En Brain de pruebas hubo dos turnos, cambio de hipótesis, guardado y reapertura del caso ficticio QA 5f049 v1. Hay búsqueda opcional y registro de referencias. Investigación autónoma, análisis integrado de Excel y coordinación multiagente pendientes. |
| C/D · studio/revision-informe-cd-20261222 · ec0467abe8503a29d793e94d27626d8b208eadf8 | Resumen económico y vista de presentación en revisión. Prueba previa local con respuesta simulada a 390 y 1280 px. Los cambios locales posteriores de diseño institucional no se consideran publicados. Las imágenes de seis páginas son referencias. |
| Verificación local del corte | 18/18 en cuatro archivos de pruebas de proveedores, Orión, Scan y asistencia. Se cotejaron con GitHub las pruebas, controlador, gateway, Scan y selector. No equivale a la suite completa, aislamiento ni aceptación de clientes. |

Rutas para retomar: [Brain de pruebas](https://lucid-consideration-studio-pruebas.up.railway.app/brain/), [revisión C/D](https://github.com/josuanhub/urus-backend/tree/studio/revision-informe-cd-20261222), [Orión original](https://github.com/josuanhub/urus-orion-ui), [registro técnico](https://github.com/josuanhub/urus-backend/blob/studio/integracion-04/URUS-REGISTRO.md). Revisar routes/controllers/moltbook.controller.js, routes/moltbook.routes.js, urus-core/analysis-provider.js, urus-core/scan.js, public/brain/scan.js, public/brain/scan.css y services/brain-factory.js. Revisar la Factory original y decision-scan antes de duplicar capacidades. Ejemplo histórico de Starbucks sin confirmar.

Studio 1.1 conserva el antecedente de coordinación compuesta. Hubo una investigación de Scan con inspección local parcial por límite de IA. No dar por cerrados los perfiles personalizados de Studio, historial remoto de Railway, REPLAY completo, respaldo recuperable ni pruebas de restauración sin evidencia específica. Mantener separado el registro técnico de la estrategia.

## 9. Nueve hitos de trabajo, dos cierres comerciales

Los hitos organizan trabajo técnico. La conversación con un comprador puede ocurrir ahora. Estimaciones históricas orientativas de esfuerzo, sin compromiso de entrega ni equivalencia en créditos.

| Hito | Criterio verificable | Estado | Horas iniciales |
|---|---|---|---|
| 1. Dirección | Documento único recuperable y versionado | Este documento | 1–2 |
| 2. Agentes | Nueve perfiles con selección, pruebas y límites | Parcial | 4–8 |
| 3. Fuentes | Web, documentos y Canvas trazables | Parcial | 8–16 |
| 4. Orión + Scan | Deliberación integrada demostrable | Pendiente | 4–8 |
| 5. Informe | Seis páginas descargables y propuesta con evidencia | Parcial | 5–10 |
| 6. Interfaz | Experiencia profesional probada en móvil y escritorio | Parcial | 6–12 |
| 7. Cliente | Diagnóstico revisado con comprador y resultado comercial registrado | Pendiente | 4–8 |
| 8. Factory | Un prototipo verificable para el piloto acordado | Pendiente | 8–20 |
| 9. Enterprise | Una operación repetible, aislada y gobernada | Pendiente | 20–50 |

Suma original 60–134 h. Es una referencia anterior a la medición del trabajo pendiente. El riesgo de retrasar la venta por ampliar el alcance queda registrado por petición del fundador.

**Cierre 1 · diagnóstico comercial.** Una empresa real confirma el mapa, la evidencia y la prioridad. Recibe el informe con la incertidumbre explícita y una propuesta que puede aceptar o rechazar. Registrar si pagó, solicitó piloto o rechazó y por qué. No exigir completar todos los módulos para presentar el caso.

**Cierre 2 · Enterprise.** Conocimiento privado, un agente útil y una operación real. Demostrar bloqueo efectivo, aprobación, ejecución única, auditoría y reconstrucción sin repetir efectos. Probar dos modelos sujetos a las mismas políticas y dos organizaciones aisladas. Medir antes y después con el cliente y revisar la utilidad recurrente.

## 10. Horizonte y protocolo para futuros chats

Puerto Rico como punto de partida y Latinoamérica como horizonte. La hoja 2027–2036 y aspiración de valoración de $1,000 millones son escenarios sin validar. Referencias como Palantir orientan la ambición. GovTech, marketplace, API externa, despliegues dedicados y nuevas versiones de Studio quedan en reserva. MASTERCORE y Blueprint conservan su contexto histórico. No desplazan Enterprise. Conferencias y demostraciones son canales de adquisición.

Antes de proponer un cambio, comprobar si contribuye a Enterprise, aprovecha lo existente, pertenece a la fase activa y puede demostrarse. Si no cumple, dejar en reserva hasta decisión expresa. No crear otro motor Scan, CRM paralelo ni reemplazar el chat original de Orión.

**Al retomar:** leer este archivo en docs/direccion-urus y el registro técnico. Comparar ramas, cambios locales y despliegue. Distinguir decisión aprobada, hipótesis, prueba local y evidencia real. Mantener la dirección salvo aprobación expresa del fundador. No deducir permiso de despliegue ni de cambios en producción por la existencia de este documento.

**Próxima conversación:** decidir si la primera oferta merece una prueba comercial. Recuperar o diseñar la simulación, contrastar con un comprador y elegir un proceso. No ampliar alcance automáticamente. La instrucción actual termina al guardar y verificar la documentación.

Al cierre de cada sesión con cambios autorizados, actualizar este mismo archivo y enlazar evidencia técnica con fecha, rama, commit, entorno, pruebas, resultados, pendientes, riesgos y siguiente decisión. No incluir secretos ni expedientes privados. La continuidad depende de que el siguiente chat tenga acceso al repositorio y lea esta referencia.

## 22 diciembre 2026 · Business Scan B2

[Relevo operativo y plan completo](URUS-SCAN-CONTINUIDAD.md). Railway studio-pruebas SUCCESS e10ab628348bc071457021cae165826bc828f8ca. 17 pruebas locales y 8 recorridos con servicios simulados. Falta validar citas e IA con sesión real antes de B3. Aceptar mejoras y nuevas capacidades sin imponer sector. Mantener producción intacta.

## Corrección B2 · Identidad de la empresa · 22 diciembre 2026

Commit 678e4adb269991b36a0eced6c2ab897db3d95633 en studio/despliegue-pruebas. Sustituye e10ab6283 para continuar. La captura de URUS en Arecibo mostró homónimos extranjeros y una universidad. Ahora se exige nombre y ciudad o nombre y dominio aportado. Es un filtro textual conservador que puede omitir fuentes válidas o dejar coincidencias ambiguas. El usuario confirma las fuentes. Sin coincidencias se entra directamente a la conversación sin atribuir datos web. También se pueden omitir los resultados. 18 pruebas Node y 12 recorridos Chromium simulados, incluidos cuatro de entrevista sin fuentes hasta las seis hojas. Falta verificar con el proveedor real en sesión autenticada. Producción intacta.
Railway SUCCESS confirmado. [Continuidad](URUS-SCAN-CONTINUIDAD.md).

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

## 23 de diciembre de 2026 · Qué terminar para entregar Enterprise

Se conserva la identidad y la promesa del apartado 1. El fundador reafirma que el empresario no desarrolla aplicaciones ni configura agentes. Describe qué quiere resolver o crear. URUS entiende el negocio, detecta necesidades, recomienda mejoras con evidencia y explica coste, alcance y permisos antes de incorporar capacidades. El empresario decide y verifica. La personalización proviene de fuentes, memoria, reglas, roles e integraciones autorizadas por organización. No prometer conocimiento total ni entrenamiento de un modelo exclusivo.

**Objetivo de entrega propuesto.** Que el dueño reciba un espacio privado ya configurado, converse con su IA y delegue un trabajo recurrente completo, con un resultado verificable y control humano de excepciones. Medir tiempo, errores, bloqueos, coste y uso repetido. La expansión comienza después de comprobar utilidad. Conservar los criterios técnicos de cierre anteriores.

**Venta directa.** El fundador puede presentar el producto y hacer una incorporación asistida. Hunter y Scout complementan la adquisición. Business Scan puede ser diagnóstico independiente o parte de la incorporación. Usar el mismo motor para investigar, escuchar en lenguaje libre, preguntar solo por vacíos y elaborar el Business Model Canvas con hechos e hipótesis. El dueño corrige el mapa. Acordar el primer trabajo, autorizar fuentes, configurar el espacio y verificar el resultado con el comprador. Brain permanece privado. Factory y Studio se usan internamente según necesidad.

**Hipótesis comercial, aún en exploración.** Comparar una oferta de $1,000 USD al mes por empresa con incorporación incluida y otra con implementación separada. Delimitar un trabajo, volumen, soporte, integraciones y automatizaciones contratadas. Medir coste de incorporación, operación y margen. Las modificaciones propuestas por URUS se cotizan y cobran aparte. El precio, el sector y el primer trabajo siguen abiertos. No presentar la plataforma como lista para operar toda la empresa.

El protocolo de Miro y Figma y la evidencia técnica quedan en URUS-SCAN-CONTINUIDAD.md, entrada del 23 de diciembre. Esta nota registra decisiones y propuestas. No autoriza cambios de código ni despliegues.

### 23 de diciembre de 2026 · Aclaración comercial del fundador

El dueño utiliza su IA y las automatizaciones contratadas. Puede solicitar mejoras y decidir sobre propuestas. No edita ni desarrolla el software. Las modificaciones que propone URUS son de pago adicional. URUS presenta alcance y precio antes de construir. La autorización de una tarea cotidiana no equivale a aceptar una cotización. Tras la aceptación comercial, URUS implementa, verifica y activa el cambio con los permisos acordados. El importe mensual y la modalidad de cobro de las ampliaciones siguen por validar. Este flujo comercial es el objetivo, no una capacidad ya verificada.

### 23 de diciembre · Cierre de conversación y decisión pendiente de precio

Se mantiene la definición del apartado 1. El objetivo comercial es una plataforma compartida con un espacio privado por organización. La configuración, fuentes, políticas, agentes, conectores y automatizaciones evolucionan por empresa. El empresario delega, comprueba y autoriza. URUS recomienda y realiza las modificaciones de pago. El fundador vende directamente sin esperar a Hunter ni Scout.

El fundador cuestiona absorber la integración dentro de $1,000 al mes. Para la próxima prueba comercial separar (1) puesta en marcha e integración inicial, (2) mensualidad por operación, soporte y uso contratado y (3) modificaciones y ampliaciones de pago previamente cotizadas. Esta propuesta sustituye como punto de partida la hipótesis de incorporación incluida. No fijar tarifa, permanencia ni cobro automático. $1,700 mensuales durante 12 meses es una referencia aportada por el fundador, sin verificar alcance ni comparabilidad. Comparar coste total del primer año y margen con horas de implantación, soporte, proveedores, consumo y mantenimiento. Separar una corrección de funcionamiento contratado de una capacidad adicional.

La incorporación debe concluir con un trabajo útil que el dueño pueda repetir y medir. Validar frecuencia, coste actual, responsable, autoridad de compra y voluntad de pago. La primera entrega y el protocolo Miro/Figma siguen en URUS-SCAN-CONTINUIDAD.md. Studio 1.1 se considera utilizable según URUS-REGISTRO.md en studio/pruebas. Studio 1.2 queda en espera salvo bloqueo concreto o decisión explícita. No confundirlo con el borrador comercial 1.2.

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
