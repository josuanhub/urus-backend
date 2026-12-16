const {chromium}=require('playwright'), chrome=require('@sparticuz/chromium'), assert=require('node:assert/strict')
const url=process.env.URUS_TEST_URL||'http://127.0.0.1:8087/urus/'
;(async()=>{
 const b=await chromium.launch({args:chrome.args,executablePath:await chrome.executablePath()})
 try {
 const p=await b.newPage({reducedMotion:'reduce'}), issues=[]
 p.on('pageerror',e=>issues.push(e.message))
 p.on('console',m=>{if(m.type()==='error')issues.push(m.text())})
 for(const width of [1440,390,320,768,1120]){
 await p.setViewportSize({width,height:900})
 const links=new Set([url]), ids=new Map(), anchors=[]
 for(const page of links){
  assert((await p.goto(page)).ok(),page)
  if(page===url)await p.screenshot({path:'/tmp/urus'+width+'.png'})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page+width)
  ids.set(page,await p.locator("[id]").evaluateAll(es=>es.map(e=>e.id)))
  {
   for(const link of await p.locator('a').evaluateAll(as=>as.map(a=>a.href))){
    const [path,id]=link.split('#')
    assert(path.startsWith(url),link)
    if(!path.endsWith('.pdf'))links.add(path)
    if(id)anchors.push([path,id])
   }
   if(width!==1440 && width!==390)continue
   if(page===url)await p.locator('.screen').screenshot({path:'/tmp/preview'+width+'.png'})
   for(const el of await p.locator('[data-tabs]').all()){
    for(const btn of await el.locator('button').all()){
      await btn.click({timeout:3000})
      assert.equal(await el.locator('article:visible').count(),1)
      assert.equal(await btn.getAttribute('aria-pressed'),'true')
    }
   }
   for(const el of await p.locator('summary').all())await el.click({timeout:3000})
  }
 }
 for(const [path,id] of anchors)assert(ids.get(path).includes(id),path+id)
 await p.goto(url)
 if(width<1101)await p.click('#menu')
 await p.click('nav .client')
 assert(await p.isVisible('dialog'))
 await p.keyboard.press('Escape')
 assert.match(await p.innerText('output'),/1,040 h.*15,600/s)
 await p.fill('#calc input >> nth=3','50')
 assert.match(await p.innerText('output'),/1,300 h/)
 await p.fill('#calc input >> nth=3','101')
 assert.match(await p.innerText('output'),/Revisa/)
 console.log(width,links.size,'OK')
 }
 assert.deepEqual(issues,[])
 }finally{await b.close()}
})()
