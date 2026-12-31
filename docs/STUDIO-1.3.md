# Studio 1.3 · Conversación y continuidad

31 de diciembre de 2026 · Solo pruebas. Base de retorno de 1.2 en GitHub `2f9c9d098`.
Ramas de integración y despliegue en Railway: `studio/integracion-04` y `studio/despliegue-pruebas`.

## Guía para el operador

1. «Estoy pensando en cambiar Business Scan. ¿Qué opinas?» abre una conversación. El coordinador pide una recomendación breve, un riesgo y un criterio para decidir. La calidad de la recomendación varía con el modelo.
2. «Investiga cómo funciona y qué falta» reutiliza el objetivo. Comprueba las fuentes citadas y si el resultado es solo una inspección local. Leer archivos no acredita que el flujo funcione.
3. «Dale, hazlo» necesita una acción concreta previa. Si falta, Studio pide precisión. Preparar un borrador no autoriza guardarlo, integrarlo ni publicarlo.
4. «Enséñame cómo quedó» recupera el último borrador disponible del proyecto o la tarea más reciente si no lo hay. Revisa el identificador, los archivos y las comprobaciones. La vista puede ser HTML, una simulación o solo código. La versión de Railway corresponde al despliegue activo.
5. «¿Dónde nos quedamos?» recupera la última tarea del proyecto. Puedes usar los accesos de bienvenida y pulsar Enviar.

## Alcance de la memoria

El historial de la pestaña sigue en sessionStorage. La consulta autenticada GET /v1/os-brain/engineering/resume?project=GENERAL reconstruye un contexto limitado desde los trabajos. El servidor conserva hasta ocho turnos de contexto por consulta y recorta cada texto a 1000 caracteres. No es una transcripción completa. Limpiar el chat no elimina la auditoría. La separación por proyecto organiza tareas del operador y no equivale a aislamiento entre clientes.

La columna opcional dialog_project se añade al inicializar el esquema de ingeniería de pruebas. No se asigna un proyecto por conjetura a registros anteriores. Se pueden consultar desde Actividad. La recuperación es explícita y no repite inferencias, aprobaciones ni escrituras en GitHub.

## Verificación

- Ejecutar node --test test/studio*.test.cjs. En el entorno local pasaron 78 pruebas, incluidas cuatro nuevas con respuestas controladas.
- Chromium local con Express y PGlite, sesión de operador, propuesta de ejemplo y proveedor simulado. Se comprobó aislamiento de la consulta por proyecto, rechazo sin credenciales, recuperación desde otro contexto de navegador y vista del borrador a 390 y 1280 px después de conversar.
- En pruebas, /studio-live-health muestra release y dialog. El control dialog usa el coordinador con DeepSeek, prueba la pregunta de opinión, la investigación contextual y la aclaración sin objetivo, y consulta la ruta de recuperación autenticada. No ejecuta una edición real ni demuestra el guardado autónomo desde Studio.
- La autonomía de escritura y la ejecución de aplicaciones completas siguen fuera de esta fase.
