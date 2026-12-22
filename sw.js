// Yavaş bağlantı açılışı bekletmesin: resim, film ve haritalar telefondaki kopyadan verilir, yenisi arkada iner.
// Sayfanın yenisi en çok WAIT kadar beklenir. Yetişmezse eldeki açılır, yeni sürüm sonraki açılışa kalır.
// Her yayında C sürümünü artır: yeni sayfa ve harita dosyası önceden iner.
const C='horizon-v53',MEDIA='horizon-media',WAIT=1200;
const fresh=u=>fetch(u,{cache:'no-cache'});
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil((async()=>{
  const page=await fresh('./');if(!page.ok)throw Error('Sayfa indirilemedi');
  const maps=(await page.clone().text()).match(/maps\.js\?v=\w+/)[0],media=await caches.open(MEDIA);
  if(!await media.match(maps))await media.add(maps);
  const c=await caches.open(C);await c.put('./',page);await c.addAll(['manifest.json','icon-192.png','icon-512.png']);
})())});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==C&&k!==MEDIA)await caches.delete(k);
  const page=await (await caches.open(C)).match('./'),maps=page&&(await page.text()).match(/maps\.js\?v=\w+/)?.[0],media=await caches.open(MEDIA);
  if(maps)for(const q of await media.keys())if(q.url.includes('/maps.js')&&!q.url.endsWith(maps))await media.delete(q);
  await clients.claim();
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
    if(!hit){const res=await fresh(page?'./':r);
      if(res.status===200){const copy=res.clone();e.waitUntil(caches.open(store).then(c=>c.put(key,copy)).catch(()=>{}))}
      return res}
    if(maps)return hit;
    const next=update().then(res=>res.status===200?res:hit,()=>hit);e.waitUntil(next);
    return page?Promise.race([next,new Promise(f=>setTimeout(f,WAIT,hit))]):hit;
  })());
});
