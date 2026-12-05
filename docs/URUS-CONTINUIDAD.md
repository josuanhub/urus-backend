# URUS · Alcance y punto de reanudación

## Dónde retomar · 5 de diciembre de 2026

La primera entrega es el espacio personal de Josuán. La rama brain/inicio-azul contiene el inicio azul, la esfera URUS y el espacio por proyecto. En el commit 9cc9c56 se probó en local el acceso, el chat al recargar, la separación entre proyectos, los adjuntos de texto y la aprobación del plan mostrado. Se usaron respuestas de IA simuladas. La propuesta #1 sigue en borrador.

**Próxima prueba en Railway:** abrir una instancia de pruebas de la rama con base de datos de pruebas y proveedor de IA configurado. Entrar, crear un proyecto de prueba, enviar un mensaje, revisar y aprobar un encargo, salir y volver. Recuperar el mensaje, el plan y el resultado desde el mismo proyecto. Comprobar desde un segundo proyecto que su historial está separado. Registrar fecha, versión y resultado antes de decidir el pase a producción.

## Orden de integración y prueba de cada pieza

| Pieza | Para qué la usa Josuán | Qué debe poder demostrar |
| --- | --- | --- |
| Brain y sus proyectos | Retomar el trabajo con su contexto | Cada proyecto reúne chat, archivos, tareas, historial, memoria y ajustes. Al volver se reconoce la última decisión y qué queda pendiente. La recuperación explícita del próximo paso queda por validar. |
| Chat personal, voz e Ideas | Pensar en voz alta y guardar algo que surge en cualquier conversación | Dictar o escribir, seleccionar una idea, enviarla a Ideas o a un proyecto y volver a su conversación de origen. Una idea puede esperar, combinarse con otra o convertirse en proyecto. |
| Agentes, habilidades y conexiones | Encargar trabajo sin gestionar agentes manualmente | Brain asigna una habilidad reutilizable, usa el conector necesario y guarda el resultado. Registrar qué capacidades existen y cuáles hay que crear. |
| Jarvis | Mantener enfoque, dirección y continuidad diaria | El cierre deja preparada la apertura de mañana. Al mediodía se revisa el avance. La prioridad considera los objetivos y el trabajo en curso. |
| Simulador | Evaluar una idea antes de invertir en construirla | Abrir una idea, comparar escenarios con supuestos visibles, guardar la decisión de continuar, ajustar o archivar. Vincular el resultado con su proyecto. |
| Factory | Construir software para Josuán o sus clientes | Recibir el encargo aprobado, generar un MVP con una función comprobable, mostrar una vista previa y aceptar cambios sobre el mismo sistema. Acceso propio desde Brain. |
| Studio | Editar y mantener el software | Abrir el proyecto de código correspondiente, revisar un cambio, probarlo y guardar una versión. Acceso propio desde Brain. |

Los accesos a Chat personal, Jarvis y Studio figuran en la interfaz de la rama. Queda comprobar sus recorridos completos. Factory y Simulador requieren confirmar sus direcciones e integraciones. Las filas describen objetivos de aceptación y no certifican capacidades desplegadas.

## Prueba final del conjunto

Dictar una idea en el chat personal, guardarla con su origen, retomarla como proyecto, evaluar sus supuestos en el Simulador y encargar a Factory una primera versión. Pedir un cambio, revisar la versión y recuperar después en Brain lo decidido, lo construido y el siguiente paso. La simulación orienta la decisión; la evidencia de demanda se registra por separado.

## Proyecto comercial de la Cámara

Organizarlo bajo **Conferencias y talleres → Cámara de Comercio del Oeste**. Guardar el correo, el Speaker One-Sheet, los pitches y las decisiones de la charla. La plataforma empresarial del pitch tiene alcance comercial propio bajo URUS. Brain es el espacio personal donde Josuán desarrolla ese producto.