'use strict';
// The authenticated Scan client supplies only visible report blocks. No HTML or remote assets.
const kinds=new Set(['title','label','text','decision','step','ledger','note','advice','ratio']);
const ink='#14253b', gold='#946a28', slate='#526479';
function valid(body){
  return typeof body?.name==='string'&&body.name.length<=120&&Array.isArray(body.pages)&&
    [6,12].includes(body.pages.length)&&body.pages.every(page=>Array.isArray(page)&&page.length&&page.length<=60&&
      page.every(b=>b&&kinds.has(b.kind)&&typeof b.text==='string'&&b.text.length<=16000&&
        (b.kind!=='ratio'||(Number.isFinite(b.percent)&&b.percent>=0&&b.percent<=100))))&&
    Buffer.byteLength(JSON.stringify(body))<=95000;
}
function render({name,pages}){
  const PDF=require('pdfkit');
  const pdf=new PDF({size:'LETTER',margin:0,autoFirstPage:false,info:{Title:'URUS Business Scan · '+name}});
  const chunks=[];
  const result=new Promise((resolve,reject)=>{
    pdf.on('data',chunk=>chunks.push(chunk));
    pdf.on('end',()=>resolve(Buffer.concat(chunks)));
    pdf.on('error',reject);
  });
  const clean=s=>s.normalize('NFC').replace(/→/g,' > ').replace(/[^\x20-\xff\n–—“”‘’…€•]/g,' ');
  let y,number=0;
  const style=(font,size,color)=>pdf.font(font).fontSize(size).fillColor(color);
  function start(i,continued=false){
    pdf.addPage();number++;
    pdf.rect(0,0,612,6).fill(ink);
    pdf.polygon([52,39],[62,33],[72,39],[72,51],[62,57],[52,51]).lineWidth(1.6).stroke(gold);
    style('Helvetica-Bold',12,ink).text('U R U S    /    ENTERPRISE',84,41);
    style('Helvetica-Bold',9,gold).text('BUSINESS SCAN    /    '+String(i+1).padStart(2,'0')+'   DE   '+String(pages.length).padStart(2,'0'),368,43,{width:192,align:'right'});
    pdf.rect(52,72,508,1).fill('#d6dce2');
    const stride=508/pages.length;
    for(let j=0;j<pages.length;j++)pdf.rect(52+j*stride,725,stride-4,2).fill(i===j?gold:'#dde3ea');
    style('Helvetica',9,slate).text(clean(name),52,742,{width:426,height:14,ellipsis:true});
    style('Helvetica-Bold',9,ink).text('P. '+number,500,742,{width:60,align:'right'});
    y=94;
    if(i===0&&!continued){
      pdf.rect(52,90,508,80).fill('#14253b');
      pdf.rect(52,90,4,80).fill('#cba564');
      style('Helvetica-Bold',9,'#e2bd7c').text('ESTRATEGIA   /   OPERACIONES',72,107);
      style('Times-Roman',25,'#ffffff').text('Informe ejecutivo',72,127);
      for(const radius of [14,23,32]){
        const points=Array.from({length:6},(_,j)=>[511+radius*Math.sin(j*Math.PI/3),130+radius*Math.cos(j*Math.PI/3)]);
        pdf.polygon(...points).lineWidth(.8).stroke('#d6b77c');
      }
      y=193;
    }
    if(continued){style('Helvetica-Bold',10,gold).text('CONTINUACIÓN',52,y);y+=26}
  }
  pages.forEach((page,i)=>{
    start(i);
    const dense=page.reduce((n,b)=>n+b.text.length,0)>1300;
    for(const block of page){
      const k=block.kind;
      if(k==='ratio'){
        if(y>680)start(i,true);
        pdf.rect(52,y,508,9).fill('#e5d7bb');
        pdf.rect(52,y,508*block.percent/100,9).fill(ink);y+=22;continue;
      }
      const box=['step','decision','advice','ledger'].includes(k);
      const size=k==='title'?(dense?21:27):k==='label'?10:k==='note'?9.5:dense?10.5:12;
      const font=k==='title'?'Times-Bold':['label','decision'].includes(k)?'Helvetica-Bold':'Helvetica';
      const color=k==='label'?gold:k==='note'?slate:ink;
      const opt={width:box?476:508,lineGap:dense?2:3};
      let text=clean(block.text).trim();
      while(text){
        style(font,size,color);
        if(y>704-(k==='label'?70:36))start(i,true);
        const measure=s=>style(font,size,color).heightOfString(s,opt);
        let part=text;
        const pad=box?20:0;
        if(measure(text)+pad>704-y){
          if(y>125&&measure(text)+pad<=610) {start(i,true);continue}
          let lo=0,hi=text.length;
          while(lo<hi){
            const mid=Math.ceil((lo+hi)/2);
            if(measure(text.slice(0,mid))+pad<=704-y)lo=mid;else hi=mid-1;
          }
          if(!lo){start(i,true);continue}
          const space=text.lastIndexOf(' ',lo);
          part=text.slice(0,space>lo*.7?space:lo);
        }
        const height=measure(part)+pad;
        if(box){
          pdf.rect(52,y,508,height).fill(k==='decision'?'#fbf5e9':'#f0f4f8');
          pdf.rect(52,y,3,height).fill(k==='decision'?gold:ink);
        }
        style(font,size,color).text(part,box?68:52,y+pad/2,opt);
        y+=height+(dense?8:13);
        text=text.slice(part.length).trimStart();
        if(text)start(i,true);
      }
    }
  });
  pdf.end();
  return result;
}
module.exports={render,valid};
