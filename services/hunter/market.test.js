const test=require('node:test'),assert=require('node:assert/strict');
const {runHunterMarket}=require('./brain'),{render}=require('./report');
const day='2026-12-22';
const job={title:'Accounts Payable Analyst',absolute_url:'https://example.org/1',company_name:'<script>',updated_at:day};
const bid={id:'OP123',notice_status:'Published',notice_type:'Invitation for Bids',bid_description:'Records management system',noticedate:day,submission_deadline_date:'2027-01-02',project_name:'Demo'};
test('Filtros de Scout, deduplicación y salida segura',async()=>{
 const r=await runHunterMarket((url,s)=>{
  if(s==='wb')return {procnotices:[bid,{...bid,id:'OP2',notice_type:'Contract Award'},{...bid,id:'OP3',submission_deadline_date:day}]};
  if(s==='stripe')return {jobs:[job,job,{...job,title:'People Operations Onboarding Specialist'},{...job,title:'Procurement Operations',absolute_url:'javascript:alert(1)'}]};
  throw Error();
 },day);
 assert.equal(r.eligible,3);assert.equal(r.groups.length,2);assert.equal(r.groups[0].employers,1);
 assert.equal(r.groups[1].buyers,1);assert.ok(!render(r).includes('<script>'));
 assert.equal(r.coverage.filter(x=>x.failed).length,7);
});
test('Fallo total no produce informe vacío',()=>assert.rejects(runHunterMarket(()=>{throw Error()},day)));
