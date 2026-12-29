// Run with Playwright and Chromium. All room data stays in memory on localhost.
const {chromium}=require('playwright'),http=require('node:http'),assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(__dirname+'/../index.html','utf8')
 .replace(/const BASE='https:[^']+firebasedatabase.app'/,'const BASE=location.origin')
 .replace(/CB='https:[^']+firebasedatabase.app\/users\/'/,"CB=location.origin+'/users/'")
 .replace(/<script type="module">[^]*?<\/script>/,`<script>
 const mock={session:{uid:sessionStorage.testUid||'test'+crypto.randomUUID()},user:null,online:async()=>mock.session.uid,token:async()=>'local',redirectError:Promise.resolve(sessionStorage.testRedirect?{code:sessionStorage.testRedirect}:null),listeners:[],onAuth(f){this.listeners.push(f);f(this.user)},
 async signIn(){this.user={uid:this.session.uid,email:'test@example.invalid',displayName:'Test'};this.listeners.forEach(f=>f(this.user))},
 async signOut(){this.user=null;this.listeners.forEach(f=>f(null))}};
 window.__hzAuthRes(window.HZAuthClient=mock)</script>`)
 .replace("if(window.claude?.hot?.data?.st){splashState=2",`
window.rings=[];window.ringOK=true;{const f=HZA.S.mine;HZA.S.mine=q=>{if(!ringOK)return false;rings.push(q?'q':'full');return f(q)}}
window.testGame={
 host:async(map='vsv2')=>{$('mOnline').click();hMap=map;hN=2;drawHost();$('hName').value='A';await $('hCreate').onclick();return NET.code},
 join:async code=>{$('mJoin').click();$('jName').value='B';$('jCode').value=code;await $('jGo').onclick()},
 oldSave:()=>{const g=JSON.parse(vault.getItem('horizon1')),k=[2,0,1];g.players.forEach((p,i)=>p.color=OLDCOLORS[k[i]]);vault.setItem('horizon1',JSON.stringify(g));$('setup').style.display='none';resume();return st.players.map((p,i)=>p.color===COLORS[k[i]][0])},
 // Süren uzun bot savaşında oda 30 saniyeden önce haber alır, ad ve sayılar üst şeritte görünür
 longBattle:async()=>{const p=st.cur;let n=0;const push=NET.push,real=performance.now.bind(performance),t0=real();st.players[p].ai=true;st.fast=false;st.setup=false;st.reserve=0;NET.host=true;
  const a=owned(p).find(i=>enemyAdj(i).length),d=enemyAdj(a)[0];st.armies=st.armies.map(()=>1);st.armies[a]=900;st.armies[d]=800;
  NET.push=()=>{n++};performance.now=()=>t0+(real()-t0)*20;runAI();
  try{while(!n&&real()-t0<5000)await new Promise(r=>setTimeout(r,50));return [n>0,st.armies[d]>0,st.owner[d]!==p]}finally{token++;NET.push=push;delete performance.now}},
 // İnsan oyuncunun uzun "Sonuna kadar" savaşı: zar dönerken geçen süre 20 kat hızlı sayılır
 longBlitz:async()=>{const real=performance.now.bind(performance),t0=real(),a=owned(0).find(i=>enemyAdj(i).length),d=enemyAdj(a)[0];
  SET.diceAnim=false;st.phase='attack';st.reserve=0;st.sel=a;st.armies[a]=900;st.armies[d]=800;render();openBattle(a,d);
  performance.now=()=>t0+(real()-t0)*20;window.blitz=doRoll(true).finally(()=>delete performance.now);return [a,d]},
 stopBlitz:async()=>{bat.stop=true;await window.blitz;$('bBack').click();return !busy},
 drop:i=>{const q=st.players[i];q.ai=q.dropped=true;q.av0=q.av||'';q.av='🤖';save();render()},
 bump:()=>{st.armies[owned(0)[0]]++;save()},
 // Kayıt silme: bulut isteği düşerse kayıt sonraki eşitlemede geri gelmemeli
 cloudSave:async()=>{$('setup').style.display='none';resume();$('ovInfo').classList.remove('show');st.saveName='Deneme';askSave(true);doSave(true);
  await new Promise(r=>setTimeout(r,300));await syncCloud(true);return getSaves().length},
 deleteSave:()=>{drawSaves();showView('vSaves');$('svList').querySelector('[data-del]').click();$('iBtns').lastElementChild.click();return getSaves().length},
 // Misafir oyununu hesaba taşır, sonra Google ile girilmiş gibi yapar
 keepForAccount:async()=>{const g=vault.getItem('horizon1');localToMenu();await window.HZAuthClient.signIn();vault.setItem('horizon1',g)},
 endGame:()=>{$('setup').style.display='none';resume();$('ovInfo').classList.remove('show');toSetup()},
 sync:async()=>{await syncCloud(true);return [getSaves().length,!!vault.getItem('horizon1')]},
 strip:()=>[...document.querySelectorAll('#players .pc')].map(x=>[x.querySelector('b').getClientRects().length>0,x.querySelector('.st').innerText.match(/[0-9]+/g)?.length]),
 // Hızlandır açık ve medeniyetsiz eski kayıtla gerçek bir fetih yapar, haritada çizilen bayrakları sayar
 conquest:async()=>{$('setup').style.display='none';resume();st.players.forEach(p=>delete p.civ);st.fast=true;save();resume();$('ovInfo').classList.remove('show');
  st.ready=true;const a=owned(st.cur).find(i=>enemyAdj(i).length),d=enemyAdj(a)[0];st.phase='attack';st.reserve=0;st.sel=a;st.armies[a]=60;st.armies[d]=1;render();
  openBattle(a,d);await doRoll(true);return [st.owner[d]===st.cur,document.querySelectorAll('#flagLayer canvas').length]},
 // Son tek askere karşı kazanılan saldırı: birlik sayısı ekranı açık kalır
 take:async()=>{const a=owned(0).find(i=>enemyAdj(i).length),d=enemyAdj(a)[0];st.phase='attack';st.reserve=0;st.armies[a]=60;st.armies[d]=1;st.sel=a;render();openBattle(a,d);await doRoll(true);NET.push();return [a,d]},
 draft:(humans=1)=>{closeOv();newGame({players:[0,1,2].map(i=>({name:'O'+i,ai:i>=humans,c:i})),mode:'full',diff:'normal',map:'tr',deal:'draft'});$('setup').style.display='none';for(let i=0;i<3&&$('ovInfo').classList.contains('show');i++)$('iBtns').firstChild.click()},
 claimOne:()=>{const i=freeAdj(st.cur)[0]??freeAll()[0];regEl[i].dispatchEvent(new MouseEvent('click',{bubbles:true}))},
 linked:()=>owned(0).some(i=>ADJA[i].some(j=>st.owner[j]===0)),leaveLocal:()=>localToMenu(),back:()=>{$('setup').style.display='none';resume();$('ovInfo').classList.remove('show');st.ready=true;render()},
 uid:()=>NET.id,menu:()=>netToMenu(),
 pass:()=>{st.won=false;nextPlayer()},redraw:()=>render(),
 // Tek kişi, iki bot: botlar oynayıp sıra oyuncuya dönünce titreşim
 bots:async()=>{$('setup').style.display='none';resume();$('ovInfo').classList.remove('show');st.players.forEach((p,i)=>p.ai=i>0);st.cur=0;st.ready=true;st.fast=true;st.phase='fortify';st.reserve=0;
  st.owner.forEach((o,i)=>{st.armies[i]=o?1:30});render();vibs.length=0;const t=st.turn;nextPlayer();const n=vibs.length;
  for(let i=0;i<200&&!(st.cur===0&&st.turn>t);i++)await new Promise(r=>setTimeout(r,50));render();render();return [n,vibs.filter(v=>v==='250,100,250').length]},
 get room(){return room},get game(){return st},get queued(){return !!pend},
 attack:async()=>{
 const a=owned(0).find(i=>enemyAdj(i).length),d=enemyAdj(a)[0];
 const click=i=>regEl[i].dispatchEvent(new MouseEvent('click',{bubbles:true}));
 while(st.reserve>0)click(a);
 if(st.sel!==a)click(a);click(d);$('acts').querySelector('[data-a=strike]').click();await doRoll(false);
 }
};
if(true){splashState=2`);
const maps=require('node:fs').readFileSync(__dirname+'/../maps.js');
const state={},streams=new Map(),errors=[];
let seq=1,offline=false,failedWrites=0;
const server=http.createServer(async(req,res)=>{
 const path=req.url.split('?')[0];
 if(path==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(html)}
 if(path==='/maps.js'){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end(maps)}
 if(!path.endsWith('.json')){res.writeHead(404);return res.end()}
 const keys=path.slice(1,-5).split('/');
 const read=()=>keys.reduce((v,k)=>v?.[k],state)??null;
 if(req.headers.accept==='text/event-stream'){
   res.writeHead(200,{'Content-Type':'text/event-stream'});
   const send=()=>res.write('event: put\ndata: '+JSON.stringify({path:'/',data:read()})+'\n\n');
   streams.set(res,{send,path});res.on('close',()=>streams.delete(res));return send()
 }
 let body='';for await(const chunk of req)body+=chunk;
 const tag=()=>'"'+seq+'"';
 if(['PUT','DELETE'].includes(req.method)&&offline){failedWrites++;res.writeHead(503);return res.end('null')}
 if(req.headers['if-match']&&req.headers['if-match']!==tag()){res.writeHead(412);return res.end(JSON.stringify(read()))}
 if(req.method!=='GET'){
   const obj=keys.slice(0,-1).reduce((v,k)=>v[k]??={},state),k=keys.at(-1);
   obj[k]=req.method==='PATCH'?{...obj[k],...JSON.parse(body)}:JSON.parse(body||'null');seq++;
   for(const x of streams.values())if(path.startsWith(x.path.slice(0,-5)))x.send();
 }
 res.writeHead(200,{'Content-Type':'application/json',ETag:tag()});res.end(JSON.stringify(read()))
});
(async()=>{
 let browser;
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/';
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||chromium.executablePath()});
 const [a,b]=await Promise.all([360,412].map(async width=>{
 const p=await browser.newPage({viewport:{width,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});
 p.setDefaultTimeout(6500);
 await p.addInitScript(()=>{window.vibs=[];window.vibOK=true;navigator.vibrate=x=>{if(window.vibOK)vibs.push(String(x));return window.vibOK}});
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,300))});
 await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await p.goto(url);return p;
 }));
 for(const p of [a,b]){
   for(const id of ['pfIn','pfOut']){
     await p.locator('#mAcc').click();
     const el=p.locator('#'+id);await el.waitFor();
     const rect=await el.boundingBox();assert(rect.y>=0&&rect.y+rect.height<=800&&rect.height>=36);
     assert.equal(await el.textContent(),id==='pfIn'?'Google ile giriş yap':'Hesaptan çıkış yap');
     await el.click();await p.locator('#ovProf').waitFor({state:'hidden'});
   }
   assert.equal(await p.locator('#mAcc').getAttribute('title').then(t=>t.endsWith('Giriş yap')),true);
 }
 console.log('Profile controls and simulated sign-in/out OK');
 // Sefere Çık: dokunuş düğmenin içindeki simgeye de gelse renk paleti açılır, bot yerine insan seçilir
 await a.locator('#mLocal').click();
 const row=a.locator('#plist .pl').nth(1),shades=()=>a.locator('#plist .sw').evaluateAll(L=>L.map(x=>x.style.backgroundColor)),before=await shades();
 const color=async(p,c)=>{await p.locator('#colGrid [data-col="'+c+'"]').click();await p.locator('#ovCiv').waitFor({state:'hidden'})};
 // Altı kişide boş renk kalmaz: başkasının rengi seçilince ikisi yer değiştirir
 await a.locator('#segN [data-n="6"]').dispatchEvent('click');const six=await shades();
 await row.locator('.sw').click();await color(a,0);
 assert.deepEqual(await shades(),[six[1],six[0],...six.slice(2)]);
 await row.locator('.sw').click();await color(a,1);await a.locator('#segN [data-n="3"]').dispatchEvent('click');
 assert.deepEqual(await shades(),before);
 // Bayrağa dokununca renk ve medeniyet aynı pencerede; renk seçince pencere açık kalır
 await row.locator('[data-v]').click();await a.locator('#colGrid [data-col="4"]').click();
 assert(await a.locator('#civGrid').isVisible());await a.locator('#civClose').click();
 assert.notEqual((await shades())[1],before[1]);
 await row.locator('[data-t]').click();assert.match(await row.locator('[data-t]').textContent(),/Oyuncu/);
 // Geri tuşu açık harita listesini kapatır, ekrandan çıkarmaz
 await a.locator('#vLocal .hzAtlas summary strong').click();await a.locator('#segMap').waitFor();
 await a.goBack();await a.locator('#segMap').waitFor({state:'hidden'});assert(await a.locator('#vLocal').isVisible());
 // Geri tuşu sıra penceresini kapatınca oyun beklemede kalmaz
 await a.locator('#segDeal [data-v="random"]').dispatchEvent('click');await a.locator('#segMode [data-v="turbo"]').dispatchEvent('click');
 await a.locator('#bStart').click();await a.locator('#iTitle',{hasText:'Sıra sende'}).waitFor();
 await a.goBack();await a.locator('#iTitle',{hasText:'Ne yapmak'}).waitFor();
 await a.locator('#iBtns button').first().click();await a.locator('#iTitle',{hasText:'Sıra sende'}).waitFor();
 await a.locator('#iBtns button').first().click();
 await a.goBack();await a.locator('#iBtns button',{hasText:'Ana menü'}).click();await a.locator('#vMenu').waitFor();
 // Otomatik Seç: onaysız başlamaz, DURDUR gerçek dokunuşla durdurur, elle seçimden sonra yeniden açılıp toprak seçimini bitirir
 {const mineN=()=>a.evaluate(()=>testGame.game.owner.filter(o=>o===0).length),phase=()=>a.evaluate(()=>testGame.game.phase),still=async()=>{const n=await mineN();await new Promise(r=>setTimeout(r,900));assert.equal(await mineN(),n);return n};
 const shot=async n=>process.env.SHOT&&a.screenshot({path:process.env.SHOT.replace('.',n+'.')}),ask=a.locator('#acts [data-a=autoask]'),stop=a.locator('#acts [data-a=autostop]');
 await a.evaluate(()=>testGame.draft());await a.locator('#acts [data-a=auto]').click();
 await ask.waitFor();assert.match(await ask.textContent(),/OTOMATİK SEÇ/);await shot('-oto1');
 await ask.click();assert.match(await a.locator('#iBody').textContent(),/Siz durdurana kadar.*Kabul ediyor musunuz/);await shot('-oto2');
 await a.locator('#iBtns button',{hasText:'Vazgeç'}).click();assert.equal(await still(),1);
 await ask.click();await a.locator('#iBtns button',{hasText:'Kabul'}).click();
 await a.waitForFunction(()=>testGame.game.owner.filter(o=>o===0).length>=5);await shot('-oto3');
 await stop.tap();await ask.waitFor();const n=await still();assert(await stop.count()===0);
 await a.evaluate(()=>testGame.claimOne());await ask.waitFor();assert.equal(await mineN(),n+1);
 await ask.click();await a.locator('#iBtns button',{hasText:'Kabul'}).click();
 await a.waitForFunction(()=>testGame.game.phase==='reinforce',null,{timeout:40000});assert.equal(await stop.count(),0);assert(await a.evaluate(()=>testGame.linked()));
 // Ana menüye dönmek otomatik seçimi kapatır
 await a.evaluate(()=>testGame.draft());await a.locator('#acts [data-a=auto]').click();await ask.click();await a.locator('#iBtns button',{hasText:'Kabul'}).click();await stop.waitFor();
 await a.evaluate(()=>testGame.leaveLocal());await a.evaluate(()=>testGame.back());await ask.waitFor();await still();
 // Aynı telefonda iki kişi: birininki otomatikken öbürü kendi seçer
 await a.evaluate(()=>testGame.draft(2));await a.locator('#acts [data-a=auto]').click();await a.locator('#acts [data-a=auto]').click();
 await ask.click();await a.locator('#iBtns button',{hasText:'Kabul'}).click();await a.waitForFunction(()=>testGame.game.cur===1);
 const k=await still();assert.equal(k,2);assert(await stop.isVisible()&&await ask.isVisible());await shot('-oto4');
 await stop.click();await a.evaluate(()=>testGame.claimOne());await ask.waitFor();assert.equal(await still(),2);
 await a.evaluate(()=>testGame.endGame());await a.reload();
 await a.locator('#mLocal').click();await a.locator('#segDeal [data-v="random"]').dispatchEvent('click');await a.locator('#bStart').click();await a.waitForFunction(()=>testGame.game);
 await a.evaluate(()=>testGame.leaveLocal());assert.deepEqual(errors,[]);console.log('Automatic territory choice OK')}
 // Eski renklerle kayıtlı oyun açılınca herkes kendi renginin yenisini alır
 assert.deepEqual(await a.evaluate(()=>testGame.oldSave()),[true,true,true]);
 await a.goBack();await a.locator('#iBtns button',{hasText:'Ana menü'}).click();await a.locator('#vMenu').waitFor();
 console.log('Shared phone setup and back button OK');
 assert.deepEqual(await a.evaluate(()=>testGame.conquest()),[true,1]);
 assert.deepEqual(await a.evaluate(()=>testGame.bots()),[0,1]);await a.reload();
 console.log('Turn vibration after bots OK');
 console.log('Conquest flag in fast mode and old saves OK');
 const code=await a.evaluate(()=>testGame.host());assert(code);
 await b.evaluate(code=>testGame.join(code),code);
 await a.waitForFunction(()=>testGame.room?.slots[1]?.name==='B');
 const pick=async(p,id)=>{await p.locator('#ovCiv [data-civ="'+id+'"]').click();await p.locator('#civPart button',{hasText:'Onayla'}).click();await p.locator('#ovCiv').waitFor({state:'hidden'})};
 const slot=(p,i,k)=>p.waitForFunction(([i,k])=>testGame.room?.slots[i]?.[k[0]]===k[1],[i,k]);
 // Odada kimse başka oyuncunun rengini alamaz, boştaki rengi alabilir
 for(const [p,i,other] of [[a,0,1],[b,1,0]]){
   await p.locator('#lSlots [data-lc="'+i+'"]').click();
   assert(await p.locator('#colGrid [data-col="'+other+'"]').isDisabled());
   await color(p,i+3);await slot(a,i,['c',i+3]);await slot(b,i,['c',i+3]);
   await p.locator('#lSlots [data-lc="'+i+'"]').click();await color(p,i);await slot(a,i,['c',i]);await slot(b,i,['c',i]);
 }
 console.log('Color palette OK');
 // Oda sahibi medeniyet seçmeden başlatamaz
 await a.locator('#lStart').click();await pick(a,'osmanli');await slot(b,0,['civ','osmanli']);
 // Hazır olmayan oyuncu adıyla sorulur, "bekle" denince oyun başlamaz
 await a.locator('#lStart').click();
 assert.match(await a.locator('#iBody').textContent(),/B hazır değil/);
 await a.locator('#iBtns button').first().click();
 assert.equal(await a.evaluate(()=>testGame.room.status),'lobby');
 await b.locator('#lReady').click();await pick(b,'roma');await b.locator('#lReady').click();
 await slot(a,1,['rdy',true]);await slot(a,1,['civ','roma']);
 assert.equal(await a.locator('#lSlots .slot.ready').count(),2);
 await a.locator('#lStart').click();
 await b.waitForFunction(()=>testGame.game?.phase==='reinforce');
 assert.deepEqual(await b.evaluate(()=>testGame.game.players.map(p=>[p.ai,p.civ])),[[false,'osmanli'],[false,'roma']]);
 console.log('Lobby civilizations and ready check OK');
 offline=true;
 await a.evaluate(()=>testGame.attack());
 await a.waitForFunction(()=>testGame.queued);
 for(let i=0;!failedWrites&&i<100;i++)await new Promise(r=>setTimeout(r,30));
 assert(failedWrites>0);
 assert.equal(await b.evaluate(()=>testGame.game.shotNo||0),0);
 offline=false;await a.evaluate(()=>dispatchEvent(new Event('online')));
 await b.waitForFunction(()=>testGame.game.shotNo===1);
 const view=await b.evaluate(()=>[!document.querySelector('#watchBanner').hidden,!document.querySelector('#watchCanvas').hidden,document.querySelector('#watchTitle').textContent]);
 console.log(view);assert(view[0]&&view[1]&&view[2].includes('→'));
 const summary=p=>p.evaluate(()=>{const {armies,owner,shots}=testGame.game;return {armies,owner,shots}});
 assert.deepEqual(await summary(a),await summary(b));assert.deepEqual(errors,[]);
 // Fetihten sonra geri tuşu ya da kapanan uygulama birlik sayısını oyuncu yerine seçemez
 const [from,to]=await a.evaluate(()=>testGame.take()),counts=p=>p.evaluate(([f,t])=>[testGame.game.armies[f],testGame.game.armies[t]],[from,to]);
 await a.locator('#ovMove').waitFor();const total=(await counts(a))[0]+1;
 await a.goBack();assert(await a.locator('#ovMove').isVisible());
 await b.waitForFunction(t=>testGame.game.owner[t]===0,to);assert(await b.locator('#ovMove').isHidden());
 await a.evaluate(()=>{sessionStorage.testUid=testGame.uid()});await a.reload();await a.evaluate(()=>sessionStorage.removeItem('testUid'));
 await a.locator('#mBack').click();await a.locator('#ovMove').waitFor();
 assert.deepEqual(await counts(a),[total-1,1]);
 if(process.env.SHOT)await a.screenshot({path:process.env.SHOT.replace('.','3.')});
 await a.locator('#mR').fill('7');await a.locator('#mOk').click();await a.locator('#ovMove').waitFor({state:'hidden'});
 assert.deepEqual(await counts(a),[total-7,7]);
 await b.waitForFunction(t=>testGame.game.armies[t]===7,to);assert.equal(await a.evaluate(()=>testGame.game.owe),undefined);
 await a.evaluate(()=>testGame.redraw());assert(await a.locator('#ovMove').isHidden());
 console.log('Troop choice after conquest survives back button and restart OK');
 // Sıra geçince yalnız sırası gelen telefon titrer; arka plandaysa oyuna dönünce, izin yoksa sonraki çizimde
 const turnVibs=p=>p.evaluate(()=>vibs.filter(v=>v==='250,100,250').length),reset=p=>p.evaluate(()=>{vibs.length=0;rings.length=0}),turnRings=p=>p.evaluate(()=>rings.filter(x=>x==='full').length);
 const hide=(p,h)=>p.evaluate(h=>{Object.defineProperty(document,'hidden',{value:h,configurable:true});document.dispatchEvent(new Event('visibilitychange'))},h);
 const turnOf=(p,i)=>p.waitForFunction(i=>testGame.game.cur===i,i);
 for(const p of [a,b])await reset(p);
 await a.evaluate(()=>testGame.pass());await turnOf(b,1);
 assert.deepEqual([await turnVibs(a),await turnVibs(b)],[0,1]);
 assert.deepEqual([await turnRings(a),await turnRings(b)],[0,1]);
 await hide(a,true);await b.evaluate(()=>testGame.pass());await turnOf(a,0);assert.equal(await turnVibs(a),0);assert.equal(await turnRings(a),0);
 await hide(a,false);assert.equal(await turnVibs(a),1);assert.equal(await turnRings(a),1);assert.equal(await turnVibs(b),1);
 await b.evaluate(()=>{vibOK=ringOK=false});await a.evaluate(()=>testGame.pass());await turnOf(b,1);assert.equal(await turnVibs(b),1);assert.equal(await turnRings(b),1);
 await b.evaluate(()=>{vibOK=ringOK=true;testGame.redraw();testGame.redraw()});assert.equal(await turnVibs(b),2);assert.equal(await turnRings(b),2);
 console.log('Turn vibration and sound online OK');
 // Uzun "Sonuna kadar" savaşı sürerken öbür telefon gelişmeyi görür, süre dolmuş sanmaz
 await b.evaluate(()=>testGame.pass());await turnOf(a,0);
 const [ba,bd]=await a.evaluate(()=>testGame.longBlitz()),bArmy=()=>b.evaluate(i=>testGame.game.armies[i],ba);
 await b.waitForFunction(([i])=>testGame.game.armies[i]>700&&testGame.game.armies[i]<900,[ba],{timeout:4000});
 const early=await bArmy();await b.waitForFunction(([i,n])=>testGame.game.armies[i]<n,[ba,early],{timeout:4000});
 assert(await a.evaluate(()=>testGame.stopBlitz()));
 await b.waitForFunction(([i,d,n,m])=>testGame.game.armies[i]===n&&testGame.game.armies[d]===m,[ba,bd,...await a.evaluate(([i,d])=>[testGame.game.armies[i],testGame.game.armies[d]],[ba,bd])]);
 console.log('Long human battle heartbeat OK');
 // Kontrolü geri alma: pencere açıkken oda ilerlese de bot bırakır, "Kontrol sende" boşuna yazmaz
 const backIn=async()=>{await b.evaluate(()=>testGame.menu());await b.locator('#mBack').click();await b.locator('#iTitle',{hasText:'bot oynuyordu'}).waitFor()};
 await a.evaluate(()=>testGame.drop(1));await b.waitForFunction(()=>testGame.game.players[1].dropped);await backIn();
 const seqNow=await b.evaluate(()=>testGame.room.seq);await a.evaluate(()=>testGame.bump());await b.waitForFunction(n=>testGame.room.seq>n,seqNow);
 await b.locator('#iBtns button',{hasText:'geri al'}).click();
 await b.locator('#toast',{hasText:'Kontrol sende'}).waitFor();
 for(const p of [a,b])await p.waitForFunction(()=>!testGame.game.players[1].ai&&!testGame.game.players[1].dropped);
 // Bağlantı yoksa başarı yazmaz, bot görevde kalır
 await a.evaluate(()=>testGame.drop(1));await b.waitForFunction(()=>testGame.game.players[1].dropped);await backIn();
 offline=true;await b.locator('#iBtns button',{hasText:'geri al'}).click();
 await b.locator('#toast',{hasText:'alınamadı'}).waitFor();assert(await b.evaluate(()=>testGame.game.players[1].ai));offline=false;
 await b.locator('#iBtns button',{hasText:'geri al'}).click();await a.waitForFunction(()=>!testGame.game.players[1].ai);
 assert.deepEqual(await summary(a),await summary(b));assert.deepEqual(errors,[]);
 console.log('Taking control back from the bot OK');
 // Hazır olmayan oyuncunun yerine, onay verilince bot geçer
 for(const p of [a,b])await p.reload();
 const code2=await a.evaluate(()=>testGame.host());
 await b.evaluate(code=>testGame.join(code),code2);await slot(a,1,['name','B']);
 await a.locator('#lStart').click();await a.locator('#iBtns button').last().click();
 await a.waitForFunction(()=>testGame.game?.players[1].ai===true);
 assert.equal(await a.evaluate(()=>testGame.game.players[1].uid),null);
 await b.locator('#vMenu').waitFor();
 assert.match(await b.locator('#toast').textContent(),/Hazır olmadığın için/);
 assert.deepEqual(errors,[]);
 console.log('Unready player replaced by bot OK');
 assert.deepEqual(await a.evaluate(()=>testGame.strip()),[[true,2],[true,2]]);
 assert.deepEqual(await a.evaluate(()=>testGame.longBattle()),[true,true,true]);
 console.log('Player strip and long bot battle heartbeat OK');
 console.log('Offline retry, identical results and defender animation OK');
 // Online: A otomatik, B elle; A'nın düğmesi B'nin sırasında da durur ve işler
 for(const p of [a,b])await p.reload();
 {const c=await a.evaluate(()=>testGame.host('tr_s'));await b.evaluate(c=>testGame.join(c),c);await slot(a,1,['name','B']);
 await b.locator('#lReady').click();if(await b.locator('#ovCiv').isVisible()){await pick(b,'roma');await b.locator('#lReady').click()}
 await slot(a,1,['rdy',true]);await a.locator('#lStart').click();if(await a.locator('#ovCiv').isVisible()){await pick(a,'osmanli');await a.locator('#lStart').click()}
 for(const p of [a,b])await p.locator('#acts [data-a=auto]').click();
 const ask=a.locator('#acts [data-a=autoask]'),stop=a.locator('#acts [data-a=autostop]'),count=(p,i)=>p.evaluate(i=>testGame.game.owner.filter(o=>o===i).length,i);
 await ask.click();await a.locator('#iBtns button',{hasText:'Kabul'}).click();
 for(let k=2;k<5;k++){await b.waitForFunction(k=>testGame.game.cur===1&&testGame.game.owner.filter(o=>o===0).length===k,k);await b.evaluate(()=>testGame.claimOne())}
 await b.waitForFunction(()=>testGame.game.cur===1);assert.equal(await count(b,0),5);assert(await b.locator('#acts [data-a=autostop]').count()===0);
 await stop.tap();await b.evaluate(()=>testGame.claimOne());await ask.waitFor();await new Promise(r=>setTimeout(r,900));
 assert.equal(await count(a,0),5);assert.equal(await count(b,1),5);
 await ask.click();await a.locator('#iBtns button',{hasText:'Kabul'}).click();await b.waitForFunction(()=>testGame.game.cur===1);
 await b.locator('#acts [data-a=autoask]').click();await b.locator('#iBtns button',{hasText:'Kabul'}).click();
 for(const p of [a,b])await p.waitForFunction(()=>testGame.game.phase==='reinforce',null,{timeout:60000});
 assert.deepEqual(await summary(a),await summary(b));assert.deepEqual(errors,[]);
 await a.evaluate(()=>testGame.menu());await b.evaluate(()=>testGame.menu());for(const p of [a,b]){await p.locator('#mBackX').click();await p.locator('#iBtns button',{hasText:'Evet'}).click();await p.locator('#mBack').waitFor({state:'hidden'})}
 console.log('Automatic territory choice online OK')}
 // Ana ekrandaki şeridin çarpısı: vazgeçince kalır, onaylanınca silinir
 const close=async(p,id,yes)=>{await p.locator('#'+id+'X').click();await p.locator('#iBtns button',{hasText:yes?'Evet':'Vazgeç'}).click();await p.locator('#'+id).waitFor({state:yes?'hidden':'visible'})};
 const menu=p=>p.evaluate(()=>testGame.menu());
 for(const p of [a,b])await p.reload();
 assert(await b.locator('#mContX').isHidden());assert(await a.locator('#mCont').isVisible());
 await close(a,'mCont',false);
 if(process.env.SHOT)await a.screenshot({path:process.env.SHOT});
 await close(a,'mCont',true);await a.reload();assert(await a.locator('#mCont').isHidden());
 // Süren oyun: sıradaki oda sahibi menüden kapatınca yönetim B'ye geçer, yerine bot oynar
 let c=await a.evaluate(()=>testGame.host());await b.evaluate(c=>testGame.join(c),c);await slot(a,1,['name','B']);
 await b.locator('#lReady').click();if(await b.locator('#ovCiv').isVisible()){await pick(b,'roma');await b.locator('#lReady').click()}
 await slot(a,1,['rdy',true]);await a.locator('#lStart').click();if(await a.locator('#ovCiv').isVisible()){await pick(a,'osmanli');await a.locator('#lStart').click()}
 for(const p of [a,b])await p.waitForFunction(()=>testGame.game?.phase==='reinforce');
 await menu(a);if(process.env.SHOT)await a.screenshot({path:process.env.SHOT.replace('.','2.')});offline=true;await a.locator('#mBackX').click();await a.locator('#iBtns button',{hasText:'Evet'}).click();
 await a.locator('#toast',{hasText:'kapatılamadı'}).waitFor();assert(await a.locator('#mBack').isVisible());offline=false;
 await close(a,'mBack',false);await close(a,'mBack',true);
 await b.waitForFunction(()=>testGame.game.players[0].ai&&testGame.game.players[0].left);
 assert.equal(state.matches[c].host,state.matches[c].slots[1].id);
 // B de çıkar: oda kapanmaz ama kimseyi bekletmez
 await menu(b);await close(b,'mBack',true);assert.equal(Object.keys(state.matches[c].left).length,2);
 // Bekleme odası: konuk çıkınca yeri boşalır, oda sahibi çıkınca oda kapanır
 c=await a.evaluate(()=>testGame.host());await b.evaluate(c=>testGame.join(c),c);await slot(a,1,['name','B']);
 await menu(b);await close(b,'mBack',true);assert(!Object.values(state.players?.[c]||{}).some(x=>x?.name==='B'));
 await menu(a);await close(a,'mBack',true);assert.equal(state.matches[c].status,'closed');
 // Bağlantı yokken silinen kayıt ve bitirilen oyun, bağlantı gelince buluttan geri dönmez
 for(const p of [a,b])await p.reload();
 await a.locator('#mLocal').click();await a.locator('#segDeal [data-v="random"]').dispatchEvent('click');await a.locator('#bStart').click();
 await a.waitForFunction(()=>testGame.game);await a.evaluate(()=>testGame.keepForAccount());
 assert.equal(await a.evaluate(()=>testGame.cloudSave()),1);
 offline=true;assert.equal(await a.evaluate(()=>testGame.deleteSave()),0);await a.evaluate(()=>testGame.endGame());
 await new Promise(r=>setTimeout(r,500));offline=false;
 assert.deepEqual(await a.evaluate(()=>testGame.sync()),[0,false]);
 const uid=await a.evaluate(()=>testGame.uid());assert(!Object.values(state.users[uid].saves||{}).some(Boolean));assert(!state.users[uid].cur);
 console.log('Offline deletes stay deleted after sync OK');
 // Google'dan dönüşte oluşan hata ekranda söylenir
 await b.evaluate(()=>{sessionStorage.testRedirect='yarida-kaldi'});await b.reload();await b.locator('#iTitle',{hasText:'girişi tamamlanmadı'}).waitFor();
 await b.evaluate(()=>{sessionStorage.testRedirect='auth/network-request-failed'});await b.reload();await b.locator('#toast',{hasText:'network-request-failed'}).waitFor();
 console.log('Google redirect errors are shown OK');
 assert.deepEqual(errors,[]);console.log('Closing waiting games from the menu OK');
 }finally{await browser?.close();server.close();server.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
