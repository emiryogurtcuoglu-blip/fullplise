// Çalıştır: node test/guncelle.test.js   (sahte yerel sunucu; Google'a bağlanmaz)
const http=require('http'),fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert'),{execFile}=require('child_process');
let mode='ok';const R=(n,s,c,d)=>({reviewer:{displayName:n},starRating:s,comment:c,createTime:d});
const srv=http.createServer((q,r)=>{const u=new URL(q.url,'http://x');if(u.pathname=='/token')return r.end('{"access_token":"T"}');
 if(mode=='500'){r.statusCode=500;return r.end()}
 assert.equal(q.headers.authorization,'Bearer T');
 r.end(JSON.stringify({averageRating:4.7619,totalReviewCount:4,...(u.searchParams.get('pageToken')?{reviews:[R('TEST C','ONE','TEST kötü','2026-03-01T00:00:00Z')]}:{nextPageToken:'p2',reviews:[R('TEST A','FIVE','TEST iyi\n\n(Translated by Google)\nTEST good','2026-01-01T00:00:00Z'),R('TEST B','FOUR','(Translated by Google) x\n\n(Original)\nTEST özgün','2026-02-01T00:00:00Z'),R('TEST D','FIVE',undefined,'2026-04-01T00:00:00Z')]})}))});
srv.listen(0,'127.0.0.1',async()=>{const b='http://127.0.0.1:'+srv.address().port,o=path.join(fs.mkdtempSync(os.tmpdir()+'/fpy'),'y.json');
 const run=()=>new Promise(k=>execFile('node',[path.join(__dirname,'../guncelle.mjs'),o],{env:{...process.env,NO_PROXY:'127.0.0.1',GBP_AUTH_URL:b+'/token',GBP_API_URL:b,GBP_CLIENT_ID:'GIZLI1',GBP_CLIENT_SECRET:'GIZLI2',GBP_REFRESH_TOKEN:'GIZLI3',GBP_LOCATION:'accounts/1/locations/2'}},(er,so,se)=>k({er,se})));
 try{let x=await run();assert.ok(!x.er,x.se);const t=fs.readFileSync(o,'utf8'),d=JSON.parse(t);
 assert.deepEqual(d.reviews.map(r=>[r.name,r.rating,r.text]),[['TEST C',1,'TEST kötü'],['TEST B',4,'TEST özgün'],['TEST A',5,'TEST iyi']]);assert.equal(d.rating,4.8);assert.equal(d.count,4);assert.ok(!t.includes('GIZLI'));
 mode='500';x=await run();assert.ok(x.er);assert.equal(fs.readFileSync(o,'utf8'),t,'hata olunca eski dosya korunmalı');console.log('TÜM TESTLER GEÇTİ')}catch(e){console.error(e);process.exitCode=1}srv.close()});
