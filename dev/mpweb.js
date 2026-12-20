const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const store={};
const mock=`(()=>{const call=(op,path,data)=>window.__db(op,path,data?JSON.stringify(data):null).then(r=>r?JSON.parse(r):null);
const snapDoc=(path,d)=>({id:path.split('/').pop(),exists:d!=null,data:()=>d==null?undefined:d,metadata:{fromCache:false,hasPendingWrites:false}});
const docRef=path=>({path,get:async()=>snapDoc(path,await call('get',path)),set:d=>call('set',path,d),update:d=>call('update',path,d),delete:()=>call('delete',path),
 onSnapshot(next,err){let last='@',on=true;const tick=async()=>{if(!on)return;const d=await call('get',path);const j=JSON.stringify(d);if(j!==last){last=j;next(snapDoc(path,d))}setTimeout(tick,250)};tick();return()=>on=false}});
const colRef=path=>({path,doc:id=>docRef(path+'/'+id),onSnapshot(next){let last='@',on=true;const tick=async()=>{if(!on)return;const l=await call('list',path);const j=JSON.stringify(l);if(j!==last){last=j;next({docs:l.map(([p,d])=>snapDoc(p,d)),size:l.length,empty:!l.length,metadata:{fromCache:false}})}setTimeout(tick,250)};tick();return()=>on=false}});
window.claude={use:async n=>n==='db'?{doc:docRef,collection:colRef}:null};})()`;
async function mk(b,name){const ctx=await b.newContext({viewport:{width:390,height:800}});
 await ctx.exposeFunction('__db',(op,path,data)=>{data=data&&JSON.parse(data);
  if(op==='get')return store[path]?JSON.stringify(store[path]):null;
  if(op==='set'){store[path]=data;return null}
  if(op==='update'){if(!store[path])throw new Error('invalid_argument');Object.assign(store[path],data);return null}
  if(op==='delete'){delete store[path];return null}
  if(op==='list'){const pre=path+'/';return JSON.stringify(Object.keys(store).filter(k=>k.startsWith(pre)&&!k.slice(pre.length).includes('/')).map(k=>[k,store[k]]))}});
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(name+': '+e.message));p.errs=errs;
 await p.goto('http://localhost:8799/../'.replace('8799/../','8798/webtest.html'));await p.waitForTimeout(500);
 await p.waitForTimeout(4600);await p.click('#bGuest');await p.waitForTimeout(400);return p}
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const A=await mk(b,'A'),B=await mk(b,'B');
await A.click('#mOnline');await A.fill('#hName','Ufuk');
await A.click('#hN [data-n="4"]');await A.click('#hSlots [data-k="2"]'); // slot3 -> friend
if(process.env.MAP){await A.click(`#hMap [data-m=${process.env.MAP}]`);await A.click(`#hDeal [data-v=${process.env.DEAL||'draft'}]`)}
await A.screenshot({path:'m1.png'});
await A.click('#hCreate');await A.waitForTimeout(800);
const code=(await A.textContent('#lCode')).trim();console.log('code',code);
await A.screenshot({path:'m2.png'});
await B.click('#mJoin');await B.fill('#jCode',code.toLowerCase());await B.fill('#jName','Eşim');await B.click('#jGo');await B.waitForTimeout(1500);
await A.screenshot({path:'m3.png'});await B.screenshot({path:'m4.png'});
await A.click('#lStart');await A.waitForTimeout(1500);
const st=pg=>pg.evaluate(()=>{const s=window.__hz.st;return s&&{map:s.map,cur:s.cur,phase:s.phase,turn:s.turn,res:s.reserve,names:s.players.map(p=>p.name+(p.ai?'*':'')),tot:s.armies.reduce((a,b)=>a+b,0)}});
console.log('A',JSON.stringify(await st(A)));console.log('B',JSON.stringify(await st(B)));
await B.screenshot({path:'m5.png'});
for(let k=0;k<400;k++){const sa=await st(A);if(sa.phase==='reinforce'&&!(await A.evaluate(()=>window.__hz.st.setup)))break;
  for(const [pg,me] of [[A,0],[B,1]]){const s=await st(pg);if(s.cur===me&&(s.phase==='capital'||s.phase==='claim')){await pg.click('[data-a=auto]').catch(()=>{})}
   else if(s.cur===me&&s.phase==='reinforce'){await pg.evaluate(me=>{const s=window.__hz.st;const i=s.owner.indexOf(me);document.querySelector(`.reg[data-i="${i}"]`).dispatchEvent(new MouseEvent('click',{bubbles:true}))},me);await pg.click('[data-a=all]').catch(()=>{})}}
  await A.waitForTimeout(300)}
await A.waitForTimeout(1500);
console.log('A',JSON.stringify(await st(A)));console.log('B',JSON.stringify(await st(B)));
const own=pg=>pg.evaluate(()=>window.__hz.st.owner.join(''));console.log('same map', (await own(A))===(await own(B)));
await B.screenshot({path:'m6.png'});
console.log(JSON.stringify([...A.errs,...B.errs]));await b.close()})();
