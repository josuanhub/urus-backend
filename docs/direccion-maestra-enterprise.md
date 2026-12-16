# URUS Enterprise · Dirección maestra y orden de ejecución

16 de diciembre de 2026 · MS-Ω / A33 · Rama exclusiva de trabajo `studio/pruebas`

**Estado** — Dirección aprobada. El diseño técnico del entregable 1 es una propuesta pendiente de autorización. Este documento no certifica implementación ni habilita producción.

URUS desarrolla infraestructura de inteligencia simbiótica empresarial. Cada organización recibe un único entorno privado URUS Enterprise. Las capacidades se incorporan a ese entorno bajo autorización, a solicitud del empresario o por recomendación proactiva de URUS. La oferta contempla implementación inicial, membresía y ampliaciones. Véase [continuidad empresarial](enterprise-continuidad.md). Esta dirección prevalece sobre límites provisionales de versiones anteriores.

## Orden obligatorio

El fundador prueba personalmente cada entregable y acepta o rechaza el resultado antes de iniciar el siguiente. Conservar Core, Brain, los nueve perfiles y sus instrucciones, las invitaciones privadas y RUN · GOVERN · REPLAY · AUDIT. Mantener producción intacta. No introducir CRM, Lead Flow ni Lovable.

1. **Inteligencia empresarial y workflow de Business Scan.** Entregar un expediente verificable, conversación contextual y propuesta propia de la empresa, utilizables en pruebas privadas.
2. **World comercial.** Entrada pública independiente por enlace o QR, móvil y escritorio. Recuperar el planeta y las referencias visuales originales. Nombre, empresa y país o municipio. Mostrar descubrimientos antes de la entrevista, conversar por voz o texto y permitir solicitar reunión o implementación. Verificar separación de orígenes, sesiones, permisos, protección contra abusos, privacidad, retención y gasto antes de abrir. Brain conserva investigación estratégica, reuniones en vivo con controles del fundador, expedientes, invitaciones, revisión, autorización y supervisión. Ambas interfaces usan el mismo motor.
3. **Ejecución empresarial.** Transferir la prescripción versionada y aprobada a Factory. Studio resuelve ingeniería. Workflows opera eventos, condiciones, acciones, programación, conectores y aprobaciones. Revisar seguridad y compatibilidad de cada capacidad heredada antes de reutilizarla. Verificar operaciones reales, persistencia, manejo de fallos y reversión.
4. **Primer Enterprise operativo.** Entregar un entorno con identidad estable, usuarios, permisos, datos, documentos, memoria, inteligencia, aplicaciones, conectores y procesos autorizados. Probar acceso multidispositivo, aislamiento entre organizaciones y evolución sin duplicar el entorno.

## Entregable 1 · Plan técnico propuesto

### Contrato y aislamiento

- Conservar las rutas de World y los identificadores de sesión, expediente y ejecución existentes. Agregar versiones del conocimiento y referencias de evidencia en PostgreSQL mediante cambios aditivos. Las sesiones previas deben seguir abriendo. No unir empresas automáticamente por parecido de nombre.
- En `urus-core/world.js`, `routes.js`, `master.js` y `memory.js`, resolver en el servidor un contexto restringido por expediente, finalidad, actor y permisos. El motor empresarial queda excluido de la memoria personal del fundador, incluso en reuniones. Mantener notas estratégicas en una vista privada separada. Fallar de forma cerrada si falta el contexto. Aplicar permisos antes de recuperar datos, antes de cada herramienta y antes de presentar resultados.
- Conservar fuentes, pasajes, fechas, procedencia, entidades y vínculos tipificados, hechos declarados, contradicciones, hipótesis, vacíos, procesos, decisiones y propuestas. Guardar historial de revisiones y marcar conclusiones sustituidas. Recuperar por entidad, proceso y pregunta, incluyendo siempre restricciones, evidencia contraria y dudas vigentes. No depender de una única referencia ni volcar el expediente completo en cada llamada.

### Ejecución y decisiones

- Incorporar una habilidad de investigación empresarial en `registry.js`. Extender `master.js` y `loop.js` para planificar, ejecutar, observar, evaluar y replanificar con el estado recuperado. Conservar el motor general de Brain. Reemplazar las rondas de búsquedas prefijadas en `world-research.js` por acciones elegidas según vacíos y pistas. Validar cada acción en el servidor.
- El perfil 01 coordina. 07 investiga y extrae. 05 modela negocio y dependencias. 06 prescribe. 08 contrasta. 09 supervisa políticas junto a controles deterministas. 02, 03 y 04 intervienen cuando la propuesta requiere revisar arquitectura, viabilidad técnica y experiencia de uso. Registrar solo intervenciones ejecutadas. No crear agentes.
- Utilizar `Tools.run` en `tools.js` con lista de capacidades autorizadas, búsqueda, lectura de páginas públicas, enlaces, documentos y otras fuentes pertinentes. Comprobar formatos, límites, procedencia, duplicados y redirecciones. Tratar contenido externo como datos sin autoridad. No sortear restricciones de acceso. Ampliar una herramienta solo ante una limitación reproducible.
- Cada evaluación decide entre investigar otra pista, contrastar, corregir, preguntar, prescribir o cerrar con cobertura parcial. Valorar identidad, independencia de fuentes, vigencia, incertidumbre material y costo adicional. Separar propiedad, dirección, marca, sucursal, proveedor y alianza. Una cita literal por sí sola no prueba la relación.
- En `scan-factory.js` y el adaptador de World, sustituir preguntas fijas, detección por frases y recomendaciones por palabras clave. Una respuesta de desconocimiento abre una investigación si existe una pista pública viable y presupuesto. Si el dato es interno, explicar el límite y proponer una validación concreta. Eliminar los escenarios prefabricados de `public/brain/world-session.js` del recorrido evaluado. Presentar resultados del motor en las vistas actuales, sin rediseño comercial.
- La prescripción vincula evidencia, proceso, posible fricción, alternativas, intervención, dependencias, responsable, permisos, indicador, método de medición y criterio de éxito. Distinguir estimaciones, cifras aportadas y resultados medidos. Entregar conclusiones parciales útiles sin obligar a responder una cuota de preguntas. No construir ni ejecutar acciones externas.

### Gobernanza y recuperación

- **RUN** registra ejecución, rol, versión, herramienta, fuente, resultado y duración. **GOVERN** limita herramientas, concurrencia, tiempo, consultas, tokens y gasto por expediente y acumulado. Reservar costo antes de llamar y conciliar con uso observado. Bloquear si no existe un límite fiable.
- **REPLAY** reconstruye los eventos y versiones guardadas sin repetir llamadas ni cargos. **AUDIT** permite rastrear cada afirmación, revisión y propuesta hasta las fuentes o declaraciones correspondientes, sin exponer credenciales ni notas privadas.
- Persistir progreso tras cada acción. Usar claves de idempotencia, exclusión de acciones simultáneas y reintentos acotados. Si una llamada externa queda en estado incierto, comprobar su estado antes de repetirla o dejarla pendiente. Mostrar qué faltó cuando se agota el presupuesto.

## Aceptación del entregable 1

1. Congelar la versión antes de la prueba. Arecibo Home Design y dos empresas de otros sectores elegidas por el fundador después de congelar. Expedientes limpios sin informes previos, pistas manuales, investigación de Codex ni datos específicos en instrucciones. Registrar entradas, versión y presupuesto.
2. Ejecutar desde Brain con nombre y ubicación. Verificar identidad o desambiguación, plan adaptado, primeras conclusiones sin entrevista, seguimiento de una pista nueva y contraste de fuentes independientes. Demostrar extracción real de una página y de un documento cuando estén disponibles. Si falta material, completar esa prueba con otro caso real.
3. Abrir la fuente de cada afirmación decisiva. Cero atribuciones de propiedad sin respaldo. Comparar con la información reservada del fundador solo después de cerrar el informe. Evaluar omisiones y clasificar lo no verificable.
4. Probar desconocimiento, una corrección del empresario, contradicción y reanudación. Exigir nueva ejecución trazable si el vacío es investigable. Verificar que una corrección cambia el expediente y las conclusiones afectadas sin repetir preguntas.
5. Exigir una propuesta específica y medible por caso con evidencia suficiente. Si es insuficiente, documentar el vacío y ampliar el conjunto de prueba para demostrar prescripción. Rechazar propuestas intercambiables o beneficios inventados.
6. Verificar aislamiento de dos expedientes, memoria privada, límites, fallos de proveedor, interrupción, reanudación, ausencia de duplicados y reproducción sin cargos. Separar pruebas controladas de resultados con fuentes reales.
7. Entregar versión desplegada en pruebas, acceso privado, informe, fuentes, historial, costo y limitaciones por caso. El fundador realiza una prueba propia y registra su decisión. Las respuestas HTTP, los perfiles cargados y las pruebas simuladas no sustituyen esta aceptación.
