// ---------- Ana menü: devam et, kayıtlı oyunlar, ayarlar, müzik ----------
function getSaves(){try{return JSON.parse(localStorage.getItem('horizon-saves')||'[]')}catch(e){return[]}}
function putSaves(l){try{localStorage.setItem('horizon-saves',JSON.stringify(l));return true}catch(e){toast('⚠ Yer kalmadı, eski kayıtlardan birini sil.',3000);return false}}
function fmtDate(t){const d=new Date(t),z=n=>String(n).padStart(2,'0');return`${z(d.getDate())}.${z(d.getMonth()+1)}.${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}`}
function stDesc(g){const m=MAPS[g.map]||MAPS.tr;return`${m.fl} ${m.ad} · ${g.setup?'hazırlık':g.turn+'. tur'} · ${g.players.length} komutan`}
function refreshMenu(){
  let g=null;try{g=JSON.parse(localStorage.getItem('horizon1'))}catch(e){}
  $('mCont').hidden=!(g&&g.players&&g.winner==null);if(g&&g.players)$('mContSub').textContent=stDesc(g);
  let rc=null;try{rc=localStorage.getItem('horizon-room')}catch(e){}
  $('mBack').hidden=!rc;if(rc)$('mBackSub').textContent=`Oda ${rc} · kaldığın yerden devam`;
  const n=getSaves().length;$('mSavesN').textContent=n?`${n} kayıt`:'Boş';
  $('mAccSub').textContent=window.__hzSigned?'Google ✔':'Misafir';
}
$('mCont').onclick=()=>{$('setup').style.display='none';resume()};
$('mBack').onclick=()=>{let rc=null;try{rc=localStorage.getItem('horizon-room')}catch(e){}if(!rc)return refreshMenu();if(!DB)return toast('🔌 Online bağlantı kuruluyor, birkaç saniye sonra tekrar dokun.',2500);enterRoom(rc)};
function drawSaves(){const l=getSaves();
  $('svList').innerHTML=l.length?l.map(x=>`<div class="svi"><button class="svgo" data-id="${x.id}"><b>${esc(x.name)}</b><small>${fmtDate(x.t)} · ${esc(stDesc(x.st))}</small></button><button class="svdel" data-del="${x.id}" aria-label="Sil">🗑</button></div>`).join(''):'<div class="diffnote">Henüz kayıtlı oyun yok. Oyun sırasında ☰ menüden ya da geri tuşundan <b>💾 Kaydet</b> diyebilirsin.</div>'}
$('mSaves').onclick=()=>{drawSaves();showView('vSaves')};
$('svList').onclick=e=>{const d=e.target.closest('[data-del]');if(d){const id=d.dataset.del,x=getSaves().find(y=>y.id===id);if(!x)return;
    return info('🗑 Kaydı sil?',`<b>${esc(x.name)}</b> silinsin mi? Geri alınamaz.`,[['Vazgeç','pri',null],['Sil','red',()=>{putSaves(getSaves().filter(y=>y.id!==id));drawSaves();refreshMenu();toast('🗑 Silindi')}]])}
  const b=e.target.closest('.svgo');if(!b)return;const x=getSaves().find(y=>y.id===b.dataset.id);if(!x)return;
  const go=()=>{try{localStorage.setItem('horizon1',JSON.stringify(x.st))}catch(e){}NET.on=false;$('setup').style.display='none';resume();toast('💾 '+x.name+' yüklendi',1800)};
  let cur=null;try{cur=JSON.parse(localStorage.getItem('horizon1'))}catch(e){}
  if(cur&&cur.winner==null&&cur.saveId!==x.id)info('▶ Kayıtlı oyunu aç?','Şu an <b>Devam et</b>te bekleyen oyunun yerine bu kayıt açılacak. Onu da saklamak istersen önce kaydet.',[['Aç','pri',go],['Vazgeç','',null]]);else go()};
function askSave(thenMenu){if(!st||NET.on)return;const m=MAPS[st.map]||MAPS.tr,def=st.saveName||`${m.ad} · ${st.setup?'hazırlık':st.turn+'. tur'}`;
  info('💾 Oyunu kaydet',`<div style="color:var(--dim);margin-bottom:8px">Kayda bir ad ver:</div><input id="svName" maxlength="28" value="${esc(def)}" aria-label="Kayıt adı" style="text-align:center">`,[
    ['💾 Kaydet ve devam et','pri',()=>doSave(false)],['💾 Kaydet ve menüye dön','',()=>doSave(true)],['Vazgeç','',null]]);
  setTimeout(()=>{const i=$('svName');if(i){i.focus();i.select()}},80)}
function doSave(menu){const name=($('svName')?.value||'').trim()||'Kayıt';if(!st)return;
  if(!st.saveId||st.saveName!==name)st.saveId='s'+Date.now().toString(36);st.saveName=name;
  const l=getSaves().filter(x=>x.id!==st.saveId);l.unshift({id:st.saveId,name,t:Date.now(),st:JSON.parse(JSON.stringify(st))});if(l.length>30)l.length=30;
  if(!putSaves(l))return;save();toast(`💾 “${name}” kaydedildi`,2000);HZA.vib(30);if(menu)localToMenu()}
function localToMenu(){if(st&&!NET.on)save();token++;closeOv();fxRoute(null);st=null;$('setup').style.display='block';showView('vMenu')}
// ayarlar
function drawSet(){const tg=(id,on)=>{$(id).textContent=on?'Açık':'Kapalı';$(id).classList.toggle('on',on)};
  tg('sMus',SET.mus);tg('sSfx',SET.sfx);tg('sVib',SET.vib);
  $('sMv').value=Math.round(SET.mv*100);$('sMvN').textContent=$('sMv').value+'%';$('sSv').value=Math.round(SET.sv*100);$('sSvN').textContent=$('sSv').value+'%';
  $('sMv').disabled=!SET.mus;$('sSv').disabled=!SET.sfx}
function openSet(){drawSet();$('ovSet').classList.add('show')}
$('mSet').onclick=openSet;
$('sMus').onclick=()=>{SET.mus=!SET.mus;saveSet();HZA.ctx();HZA.vol();drawSet()};
$('sSfx').onclick=()=>{SET.sfx=!SET.sfx;saveSet();HZA.vol();drawSet()};
$('sVib').onclick=()=>{SET.vib=!SET.vib;saveSet();drawSet();HZA.vib(40)};
$('sMv').oninput=e=>{SET.mv=e.target.value/100;$('sMvN').textContent=e.target.value+'%';HZA.ctx();HZA.vol()};
$('sSv').oninput=e=>{SET.sv=e.target.value/100;$('sSvN').textContent=e.target.value+'%';HZA.vol()};
$('sSv').onchange=()=>{saveSet();HZA.S.pick()};$('sMv').onchange=saveSet;
$('sOk').onclick=()=>{saveSet();$('ovSet').classList.remove('show')};
$('ovSet').onclick=e=>{if(e.target.id==='ovSet'){saveSet();$('ovSet').classList.remove('show')}};
// hesap
$('mAcc').onclick=()=>info('👤 Hesap',window.__hzSigned?'Google hesabınla girdin ✔':'Şu an <b>misafir komutan</b>sın 🎖<br><br>Kayıtların bu telefonda saklanıyor. Google girişi açılınca oyunların hesabına yedeklenecek, telefon değişse de kaybolmayacak 🔒',[['Tamam','pri',null],['Google ile giriş','',()=>$('bGoogle').click()]]);
// müzik: menüde menü müziği, oyunda harekât marşı (başlarken borazanla)
var musWhere=null;
setInterval(()=>{if(splashState!==2)return;const inGame=!!st&&$('setup').style.display==='none';const w=inGame?'game':'menu';
  if(w!==musWhere){musWhere=w;HZA.ctx();HZA.play(w,w==='game')}},400);
refreshMenu();showView('vMenu');
