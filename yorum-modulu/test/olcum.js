// Canlı sayfada A/B: Elfsight (olduğu gibi) ↔ yeni modül (yalnızca bu tarayıcıda değiştirilir, siteye yazmaz)
// Çalıştır: node test/olcum.js [url] [yorumlar.json]   Gerekli: playwright + sitenin tüm sunucularına erişim
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const url=process.argv[2]||'https://www.fullplise.com/tr',feed=fs.readFileSync(process.argv[3]||path.join(__dirname,'../onizleme/yorumlar.json'),'utf8');
const mod=fs.readFileSync(path.join(__dirname,'../modul.html'),'utf8').replace('__FEED__','/__fpy.json');
const N=+process.env.N||3,ANALITIK=/googletagmanager|google-analytics|doubleclick|facebook|clarity/; // ziyaret istatistiklerini kirletmemek için iki tarafta da kapalı
async function once(b,v,mob){const c=await b.newContext({viewport:mob?{width:390,height:844}:{width:1440,height:900},isMobile:mob,hasTouch:mob,serviceWorkers:'block'}),p=await c.newPage(),s=await c.newCDPSession(p);
 await s.send('Network.enable');await s.send('Emulation.setCPUThrottlingRate',{rate:mob?4:1});
 await s.send('Network.emulateNetworkConditions',mob?{offline:false,latency:150,downloadThroughput:204800,uploadThroughput:96000}:{offline:false,latency:40,downloadThroughput:1280000,uploadThroughput:1280000});
 const reqs={},fail=new Set();let bytes=0,js=0,n=0,elf=0;
 s.on('Network.responseReceived',e=>reqs[e.requestId]=e);
 s.on('Network.loadingFinished',e=>{n++;bytes+=e.encodedDataLength;const q=reqs[e.requestId];if(q?.type=='Script')js+=e.encodedDataLength;if(/elfsight/.test(q?.response.url))elf++});
 p.on('requestfailed',r=>{const h=new URL(r.url()).host;if(!ANALITIK.test(h))fail.add(h)});
 await p.route(ANALITIK,r=>r.abort());
 await p.route('**/__fpy.json',r=>r.fulfill({contentType:'application/json',body:feed}));
 if(v=='yeni')await p.route(url,async r=>{const q=await r.fetch(),t=await q.text(),y=t.replace(/<div class="elfsight-app-[\s\S]*?<\/script>/,()=>mod);if(y===t)throw Error('Elfsight bloğu bulunamadı');await r.fulfill({response:q,body:y})});
 await p.addInitScript(()=>{window.__m={lcp:0,cls:0,tbt:0};const o=(t,f)=>new PerformanceObserver(l=>l.getEntries().forEach(f)).observe({type:t,buffered:true});o('largest-contentful-paint',e=>__m.lcp=e.startTime);o('layout-shift',e=>{if(!e.hadRecentInput)__m.cls+=e.value});o('longtask',e=>__m.tbt+=Math.max(0,e.duration-50))});
 await p.goto(url,{waitUntil:'load',timeout:90000});await p.waitForTimeout(3000);
 const snap=async()=>({...(await p.evaluate(()=>__m)),jsKB:js/1024,topKB:bytes/1024,istek:n,elfsightIstek:elf});
 const a=await snap();await p.mouse.wheel(0,300);await p.waitForTimeout(500);
 await p.evaluate(()=>document.querySelector('.placeholder_google_puan_1748617110').scrollIntoView({behavior:'instant'}));await p.waitForTimeout(6000);
 const z=await snap();await c.close();return{a,z,fail}}
const med=x=>x.sort((a,b)=>a-b)[x.length>>1];
(async()=>{const b=await chromium.launch(),bad=new Set();for(const mob of[true,false]){const o={elfsight:[],yeni:[]};
 for(let i=0;i<N;i++)for(const v of i%2?['yeni','elfsight']:['elfsight','yeni']){const r=await once(b,v,mob);r.fail.forEach(h=>bad.add(h));o[v].push(r)}
 const t={};for(const v in o)for(const[k,ad]of[['a','açılış'],['z','yorumlara inince']])t[`${v} / ${ad}`]=Object.fromEntries(Object.keys(o[v][0][k]).map(m=>[m,+med(o[v].map(r=>r[k][m])).toFixed(m=='cls'?3:0)]));
 console.log(mob?'\nMOBİL (4x CPU, yavaş 4G)':'\nMASAÜSTÜ',`— ${N} ölçüm, medyan`);console.table(t)}
 await b.close();if(bad.size){console.log('\nGEÇERSİZ ÖLÇÜM — erişilemeyen sunucular:',[...bad].join(', '));process.exit(2)}})();
