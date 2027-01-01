# URUS Studio 1.8 · Cierre operativo

## Uso y decisión de cierre

Studio se limita a studio-pruebas. Conserva la rama studio/integracion-04 para trabajo y studio/despliegue-pruebas para Railway. Producción queda fuera.

1. Entra en tu proyecto. Elige la voz encima de la caja de texto y pulsa Probar voz. Auto prefiere Google en español, después voces masculinas reconocibles por nombre. La lista y el timbre dependen del navegador. Una elección manual se conserva en ese navegador.
2. Conversa o pide una investigación. Para cambios usa Preparar cambio. En Actividad abre Autonomía para ver intentos de IA, herramientas, archivos, citas pendientes y comprobaciones. Los trabajos anteriores o especiales sin contadores se identifican como tales.
3. En Cambios revisa todos los archivos y en Pruebas comprueba el alcance. El HTML candidato se verifica con JavaScript desplegado. Las pruebas con dependencias simuladas no acreditan integraciones en vivo.
4. Aprueba la rama únicamente tras revisar el borrador. Integrar en pruebas requiere una segunda decisión. Espera coincidencia del commit y verifica servidor, navegador y resultado específico. Evalúa cada entrega antes de desplegar la siguiente.
5. En Actividad abre Cierre y registra una vez cada uno de diez encargos reales consecutivos, incluidos los fallidos. Excluye ensayos, consultas de cortesía y demostraciones. Logrado exige verificación del operador y ejecución independiente de Codex. Un borrador pendiente no cuenta. El registro usa las diez últimas evaluaciones de Studio, globales entre proyectos, sin exponer su contenido. Si no llega al umbral, conserva los resultados y corrige únicamente el impedimento observado.

La meta es ocho éxitos de diez, con al menos una mejora visual, un cambio multiarchivo y una corrección de servidor. Confirma además continuidad entre sesiones, recuperación funcional, verificación posterior, aprobación del 100 % de escrituras y cero cambios en producción. El contador mide resultados declarados y no certifica por sí solo estos controles. Al cumplirlos, congela la expansión 30 días y utiliza Studio para Enterprise.

## Arquitectura y límites

- studio-engineering monta las rutas protegidas de encargos, aprobación, integración y evaluación. El SHA y el hash vinculan la propuesta al contenido revisado. Las protecciones de escritura originales siguen vigentes.
- studio-dialog-operations mide las invocaciones al adaptador de generación por encargo, incluidos errores. No mide tokens facturados ni reintentos HTTP internos. Las lecturas corresponden a archivos solicitados directamente, no a todos los elementos del índice. La cifra de comprobaciones corresponde al resultado registrado. Las referencias de índice y las citas que faltan son medidas distintas.
- El panel lee métricas del servidor. REPLAY oculta totales finales al navegar por eventos anteriores. Los contadores están en memoria durante el encargo y se guardan en PostgreSQL al terminar. Un proceso interrumpido puede carecer de métricas. La migración añade dos columnas JSONB opcionales a studio_engineering_jobs.
- Los seguimientos automáticos consultan hasta tres tareas técnicas del proyecto y priorizan hasta seis rutas previas. Las notas históricas son contexto. Se usa el catálogo actual antes de releer. El motor busca hasta tres archivos adicionales cuando el lector identifica lagunas concretas sin selección explícita. Las citas se comprueban por ubicación y se reconstruyen si queda presupuesto. La línea por sí sola no demuestra la interpretación.
- Los presupuestos de generación incluyen coordinación y revisión. Usa cuatro consultas para una edición directa con posible rechazo y cinco si también debe coordinar. No se guarda automáticamente al agotar el límite.
- studio-live ejecuta comprobaciones limitadas en el entorno de pruebas. continuity prueba dos solicitudes con recuperación de contexto por HTTP. pair ejecuta dos funciones de ensayo en QuickJS tras la propuesta de DeepSeek. Ninguna cuenta para los diez encargos.

## Recuperación

Consulta /studio-live-health, compara el SHA con las dos ramas y revisa los eventos de la tarea. Si hay un fallo de despliegue, conserva la evidencia y vuelve a desplegar en studio-pruebas la revisión estable 49aa62684f53757e6f82222d6c89d5ccb1837e7a mediante una reversión revisada. Evita sobrescribir ramas o borrar columnas. Comprueba base, GitHub, REPLAY, acceso y navegador. No reenvíes a ciegas una integración pendiente. No incluyas credenciales en informes ni repositorios.

Para repetir la batería local con las dependencias del proyecto instaladas ejecuta

```sh
node --test test/studio*.test.cjs test/business-scan.test.cjs test/scan-assist.test.cjs test/scan-orion.test.cjs
```
