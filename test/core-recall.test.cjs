'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createRecall}=require('../urus-recall');
for(const mode of ['offline','missing-extension','vector']){
  test('Núcleo de Chat y Brain · '+mode,async()=>{
    const queries=[];
    const pool={query:async(sql,args)=>{
      if(!sql.includes('AS pinned'))return {rows:[]};
      queries.push(sql);
      assert.equal(args[0],'urus');
      assert.match(sql,/metadata->>'core'/);
      assert.match(sql,/metadata->>'pinned'/);
      if(sql.includes('::vector') && mode==='missing-extension')
        throw Object.assign(new Error('no vector'),{code:'42704'});
      return {rows:[{id:'1',type:'learned_fact',pinned:true,content:'Nota de prueba'}]};
    }};
    const r=await createRecall({pool,embed:async()=>mode==='offline'?null:[1,0,0],log:{warn(){}}}).recall({message:'Objetivos'});
    assert.equal(r.core[0].content,'Nota de prueba');
    assert.equal(queries.length,mode==='missing-extension'?2:1);
    assert.equal(queries.at(-1).includes('::vector'),mode==='vector');
  });
}
