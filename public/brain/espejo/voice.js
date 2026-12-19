'use strict';
window.dayAudio=function(notify){
 const synth=window.speechSynthesis;
 let capture,clip,recording=0;
 function endCapture(){
  if(!capture)return;
  const {stream,recorder}=capture;
  capture=null;
  if(recorder.state!=='inactive')recorder.stop();
  stream.getTracks().forEach(track=>track.stop());
 }
 function clearClip(){
  recording++;endCapture();
  if(clip){clip.pause();URL.revokeObjectURL(clip.src);clip.remove();clip=null}
 }
 async function startCapture(rec){
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return;
  const serial=recording;
  let stream;
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
   if(rec!==current||serial!==recording){stream.getTracks().forEach(t=>t.stop());return}
   const recorder=new MediaRecorder(stream,{audioBitsPerSecond:96000});
   const parts=[];
   recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
   recorder.onstop=()=>{
    if(serial!==recording||!parts.length)return;
    clip=document.createElement('audio');clip.controls=true;
    clip.setAttribute('aria-label','Revisar mi grabación');
    clip.src=URL.createObjectURL(new Blob(parts,{type:recorder.mimeType}));
    document.getElementById('audio').after(clip);
   };
   recorder.start();capture={stream,recorder};
  }catch{stream?.getTracks().forEach(t=>t.stop())}
 }
 let current=null,allowed=false,speaking=null;
 function silence(){
  if(speaking&&synth)synth.cancel();
  speaking=null;
  for(const button of document.querySelectorAll('[data-speaking]')){
   button.removeAttribute('data-speaking');button.textContent='Escuchar';
  }
 }
 function cancel(){
  silence();endCapture();clip?.pause();
  const rec=current;current=null;
  if(!rec)return;
  clearTimeout(rec.timer);
  rec.button.textContent='● Grabar';rec.button.setAttribute('aria-pressed','false');
  rec.input.readOnly=false;
  try{rec.mic.abort()}catch{}
 }
 function speak(text,button){
  const already=button.hasAttribute('data-speaking');
  cancel();if(already)return;
  if(!synth||!window.SpeechSynthesisUtterance)return notify('Este navegador no tiene lectura en voz alta.');
  const voices=synth.getVoices().filter(v=>/^es[-_]/i.test(v.lang));
  const rank=v=>(/natural|premium|enhanced|mejorada|google/i.test(v.name)?10:0)+
   (/es-PR/i.test(v.lang)?6:/es-(MX|US|CO)/i.test(v.lang)?4:1);
  const voice=voices.find(v=>v.voiceURI===localStorage.getItem('urus.voice.es'))||voices.sort((a,b)=>rank(b)-rank(a))[0];
  const parts=text.match(/[\s\S]{1,170}(?:[.!?\n ]|$)|[\s\S]{1,170}/g)||[];
  button.dataset.speaking='true';button.textContent='■ Detener';
  function next(){
   if(!parts.length){silence();window.dispatchEvent(new Event('day:spoken'));return}
   const u=speaking=new SpeechSynthesisUtterance(parts.shift());
   u.lang=voice?.lang||'es-PR';u.rate=0.96;u.pitch=1;
   if(voice)u.voice=voice;
   u.onend=()=>{if(speaking===u)next()};
   u.onerror=()=>{if(speaking===u){silence();notify('No se pudo leer en voz alta.')}};
   synth.speak(u);
  }
  next();
 }
 // Chrome can repeat the previous segment at a final/interim boundary.
 // Compare only dictated words. Keep the user's typed prefix and short repetitions.
 function transcript(results){
  const words=[],keys=[];
  const key=w=>w.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  for(const part of Array.from(results)){
   const next=part[0].transcript.trim().split(/\s+/).filter(Boolean);
   const normalized=next.map(key);
   let overlap=0;
   for(let n=Math.min(keys.length,next.length);n>=4;n--){
    if(normalized.slice(0,n).every((x,j)=>x&&x===keys[keys.length-n+j])){overlap=n;break}
   }
   for(let i=overlap;i<next.length;i++){
    words.push(next[i]);keys.push(normalized[i]);
    // Some engines send both copies inside the same result.
    if(keys.length<16)continue;
    const half=Math.floor(keys.length/2);
    for(let n=Math.min(half,160);n>=8;n--){
     if(keys.at(-1)!==keys.at(-1-n))continue;
     let j=1;
     while(j<n&&keys.at(-1-j)===keys.at(-1-n-j))j++;
     if(j===n){keys.length-=n;words.length-=n;break}
    }
   }
  }
  return words.join(' ');
 }
 function record(input,button){
  if(current?.button===button){
   try{current.mic.stop()}catch{cancel()}return;
  }
  cancel();
  const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Speech||!window.isSecureContext)return notify('Dictado no disponible. Prueba Chrome con permiso de micrófono.');
  if(!allowed&&!confirm('El navegador puede procesar el audio fuera del dispositivo. URUS recibe solo el texto al enviarlo. ¿Activar el micrófono?'))return;
  allowed=true;notify('');clearClip();
  try{
   const mic=new Speech();
   const rec=current={button,input,mic};
   const base=input.value.trim();
   mic.lang='es-PR';mic.continuous=!window.dayHands;mic.interimResults=true;mic.maxAlternatives=1;
   button.textContent='■ Detener';button.setAttribute('aria-pressed','true');
   input.readOnly=true;
   mic.onresult=e=>{
    if(current!==rec)return;
    const said=transcript(e.results);
    input.value=(base+' '+said).trim().slice(0,input.maxLength);
    input.dispatchEvent(new Event('input'));input.scrollTop=input.scrollHeight;
   };
   mic.onerror=()=>{if(current===rec){cancel();notify('No se pudo dictar. Verifica el permiso del micrófono.')}};
   mic.onend=()=>{if(current===rec){cancel();input.focus();
    if(window.dayHands&&input.id==='message'&&input.value.trim()&&input.value.trim()!==base)input.form.requestSubmit()}};
   rec.timer=setTimeout(()=>{if(current===rec)mic.stop()},90000);
   mic.start();if(input.id==='message')startCapture(rec);
  }catch{cancel();notify('No se pudo iniciar el micrófono.')}
 }
 function populate(){
  const list=document.getElementById('voices');
  list.replaceChildren(new Option('Español automático',''));
  for(const v of synth?.getVoices?.()||[]){
   if(/^es[-_]/i.test(v.lang))list.add(new Option(v.name+' · '+v.lang,v.voiceURI));
  }
  list.value=localStorage.getItem('urus.voice.es')||'';
  list.onchange=()=>localStorage.setItem('urus.voice.es',list.value);
 }
 populate();synth?.addEventListener?.('voiceschanged',populate);
 return {cancel,record,speak,clearClip,reset(){cancel();clearClip();allowed=false}};
};
