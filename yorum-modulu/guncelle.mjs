// Google Business Profile → yorumlar.json  (günde 1 kez çalışır; paket gerektirmez, Node 18+)
// Anahtarlar yalnızca ortam değişkenlerinden okunur, çıktıya yazılmaz.
// Gerekli: GBP_CLIENT_ID GBP_CLIENT_SECRET GBP_REFRESH_TOKEN GBP_LOCATION ("accounts/123/locations/456")
import {writeFile,rename} from 'node:fs/promises';
const e=process.env,out=process.argv[2]||'yorumlar.json';
const AUTH=e.GBP_AUTH_URL||'https://oauth2.googleapis.com/token',API=e.GBP_API_URL||'https://mybusiness.googleapis.com/v4';
for(const k of['GBP_CLIENT_ID','GBP_CLIENT_SECRET','GBP_REFRESH_TOKEN','GBP_LOCATION'])if(!e[k])throw Error('Eksik ayar: '+k);
const j=async(u,o)=>{const r=await fetch(u,o);if(!r.ok)throw Error(`${new URL(u).host} HTTP ${r.status}`);return r.json()};
const {access_token}=await j(AUTH,{method:'POST',body:new URLSearchParams({client_id:e.GBP_CLIENT_ID,client_secret:e.GBP_CLIENT_SECRET,refresh_token:e.GBP_REFRESH_TOKEN,grant_type:'refresh_token'})});
const all=[];let page='',d;
do{d=await j(`${API}/${e.GBP_LOCATION}/reviews?pageSize=50&orderBy=updateTime%20desc${page&&'&pageToken='+encodeURIComponent(page)}`,{headers:{authorization:'Bearer '+access_token}});
 all.push(...(d.reviews||[]));page=d.nextPageToken||''}while(page);
const STAR={ONE:1,TWO:2,THREE:3,FOUR:4,FIVE:5};
// Google'ın eklediği çeviriyi at, müşterinin özgün metnini koru
const orig=t=>{const o=t.split('(Original)');return(o.length>1?o[1]:t.split('(Translated by Google)')[0]).trim()};
// Puana göre eleme YAPILMAZ: metinli en yeni 30 yorum, düşük puanlılar dahil
const reviews=all.map(r=>({name:r.reviewer?.isAnonymous?'Google kullanıcısı':r.reviewer?.displayName,rating:STAR[r.starRating],date:r.createTime,text:orig(r.comment||'')})).filter(r=>r.text&&r.name&&r.rating).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,30);
if(!reviews.length||!d.averageRating||!d.totalReviewCount)throw Error('Boş yanıt: eski dosya korunuyor');
await writeFile(out+'.tmp',JSON.stringify({updated:new Date().toISOString(),rating:Math.round(d.averageRating*10)/10,count:d.totalReviewCount,reviews}));
await rename(out+'.tmp',out);console.log(`${reviews.length} yorum yazıldı, toplam ${d.totalReviewCount}`);
