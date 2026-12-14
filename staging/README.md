# Ensayo de URUS Brain

Usar un servicio separado con la rama codex/memoria-direccion-skills, una sola réplica y una base PostgreSQL nueva, exclusiva de prueba. No duplicar servicios ni heredar variables de producción. Usar el comando de inicio node staging/brain.js y la ruta de salud /health. Para la instalación de dependencias se puede omitir la descarga de Chromium con PUPPETEER_SKIP_DOWNLOAD=true.

Configurar URUS_STAGE=isolated, URUS_TEST_DATABASE_URL con la referencia privada a la nueva base y URUS_TEST_PASSWORD con un secreto de prueba único de al menos 16 caracteres. No definir DATABASE_URL en el servicio web. No agregar claves de proveedores. El servicio solo expone Brain y una vista de memoria de prueba. El simulador local toma la primera candidata y responde con texto de prueba. No usar datos personales ni clientes reales. El esquema urus_qa usa memoria textual, sin pgvector. No se ejecutan los procesos periódicos del servidor principal.

Validar /health, /brain/ y /memory en la misma pestaña. Verificar persistencia y versiones tras reiniciar. Eliminar solo los recursos de prueba al concluir el ensayo con autorización del propietario.
