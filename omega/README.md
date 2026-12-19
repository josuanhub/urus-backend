# MS-Ω / A33 · Fase 1
Servicio privado para una persona. Raíz /omega, Node 22+, npm ci y npm start. Requiere DATABASE_URL de pruebas, OMEGA_PASSWORD aleatoria de 20 caracteres o más, OPENAI_API_KEY, DEEPSEEK_API_KEY y TAVILY_API_KEY. HTTPS obligatorio. Una réplica. Las sesiones caducan en 12 horas o al reiniciar. SMOKE_A33=1 hace tres consultas sintéticas facturables por arranque, mantener apagado en uso normal.
 
PostgreSQL usa el esquema omega_a33. No migrar conversaciones de otros servicios. Limitar el rol al esquema antes de pasar a producción. Respaldar con pg_dump -n omega_a33 y ensayar pg_restore en una base vacía. Para retirar el servicio, desconectarlo sin eliminar datos.
 
El modelo recibe los últimos ocho intercambios del hilo, las 25 notas más recientes, el adjunto del turno y extractos cuando se busca. Tavily recibe solo la consulta específica. Los enlaces son resultados, no verificación automática. El dictado depende del navegador y su proveedor. Las respuestas pueden reproducir contenido de notas y adjuntos. Eliminar también los hilos afectados para retirarlo del historial. El borrado no cubre copias de respaldo o retención de terceros.
 
CHROME=/ruta/al/chromium npm test ejecuta Playwright + PGlite con un modelo de prueba. Pruebas manuales: pedir una lectura sin datos y verificar que no inventa mediciones, pedir que discrepe de una hipótesis, comprobar que un adjunto no puede autorizar memoria. Las tablas de predicciones, ejercicios y revisiones quedan reservadas. Sin cron ni cambios autónomos en esta fase.

## Fase 2
Menú → Evolución y entrenamiento. Se guardan por confirmación las reflexiones (una por fecha de Puerto Rico), las perspectivas de identidad, los retos, las predicciones y los registros de las diez dimensiones. Eliminar registros no borra conversaciones. Las comparaciones describen proporciones autoinformadas. Los retos suben o bajan un nivel entre 1 y 5 según el último cierre. Las predicciones se contrastan manualmente. No hay alarmas ni reversión automática de estrategia.

La selección de especialistas es por tarea. Las consultas usan el modelo seleccionado, con hasta cuatro especialistas en paralelo, revisión de discrepancias y una corrección máxima. Ver participación muestra llamadas completadas o fallidas, no razonamiento privado. Las consultas externas se limitan al texto que el usuario escribe para Web. npm test ejecuta las pruebas de integración en PGlite y luego Chromium. No ejecutar las pruebas con datos personales.

## Fase 3
Seguimiento y estrategias guarda recomendaciones de turnos especializados cuando se puede extraer un plan, junto a la versión vigente. Cualquier respuesta admite seguimiento manual. La revisión es una llamada nueva de DeepSeek sobre la propuesta y el resultado autoinformado, sin modificación de pesos. Un cambio de estilo o una restauración crea una versión limpia. Se aplican hasta cuatro lecciones por versión. Eliminar el hilo borra sus evaluaciones. El archivo de exportación privado contiene datos personales sin cifrar.

Los avisos se activan en Seguimiento. El proceso de servidor revisa cada cinco minutos la hora de Puerto Rico, con una sola publicación por franja. Los balances usan períodos móviles de 1, 7, 30, 90 y 365 días. Solo bandeja interna. Sin servicio activo no hay ejecución. Reiniciar conserva historial y política, no sesiones. La restauración de PostgreSQL debe ensayarse fuera del entorno activo.

Voz usa reconocimiento y síntesis del navegador. La disponibilidad de voces depende del dispositivo. Paulina tiene prioridad si está instalada. Leer automáticamente es opcional. El envío de dictado solo se activa por sesión de página y exige tocar el micrófono de nuevo. Las pruebas automatizadas usan dobles para eventos de voz y respuestas de IA.
