# 01 · Sitio corporativo URUS
Ruta de pruebas /urus/ en studio/pruebas. Base cf034e5. La portada conserva su diseño. Las nueve vistas ilustrativas de Enterprise muestran avance y pendientes con datos ficticios. Diez industrias, ocho áreas, cuatro lecturas, guía PDF y calculadora local. World y portal de clientes siguen cerrados. Ninguna credencial o ruta del fundador es necesaria.

## Reproducción
Servir public en localhost 8087 o definir URUS_TEST_URL con la ruta completa terminada en /urus/. Ejecutar node test/urus-corporate-browser.cjs con Playwright y @sparticuz/chromium 131.0.1 disponibles. Comprobar aparte guia.pdf con pdfinfo (7 páginas).

## Evidencia local
Chromium recorrió las 12 páginas en 320, 390, 768, 1120 y 1440 px, comprobó destinos y anclas, menú, aviso privado, porcentaje válido e inválido. En 390 y 1440 recorrió los selectores y desplegables. Sin errores de consola. Son pruebas de navegador con tamaños emulados. Las cifras comerciales ilustran escenarios.

## Continuidad
01 sitio corporativo, 02 inteligencia empresarial, 03 World, 04 construcción y automatización, 05 Enterprise privado. Mantener separados los accesos. La publicación abierta requiere verificación independiente.
