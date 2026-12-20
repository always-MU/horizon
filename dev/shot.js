const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const p=await b.newPage({viewport:{width:390,height:800},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/horizon/index.html');await p.waitForTimeout(800);
await p.screenshot({path:'a0.png'});
await p.click('#splash');await p.waitForTimeout(2600);await p.screenshot({path:'a1.png'});
await p.waitForTimeout(2000);await p.screenshot({path:'a2.png'});
await p.click('#bGuest');await p.waitForTimeout(400);await p.screenshot({path:'a3.png'});
await p.click('#bStart');await p.waitForTimeout(1200);
// place all reinforcements on a frontline own province
await p.evaluate(()=>{const h=window.__hz,s=h.st;const i=s.owner.findIndex((o,i)=>o===0&&h.ADJA[i].some(j=>s.owner[j]!==0));document.querySelector(`.reg[data-i="${i}"]`).dispatchEvent(new MouseEvent('click',{bubbles:true}))});
await p.click('[data-a=all]');await p.waitForTimeout(300);
await p.evaluate(()=>{const h=window.__hz,s=h.st;const i=s.owner.findIndex((o,i)=>o===0&&s.armies[i]>2&&h.ADJA[i].some(j=>s.owner[j]!==0));const c=e=>document.querySelector(`.reg[data-i="${e}"]`).dispatchEvent(new MouseEvent('click',{bubbles:true}));c(i);c(h.ADJA[i].find(j=>s.owner[j]!==0))});
await p.waitForTimeout(300);await p.click('#bBlitz');await p.waitForTimeout(2500);await p.screenshot({path:'a4.png'});
console.log(JSON.stringify(errs));await b.close()})();
