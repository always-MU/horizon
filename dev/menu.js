// Keep text controls available until the menu sprite is ready.
const menuArt=$('heroImg');
const revealArt=()=>$('vMenu').classList.toggle('artReady',menuArt.naturalWidth>0);
menuArt.addEventListener('load',revealArt);
if(menuArt.complete)revealArt();
// Resim yenilenince (?v= artınca) yavaş bağlantıda yenisi inene kadar telefondaki eski kopya görünür
async function keepOldArt(url,show){
  try{
    const c=await caches.open('horizon-media');if(await c.match(url))return;
    const path=new URL(url,location).pathname,old=(await c.keys()).filter(q=>new URL(q.url).pathname===path).pop();
    if(!old)return;
    const copy=URL.createObjectURL(await (await c.match(old)).blob()),img=new Image();
    show(copy);img.onload=()=>show(url);img.src=url;
  }catch(e){}
}
const cssArt=(name,url)=>document.documentElement.style.setProperty(name,`url("${new URL(url,location)}")`);
if(window.caches){
  const menuURL=menuArt.getAttribute('src');
  if(!menuArt.complete)keepOldArt(menuURL,u=>{menuArt.src=u;cssArt('--art-menu',u)});
  for(const [name,v] of [['command',3],['letters',2],['honours',2]])keepOldArt(`assets/campaign/${name}.webp?v=${v}`,u=>cssArt('--art-'+name,u));
}
function menuConnection(){
  const note=$('netNote'),sub=$('mAccSub'),ready=navigator.onLine&&note.textContent.startsWith('🟢');
  const offline=!navigator.onLine||note.textContent.startsWith('🔴');
  note.hidden=ready||!navigator.onLine;
  sub.dataset.state=ready?'ready':offline?'off':'pending';
  sub.textContent=ready?'Çevrimiçi':offline?'Çevrimdışı':'Bağlanıyor';
}
new MutationObserver(menuConnection).observe($('netNote'),{childList:true,characterData:true,subtree:true});
addEventListener('online',menuConnection);addEventListener('offline',menuConnection);
menuConnection();
// ---------- Profil: kullanıcı adı + avatar ----------
var PROF=(()=>{let p={};try{p=JSON.parse(vault.getItem('horizon-prof')||'{}')}catch(e){}return{name:p.name||'',av:p.av||'',t:p.t||0}})();
const AVS=['🪖','🎖️','🦅','🐺','🦁','🐻','🐯','🦊','🐉','⚔️','🛡️','👑','🔥','⭐','🏹','💣','🚀','🐎'];
// Avatarlar başka oyunculardan gelir: yalnız düz base64 resim ya da kısa emoji kabul edilir
const AVIMG=/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;
function avHTML(av,cls){av=String(av||'🎖️');const img=AVIMG.test(av);if(!img&&av.length>16)av='🎖️';const seal=['🐯','🐺','🦅','🦁'].indexOf(av);return`<span class="av ${cls||''}"${seal>=0?` data-seal="${seal}"`:''}>${img?`<img src="${av}" alt="">`:withTank(esc(av))}</span>`}
function pcIcon(q){return q.av?avHTML(q.av,'pcav').replace('class="av pcav"',`class="av pcav" style="border-color:${q.color}"`):crest(q.color)}
function saveProf(cloudToo){PROF.t=Date.now();try{vault.setItem('horizon-prof',JSON.stringify(PROF));if(PROF.name)vault.setItem('horizon-name',PROF.name)}catch(e){}
  if(PROF.name){myName=PROF.name;if(setupP[0]&&!setupP[0].ai){setupP[0].name=PROF.name;drawSetup()}}if(cloudToo&&window.cloudPut)cloudPut('profile',PROF);if(window.STATS)pubPush();refreshMenu()}
if(PROF.name){myName=PROF.name;if(setupP[0]){setupP[0].name=PROF.name;drawSetup()}}
let pfAvSel='';
function drawProf(){$('pfAv').innerHTML=avHTML(pfAvSel);$('pfGrid').innerHTML=AVS.map(a=>`<button data-av="${a}" class="${a===pfAvSel?'on':''}">${withTank(a)}</button>`).join('')}
function openProf(){pfAvSel=PROF.av||'🪖';$('pfName').value=PROF.name||myName||'';drawProf();$('pfStats').innerHTML=statHTML(STATS);
  const u=AU?.user;
  $('pfAcc').innerHTML=u?
    `<div class="pfStatus">Google hesabı bağlı</div><div class="pfEmail">${esc(u.email||u.displayName||'Komutan')}</div>
    <button id="pfOut">Hesaptan çıkış yap</button>
    <div class="btns"><button id="pfFr">Arkadaşlar</button><button id="pfSync">Eşitle</button></div>`:
    `<div class="pfStatus">Misafir olarak oynuyorsun</div>
    <button id="pfIn" class="pri">Google ile giriş yap</button>`;
  $('ovProf').classList.add('show');
  $('pfAcc').parentElement.scrollTop=0}
$('pfGrid').onclick=e=>{const b=e.target.closest('[data-av]');if(!b)return;pfAvSel=b.dataset.av;drawProf()};
$('pfUp').onclick=()=>$('pfFile').click();
$('pfFile').onchange=e=>{const f=e.target.files&&e.target.files[0];if(!f)return;const url=URL.createObjectURL(f),im=new Image();
  im.onload=()=>{const S=96,c=document.createElement('canvas');c.width=c.height=S;const k=Math.min(im.width,im.height);c.getContext('2d').drawImage(im,(im.width-k)/2,(im.height-k)/2,k,k,0,0,S,S);
    pfAvSel=c.toDataURL('image/jpeg',.72);URL.revokeObjectURL(url);drawProf();toast('📷 Fotoğraf hazır, Kaydet de')};
  im.onerror=()=>toast('Bu resim açılamadı');im.src=url;e.target.value=''};
$('pfCancel').onclick=()=>$('ovProf').classList.remove('show');
$('pfOk').onclick=()=>{const n=$('pfName').value.trim();if(!n)return toast('Bir kullanıcı adı yaz ✍');PROF.name=n.slice(0,14);PROF.av=pfAvSel;saveProf(true);$('ovProf').classList.remove('show');toast('🪖 Profil kaydedildi')};
$('pfAcc').onclick=e=>{const id=e.target.id;if(id==='pfIn'){$('ovProf').classList.remove('show');hzGoogle()}if(id==='pfSync'){syncCloud(false);statsSync()}if(id==='pfFr'){$('ovProf').classList.remove('show');openFriends()}
  if(id==='pfOut'){
    const btn=e.target;btn.disabled=true;
    AU.signOut().then(()=>{$('ovProf').classList.remove('show');toast('Çıkış yapıldı. Misafir modundasın.');refreshMenu()})
      .catch(()=>{btn.disabled=false;toast('Çıkış yapılamadı. Tekrar dene.',2600)})
  }};
// ---------- Ana menü: devam et, kayıtlı oyunlar, ayarlar, müzik ----------
function getSaves(){try{return JSON.parse(vault.getItem('horizon-saves')||'[]')}catch(e){return[]}}
function putSaves(l){try{vault.setItem('horizon-saves',JSON.stringify(l));return true}catch(e){toast('⚠ Yer kalmadı, eski kayıtlardan birini sil.',3000);return false}}
// Silinen kayıtların saati. Bağlantı yokken silinen kayıt buluttan geri gelmez, sonraki eşitlemede oradan da silinir.
function dropSave(id){
  if(!putSaves(getSaves().filter(x=>x.id!==id)))return false;
  const gone=Object.entries({...readLocal('horizon-saves-del',{}),[id]:Date.now()}).sort((a,b)=>b[1]-a[1]).slice(0,200);
  try{vault.setItem('horizon-saves-del',JSON.stringify(Object.fromEntries(gone)))}catch(e){}
  cloudPut('saves/'+id,null);return true}
function fmtDate(t){const d=new Date(t),z=n=>String(n).padStart(2,'0');return`${z(d.getDate())}.${z(d.getMonth()+1)}.${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}`}
function stDesc(g){const m=MAPS[g.map]||MAPS.tr;return`${m.fl} ${m.ad}${m.base?" ("+SZN[m.sz]+")":""} · ${g.setup?'hazırlık':g.turn+'. tur'} · ${g.players.length} komutan`}
function refreshMenu(){
  let g=null;try{g=JSON.parse(vault.getItem('horizon1'))}catch(e){}
  if(g&&(!MAPS[g.map||'tr']||!g.owner||g.owner.length!==MAPS[g.map||'tr'].P.length))g=null;$('mCont').hidden=!(g&&g.players&&g.winner==null);if(g&&g.players)$('mContSub').textContent=stDesc(g).slice(((MAPS[g.map]||MAPS.tr).fl||'').length).trim();
  let rc=null;try{rc=vault.getItem('horizon-v2-room')}catch(e){}
  $('mBack').hidden=!rc;if(rc)$('mBackSub').textContent=`Oda ${rc} · kaldığın yerden devam`;
  const n=getSaves().length;$('mSavesN').textContent=n?`${n} kayıt`:'';
  // İlk çağrıda ağ ve profil henüz hazır değil. Profil kurulunca menü yeniden çizilir.
  if(!PROF)return;
  $('mName').textContent=PROF.name||myName||'Komutan';
  $('mAcc').title=($('mName').textContent)+' · '+(AU?.user?'Google bağlı':'Giriş yap');
  $('mAccIc').innerHTML=PROF?.av&&!['👑','🐯'].includes(PROF.av)?avHTML(PROF.av):'';
}
$('mCont').onclick=()=>{$('setup').style.display='none';resume()};
$('mBack').onclick=async()=>{let rc=null;try{rc=vault.getItem('horizon-v2-room')}catch(e){}if(!rc)return refreshMenu();if(!DB)return toast('🔌 Online bağlantı kuruluyor, birkaç saniye sonra tekrar dokun.',2500);try{await onlineSeat();enterRoom(rc)}catch{toast('Oturum başlatılamadı. Tekrar dene.')}};
// Şeritlerin köşesindeki çarpı: sorar, onay gelince bekleyen oyunu kaldırır
$('mContX').onclick=()=>{let g=null;try{g=JSON.parse(vault.getItem('horizon1'))}catch(e){}if(!g)return refreshMenu();
  info('✖ Oyunu kapat?',`Bekleyen oyun: <b>${esc(stDesc(g))}</b><br>Silinsin mi, emin misin? Geri alınamaz.${getSaves().some(x=>x.id===g.saveId)?'<br><small>💾 Kayıtlı oyunlardaki kopyası durur.</small>':''}`,[['Vazgeç','pri',null],['Evet, sil','red',()=>{
    if(!NET.on){token++;st=null}
    try{vault.removeItem('horizon1');curGone()}catch(e){}
    clearTimeout(curQ);cloudPut('cur',null);refreshMenu();toast('🗑 Bekleyen oyun silindi')}]])};
$('mBackX').onclick=()=>{let rc=null;try{rc=vault.getItem('horizon-v2-room')}catch(e){}if(!rc)return refreshMenu();
  info('✖ Çevrimiçi oyunu kapat?',`<b>Oda ${esc(rc)}</b> kapatılsın mı, emin misin?<br>Oyun sürüyorsa yerine 🤖 bot geçer ve bu oyuna geri dönemezsin.`,[['Vazgeç','pri',null],['Evet, kapat','red',async()=>{
    if(!DB)return toast('🔌 Online bağlantı kuruluyor, birkaç saniye sonra tekrar dene.',2500);
    const b=$('mBackX'),epoch=accountEpoch;b.disabled=true;
    try{await onlineSeat();await quitRoom(rc)}
    catch(e){if(!fatal(e))return toast('Oyun kapatılamadı. Bağlantını kontrol edip tekrar dene.',3000)}
    finally{b.disabled=false}
    if(epoch!==accountEpoch)return;
    try{if(vault.getItem('horizon-v2-room')===rc)vault.removeItem('horizon-v2-room');vault.removeItem('pending/'+rc)}catch(e){}
    refreshMenu();toast('🚪 Çevrimiçi oyun kapatıldı')}]])};
function drawSaves(){const l=getSaves();
  $('svList').innerHTML=l.length?l.map(x=>`<div class="svi"><button class="svgo" data-id="${x.id}">${MAPS[x.st.map||"tr"]?`<span class="hzMini">${hzAtlasArt(x.st.map||"tr")}</span>`:""}<b>${esc(x.name)}</b><small>${fmtDate(x.t)} · ${withTank(esc(stDesc(x.st)))}</small></button><button class="svdel" data-del="${x.id}" aria-label="Sil"><svg viewBox="0 0 24 24" fill="none" stroke="#f5ce83" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6H21M9 6V3H15V6M5 6L6 21H18L19 6M10 10V17M14 10V17"/></svg></button></div>`).join(''):'<div class="diffnote">Henüz kayıtlı oyun yok. Oyun sırasında ☰ menüden ya da geri tuşundan <b>💾 Kaydet</b> diyebilirsin.</div>'}
$('mSaves').onclick=()=>{drawSaves();showView('vSaves')};
$('svList').onclick=e=>{const d=e.target.closest('[data-del]');if(d){const id=d.dataset.del,x=getSaves().find(y=>y.id===id);if(!x)return;
    return info('🗑 Kaydı sil?',`<b>${esc(x.name)}</b> silinsin mi? Geri alınamaz.`,[['Vazgeç','pri',null],['Sil','red',()=>{if(!dropSave(id))return;drawSaves();refreshMenu();toast('🗑 Silindi')}]])}
  const b=e.target.closest('.svgo');if(!b)return;const x=getSaves().find(y=>y.id===b.dataset.id);if(!x)return;
  const go=()=>{try{vault.setItem('horizon1',JSON.stringify(x.st))}catch(e){return toast('Kayıt yüklenemedi. Depolama alanını kontrol et.')}NET.on=false;$('setup').style.display='none';resume();toast('💾 '+x.name+' yüklendi',1800)};
  let cur=null;try{cur=JSON.parse(vault.getItem('horizon1'))}catch(e){}
  if(cur&&cur.winner==null&&cur.saveId!==x.id)info('▶ Kayıtlı oyunu aç?','Şu an <b>Devam et</b>te bekleyen oyunun yerine bu kayıt açılacak. Onu da saklamak istersen önce kaydet.',[['Aç','pri',go],['Vazgeç','',null]]);else go()};
function askSave(thenMenu){if(!st||NET.on)return;const m=MAPS[st.map]||MAPS.tr,def=st.saveName||`${m.ad} · ${st.setup?'hazırlık':st.turn+'. tur'}`;
  info('💾 Oyunu kaydet',`<div style="color:var(--dim);margin-bottom:8px">Kayda bir ad ver:</div><input id="svName" maxlength="28" value="${esc(def)}" aria-label="Kayıt adı" style="text-align:center">`,[
    ['Kaydet ve devam et','pri',()=>doSave(false)],['Kaydet ve menüye dön','',()=>doSave(true)],['Vazgeç','',null]]);
  setTimeout(()=>{const i=$('svName');if(i){i.focus();i.select()}},80)}
function doSave(menu){const name=($('svName')?.value||'').trim()||'Kayıt';if(!st)return;
  if(!st.saveId||st.saveName!==name)st.saveId='s'+Date.now().toString(36);st.saveName=name;
  const l=getSaves().filter(x=>x.id!==st.saveId);l.unshift({id:st.saveId,name,t:Date.now(),st:JSON.parse(JSON.stringify(st))});if(l.length>30)l.length=30;
  if(!putSaves(l))return;save();cloudPut('saves/'+st.saveId,{id:st.saveId,name,t:Date.now(),s:JSON.stringify(st)});toast(`💾 “${name}” kaydedildi`,2000);HZA.vib(30);if(menu)localToMenu()}
function localToMenu(){if(st&&!NET.on)save();token++;autoOff();closeOv();fxRoute(null);st=null;$('setup').style.display='block';showView('vMenu')}
// ayarlar
function drawSet(){const tg=(id,on)=>{if(id!=='sDice'){$(id).setAttribute('aria-pressed',String(on));$(id).setAttribute('aria-label',$(id).parentElement.querySelector('span').textContent.trim())}$(id).textContent=on?'Açık':'Kapalı';$(id).classList.toggle('on',on)};
  tg('sDice',SET.diceAnim!==false);$('sDice').setAttribute('aria-checked',String(SET.diceAnim!==false));
  tg('sMus',SET.mus);tg('sSfx',SET.sfx);tg('sTap',SET.tap);tg('sVib',SET.vib);tg('sVoice',SET.voice);tg('sChat',SET.chat);
  $('tiltRow').hidden=!('tilt' in SET);tg('sTilt',!!SET.tilt);
  $('sMv').value=Math.round(SET.mv*100);$('sMvN').textContent=$('sMv').value+'%';$('sSv').value=Math.round(SET.sv*100);$('sSvN').textContent=$('sSv').value+'%';
  $('sTv').value=Math.round(SET.tv*100);$('sTvN').textContent=$('sTv').value+'%';$('sCv').value=Math.round(SET.cv*100);$('sCvN').textContent=$('sCv').value+'%'}
function openSet(){drawSet();$('ovSet').querySelector('.sheet').scrollTop=0;$('ovSet').classList.add('show')}
$('mSet').onclick=openSet;
// Kapalı sesin çubuğu kaydırılınca ses açılır, yoksa geri açmanın yolu görünmüyor
const soundOn=k=>{if(!SET[k]){SET[k]=true;drawSet()}};
$('sMus').onclick=()=>{SET.mus=!SET.mus;saveSet();HZA.ctx();HZA.vol();drawSet()};
$('sSfx').onclick=()=>{SET.sfx=!SET.sfx;saveSet();HZA.vol();drawSet()};
$('sTap').onclick=()=>{SET.tap=!SET.tap;saveSet();HZA.vol();drawSet()};
$('sTv').oninput=e=>{SET.tv=e.target.value/100;soundOn('tap');$('sTvN').textContent=e.target.value+'%';HZA.vol();HZA.S.tap()};
$('sCv').oninput=e=>{SET.cv=e.target.value/100;soundOn('voice');$('sCvN').textContent=e.target.value+'%';HZA.vol()};$('sCv').onchange=()=>{saveSet();HZA.S.msg()};
$('sVoice').onclick=()=>{SET.voice=!SET.voice;saveSet();HZA.vol();drawSet();window.drawDock&&drawDock()};
$('sChat').onclick=()=>{SET.chat=!SET.chat;saveSet();drawSet();window.drawDock&&drawDock()};
$('sDice').onclick=()=>{SET.diceAnim=SET.diceAnim===false;saveSet();drawSet()};
$('sTilt').onclick=()=>{SET.tilt=!SET.tilt;saveSet();drawSet()};
$('sVib').onclick=()=>{SET.vib=!SET.vib;saveSet();drawSet();HZA.vib(TURN_VIB)};
$('sMv').oninput=e=>{SET.mv=e.target.value/100;soundOn('mus');$('sMvN').textContent=e.target.value+'%';HZA.ctx();HZA.vol()};
$('sSv').oninput=e=>{SET.sv=e.target.value/100;soundOn('sfx');$('sSvN').textContent=e.target.value+'%';HZA.vol()};
$('sSv').onchange=()=>{saveSet();HZA.S.win()};$('sMv').onchange=saveSet;$('sTv').onchange=saveSet;
$('sOk').onclick=()=>{saveSet();$('ovSet').classList.remove('show')};
$('ovSet').onclick=e=>{if(e.target.id==='ovSet'){saveSet();$('ovSet').classList.remove('show')}};
// ---------- Google hesabı + bulut yedek ----------
var AU=null;const CB='https://horizon-oyun-default-rtdb.europe-west1.firebasedatabase.app/users/';
async function privateRequest(url,m,body){
  const id=accountId,epoch=accountEpoch;
  const valid=()=>id&&id===AU?.user?.uid&&epoch===accountEpoch;
  if(!valid())throw Error('Oturum değişti');
  const tk=await AU.token();
  if(!tk||!valid())throw Error('Oturum değişti');
  const r=await fetch(url+'.json?auth='+encodeURIComponent(tk),{method:m,headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  if(!r.ok)throw Error('HTTP '+r.status);
  const data=await r.json();
  if(!valid())throw Error('Oturum değişti');
  return data;
}
async function cloud(m,path,body){return privateRequest(CB+accountId+'/'+path,m,body)}
window.cloudPut=cloudPut;function cloudPut(path,v){if(AU&&AU.user)cloud(v==null?'DELETE':'PUT',path,v==null?undefined:v).catch(()=>{})}
let curT=0,curQ=null;
window.hzCloudCur=()=>{if(!AU||!AU.user)return;clearTimeout(curQ);curQ=setTimeout(()=>{let g=null;try{g=vault.getItem('horizon1')}catch(e){}
  cloudPut('cur',g?{t:Date.now(),s:g}:null)},Date.now()-curT>8000?300:4000);curT=Date.now()};
async function syncCloud(quiet){if(!AU||!AU.user)return;try{
  const cs=await cloud('GET','saves')||{},gone=readLocal('horizon-saves-del',{});
  for(const id of Object.keys(cs))if(cs[id]&&cs[id].t<=gone[id]){await cloud('DELETE','saves/'+id);delete cs[id]}
  const loc=getSaves(),map={};
  loc.forEach(x=>map[x.id]=x);Object.values(cs).forEach(c=>{if(!c||!c.id||!c.s)return;const l=map[c.id];if(!l||c.t>l.t){try{map[c.id]={id:c.id,name:c.name,t:c.t,st:JSON.parse(c.s)}}catch(e){}}});
  const all=Object.values(map).sort((a,b)=>b.t-a.t).slice(0,30);putSaves(all);
  const up={};all.forEach(x=>{const c=cs[x.id];if(!c||c.t<x.t)up[x.id]={id:x.id,name:x.name,t:x.t,s:JSON.stringify(x.st)}});
  if(Object.keys(up).length)await cloud('PATCH','saves',up);
  let cc=await cloud('GET','cur');if(cc&&cc.t<=+(vault.getItem('horizon-cur-del')||0)){await cloud('DELETE','cur');cc=null}let lg=null;try{lg=JSON.parse(vault.getItem('horizon1'))}catch(e){}
  if(cc&&cc.s&&(!lg||(lg.savedAt||0)<cc.t-2000)){if(!(st&&$('setup').style.display==='none')){vault.setItem('horizon1',cc.s)}}
  else if(lg&&lg.winner==null&&(!cc||(lg.savedAt||0)>cc.t))await cloud('PUT','cur',{t:lg.savedAt||Date.now(),s:JSON.stringify(lg)});
  const cp=await cloud('GET','profile');if(cp&&cp.name&&(cp.t||0)>(PROF.t||0)){PROF.name=cp.name;PROF.av=cp.av||'';PROF.t=cp.t;saveProf(false)}else if(PROF.name&&(!cp||(cp.t||0)<PROF.t))await cloud('PUT','profile',PROF);
  refreshMenu();if(!$('vSaves').hidden)drawSaves();if(!quiet)toast('☁️ Kayıtlar hesabınla eşitlendi',1800)}catch(e){if(!quiet)toast('☁️ Eşitlenemedi, bağlantını kontrol et',2200)}}
function hzGoogle(){if(!window.HZAUTHP)return info('🔒 Google girişi','Google ile giriş, <b>always-mu.github.io/horizon</b> adresinde çalışır.',[['Tamam','pri',null]]);
  toast('🔑 Google açılıyor…',1500);
  HZAUTHP.then(a=>{if(!a)throw{code:'yuklenemedi'};return a.signIn()}).catch(googleError)}
function googleError(e){const c=e&&e.code||'';
    if(/cancelled/.test(c))return;
    if(/popup-closed/.test(c))return toast('Google girişi tamamlanmadı.',2400);
    if(/yarida-kaldi|missing-initial-state|web-storage-unsupported/.test(c))return info('🔑 Google girişi tamamlanmadı','Oyunu ana ekran simgesinden açtıysan önce doğrudan <b>Safari</b> ya da <b>Chrome</b> içinde açıp dene. Gizli sekmede giriş çalışmayabilir.<br><br>Misafir olarak oynamaya devam edebilirsin.',[['Tamam','pri',null],['Tekrar dene','',hzGoogle]]);
    if(/unauthorized-domain/.test(c))return info('🔒 Bir ayar eksik','Firebase\'de <b>Authentication → Settings → Authorized domains</b> kısmına <b>always-mu.github.io</b> eklenmeli.',[['Tamam','pri',null]]);
    toast('Giriş olmadı: '+(c||e?.message||e),3000)}
window.HZAUTHP&&HZAUTHP.then(a=>{if(!a)return;AU=a;
  // Google'dan dönüşte oluşan hata, açılış filmi bitince gösterilir
  a.redirectError?.then(e=>{if(!e)return;if(splashState===2)googleError(e);else addEventListener('hz-intro-end',()=>setTimeout(()=>googleError(e),600),{once:true})});
  a.onAuth(u=>{window.__hzSigned=!!u;
  if(accountId!==(u?.uid||'')){
    clearTimeout(curQ);clearTimeout(pubT);clearInterval(dmPoll);
    if(NET.code||st){if(!NET.on&&st&&$('setup').style.display==='none')save();clearTimeout(curQ);goMenu()}
    accountEpoch++;accountId=u?.uid||'';NET.id=accountId||guestSeat;
    PROF=readLocal('horizon-prof',{name:'',av:'',t:0});
    STATS=Object.assign({p:0,w:0,op:0,ow:0,k:0},readLocal('horizon-stats',{}));
    DMU=readLocal('horizon-dmu',{});FRIENDS={};dmWith=null;dmMsgs=[];dmName='';pfAvSel='';
    myName=PROF.name||'';try{myName=myName||vault.getItem('horizon-name')||''}catch{}
    for(const id of ['dmList','svList','pfAcc','pfStats','chList','chFeed'])$(id).textContent='';
    $('dmText').value='';$('dmT').textContent='💬';
    closeOv();showView('vMenu');saveDmu();
  }
  if(u){const fn=(u.displayName||'Komutan').split(' ')[0].slice(0,14);if(!myName){myName=fn;try{vault.setItem('horizon-name',fn)}catch(e){}}if(!PROF.name){PROF.name=myName;try{vault.setItem('horizon-prof',JSON.stringify(PROF))}catch(e){}}
    if($('login').classList.contains('show')){$('login').classList.remove('show');$('login').style.display='none';toast('🎖 Hoş geldin '+fn+'!',2000)}
    // Eşitleme jeneriğin karelerini bölmesin
    if(splashState===2)syncCloud(true);else addEventListener('hz-intro-end',()=>setTimeout(()=>syncCloud(true),600),{once:true})}
  setupP[0].name=myName||DEFNAMES[0];$('jName').value=myName;drawSetup();refreshMenu()})});
$('mAcc').onclick=openProf;
// müzik: menüde menü müziği, oyunda harekât marşı (başlarken borazanla)
var musWhere=null;
setInterval(()=>{if(splashState!==2)return;const inGame=!!st&&$('setup').style.display==='none';const w=inGame?'game':'menu';
  if(w!==musWhere){musWhere=w;HZA.ctx();HZA.play(w,w==='game')}},400);
refreshMenu();showView('vMenu');
// Yeni sürüm inince ana menüde kendiliğinden açılır. Oyunun, odanın ya da yazının ortasında yenilemez.
if('serviceWorker' in navigator){
  const sw=navigator.serviceWorker,reg=()=>sw.getRegistration();let had=!!sw.controller,fresh=false,told=false;
  sw.addEventListener('controllerchange',()=>{if(had)fresh=true;had=true}); // ilk kurulum yeni sürüm sayılmaz
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg().then(r=>r&&r.update()).catch(()=>{})});
  setInterval(()=>{
    if(!fresh||splashState!==2||document.hidden)return;
    if(st||NET.on){if(!told){told=true;toast('🆕 Yeni sürüm hazır. Ana menüye dönünce açılacak.',3000)}return}
    if($('setup').style.display==='none'||$('vMenu').hidden||document.querySelector('.ov.show')||$('login').classList.contains('show')||/INPUT|TEXTAREA/.test(document.activeElement?.tagName))return;
    fresh=false;try{sessionStorage.setItem('hz-yeni','1')}catch(e){}
    location.reload()},1000);
}
