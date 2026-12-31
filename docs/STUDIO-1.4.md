# Studio 1.4 · Dirección y autonomía supervisada

31 de diciembre de 2026. Partimos de la versión de pruebas 5a72e9e3c. Producción queda fuera del circuito.

## Cómo usarlo

- «Estoy pensando en cambiar Business Scan. ¿Qué opinas?» consulta el código y la dirección estratégica antes de recomendar.
- «¿Qué sabes del Marco Simbiótico MS-Ω / A33?» contrasta la síntesis de la dirección maestra con los extractos disponibles. La síntesis versionada está en services/studio-dialog-direction.js. No se sincronizan todos los chats.
- «Ejecuta las pruebas de Business Scan» corre las tres suites predefinidas sin gastar consultas del modelo. Abre Pruebas para ver los casos.
- «Crea en services/piloto-suma.js una función pura sumar(a,b) y comprueba que 3+2 dé 5» prepara un borrador si hay presupuesto suficiente. Usa 4 o 5 consultas para dejar margen a correcciones. Comprueba Cambios y Pruebas. Guardar en una rama e integrar en pruebas requieren decisiones separadas.
- «¿Dónde nos quedamos?» recupera la última tarea del proyecto. «Enséñame cómo quedó» recupera el borrador más reciente.

## Decisiones y límites

El mandato aprobado de 15/12/2026 distingue la infraestructura URUS, el producto Enterprise y las herramientas internas. Es una fuente de criterio. Las capacidades se verifican aparte. En consultas estratégicas se buscan hasta siete archivos permitidos y se asocian referencias a líneas leídas. Una segunda consulta del mismo proveedor revisa el argumento y corrige la propuesta. Una cita válida no demuestra por sí sola que la interpretación sea cierta. En investigación técnica la segunda revisión requiere presupuesto remanente y acceso al inventario.

El ejecutor de Scan toma las pruebas desplegadas de business-scan, scan-assist y scan-orion. QuickJS ejecuta el código del borrador sobre las dependencias desplegadas con adaptadores mínimos para las pruebas. No hay credenciales, servicios externos ni datos reales. La cobertura no incluye una base real por cliente, el navegador del cliente ni proveedores en producción. Los cambios de los módulos cubiertos se vuelven a probar al aprobar e integrar. Otras tareas conservan los controles específicos, pruebas de funciones puras, sintaxis y revisión. No se ejecutan comandos arbitrarios ni se aprueban publicaciones por chat.

## Cómo verificar

Ejecutar desde la raíz:

    node --test --test-concurrency=2 test/studio*.test.cjs test/business-scan.test.cjs test/scan-assist.test.cjs test/scan-orion.test.cjs

106 casos locales pasaron. El ensayo de navegador local usó Chromium, PGlite y un proveedor simulado. La prueba local del flujo de aprobación usó adaptadores simulados de GitHub y despliegue. No representa una escritura de Studio en GitHub.

En Railway de pruebas, /studio-live-health comunica strategy, scanChecks y engineering. El ensayo de ingeniería por versión está limitado a un borrador en memoria con proveedor real y pruebas independientes de suma, sin capacidad de guardar. previous-run indica que se reservó un ensayo anterior, no certifica su resultado. Para confirmar una entrega desde Studio hay que comparar la rama guardada, el SHA desplegado y la experiencia real en el navegador.
