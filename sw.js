// Yavaş bağlantı açılışı bekletmesin: resim, film ve haritalar telefondaki kopyadan verilir, yenisi arkada iner.
// Sayfanın yenisi en çok WAIT kadar beklenir. Yetişmezse eldeki açılır, yeni sürüm sonraki açılışa kalır.
// Her yayında C sürümünü artır: yeni sayfa ve harita dosyası önceden iner.
const C='horizon-v100',MEDIA='horizon-media',WAIT=1200;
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
  const maps=(await page.clone().text()).match(/maps\.js\?v=\w+/)[0],media=await caches.open(MEDIA);
  if(!await media.match(maps))await media.add(maps);
  const c=await caches.open(C);await c.put('./',page);if(!await media.match('assets/menu-78.webp?v=2'))await media.add('assets/menu-78.webp?v=2');await c.addAll(['manifest.json','icon-192.png','icon-512.png']);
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
    // Sayfa ile harita dosyası birlikte yenilenir. Harita inmeden yeni sayfaya geçilmez.
    if(page){
      const m=(await res.clone().text()).match(/maps\.js\?v=\w+/),media=await caches.open(MEDIA);
      if(m&&!await media.match(m[0]))await media.add(m[0]);
    }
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
    const next=update().then(res=>res.status===200?res:hit,()=>hit);e.waitUntil(next);
    return page?Promise.race([next,new Promise(f=>setTimeout(f,WAIT,hit))]):hit;
  })());
});
