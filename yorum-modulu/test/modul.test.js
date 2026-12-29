// Çalıştır: node test/modul.test.js   (yalnızca TEST verisi; siteye çıkmaz)
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'../modul.html'),'utf8').replace('__FEED__','/feed.json').replace('__PLACE__','TESTTESTTESTTESTTESTTEST');
const shots=process.env.SHOTS;
const long='TEST METNİ uzun kumaş açıklaması. '.repeat(20);
const mk=(n,r,t)=>({name:n,rating:r,date:'2026-10-0'+(1+Math.floor(r))+'T10:00:00Z',text:t});
const feed=(o={})=>({updated:new Date().toISOString(),rating:4.8,count:95,reviews:[mk('Test A',5,long),mk('<img src=x onerror=window.xss=1>',2,'TEST montajı <b>kolay</b>'),mk('Şule Test',5,'TEST kargo hızlı'),mk('Test D',4,'TEST KALİTE iyi'),mk('Test E',5,'TEST'),...Array.from({length:7},(_,i)=>mk('Test '+i,5,'TEST'))],...o});
(async()=>{const b=await chromium.launch();
const run=async(lang,vp,body,status=200)=>{const p=await b.newPage({viewport:vp,hasTouch:vp.width<768});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 let hits=0;await p.route('http://t.test/**',r=>{if(r.request().url().endsWith('feed.json')){hits++;return r.fulfill({status,contentType:'application/json',body:JSON.stringify(body)})}
  return r.fulfill({contentType:'text/html; charset=utf-8',body:`<!doctype html><html lang="${lang}"><meta name=viewport content="width=device-width"><style>body{margin:0;font-family:sans-serif}button{background:red!important}</style><div style="height:2500px"></div>${src}<div id=after style="height:900px">sonrası</div></html>`})});
 await p.goto('http://t.test/');await p.evaluate(()=>{window.cls=0;new PerformanceObserver(l=>l.getEntries().forEach(e=>window.cls+=e.value)).observe({type:'layout-shift',buffered:true})});
 await p.waitForTimeout(300);assert.equal(hits,0,'ekran dışındayken istek atılmamalı');
 const h0=await p.evaluate(()=>document.querySelector('.fp-yorum').offsetHeight);
 await p.evaluate(()=>document.querySelector('.fp-yorum').scrollIntoView());await p.waitForTimeout(700);
 const h1=await p.evaluate(()=>document.querySelector('.fp-yorum').offsetHeight);
 const inner=await p.evaluate(()=>document.querySelector('.fp-yorum').shadowRoot.querySelector('section').offsetHeight);
 const cls=await p.evaluate(()=>window.cls);console.log(lang,vp.width,'yükseklik',h0,h1,'içerik',inner,'CLS',cls);
 assert.equal(h0,h1);assert.equal(cls,0);assert.equal(hits,1);assert.deepEqual(errs,[]);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'yatay taşma');return p};
const M={width:390,height:844},D={width:1440,height:900};
await Promise.all(['tr','en','de','nl'].map(async l=>{for(const v of[{width:320,height:640},M,{width:768,height:1024},D]){const p=await run(l,v,feed());if(shots)await p.locator('.fp-yorum').screenshot({path:`${shots}/${l}-${v.width}.png`});
 const w=await p.evaluate(()=>{const s=document.querySelector('.fp-yorum').shadowRoot,c=s.querySelector('.c'),l=s.querySelector('.l');return Math.round(l.clientWidth/c.offsetWidth)});assert.equal(w,v.width<768?1:3);const tam=await p.evaluate(()=>{const s=document.querySelector('.fp-yorum').shadowRoot,R=s.querySelector('.l').getBoundingClientRect().right;return[...s.querySelectorAll('.c')].filter(c=>c.getBoundingClientRect().right<=R+1).length});assert.equal(tam,w,'kartlar tam görünmeli');await p.close()}}));
let p=await run('tr',D,feed());const q=s=>p.locator('.fp-yorum').locator(s);
assert.equal(await q('.c').count(),8,'en fazla 8 yorum');assert.equal(await q('.c img, .c b').count(),0);assert.ok(!await p.evaluate(()=>window.xss),'XSS');
assert.equal(await q('.r').count(),1);await q('.r').click();assert.equal(await q('.r').getAttribute('aria-expanded'),'true');
await q('[data-v="1"]').click();await p.waitForTimeout(600);assert.ok(await q('.l').evaluate(e=>e.scrollLeft>0));
for(const[i,n]of[[1,1],[2,1],[3,1],[4,1],[0,8]]){await q(`[data-i="${i}"]`).click();assert.equal(await q('.c').count(),n,'filtre '+i)}
p=await run('tr',M,feed({updated:'2026-01-01T00:00:00Z'}));assert.equal(await q('.c').count(),0,'30 günden eski veri gösterilmemeli');assert.equal(await q('.p').count(),1);
p=await run('de',M,{},500);assert.equal(await q('.c').count(),0);assert.equal(await q('.p').count(),1);
p=await run('tr',M,feed());await q('[data-d="7"]').click();await p.waitForTimeout(900);assert.equal(await q('[data-d="7"]').getAttribute('aria-current'),'true');assert.ok(await q('.c').first().evaluate(e=>e.offsetWidth<e.parentNode.clientWidth*.9),'sıradaki kart görünmeli');
console.log('TÜM TESTLER GEÇTİ');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
