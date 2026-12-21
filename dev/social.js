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
  const rows=ids.map((id,k)=>{const p=pubs[k]||{};const s=p.st||{};return`<div class="fr">${avHTML(p.av)}<div><b>${esc(p.name||'Komutan')}</b><small>${s.p||0} oyun · ${s.w||0} galibiyet</small></div><button class="dm" data-dm="${id}">💬${DMU[id]?`<i class="un">${DMU[id]}</i>`:''}</button>${canInv?`<button class="pri" data-inv="${id}">📨 Davet</button>`:`<button data-see="${id}">👁</button>`}</div>`}).join('');
  $('iTitle').innerHTML='👥 Arkadaşlar';$('iBody').innerHTML=ids.length?`<div class="frl" id="frl">${rows}</div>`:'<div class="diffnote">Henüz arkadaşın yok 🙂<br><br>Oyunda ya da lobide bir oyuncunun kartına dokun, <b>➕ Arkadaş ekle</b> de. (O da Google ile girmiş olmalı.)</div>';
  const L=$('frl');if(L)L.onclick=e=>{const iv=e.target.closest('[data-inv]'),se=e.target.closest('[data-see]'),dm=e.target.closest('[data-dm]');if(dm){const p=pubs[ids.indexOf(dm.dataset.dm)]||{};$('ovInfo').classList.remove('show');openDm(dm.dataset.dm,p.name,p.av);return}
    if(iv){sendInvite(iv.dataset.inv);iv.disabled=true;iv.textContent='✔ Gitti'}if(se){const p=pubs[ids.indexOf(se.dataset.see)]||{};showPub(se.dataset.see,p.name,p.av)}}}
function sendInvite(gid){fbReq('PUT',`users/${gid}/inbox/i${myGid()}`,{k:'inv',from:myGid(),name:PROF.name||myName,av:String(PROF.av||'').length<12000?PROF.av||'':'',code:NET.code,t:Date.now()}).then(()=>toast('📨 Davet gönderildi')).catch(()=>toast('Davet gitmedi'))}
// gelen kutusu: davetler ve "seni arkadaş ekledi"
let inboxBusy=false;
async function checkInbox(){if(!myGid()||inboxBusy||document.hidden)return;inboxBusy=true;
  try{const box=await fbReq('GET',`users/${myGid()}/inbox`)||{};
    for(const[id,m]of Object.entries(box)){await fbReq('DELETE',`users/${myGid()}/inbox/${id}`).catch(()=>{});if(!m||Date.now()-(m.t||0)>(m.k==='dm'?30*864e5:3600e3))continue;
      if(m.k==='dm'){await gotDm(m);continue}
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
    else if(fresh.length){fresh.forEach(m=>onNewMsg(m))}
    drawChat()},()=>{})}catch(e){}
  $('bChat').hidden=false;pttOn(code);drawDock()}
function chatOff(){chUnsub&&chUnsub();chUnsub=null;chCode=null;pttOff();$('bChat').hidden=true;$('chatN').hidden=true;$('chatN2').hidden=true;$('chatDock').hidden=true;$('chFeed').innerHTML=''}
function drawChat(){const open=$('ovChat').classList.contains('show');if(open&&chMsgs.length)chSeen=chMsgs[chMsgs.length-1].t;
  const un=chMsgs.filter(m=>m.t>chSeen&&m.u!==NET.id).length;[$('chatN'),$('chatN2'),$('chatN3')].forEach(x=>{x.hidden=!un;x.textContent=un>9?'9+':un});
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
  chMsgs.push(m);drawChat();onNewMsg(m);DB.doc(`rooms/${chCode}/chat/${id}`).set(m).catch(()=>toast('Mesaj gitmedi'))}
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
  if(al.length===1){st.cur=al[0];st.winner=al[0];log(`👑 ${P().name} ${MD.gen} tek komutanı oldu!`);save();render();if(!NET.on)endSound();
    if(NET.on)return showWin();return info(`🏳 ${esc(q.name)} teslim oldu`,`👑 <b>${esc(P().name)}</b> kazandı!`,[['Yeni oyun','pri',toSetup]])}
  if(!NET.on&&!st.players.some(x=>x.alive&&!x.ai)){save();return info('🏳 Teslim oldun','Bu sefer olmadı komutan 🫡 Bir dahaki sefere intikam!',[['Yeni oyun','pri',toSetup],['🍿 Botları izle','',()=>{st.fast=true;nextPlayer()}]])}
  toast(`🏳 ${q.name} teslim oldu`,2200);nextPlayer()}
// --- WhatsApp davet ---
const GAMEURL='https://always-mu.github.io/horizon/';
function waShare(code){const t=code?`⚔ *HORIZON*'da benimle savaşa var mısın? 🎖\n\n🔑 Oda kodu: *${code}*\n👇 Dokun, direkt odaya gir:\n${GAMEURL}?oda=${code}`:`⚔ *HORIZON* oynuyorum, sen de gel! 🎖\nTürkiye, Avrupa, Dünya… 12 harita, arkadaşlarla online savaş 🗺\n\n👇 Dokun, hemen oyna:\n${GAMEURL}`;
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

// --- oyun içi sohbet şeridi + emoji ---
const isEmo=t=>/^(\p{Extended_Pictographic}|\uFE0F|\u200D|\p{Emoji_Modifier}){1,8}$/u.test(String(t).trim());
function drawDock(){const on=!!chCode;$('chatDock').hidden=!on;if(!on)return;$('dMute').textContent=SET.chat||SET.voice?'🔔':'🔕';
  $('dEmo').hidden=$('chFeed').hidden=!SET.chat;$('dChat').style.opacity=SET.chat?1:.5}
window.drawDock=drawDock;
function onNewMsg(m){if(!SET.chat)return;const mine=m.u===NET.id;
  if(isEmo(m.text))bigEmo(m.text,mine?'':m.n);
  else if(!mine&&!$('ovChat').classList.contains('show')&&$('setup').style.display!=='none')toast(`💬 ${m.n}: ${m.text}`,2600);
  if(!mine)HZA.S.msg();feed(m)}
function feed(m){const F=$('chFeed'),d=document.createElement('div');d.className='fm';d.innerHTML=`${avHTML(m.a)}<span><b>${esc(m.n||'')}</b>${esc(m.text)}</span>`;
  F.appendChild(d);while(F.children.length>3)F.firstChild.remove();setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),650)},6500)}
function bigEmo(e,who){const B=$('bigEmo'),d=document.createElement('div');d.className='be';d.style.left=(35+Math.random()*30)+'%';d.innerHTML=`<span>${esc(e)}</span>${who?`<small>${esc(who)}</small>`:''}`;B.appendChild(d);setTimeout(()=>d.remove(),2700)}
const EMOS=['😂','🔥','😎','💪','😡','🤣','😭','👋','🫡','💀','🤡','👑','🐔','🎯','🤝','🏳️'];
$('emoTray').innerHTML=EMOS.map(e=>`<button>${e}</button>`).join('');
$('dEmo').onclick=()=>{$('emoTray').hidden=!$('emoTray').hidden};
$('emoTray').onclick=e=>{const b=e.target.closest('button');if(!b)return;sendChat(b.textContent);$('emoTray').hidden=true};
$('dChat').onclick=openChat;
$('dMute').onclick=()=>{const on=SET.chat||SET.voice;SET.chat=SET.voice=!on;saveSet();drawDock();toast(on?'🔕 Sohbet ve bas-konuş sessizde':'🔔 Sohbet ve bas-konuş açık',2000)};
// fethedince emoji ile kızdır ipucu
let lastConq=0;function tauntHint(){if(!chCode||!SET.chat||Date.now()-lastConq<20000)return;lastConq=Date.now();const b=$('dEmo');b.classList.remove('hint');void b.offsetWidth;b.classList.add('hint');$('emoTray').hidden=false;setTimeout(()=>{$('emoTray').hidden=true},4500)}
// --- bas-konuş: 8 kHz µ-law ses parçaları oda üzerinden canlı akar ---
let pttUnsub=null,pttCode=null,pttPlayed=new Set(),pttHead={},pttTalk=null,pttWho={};
function ulawEnc(x){const B=0x84,C=32635;let s=Math.max(-1,Math.min(1,x))*32767|0,sg=(s>>8)&0x80;if(sg)s=-s;if(s>C)s=C;s+=B;let e=7;for(let m=0x4000;(s&m)===0&&e>0;e--,m>>=1);const mt=(s>>(e+3))&0x0F;return~(sg|(e<<4)|mt)&0xFF}
function ulawDec(u){u=~u&0xFF;const sg=u&0x80,e=(u>>4)&7,mt=u&0x0F;let s=((mt<<3)+0x84)<<e;s-=0x84;return(sg?-s:s)/32768}
const b64e=a=>{let s='';for(let i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s)},b64d=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};
function pttOn(code){pttOff();pttCode=code;pttPlayed=new Set();pttHead={};let first=true;
  try{pttUnsub=DB.collection(`rooms/${code}/ptt`).onSnapshot(q=>{const docs=q.docs.map(d=>({id:d.id,...d.data()}));
    if(first){first=false;docs.forEach(d=>pttPlayed.add(d.id));return}
    docs.filter(d=>!pttPlayed.has(d.id)).sort((a,b)=>(a.k||'').localeCompare(b.k||'')||a.s-b.s).forEach(d=>{pttPlayed.add(d.id);if(d.u===NET.id)return;pttPlay(d)})},()=>{})}catch(e){}}
function pttOff(){pttUnsub&&pttUnsub();pttUnsub=null;pttCode=null;pttStop()}
function pttPlay(d){if(d.end){talkInd(d,false);return}if(!SET.voice||!d.d)return;const ac=HZA.ctx();if(!ac)return;talkInd(d,true);
  const u=b64d(d.d),buf=ac.createBuffer(1,u.length,8000),ch=buf.getChannelData(0);for(let i=0;i<u.length;i++)ch[i]=ulawDec(u[i]);
  const src=ac.createBufferSource();src.buffer=buf;const g=ac.createGain();g.gain.value=1.6;src.connect(g);g.connect(HZA.chat||ac.destination);
  const k=d.k,now=ac.currentTime;let t=pttHead[k]||0;if(t<now+.05)t=now+.25;src.start(t);pttHead[k]=t+buf.duration}
function talkInd(d,on){clearTimeout(pttWho[d.u]);if(!on){pttWho[d.u]=null;return}
  if(!pttWho[d.u]&&SET.chat)feed({a:d.a,n:d.n,text:'📻 konuşuyor…'});pttWho[d.u]=setTimeout(()=>{pttWho[d.u]=null},1500)}
async function pttStart(){if(!pttCode||pttTalk)return;if(!SET.voice){toast('📻 Bas-konuş kapalı. Ayarlar\'dan aç',2200);return}
  const ac=HZA.ctx();if(!ac||!navigator.mediaDevices)return toast('Bu cihazda mikrofon yok',2000);
  const T={k:Date.now().toString(36)+NET.id.slice(-4),s:0,buf:[],ids:[],t0:Date.now(),stopped:false};pttTalk=T;$('dMic').classList.add('rec');HZA.vib(30);
  try{T.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}catch(e){pttTalk=null;$('dMic').classList.remove('rec');return toast('🎤 Mikrofon izni gerekli. Tarayıcı ayarlarından izin ver.',3000)}
  if(T.stopped){T.stream.getTracks().forEach(t=>t.stop());return}
  const src=ac.createMediaStreamSource(T.stream),pr=ac.createScriptProcessor(2048,1,1),z=ac.createGain();z.gain.value=0;const R=ac.sampleRate/8000;let acc=0,pos=0;
  pr.onaudioprocess=e=>{const x=e.inputBuffer.getChannelData(0);for(let i=0;i<x.length;i++){acc+=x[i];pos++;if(pos>=R){T.buf.push(ulawEnc(acc/pos*1.4));acc=0;pos-=R;if(pos<0)pos=0}}};
  src.connect(pr);pr.connect(z);z.connect(ac.destination);T.nodes=[src,pr,z];
  $('recInd').hidden=false;T.tick=setInterval(()=>{$('recS').textContent=((Date.now()-T.t0)/1000|0);pttFlush(T);if(Date.now()-T.t0>20000)pttStop()},300)}
function pttFlush(T,end){if(!pttCode)return;const n=(myName||PROF.name||'Komutan').slice(0,14),a=String(PROF.av||'').length<12000?PROF.av||'':'';
  if(T.buf.length){const d=b64e(T.buf.splice(0));const id=T.k+'_'+String(T.s).padStart(3,'0');T.ids.push(id);DB.doc(`rooms/${pttCode}/ptt/${id}`).set({k:T.k,s:T.s++,u:NET.id,n,a,d,t:Date.now()}).catch(()=>{})}
  if(end){const id=T.k+'_end';T.ids.push(id);DB.doc(`rooms/${pttCode}/ptt/${id}`).set({k:T.k,s:9999,u:NET.id,n,end:1,t:Date.now()}).catch(()=>{});
    const code=pttCode,ids=T.ids.slice();setTimeout(()=>ids.forEach(id=>DB.doc(`rooms/${code}/ptt/${id}`).delete().catch(()=>{})),6000)}}
function pttStop(){const T=pttTalk;if(!T)return;T.stopped=true;pttTalk=null;$('dMic').classList.remove('rec');$('recInd').hidden=true;clearInterval(T.tick);
  try{T.nodes&&T.nodes.forEach(n=>n.disconnect());T.stream&&T.stream.getTracks().forEach(t=>t.stop())}catch(e){}
  if(T.stream){pttFlush(T,true);if(Date.now()-T.t0<500)toast('📻 Konuşmak için basılı tut',1600)}}
const mic=$('dMic');mic.addEventListener('pointerdown',e=>{e.preventDefault();try{mic.setPointerCapture(e.pointerId)}catch(_){}pttStart()});
['pointerup','pointercancel','lostpointercapture'].forEach(ev=>mic.addEventListener(ev,()=>pttStop()));mic.oncontextmenu=e=>e.preventDefault();
document.addEventListener('visibilitychange',()=>{if(document.hidden)pttStop()});

// --- arkadaşa oyun dışı mesaj: alıcının gelen kutusuna düşer, iki tarafta da users/{uid}/dms/{arkadaş} altında saklanır ---
var DMU=(()=>{try{return JSON.parse(localStorage.getItem('horizon-dmu')||'{}')}catch(e){return{}}})();
function saveDmu(){try{localStorage.setItem('horizon-dmu',JSON.stringify(DMU))}catch(e){}const n=Object.values(DMU).reduce((a,b)=>a+b,0),b=$('dmN');if(b){b.hidden=!n;b.textContent=n>9?'9+':n}}
let dmWith=null,dmMsgs=[],dmName='',dmPoll=null;
async function gotDm(m){const id='m'+m.t+(m.r||'');await fbReq('PUT',`users/${myGid()}/dms/${m.from}/${id}`,{f:m.from,x:m.x,t:m.t}).catch(()=>{});
  fbReq('PUT',`users/${myGid()}/dmn/${m.from}`,{name:m.name||'',t:m.t}).catch(()=>{});
  if(dmWith===m.from&&$('ovDm').classList.contains('show')){dmMsgs.push({f:m.from,x:m.x,t:m.t});drawDm();HZA.S.msg();return}
  DMU[m.from]=(DMU[m.from]||0)+1;saveDmu();HZA.S.turn();HZA.vib([60,40,60]);
  toast(`💬 ${m.name||'Arkadaşın'}: ${String(m.x).slice(0,60)}`,3800);
  if($('setup').style.display!=='none'&&!document.querySelector('.ov.show'))info(`💬 ${esc(m.name||'Arkadaşın')}`,`<div class="cm"><div class="bb">${esc(m.x)}</div></div>`,[['Cevap ver','pri',()=>openDm(m.from,m.name,m.av)],['Sonra','',null]])}
async function openDm(gid,name,av){if(!myGid())return;dmWith=gid;dmName=name||'Komutan';$('dmT').innerHTML=avHTML(av)+`<span>${esc(dmName)}</span>`;
  $('dmList').innerHTML='<div class="diffnote" style="margin:auto">Yükleniyor…</div>';$('ovDm').classList.add('show');
  delete DMU[gid];saveDmu();
  const h=await fbReq('GET',`users/${myGid()}/dms/${gid}`).catch(()=>null)||{};dmMsgs=Object.values(h).filter(Boolean).sort((a,b)=>a.t-b.t).slice(-200);drawDm();
  clearInterval(dmPoll);dmPoll=setInterval(()=>{if($('ovDm').classList.contains('show'))checkInbox();else clearInterval(dmPoll)},4000)}
function drawDm(){const L=$('dmList'),me=myGid(),tm=t=>{const d=new Date(t),n=new Date();return(d.toDateString()===n.toDateString()?'':d.toLocaleDateString('tr-TR',{day:'numeric',month:'short'})+' ')+d.toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'})};
  L.innerHTML=dmMsgs.length?dmMsgs.map(m=>`<div class="cm ${m.f===me?'me':''}"><div class="bb">${esc(m.x)}<time>${tm(m.t)}</time></div></div>`).join(''):`<div class="diffnote" style="text-align:center;margin:auto">Henüz mesaj yok.<br>${esc(dmName)} oyunu açınca mesajını görür 📬</div>`;L.scrollTop=L.scrollHeight}
let dmLast=0;
$('dmForm').onsubmit=async e=>{e.preventDefault();const x=$('dmText').value.trim();if(!x||!dmWith||Date.now()-dmLast<400)return;dmLast=Date.now();$('dmText').value='';
  const t=Date.now(),r=Math.random().toString(36).slice(2,6),me=myGid(),m={f:me,x,t};dmMsgs.push(m);drawDm();HZA.S.tap();
  try{await fbReq('PUT',`users/${dmWith}/inbox/d${t}${r}`,{k:'dm',from:me,name:PROF.name||myName,x,t,r});
    fbReq('PUT',`users/${me}/dms/${dmWith}/m${t}${r}`,m).catch(()=>{})}catch(err){toast('Mesaj gitmedi, bağlantını kontrol et',2400);m.x='⚠ '+m.x;drawDm()}};
$('dmClose').onclick=()=>{$('ovDm').classList.remove('show');dmWith=null;clearInterval(dmPoll)};
saveDmu();
window.__hzT={openDm,checkInbox,setAU:v=>{AU=v}};
