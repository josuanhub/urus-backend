'use strict';
// Only stable codes leave the adapter. Never forward incomplete tool output.
function decode(result,provider='deepseek'){
 const anthropic=provider==='anthropic';
 const choice=result?.choices?.[0];
 const reason=anthropic?result?.stop_reason:choice?.finish_reason;
 if(['length','max_tokens'].includes(reason))throw Error('STUDIO_TRUNCATED');
 if(reason==='model_context_window_exceeded')throw Error('STUDIO_CONTEXT_LIMIT');
 if(['content_filter','refusal'].includes(reason))throw Error('STUDIO_FILTERED');
 if(reason&&!(anthropic?['end_turn','stop_sequence']:['stop']).includes(reason))throw Error('STUDIO_UNEXPECTED_STOP');
 const text=anthropic?(Array.isArray(result?.content)?result.content.filter(c=>c?.type==='text').map(c=>c.text).join('\n'):''):choice?.message?.content;
 if(typeof text!=='string'||!text.trim())throw Error('STUDIO_EMPTY');
 if(!reason)throw Error('STUDIO_UNEXPECTED_STOP');
 return text.trim();
}
function failure(error){
 const code=error?.code||error?.error?.code;
 const s=String(error?.message||'');
 if(/context_length_exceeded|context_window_exceeded/i.test(code)||/STUDIO_CONTEXT_LIMIT|maximum context length|context (?:length|window)|prompt is too long|too many input tokens/i.test(s))
  return ['context','El contenido supera la ventana de contexto. Se necesita menos evidencia.',true];
 if(s==='length'||s==='STUDIO_TRUNCATED')return ['truncated','La respuesta quedó truncada al agotar los tokens de salida.',true];
 if(s==='STUDIO_EMPTY')return ['empty','El proveedor devolvió una respuesta vacía.',true];
 if(s==='STUDIO_FILTERED')return ['filtered','El proveedor bloqueó la respuesta.',false];
 if(s==='STUDIO_UNEXPECTED_STOP')return ['unexpected','El proveedor terminó sin confirmar una respuesta de texto completa.',false];
}
module.exports={decode,failure};
