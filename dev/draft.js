const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const p=await b.newPage({viewport:{width:390,height:820},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/horizon/index.html');await p.waitForTimeout(600);
await p.waitForTimeout(4600);await p.click('#bGuest');await p.click('#mLocal');
await p.click('#segN [data-n="3"]');await p.click('#plist [data-c="0"]');await p.waitForTimeout(100);await p.screenshot({path:'d0.png'});
await p.click('#bStart');await p.waitForTimeout(500);
const S=()=>p.evaluate(()=>{const s=window.__hz.st;return{ph:s.phase,cur:s.cur,setup:s.setup,free:s.owner.filter(o=>o<0).length,caps:s.caps,res:s.reserve,turn:s.turn,col:s.players[0].color}});
console.log(JSON.stringify(await S()));
const click=i=>p.evaluate(i=>document.querySelector(`.reg[data-i="${i}"]`).dispatchEvent(new MouseEvent('click',{bubbles:true})),i);
await click(6); // Ankara
await p.waitForTimeout(1500);console.log(JSON.stringify(await S()));
// first claim manually: a non-adjacent should be refused
for(let k=0;k<3;k++){const s=await S();if(s.ph==='claim'&&s.cur===0){const t=await p.evaluate(()=>{const h=window.__hz,s=h.st;const o=s.owner.map((x,i)=>[x,i]).filter(([x])=>x===0).map(([,i])=>i);for(const i of o)for(const j of h.ADJA[i])if(s.owner[j]<0)return j;return -1});await click(t);await p.waitForTimeout(150);}await p.waitForTimeout(1200)}
await p.screenshot({path:'d1.png'});
for(let k=0;k<200;k++){const s=await S();if(s.ph!=='claim'&&s.ph!=='capital')break;if(s.cur===0)await p.click('[data-a=auto]');await p.waitForTimeout(150)}
await p.waitForTimeout(800);console.log(JSON.stringify(await S()));
await p.screenshot({path:'d2.png'});
await p.evaluate(()=>{const s=window.__hz.st;const i=s.owner.indexOf(0);document.querySelector(`.reg[data-i="${i}"]`).dispatchEvent(new MouseEvent('click',{bubbles:true}))});
await p.click('[data-a=all]');await p.waitForTimeout(3500);console.log(JSON.stringify(await S()));
await p.screenshot({path:'d3.png'});
console.log(JSON.stringify(errs));await b.close()})();
