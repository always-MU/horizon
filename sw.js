// Yavaş bağlantı açılışı bekletmesin: resim, film ve haritalar telefondaki kopyadan verilir, yenisi arkada iner.
// Sayfanın yenisi en çok WAIT kadar beklenir. Yetişmezse eldeki açılır, yeni sürüm sonraki açılışa kalır.
// Her yayında C sürümünü artır: yeni sayfa ve harita dosyası önceden iner.
const C='horizon-v118-field',MEDIA='horizon-media',WAIT=1200;
// Sayfanın onsuz bozuk göründüğü dosyalar: haritalar, ana menü, Sefere Çık ve TAÇ resmi. İnmeden yeni sayfaya geçilmez.
const needs=html=>[/maps\.js\?v=\w+/,/assets\/menu-78\.webp\?v=\w+/,/assets\/campaign\/sefer\.webp\?v=\w+/,/assets\/campaign\/tac\.webp\?v=\w+/].map(r=>html.match(r)?.[0]).filter(Boolean);
const fetchNeeds=async html=>{const media=await caches.open(MEDIA);for(const f of needs(html))if(!await media.match(f))await media.add(f)};
// Her yayında GitHub bütün dosyaları yeni sayar. Değişmeyen resim yeniden inmesin diye:
// adresinde ?v= olan dosya hiç sorulmaz (değişince sayısını artır), öbürlerinin yalnız boyutuna bakılır.
const unchanged=async(url,hit)=>{
  if(new URL(url).searchParams.has('v'))return true;
  const size=hit.headers.get('content-length'),head=size&&await fetch(url,{method:'HEAD',cache:'no-cache'}).catch(()=>null);
  return !!head&&head.status===200&&head.headers.get('content-length')===size;
};
const fresh=u=>fetch(u,{cache:'no-cache'});
// Sayfa kapansa ya da vazgeçse de indirme tamamlanıp saklanır. Aynı dosya iki kez istenmez.
const FILM='assets/horizon-intro.mp4?v=1',loading=new Map();
function load(url){
  let p=loading.get(url);
  if(!p){
    p=(async()=>{const res=await fresh(url),c=await caches.open(MEDIA);if(res.status===200)await c.put(url,res.clone());return res})();
    loading.set(url,p);p.catch(()=>{}).then(()=>loading.delete(url));
  }
  return p.then(res=>res.clone());
}
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil((async()=>{
  const page=await fresh('./');if(!page.ok)throw Error('Sayfa indirilemedi');
  await fetchNeeds(await page.clone().text());
  const c=await caches.open(C);await c.put('./',page);await c.addAll(['manifest.json','icon-192.png','icon-512.png']);
})())});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  // Aynı adreste başka uygulamalar da olabilir: yalnız HORIZON'un eski sürümleri silinir
  for(const k of await caches.keys())if(k.startsWith('horizon-v')&&k!==C)await caches.delete(k);
  const page=await (await caches.open(C)).match('./'),maps=page&&(await page.text()).match(/maps\.js\?v=\w+/)?.[0],media=await caches.open(MEDIA);
  if(maps)for(const q of await media.keys())if(q.url.includes('/maps.js')&&!q.url.endsWith(maps))await media.delete(q);
  await clients.claim();
  // Jenerik filmi bir sonraki açılışa hazır dursun
  if(!await media.match(FILM))await load(new URL(FILM,location).href).catch(()=>{});
})()));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range')||u.pathname.endsWith('.apk'))return;
  const page=r.mode==='navigate';
  if(page&&u.pathname!==new URL('./',location).pathname&&!u.pathname.endsWith('/index.html'))return;
  const key=page?'./':r,maps=u.pathname.endsWith('/maps.js'),store=page||u.pathname.endsWith('manifest.json')?C:MEDIA;
  const update=async()=>{
    const res=await fresh(page?'./':r);
    if(res.status!==200)return res;
    const c=await caches.open(store),copy=res.clone();
    if(page)await fetchNeeds(await res.clone().text());
    await c.put(key,copy);
    return res;
  };
  e.respondWith((async()=>{
    const hit=await (await caches.open(store)).match(key);
    if(!hit&&u.pathname.endsWith('.mp4')){const p=load(r.url);e.waitUntil(p.catch(()=>{}));return p}
    if(!hit){const res=await fresh(page?'./':r);
      if(res.status===200){const copy=res.clone();e.waitUntil(caches.open(store).then(c=>c.put(key,copy)).catch(()=>{}))}
      return res}
    if(maps)return hit;
    if(store===MEDIA){e.waitUntil(unchanged(r.url,hit).then(same=>same||update()).catch(()=>{}));return hit}
    const next=update().then(res=>res.status===200?res:hit,()=>hit);e.waitUntil(next);
    return page?Promise.race([next,new Promise(f=>setTimeout(f,WAIT,hit))]):hit;
  })());
});
