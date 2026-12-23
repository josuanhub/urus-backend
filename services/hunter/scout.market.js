'use strict';
// Pure read-only Scout mode. No Moltbook, messaging or customer memory.
const boards=['brex','flexport','stripe','toast','cloudflare','airbnb','gitlab'];
const sources={
 wb:'https://search.worldbank.org/api/v2/procnotices?format=json&rows=2000&fl=id,notice_type,noticedate,bid_description,project_name,project_id,countryname,submission_deadline_date,notice_status,bid_reference_no',
 remotive:'https://remotive.com/api/remote-jobs',
 ...Object.fromEntries(boards.map(b=>[b,'https://boards-api.greenhouse.io/v1/boards/'+b+'/jobs']))
};
async function download(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(20000),redirect:'error'});
 if(!r.ok)throw Error('HTTP '+r.status);
 let size=0;const buf=[];
 for await(const chunk of r.body){size+=chunk.length;if(size>12000000)throw Error('Size');buf.push(chunk)}
 return JSON.parse(Buffer.concat(buf).toString());
}
async function scout(read=download,day=new Date().toISOString().slice(0,10)){
 const coverage=[],rows=new Map();
 await Promise.all(Object.entries(sources).map(async([source,url])=>{
  try{
   const data=await read(url,source);
   const wb=source==='wb',remote=source==='remotive',items=wb?data.procnotices:data.jobs;
   if(!Array.isArray(items))throw Error('Invalid feed');
   let eligible=0;
   for(const d of items){
    if(!d)continue;
    const deadline=String(wb?d.submission_deadline_date||'':d.application_deadline||'').slice(0,10);
    if(wb&&(d.notice_status!=='Published'||!['Invitation for Bids','Request for Expression of Interest'].includes(d.notice_type)||!/^OP\d+$/.test(d.id)||!deadline))continue;
    if(deadline&&(!Number.isFinite(Date.parse(deadline))||deadline<=day))continue;
    const date=Date.parse(wb?d.noticedate:remote?d.publication_date:d.updated_at);
    const age=(Date.parse(day)-date)/86400000;
    if(!Number.isFinite(age)||age < -1||age>90)continue;
    const link=wb?'https://projects.worldbank.org/en/projects-operations/procurement-detail/'+d.id:remote?d.url:d.absolute_url;
    if(!/^https:\/\/[a-z0-9.-]+\//i.test(link))continue;
    const title=String(wb?d.bid_description||'':d.title||'').trim().replace(/\s+/g,' ').slice(0,320);
    if(!title)continue;
    const org=String(wb?d.project_name||d.project_id:d.company_name||source);
    const place=wb?d.bid_reference_no:remote?d.candidate_required_location:d.location?.name;
    const key=wb?d.id:JSON.stringify([org,title,place]).toLowerCase();
    eligible++;
    rows.set(key,{source,title,org,place,link,deadline,date:new Date(date).toISOString().slice(0,10),kind:wb?d.notice_type:'Vacante'});
   }
   coverage.push({source,total:items.length,eligible});
  }catch{coverage.push({source,failed:true,total:0,eligible:0})}
 }));
 if(coverage.every(c=>c.failed))throw Error('Ninguna fuente disponible');
 return {day,coverage:coverage.sort((a,b)=>a.source.localeCompare(b.source)),rows:[...rows.values()].sort((a,b)=>a.link.localeCompare(b.link))};
}
module.exports={scout,sources};
