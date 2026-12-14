'use strict';
const A = require('astronomy-engine');
const { DateTime } = require('luxon');
const { cityMapping } = require('city-timezones');
const { randomInt } = require('node:crypto');
const signs = 'Aries Tauro Géminis Cáncer Leo Virgo Libra Escorpio Sagitario Capricornio Acuario Piscis'.split(' ');
const bodies = ['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto'];
const names = ['Sol','Luna','Mercurio','Venus','Marte','Júpiter','Saturno','Urano','Neptuno','Plutón'];
const wheel = [41,19,13,49,30,55,37,63,22,36,25,17,21,51,42,3,27,24,2,23,8,20,16,35,45,12,15,52,39,53,62,56,31,33,7,4,29,59,40,64,47,6,46,18,48,57,32,50,28,44,1,43,14,34,9,5,26,11,10,58,38,54,61,60];
const centers = {
  Cabeza:[64,61,63], Ajna:[47,24,4,17,43,11], Garganta:[62,23,56,35,12,45,33,8,31,20,16],
  G:[7,1,13,10,25,15,2,46], Ego:[21,51,26,40], Bazo:[48,57,44,50,32,28,18],
  Sacral:[5,14,29,34,27,59,9,3,42], Solar:[36,22,37,6,49,55,30], Raíz:[53,60,52,54,38,58,19,39,41]
};
const channels = '64-47 61-24 63-4 17-62 43-23 11-56 16-48 20-57 20-34 20-10 31-7 8-1 33-13 45-21 12-22 35-36 10-57 10-34 34-57 25-51 15-5 2-14 46-29 26-44 40-37 50-27 59-6 32-54 28-38 18-58 42-53 3-60 9-52 49-19 55-39 30-41'.split(' ').map(x=>x.split('-').map(Number));
const mod = x => (x%360+360)%360;
const rad=Math.PI/180, day=86400000;
const norm = x => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const cities=cityMapping.filter(c=>c.timezone && DateTime.now().setZone(c.timezone).isValid).map(c=>({
  label:[c.city,c.province,c.country].filter(Boolean).join(', '), zone:c.timezone,lat:c.lat,lon:c.lng
}));
function places(query) {
  const words=norm(query).split(/[,\s]+/).filter(Boolean);
  return cities.filter(c=>words.every(w=>norm(c.label).includes(w))).sort((a,b)=>Number(!norm(a.label).startsWith(words[0]))-Number(!norm(b.label).startsWith(words[0]))).slice(0,20);
}
function invalid(message){const error=Error(message);error.status=400;throw error;}
function profile(raw) {
  const name=String(raw.name||'').trim(), date=String(raw.date||''), time=String(raw.time||'');
  const civil=DateTime.fromISO(date,{zone:'utc'});
  if(!name || name.length>100 || !/^\d{4}-\d\d-\d\d$/.test(date)||!civil.isValid||civil.year<1800||date>DateTime.utc().plus({days:1}).toISODate()) invalid('Revisa el nombre y la fecha de nacimiento.');
  if(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) invalid('Revisa la hora.');
  const place=raw.place||null;
  if(place && !(typeof place.label==='string' && place.label.length<=200 && Number.isFinite(place.lat)&&Math.abs(place.lat)<=90&&Number.isFinite(place.lon)&&Math.abs(place.lon)<=180&&DateTime.now().setZone(place.zone).isValid)) invalid('Selecciona una localidad con zona horaria válida.');
  const situation=String(raw.situation||'').trim();
  if(situation.length>2000) invalid('Resume la situación en 2000 caracteres.');
  let utc=null;
  if(time&&place){
    const local=DateTime.fromISO(date+'T'+time,{zone:place.zone});
    if(local.toFormat('HH:mm')!==time || local.toISODate()!==date) invalid('La hora no existió en esa localidad por un cambio horario.');
    const possible=local.getPossibleOffsets().sort((a,b)=>a.toMillis()-b.toMillis());
    if(possible.length>1&&!['first','second'].includes(raw.occurrence)) invalid('Hora repetida por cambio horario. Indica primera o segunda en Ajustes de hora.');
    utc=possible[raw.occurrence==='second'?possible.length-1:0].toUTC().toISO();
  }
  return {name,date,time,place,situation,utc};
}
function longitude(body,ms){return mod(A.Ecliptic(A.GeoVector(body,new Date(ms),true)).elon);}
function position(deg){return {longitude:+deg.toFixed(5),sign:signs[Math.floor(deg/30)],degree:+(deg%30).toFixed(3)};}
function gate(deg){const x=mod(deg-302)/5.625;return {gate:wheel[Math.floor(x)],line:1+Math.floor((x%1)*6)};}
function positions(ms){
  const planets=Object.fromEntries(bodies.map((b,i)=>[names[i],longitude(b,ms)]));
  const T=(A.MakeTime(new Date(ms)).tt)/36525;
  const node=mod(125.04452-1934.136261*T+0.0020708*T*T+T*T*T/450000);
  return {...planets,Tierra:mod(planets.Sol+180),'Nodo norte medio':node,'Nodo sur medio':mod(node+180)};
}
function design(ms,solar){
  let lo=ms-100*day,hi=ms-80*day;
  for(let i=0;i<32;i++){const mid=(lo+hi)/2;if(mod(solar-longitude('Sun',mid))>88) lo=mid;else hi=mid;}
  return Math.round((lo+hi)/2);
}
function bodygraph(ms,planets){
  const at=design(ms,planets.Sol);
  const activations=p=>Object.fromEntries(Object.entries(p).map(([name,deg])=>[name,gate(deg)]));
  const birth=activations(planets), prenatal=activations(positions(at));
  const gates=new Set([...Object.values(birth),...Object.values(prenatal)].map(x=>x.gate));
  const active=channels.filter(([a,b])=>gates.has(a)&&gates.has(b));
  const graph=new Map();
  const center=n=>Object.keys(centers).find(c=>centers[c].includes(n));
  for(const [a,b] of active){const l=center(a),r=center(b); for(const [c,d] of [[l,r],[r,l]]){if(!graph.has(c))graph.set(c,new Set());graph.get(c).add(d);}}
  const throat=new Set();
  function visit(n){if(throat.has(n)||!graph.has(n))return;throat.add(n);for(const neighbor of graph.get(n)) visit(neighbor);}
  visit('Garganta');
  const motor=['Sacral','Ego','Solar','Raíz'].some(c=>throat.has(c));
  const type=graph.has('Sacral')?(motor?'Generador manifestante':'Generador'):motor?'Manifestador':graph.size?'Proyector':'Reflector';
  const authority=graph.has('Solar')?'Emocional':graph.has('Sacral')?'Sacral':graph.has('Bazo')?'Esplénica':graph.has('Ego')?'Ego':throat.has('G')?'Autoproyectada':graph.size?'Ambiental / mental':'Lunar';
  return {type,authority,profile:birth.Sol.line+'/'+prenatal.Sol.line,designUTC:new Date(at).toISOString(),channels:active.map(c=>c.join('–')),centers:[...graph.keys()],birth,prenatal};
}
function numbers(date){
  const digits=date.replaceAll('-','').split('').map(Number);let n=digits.reduce((a,b)=>a+b,0);
  const steps=[digits.join(' + ')+' = '+n];
  while(n>9&&![11,22,33].includes(n)){const a=String(n).split('').map(Number);n=a.reduce((x,y)=>x+y,0);steps.push(a.join(' + ')+' = '+n);}
  return {value:n,steps,method:'Suma de todos los dígitos; conserva 11, 22 y 33.'};
}
function tarot(){
  const deck='El Loco|El Mago|La Sacerdotisa|La Emperatriz|El Emperador|El Hierofante|Los Enamorados|El Carro|La Fuerza|El Ermitaño|La Rueda de la Fortuna|La Justicia|El Colgado|La Muerte|La Templanza|El Diablo|La Torre|La Estrella|La Luna|El Sol|El Juicio|El Mundo'.split('|');
  for(const suit of ['Bastos','Copas','Espadas','Oros']) for(const rank of 'As Dos Tres Cuatro Cinco Seis Siete Ocho Nueve Diez Sota Caballero Reina Rey'.split(' '))deck.push(rank+' de '+suit);
  return ['A la vista','Lo que podrías pasar por alto','Qué mover ahora'].map(focus=>({focus,card:deck.splice(randomInt(deck.length),1)[0]}));
}
function calculate(p){
  const result={numerology:numbers(p.date),tarot:tarot(),asOf:new Date().toISOString().slice(0,10),currentSun:position(longitude('Sun',Date.now()))};
  if(!p.utc){
    const midnight=Date.parse(p.date+'T00:00:00Z');
    const first=p.place?DateTime.fromISO(p.date,{zone:p.place.zone}):null;
    const start=first?first.toMillis():midnight-14*3600000,end=first?first.plus({days:1}).toMillis()-1:midnight+36*3600000;
    result.possibleSolarSigns=[...new Set([start,end].map(t=>position(longitude('Sun',t)).sign))];
    return {...result,precision:'Fecha sin instante UTC determinado. Casas, Ascendente y BodyGraph quedan pendientes.'};
  }
  const ms=Date.parse(p.utc), planets=positions(ms);
  const sidereal=mod(15*A.SiderealTime(new Date(ms))+p.place.lon)*rad;
  const T=A.MakeTime(new Date(ms)).tt/36525, eps=(23.439291-0.0130042*T)*rad;
  const asc=position(mod(180+Math.atan2(-Math.cos(sidereal),Math.sin(sidereal)*Math.cos(eps)+Math.tan(p.place.lat*rad)*Math.sin(eps))/rad));
  const chart=Object.fromEntries(Object.entries(planets).filter(([k])=>k!=='Tierra').map(([k,v])=>[k,{...position(v),house:1+((Math.floor(v/30)-signs.indexOf(asc.sign)+12)%12)}]));
  return {...result,precision:'Zodiaco tropical; casas por signo entero; nodo lunar medio; coordenadas del centro de la localidad.',asc,chart,bodygraph:bodygraph(ms,planets)};
}
module.exports={places,profile,calculate};
