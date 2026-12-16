# URUS Enterprise · Decisión de arquitectura 1.3

Cada organización tiene un único entorno Enterprise estable. Sus personas, roles, memoria, datos, aplicaciones e integraciones se relacionan con ese entorno. Brain pertenece al fundador. Una entrevista, una ejecución de Factory y un piloto son objetos independientes del entorno empresarial. No usar el nombre, dominio, correo, enlace de entrevista ni identificador de ejecución como identidad de la organización.

## Contrato futuro de evolución

El origen de una necesidad será una solicitud del empresario o una recomendación proactiva de URUS. Ambos caminos apuntan al mismo identificador estable de organización y entorno. Una recomendación por sí sola no concede permisos.

Antes de construir, vincular el alcance versionado a ese entorno, registrar evidencia, permisos, responsables y autorización humana. Distinguir capacidad incluida en membresía de implementación adicional. Si hay importe adicional, obtener aceptación explícita antes de ejecutar. Factory incorpora una versión al entorno existente con pruebas, migración compatible, respaldo y reversión. Reintentar una solicitud no deberá duplicar capacidades ni cobros.

RUN registra la ejecución. GOVERN comprueba autorización, límites y acceso por organización. REPLAY reconstruye el historial sin repetir efectos. AUDIT conserva origen, decisión, versión, evidencia y resultado. Los usuarios del cliente no acceden a Brain, notas del fundador ni a otros espacios.

## Límite de esta entrega

Esta decisión reserva la evolución futura. No se implementan nuevas suscripciones, recomendaciones automáticas, ampliaciones comerciales, cobros, aprovisionamiento de organizaciones ni permisos multiusuario. El piloto existente sigue siendo temporal por aplicación. No representa por sí solo un entorno Enterprise.

## Fase 1.3 · Un motor y dos entradas

Brain conserva la preparación estratégica, las invitaciones por enlace, el expediente y la aprobación. World abierto usa la misma interfaz del planeta, investigación, revisión de sesión y envío de solicitud. La entrada autónoma se sirve en GET /v1/os-brain/world/open y crea una capacidad por POST, sin iniciar sesión en Brain. No publicar el enlace durante esta fase. Sin WORLD_PUBLIC_ORIGIN HTTPS exacto y WORLD_PUBLIC_SECRET aleatorio de al menos 32 caracteres, se deniegan apertura y continuación pública. El visitante conserva el token solo en memoria durante 45 minutos como máximo. Las invitaciones privadas siguen vigentes 24 horas. La caducidad del acceso no borra los registros.

Cada entrada crea un registro independiente en os_world_invites. La solicitud genera su revisión inicial en os_business_scans con el mismo UUID dentro de una sentencia atómica. Un expediente público no se une automáticamente a otro por nombre ni por dominio. La futura asociación de varios expedientes al mismo entorno requiere validación del fundador. No se habilitan construcción ni cobro al enviar una solicitud.

La investigación privada admite hasta 12 búsquedas, con pasajes devueltos por el proveedor cuando existen, redes indexadas y seguimiento por directivo. Una cita se comprueba contra el fragmento recibido, no acredita por sí sola identidad, titularidad ni vigencia. No se accede a cuentas sociales cerradas. Las pistas indirectas se reservan al fundador.

El acceso abierto reserva hasta 10 sesiones al día UTC en total y dos por dirección de conexión seudonimizada. Máximo cinco intentos de pago por sesión, hasta tres búsquedas básicas por identificación y una llamada al modelo por intento. Los fallos consumen cupo. La entrada y las llamadas declaradas del canal abierto tienen además un freno de 90 solicitudes por minuto por proceso en cada ruta. Los límites acotan llamadas, no dólares. Antes de abrir, comprobar proxy y origen en Railway, protección antirobot, límites de tráfico y gasto del proveedor, retención de datos y separación de origen respecto de Brain. Una dirección compartida de proxy puede agotar el cupo para otros usuarios. No usar cabeceras de IP sin validar la cadena de confianza.
