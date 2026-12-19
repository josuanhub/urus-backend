'use strict';
// node --test services/runtime/runtime.test.cjs (isolated PGlite, no network)
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {PGlite}=require('@electric-sql/pglite');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const migrate=require('./bootstrap');
const rss=require('./rss');
const server=fs.readFileSync(path.resolve(__dirname,'../../server.js'),'utf8');

function setup(t){
  const db=new PGlite();
  t.after(()=>db.close());
  const pool={query:(sql,p)=>db.query(sql,p),connect:async()=>({query:s=>db.exec(s),release(){}})};
  return {db,pool};
}
function fn(name,scope){
  const start=server.indexOf('async function '+name+'(');
  assert.ok(start>=0);
  const end=server.indexOf('\n}',start)+2;
  return vm.runInNewContext('('+server.slice(start,end)+')',scope);
}
test('fresh boot, remount latest only, linked session and repeated migration',async t=>{
  const {db,pool}=setup(t);
  assert.match(server,/await ensureSchema\(\);[\s\S]*?runtime\/bootstrap[\s\S]*?await remountAllProjectCRUDs\(\);[\s\S]*?app.listen/);
  await db.exec('CREATE SCHEMA espejo; SET search_path=espejo,pg_catalog');
  await migrate(pool);
  const mounted=[];
  const remount=fn('remountAllProjectCRUDs',{console,pool,backendEngineerAgent:async(...args)=>mounted.push(args)});
  await remount();
  assert.equal(mounted.length,0);
  const {rows:[{id}]}=await pool.query(`WITH s AS (INSERT INTO public.factory_sessions(client_name) VALUES('Demo') RETURNING id)
    INSERT INTO public.factory_projects(session_id) SELECT id FROM s RETURNING id`);
  await pool.query(`INSERT INTO public.factory_specs(project_id,version,spec,created_at)
    VALUES ($1,'1','{}',now()-interval '1 day'),($1,'2','{"system_name":"URUS"}',now())`,[id]);
  await migrate(pool);
  await remount();
  assert.equal(mounted.length,1);
  assert.equal(mounted[0][1].system_name,'URUS');
  // Bind the exact single-line upload query and session join from the webhook.
  const hook=server.slice(server.indexOf('SELECT fi.project_id, fi.credenciales')).split('`')[0];
  await pool.query(hook,['test']);
  const upload=server.slice(server.indexOf('SELECT fs.spec, fp.session_id, fsess.client_name')).split("'")[0];
  assert.equal((await pool.query(upload,[id])).rows[0].client_name,'Demo');
  assert.equal((await pool.query("SELECT to_regclass('espejo.factory_specs') AS shadow")).rows[0].shadow,null);
});
test('RSS failures, persisted backoff, duplicates, recovery and database errors',async t=>{
  const {db,pool}=setup(t);
  await db.exec('CREATE TABLE public.market_intelligence(id serial primary key,category text,content text,source text,impact_level integer)');
  await migrate(pool);
  const feeds=['403','404','429','bad','html','network','ok'].map(category=>({category,url:category}));
  let requests=0;
  const request=async url=>{
    requests++;
    if(url==='network')throw Error('offline');
    if(/^\d+$/.test(url))return new Response('denied',{status:Number(url),headers:{'retry-after':'172800'}});
    return new Response(url==='bad'?'<rss>broken':url==='html'?'<html>blocked</html>':'<rss></rss>');
  };
  const parser={async parseString(xml){
    if(xml.includes('broken'))throw Error('invalid XML');
    return {items:[null,{title:'chair'},{title:'AI funding',pubDate:'bad'},{title:'AI funding'}]};
  }};
  const run=()=>rss(pool,parser,feeds,['AI'],request);
  assert.deepEqual(await run(),{inserted:1,paused:0,failed:6});
  assert.deepEqual(await run(),{inserted:0,paused:6,failed:0});
  assert.equal(requests,8);
  assert.equal((await pool.query("SELECT count(*)::int n FROM public.market_feed_health WHERE category='429' AND retry_at>now()+interval '47 hours'")).rows[0].n,1);
  assert.equal((await pool.query('SELECT * FROM public.market_intelligence')).rows.length,1);
  await db.exec("UPDATE public.market_feed_health SET retry_at=now()-interval '1 hour'");
  await rss(pool,parser,feeds,['AI'],async()=>new Response('<rss></rss>'));
  assert.equal((await pool.query('SELECT * FROM public.market_feed_health')).rows.length,0);
  await assert.rejects(rss({query:async()=>{throw Error('SQL failure')}},parser,feeds,['AI'],request),/SQL failure/);
});
test('migration failure rolls back and releases connection',async t=>{
  const {db,pool}=setup(t);
  await db.exec('CREATE TABLE public.factory_specs(incompatible text)');
  await assert.rejects(migrate(pool),/project_id/);
  assert.equal((await pool.query("SELECT to_regclass('public.factory_sessions') AS relation")).rows[0].relation,null);
});
test('server ingestion runs Serper, NewsAPI, RSS and retention under a different search_path',async t=>{
  const {db,pool}=setup(t);
  await migrate(pool);
  await db.exec("SET search_path=pg_catalog; INSERT INTO public.market_intelligence(content,created_at) SELECT i::text,now()-interval '1 day' FROM generate_series(1,101) i");
  const errors=[];
  const scope={
    console:{log(){},error:(...args)=>errors.push(args.join(' '))},pool,
    process:{env:{SERPER_API_KEY:'fake',NEWS_API_KEY:'fake'}},
    fetch:async url=>({json:async()=>url.includes('serper')?
      {organic:[{title:'grant Puerto Rico',snippet:'Synthetic test',link:url}]}:
      {status:'ok',articles:[{title:'News',description:'Sample'}]}}),
    require:name=>{
      assert.equal(name,'./services/runtime/rss');
      return (p,parser,feeds,words)=>rss(p,parser,feeds,words,async()=>new Response('<rss/>'));
    },
    rssParser:{parseString:async()=>({items:[{title:'Puerto Rico funding'}]})}
  };
  const start=server.indexOf('function scoreMarketSignal(');
  const end=server.indexOf('async function generateDailyBriefing()',start);
  const ingest=vm.runInNewContext(server.slice(start,end)+'\ningestMarketIntelligence',scope);
  await ingest();
  assert.deepEqual(errors,[]);
  const {rows:[stats]}=await pool.query(`SELECT count(*)::int total, count(rss_key)::int rss,
   count(*) FILTER(WHERE category='SERPER')::int serper,
   count(*) FILTER(WHERE source='NewsAPI')::int news FROM public.market_intelligence`);
  assert.equal(stats.total,100);
  assert.ok(stats.rss && stats.serper && stats.news);
  assert.ok((await pool.query('SELECT id FROM public.opportunity_events')).rows.length);
});
