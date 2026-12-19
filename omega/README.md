# MS-Ω / A33 · Fase 1
Servicio privado para una persona. Raíz /omega, Node 22+, npm ci y npm start. Requiere DATABASE_URL de pruebas, OMEGA_PASSWORD aleatoria de 20 caracteres o más, OPENAI_API_KEY, DEEPSEEK_API_KEY y TAVILY_API_KEY. HTTPS obligatorio. Una réplica. Las sesiones caducan en 12 horas o al reiniciar. SMOKE_A33=1 hace tres consultas sintéticas facturables por arranque, mantener apagado en uso normal.
 
PostgreSQL usa el esquema omega_a33. No migrar conversaciones de otros servicios. Limitar el rol al esquema antes de pasar a producción. Respaldar con pg_dump -n omega_a33 y ensayar pg_restore en una base vacía. Para retirar el servicio, desconectarlo sin eliminar datos.
 
El modelo recibe los últimos ocho intercambios del hilo, las 25 notas más recientes, el adjunto del turno y extractos cuando se busca. Tavily recibe solo la consulta específica. Los enlaces son resultados, no verificación automática. El dictado depende del navegador y su proveedor. Las respuestas pueden reproducir contenido de notas y adjuntos. Eliminar también los hilos afectados para retirarlo del historial. El borrado no cubre copias de respaldo o retención de terceros.
 
CHROME=/ruta/al/chromium npm test ejecuta Playwright + PGlite con un modelo de prueba. Pruebas manuales: pedir una lectura sin datos y verificar que no inventa mediciones, pedir que discrepe de una hipótesis, comprobar que un adjunto no puede autorizar memoria. Las tablas de predicciones, ejercicios y revisiones quedan reservadas. Sin cron ni cambios autónomos en esta fase.
