// ---------- Sosyal: sohbet, istatistik, herkese açık profil, arkadaşlar, davet ----------
const FBU='https://horizon-oyun-default-rtdb.europe-west1.firebasedatabase.app/';
function myGid(){return AU&&AU.user?AU.user.uid:null}
async function fbReq(m,path,body){const tk=AU&&AU.user?await AU.token().catch(()=>null):null;
  const r=await fetch(FBU+path+'.json'+(tk?'?auth='+tk:''),{method:m,headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
const okWeb=()=>!!window.HZFBP;
// --- istatistik ---
var STATS=(()=>{let s={};try{s=JSON.parse(localStorage.getItem('horizon-stats')||'{}')}catch(e){}return Object.assign({p:0,w:0,op:0,ow:0,k:0},s)})();
function saveStats(){try{localStorage.setItem('horizon-stats',JSON.stringify(STATS))}catch(e){}pubPush()}
function recordResult(){try{if(!st||st.winner==null)return;const gid=st.gid||('x'+st.map+st.turn+st.players.map(p=>p.name).join());
  let rec=[];try{rec=JSON.parse(localStorage.getItem('horizon-rec')||'[]')}catch(e){}if(rec.includes(gid))return;
  const me=NET.on?st.players.findIndex(q=>q.uid===NET.id):st.players.findIndex(q=>!q.ai);if(me<0)return;
  const humans=st.players.filter(q=>!q.ai).length;if(!NET.on&&humans>1&&me!==0)return;
  rec.push(gid);if(rec.length>200)rec=rec.slice(-200);try{localStorage.setItem('horizon-rec',JSON.stringify(rec))}catch(e){}
  const won=st.winner===me;STATS.p++;if(won)STATS.w++;if(NET.on){STATS.op++;if(won)STATS.ow++}
  STATS.k=(STATS.k||0)+st.owner.filter(o=>o===me).length;saveStats();
  setTimeout(()=>toast(won?'🏆 Galibiyet profiline işlendi!':'📊 Oyun profiline işlendi',2200),1200)}catch(e){}}
const statHTML=s=>{s=s||{};const p=s.p||0,w=s.w||0;return`<div><b>${p}</b><small>Oyun</small></div><div><b>${w}</b><small>Galibiyet</small></div><div><b>${p?Math.round(w/p*100):0}%</b><small>Kazanma</small></div><div><b>${s.op||0}</b><small>Online oyun</small></div><div><b>${s.ow||0}</b><small>Online zafer</small></div><div><b>${s.k||0}</b><small>Fethedilen</small></div>`};
// --- herkese açık profil (pub/{uid}) ---
let pubT=null;
function pubPush(){if(!myGid()||!okWeb())return;clearTimeout(pubT);pubT=setTimeout(()=>fbReq('PUT','pub/'+myGid(),{name:PROF.name||myName||'Komutan',av:String(PROF.av||'').length<12000?PROF.av||'':'',st:STATS,t:Date.now()}).catch(()=>{}),800)}
async function statsSync(){if(!myGid())return;try{const c=await fbReq('GET','users/'+myGid()+'/stats');if(c){let ch=false;for(const k in STATS)if((c[k]||0)>STATS[k]){STATS[k]=c[k];ch=true}if(ch)try{localStorage.setItem('horizon-stats',JSON.stringify(STATS))}catch(e){}}
  await fbReq('PUT','users/'+myGid()+'/stats',STATS);pubPush()}catch(e){}}
let FRIENDS={};
async function loadFriends(){if(!myGid())return FRIENDS={};try{FRIENDS=await fbReq('GET','users/'+myGid()+'/friends')||{}}catch(e){}return FRIENDS}
async function showPub(gid,name,av){
  if(!gid)return info(`${avHTML(av)} ${esc(name||'Komutan')}`,'Bu komutan <b>misafir</b> olarak oynuyor 🎖<br>Arkadaş eklemek için onun da Google ile girmesi gerekiyor.',[['Tamam','pri',null]]);
  if(gid===myGid())return openProf();
  let p=null;try{p=await fbReq('GET','pub/'+gid)}catch(e){}p=p||{name,av};
  if(!myGid())return info('','<div class="pubH">'+avHTML(p.av||av)+`<b style="font:700 20px var(--serif)">${esc(p.name||name||'Komutan')}</b></div><div class="stg">${statHTML(p.st)}</div><div class="diffnote">Arkadaş eklemek için önce Google ile gir 🔑</div>`,[['Tamam','pri',null],['🔑 Google ile giriş','',hzGoogle]]);
  await loadFriends();const isF=!!FRIENDS[gid];
  info('','<div class="pubH">'+avHTML(p.av||av)+`<b style="font:700 20px var(--serif)">${esc(p.name||name||'Komutan')}</b>${isF?'<small style="color:var(--goldL)">✔ Arkadaşın</small>':''}</div><div class="stg">${statHTML(p.st)}</div>`,
    isF?[['Tamam','pri',null],['Arkadaşlıktan çıkar','red',()=>delFriend(gid)]]:[['➕ Arkadaş ekle','pri',()=>addFriend(gid,p.name||name)],['Kapat','',null]])}
async function addFriend(gid,name){try{await fbReq('PUT',`users/${myGid()}/friends/${gid}`,{t:Date.now()});FRIENDS[gid]={t:Date.now()};
  fbReq('PUT',`users/${gid}/inbox/f${myGid()}`,{k:'friend',from:myGid(),name:PROF.name||myName,av:String(PROF.av||'').length<12000?PROF.av||'':'',t:Date.now()}).catch(()=>{});
  toast(`👥 ${name||'Komutan'} arkadaşın oldu!`,2200);HZA.S.win()}catch(e){toast('Eklenemedi, bağlantını kontrol et',2200)}}
async function delFriend(gid){try{await fbReq('DELETE',`users/${myGid()}/friends/${gid}`);delete FRIENDS[gid];toast('Arkadaş listesinden çıkarıldı')}catch(e){toast('Olmadı, tekrar dene')}}
async function openFriends(invite){
  if(!myGid())return info('👥 Arkadaşlar','Arkadaş eklemek ve davet etmek için <b>Google ile giriş</b> yapmalısın 🔑',[['🔑 Google ile giriş','pri',hzGoogle],['Sonra','',null]]);
  info('👥 Arkadaşlar','<div class="diffnote">Yükleniyor…</div>',[['Kapat','',null]]);
  await loadFriends();const ids=Object.keys(FRIENDS);
  const pubs=await Promise.all(ids.map(id=>fbReq('GET','pub/'+id).catch(()=>null)));
  const canInv=NET.code&&room&&room.status==='lobby';
  const rows=ids.map((id,k)=>{const p=pubs[k]||{};const s=p.st||{};return`<div class="fr">${avHTML(p.av)}<div><b>${esc(p.name||'Komutan')}</b><small>${s.p||0} oyun · ${s.w||0} galibiyet</small></div>${canInv?`<button class="pri" data-inv="${id}">📨 Davet</button>`:`<button data-see="${id}">👁</button>`}</div>`}).join('');
  $('iTitle').innerHTML='👥 Arkadaşlar';$('iBody').innerHTML=ids.length?`<div class="frl" id="frl">${rows}</div>`:'<div class="diffnote">Henüz arkadaşın yok 🙂<br><br>Oyunda ya da lobide bir oyuncunun kartına dokun, <b>➕ Arkadaş ekle</b> de. (O da Google ile girmiş olmalı.)</div>';
  const L=$('frl');if(L)L.onclick=e=>{const iv=e.target.closest('[data-inv]'),se=e.target.closest('[data-see]');
    if(iv){sendInvite(iv.dataset.inv);iv.disabled=true;iv.textContent='✔ Gitti'}if(se){const p=pubs[ids.indexOf(se.dataset.see)]||{};showPub(se.dataset.see,p.name,p.av)}}}
function sendInvite(gid){fbReq('PUT',`users/${gid}/inbox/i${myGid()}`,{k:'inv',from:myGid(),name:PROF.name||myName,av:String(PROF.av||'').length<12000?PROF.av||'':'',code:NET.code,t:Date.now()}).then(()=>toast('📨 Davet gönderildi')).catch(()=>toast('Davet gitmedi'))}
// gelen kutusu: davetler ve "seni arkadaş ekledi"
let inboxBusy=false;
async function checkInbox(){if(!myGid()||inboxBusy||document.hidden)return;inboxBusy=true;
  try{const box=await fbReq('GET',`users/${myGid()}/inbox`)||{};
    for(const[id,m]of Object.entries(box)){await fbReq('DELETE',`users/${myGid()}/inbox/${id}`).catch(()=>{});if(!m||Date.now()-(m.t||0)>3600e3)continue;
      if(m.k==='friend'){await loadFriends();toast(`👥 ${m.name} seni arkadaş ekledi!`,2600);if(!FRIENDS[m.from])setTimeout(()=>info(`${avHTML(m.av)} ${esc(m.name)}`,'Seni arkadaş olarak ekledi 👥 Sen de ekler misin?',[['➕ Ekle','pri',()=>addFriend(m.from,m.name)],['Sonra','',null]]),400)}
      if(m.k==='inv'&&m.code&&NET.code!==m.code){HZA.S.turn();HZA.vib([80,60,80]);
        info(`📨 ${avHTML(m.av,'lav')}${esc(m.name)}`,`Seni <b>${esc(m.code)}</b> odasına çağırıyor ⚔`,[['⚔ Katıl','pri',()=>{if(st&&!NET.on&&$('setup').style.display==='none')save();$('setup').style.display='block';showView('vJoin');$('jCode').value=m.code;$('jName').value=myName||PROF.name||'';$('jGo').click()}],['Sonra','',null]])}}
  }catch(e){}inboxBusy=false}
setInterval(checkInbox,15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(checkInbox,800)});
window.HZAUTHP&&HZAUTHP.then(a=>{if(a)a.onAuth(u=>{if(u){setTimeout(()=>{statsSync();checkInbox()},1500)}})});
// --- sohbet ---
let chUnsub=null,chMsgs=[],chSeen=0,chCode=null;
const QUICK=['👋 Selam!','👍 İyi hamle','😂','😡 Hadi ama!','⏳ Bekle biraz','🤝 Ateşkes?','⚔ Geliyorum!','🏳 Teslim ol 😏','🔥','GG 🎖'];
$('chQuick').innerHTML=QUICK.map(q=>`<button type="button">${q}</button>`).join('');
function chatOn(code){chatOff();chCode=code;chMsgs=[];chSeen=Date.now()-1;let first=true;
  try{chUnsub=DB.collection(`rooms/${code}/chat`).onSnapshot(q=>{const list=q.docs.map(d=>d.data()).filter(m=>m&&m.text).sort((a,b)=>a.t-b.t).slice(-80);
    const fresh=list.filter(m=>m.t>chSeen&&m.u!==NET.id&&!chMsgs.some(x=>x.id===m.id));chMsgs=list;
    if(first){first=false;chSeen=list.length?list[list.length-1].t:chSeen}
    else if(fresh.length&&!$('ovChat').classList.contains('show')){const m=fresh[fresh.length-1];toast(`💬 ${m.n}: ${m.text}`,2600);HZA.S.pick()}
    drawChat()},()=>{})}catch(e){}
  $('bChat').hidden=false}
function chatOff(){chUnsub&&chUnsub();chUnsub=null;chCode=null;$('bChat').hidden=true;$('chatN').hidden=true;$('chatN2').hidden=true}
function drawChat(){const open=$('ovChat').classList.contains('show');if(open&&chMsgs.length)chSeen=chMsgs[chMsgs.length-1].t;
  const un=chMsgs.filter(m=>m.t>chSeen&&m.u!==NET.id).length;[$('chatN'),$('chatN2')].forEach(x=>{x.hidden=!un;x.textContent=un>9?'9+':un});
  if(!open)return;const L=$('chList');
  L.innerHTML=chMsgs.length?chMsgs.map(m=>`<div class="cm ${m.u===NET.id?'me':''}">${avHTML(m.a)}<div class="bb"><small>${esc(m.n||'')}</small>${esc(m.text)}</div></div>`).join(''):'<div class="diffnote" style="text-align:center;margin:auto">Henüz mesaj yok. İlk selamı sen ver 👋</div>';
  L.scrollTop=L.scrollHeight}
function openChat(){if(!chCode)return;$('ovChat').classList.add('show');drawChat()}
$('bChat').onclick=openChat;$('lChat').onclick=openChat;
$('chClose').onclick=()=>{$('ovChat').classList.remove('show');drawChat()};
$('ovChat').onclick=e=>{if(e.target.id==='ovChat'){$('ovChat').classList.remove('show');drawChat()}};
let chLast=0;
function sendChat(text){text=String(text||'').trim().slice(0,160);if(!text||!chCode||!DB)return;if(Date.now()-chLast<350)return;chLast=Date.now();
  const id=Date.now().toString(36)+Math.random().toString(36).slice(2,5),m={id,u:NET.id,n:(myName||PROF.name||'Komutan').slice(0,14),a:String(PROF.av||'').length<12000?PROF.av||'':'',text,t:Date.now()};
  chMsgs.push(m);drawChat();DB.doc(`rooms/${chCode}/chat/${id}`).set(m).catch(()=>toast('Mesaj gitmedi'))}
$('chForm').onsubmit=e=>{e.preventDefault();sendChat($('chText').value);$('chText').value=''};
$('chQuick').onclick=e=>{const b=e.target.closest('button');if(b)sendChat(b.textContent)};
$('lInv').onclick=()=>openFriends(true);
// oyuncu kartına dokun → profil
$('players').addEventListener('click',e=>{const c=e.target.closest('[data-pi]');if(!c||!st)return;const q=st.players[+c.dataset.pi];if(!q)return;
  if(q.ai)return toast(`🤖 ${q.name} bir bilgisayar komutanı`);showPub(q.gid,q.name,q.av)});
// --- teslim ol ---
function recordLoss(){try{const gid=st.gid;let rec=[];try{rec=JSON.parse(localStorage.getItem('horizon-rec')||'[]')}catch(e){}
  if(gid&&rec.includes(gid))return;if(gid)rec.push(gid);try{localStorage.setItem('horizon-rec',JSON.stringify(rec.slice(-200)))}catch(e){}
  STATS.p++;if(NET.on)STATS.op++;saveStats()}catch(e){}}
function askSurrender(){info('🏳 Teslim ol?','Bu oyunu kaybetmiş sayılırsın. İllerin haritada sahipsiz bir ordu gibi kalır, diğerleri savaşa devam eder.',[['Vazgeç','pri',null],['🏳 Evet, teslim ol','red',surrender]])}
function surrender(){if(!st||st.setup||st.winner!=null)return;const q=P();if(q.ai||(NET.on&&!myTurn()))return;
  token++;closeOv();fxRoute(null);fxArrow(null);
  q.alive=false;q.gone=true;q.surr=true;st.reserve=0;st.sel=null;log(`🏳 ${q.name} teslim oldu.`);recordLoss();HZA.S.boom();
  const al=st.players.map((x,i)=>x.alive?i:-1).filter(i=>i>=0);
  if(al.length===1){st.cur=al[0];st.winner=al[0];log(`👑 ${P().name} ${MD.gen} tek komutanı oldu!`);save();render();
    if(NET.on)return showWin();return info(`🏳 ${esc(q.name)} teslim oldu`,`👑 <b>${esc(P().name)}</b> kazandı!`,[['Yeni oyun','pri',toSetup]])}
  if(!NET.on&&!st.players.some(x=>x.alive&&!x.ai)){save();return info('🏳 Teslim oldun','Bu sefer olmadı komutan 🫡 Bir dahaki sefere intikam!',[['Yeni oyun','pri',toSetup],['🍿 Botları izle','',()=>{st.fast=true;nextPlayer()}]])}
  toast(`🏳 ${q.name} teslim oldu`,2200);nextPlayer()}
// --- WhatsApp davet ---
const GAMEURL='https://always-mu.github.io/horizon/';
function waShare(code){const t=code?`⚔ *HORIZON*'da benimle savaşa var mısın? 🎖\n\n🔑 Oda kodu: *${code}*\n👇 Dokun, direkt odaya gir:\n${GAMEURL}?oda=${code}`:`⚔ *HORIZON* oynuyorum, sen de gel! 🎖\nTürkiye, Avrupa, Dünya… 6 harita, arkadaşlarla online savaş 🗺\n\n👇 Dokun, hemen oyna:\n${GAMEURL}`;
  const u='https://wa.me/?text='+encodeURIComponent(t);try{const w=window.open(u,'_blank');if(!w)location.href=u}catch(e){location.href=u}}
$('lWa').onclick=()=>waShare(NET.code);$('mWa').onclick=()=>waShare(null);
// --- davet linkiyle gelen: ?oda=KOD ---
if(DEEP&&DEEP.length===5){let tries=0;const dl=setInterval(()=>{if(++tries>600)return clearInterval(dl);
  if(splashState!==2||$('login').classList.contains('show')||!DB)return;clearInterval(dl);try{sessionStorage.removeItem('hz-oda')}catch(e){}
  let rc=null;try{rc=localStorage.getItem('horizon-room')}catch(e){}
  if(rc===DEEP)return enterRoom(DEEP);
  if(st&&$('setup').style.display==='none'&&!NET.on)save();
  $('setup').style.display='block';showView('vJoin');$('jCode').value=DEEP;$('jName').value=myName||PROF.name||'';
  if(!$('jName').value)$('jName').value='Komutan'+(10+rnd(90));$('jGo').click()},500)}
