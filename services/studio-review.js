'use strict';
// Never run generated JavaScript in the server process.
function review(app){
 const ids=[...app.html.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map(x=>x[1]);
 const inputs=[...app.html.matchAll(/<input\b[^>]*>/gi)].map(x=>x[0]);
 const issues=[];
 if(new Set(ids).size!==ids.length)issues.push('Hay identificadores duplicados en la pantalla inicial.');
 if(inputs.some(x=>/type\s*=\s*["']password/i.test(x)))issues.push('No recojas contraseñas en una aplicación generada. Usa el acceso administrado.');
 if(/\b(?:fetch|WebSocket|XMLHttpRequest)\s*\(/.test(app.js))issues.push('El visor no permite conexiones externas. Ofrece importación manual sin simular conexión.');
 if(/\b(?:localStorage|sessionStorage)\s*\./.test(app.js))issues.push('El visor aislado requiere urus.load y urus.save para guardar datos.');
 return issues;
}
module.exports={review};
