// node dev/regression.cjs — offline, uses no real accounts or rooms.
const assert=require('node:assert/strict'),fs=require('node:fs');
const src=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
function part(file,start,end){
 const s=src(file),i=s.indexOf(start),j=s.indexOf(end,i);
 assert(i>=0&&j>i,start);return s.slice(i,j);
}
const engine=(a,b)=>part('engine.js',a,b);
const test=new Function('assert',`return (async()=>{
 const store=new Map(),localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 ${engine('let accountId','// ---------- Oyun durumu')}
 ${part('menu.js','async function privateRequest','async function cloud(')}
 const AU={user:{uid:'a'},token:async()=>'test'};
 for(const user of ['','a','b']){accountId=user;vault.setItem('save',user)}
 for(const user of ['','b','a']){accountId=user;assert.equal(vault.getItem('save'),user)}
 let calls=0,fetch=async()=>{calls++};
 const read=privateRequest('/test','GET');accountEpoch++;await assert.rejects(read,/Oturum/);assert.equal(calls,0);
 const window={HZAuthClient:{session:{uid:'a'},token:async()=>'local'}};
 ${part('webfb.html','async function endpoint','const req=')}
 const NET={code:'X',id:'a'},room={createdAt:42},addEventListener=()=>{},toast=()=>{};
 let st={gid:'game',log:[],turn:2},pushT=null,lastSeq=1;
 ${part('net.js','let pend=null','async function sendNote')}
 let server={...room,seq:1,host:'a',g:{gid:'game'},pulse:3};
 const DB={doc:()=>({conditional:f=>conditional('/mock',f)})};
 fetch=async(url,opts)=>{
   calls++;assert.equal(url,'/mock.json?auth=local');
   if(!opts.method){
     if(calls===1)throw Error('offline');
     return {ok:true,headers:{get:()=>'"v1"'},json:async()=>server};
   }
   assert.equal(opts.headers['If-Match'],'"v1"');
   if(calls===3){server.pulse++;return {status:412,json:async()=>server}}
   server=JSON.parse(opts.body);return {ok:true};
 };
 queueWrite();await new Promise(r=>setTimeout(r,5));
 assert.equal(readLocal('pending/X').body.g.turn,2);
 st.turn=3;queueWrite();wake();
 for(let i=0;sending&&i<100;i++)await new Promise(r=>setTimeout(r,10));
 assert(!sending);assert.equal(server.g.turn,3);assert.equal(server.pulse,4);assert(!vault.getItem('pending/X'));
 const x={...room,bases:[versionOf(server)],body:{g:st}};
 assert(!mergedRoom(x,{...server,wid:'another'}));assert(!mergedRoom(x,{...server,createdAt:43}));
 assert(!mergedRoom(x,{...server,g:{gid:'other'}}));
 const el={},$=id=>el[id]??={classList:{contains:()=>false},getContext:()=>null};
 const document={hidden:false},SET={diceAnim:false},REG=[['A'],['B']],P=()=>st.players[0],cancelAnimationFrame=()=>{};
 st.players=[{name:'U'},{name:'K'}];st.owner=[0,1];st.armies=[3,0];
 ${engine('let watchFrame','let bat=null')}
 const fxHit=()=>{};
 rememberRoll(0,1,[6,5],[3],0,1,false);watchRolls({gid:st.gid});
 assert.equal($('watchTitle').textContent,'A → B · Fethedildi');
 assert.equal($('watchText').textContent,'6  5   /   3');
 stopWatch();watchRolls({...st});assert.equal($('watchBanner').hidden,true);
 console.log('OK: account isolation, retry, conflict, spectator dice');
})()`);
test(assert).catch(e=>{console.error(e);process.exitCode=1});
// Yeni sürüm kurulurken yalnız HORIZON'un eski kopyaları silinir, aynı adresteki başka uygulamalarınki kalır
(async()=>{
 const sw=fs.readFileSync(__dirname+'/../sw.js','utf8'),now=sw.match(/const C='([^']+)'/)[1],names=new Set(['horizon-v1','horizon-media',now,'baska-uygulama-v3']),on={};
 const caches={keys:async()=>[...names],delete:async k=>names.delete(k),open:async()=>({match:async()=>({text:async()=>''}),keys:async()=>[]})};
 new Function('self','caches','clients','location',sw)({addEventListener:(k,f)=>on[k]=f},caches,{claim:async()=>{}},{href:'https://x/horizon/sw.js'});
 let done;on.activate({waitUntil:p=>done=p});await done;
 assert.deepEqual([...names],['horizon-media',now,'baska-uygulama-v3']);
 console.log('OK: update keeps other apps caches');
})().catch(e=>{console.error(e);process.exitCode=1});
// Yayından sonra değişmeyen resim yeniden inmez: ?v= hiç sorulmaz, öbürünün boyutuna bakılır
(async()=>{
 const sw=fs.readFileSync(__dirname+'/../sw.js','utf8'),on={},asked=[],res=(size,extra={})=>({status:200,size,headers:{get:k=>k==='content-length'?String(size):null},clone(){return this},...extra});
 const stored=new Map([['https://x/horizon/a.webp?v=1',res(5)],['https://x/horizon/b.webp',res(5)],['https://x/horizon/c.webp',res(5)]]);
 const caches={open:async()=>({match:async k=>stored.get(k.url||k),put:async(k,v)=>stored.set(k.url||k,v)})};
 const fetch=async(u,o)=>{asked.push((o.method||'GET')+' '+(u.url||u).split('/').pop());return res((u.url||u).includes('c.webp')?9:5)};
 new Function('self','caches','clients','location','fetch',sw)({addEventListener:(k,f)=>on[k]=f},caches,{},{href:'https://x/horizon/sw.js',origin:'https://x'},fetch);
 for(const url of [...stored.keys()]){
  const jobs=[];let answer;on.fetch({request:{method:'GET',mode:'no-cors',url,headers:new Map()},respondWith:p=>answer=p,waitUntil:p=>jobs.push(p)});
  assert.equal((await answer).size,5);await Promise.all(jobs);
 }
 assert.deepEqual(asked,['HEAD b.webp','HEAD c.webp','GET c.webp']);assert.equal(stored.get('https://x/horizon/c.webp').size,9);
 console.log('OK: unchanged pictures are not downloaded again');
})().catch(e=>{console.error(e);process.exitCode=1});
// Yönlendirmeli Google girişi: hata ve yarıda kalan giriş bildirilir, olağan açılış ve başarılı giriş sessizdir
(async()=>{
 const run=async(flag,result,user)=>{
  const s=new Map(flag?[['hz-google-yonlendirme','1']]:[]),sessionStorage={getItem:k=>s.get(k)??null,setItem:(k,v)=>s.set(k,v),removeItem:k=>s.delete(k)};
  const e=await new Function('sessionStorage','getRedirectResult','auth',part('webfb.html',"const REDIR=",'const L=[]')+';return redirectError')(sessionStorage,result,{authStateReady:async()=>{},currentUser:user});
  assert.equal(s.size,0);return e?.code??null};
 assert.equal(await run(false,async()=>null,null),null);
 assert.equal(await run(true,async()=>null,null),'yarida-kaldi');
 assert.equal(await run(true,async()=>null,{isAnonymous:true}),'yarida-kaldi');
 assert.equal(await run(true,async()=>null,{isAnonymous:false}),null);
 assert.equal(await run(true,async()=>({user:{}}),null),null);
 assert.equal(await run(true,async()=>{throw{code:'auth/x'}},null),'auth/x');
 assert.equal(await run(false,async()=>{throw{code:'auth/x'}},null),null);
 console.log('OK: Google redirect errors');
})().catch(e=>{console.error(e);process.exitCode=1});
