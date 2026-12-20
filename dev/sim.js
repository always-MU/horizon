const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const p=await b.newPage({viewport:{width:900,height:420}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/horizon/index.html');await p.waitForTimeout(500);
for(const [n,diff] of [[3,'normal'],[6,'hard']]){
await p.evaluate(([n,diff])=>{const h=window.__hz;h.setN(n);for(let i=0;i<n;i++)h.setP(i,true);document.querySelector(`#segDiff [data-v=${diff}]`).click();h.newGame();h.st.fast=true},[n,diff]);
let t0=Date.now(),res;
while(Date.now()-t0<200000){await p.waitForTimeout(2000);res=await p.evaluate(()=>{const s=window.__hz.st;return s?{turn:s.turn,w:s.winner,alive:s.players.filter(q=>q.alive).length,tot:s.armies.reduce((a,b)=>a+b,0),bad:s.armies.some(a=>a<1)}:null});if(res&&res.w!=null)break}
console.log(n,diff,JSON.stringify(res),Math.round((Date.now()-t0)/1000)+'s');
await p.evaluate(()=>document.querySelectorAll('.ov').forEach(o=>o.classList.remove('show')));
}
await p.screenshot({path:'s4.png'});
console.log(JSON.stringify(errs));await b.close()})();
