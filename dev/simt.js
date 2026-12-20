const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const p=await b.newPage({viewport:{width:900,height:420}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/horizon/index.html');await p.waitForTimeout(500);
for(const [m,n,diff,deal] of JSON.parse(process.argv[2])){
await p.evaluate(([m,n,diff,deal])=>{const h=window.__hz;h.setN(n);for(let i=0;i<n;i++)h.setP(i,true);document.querySelector(`#segDiff [data-v=${diff}]`).click();document.querySelector(`#segMap [data-m=${m}]`).click();document.querySelector(`#segDeal [data-v=${deal==='turbo'?'random':deal}]`).click();if(deal==='turbo')document.querySelector('#segMode [data-v=turbo]').click();h.newGame();h.st.fast=true},[m,n,diff,deal]);
let t0=Date.now(),res;
while(Date.now()-t0<240000){await p.waitForTimeout(2000);res=await p.evaluate(()=>{const s=window.__hz.st;return s?{map:s.map,turn:s.turn,w:s.winner,alive:s.players.filter(q=>q.alive).length,bad:s.armies.some(a=>a<1)}:null});if(res&&res.w!=null)break}
console.log(m,n,diff,deal,JSON.stringify(res),Math.round((Date.now()-t0)/1000)+'s');
await p.screenshot({path:'sim_'+m+'.png'});
await p.evaluate(()=>document.querySelectorAll('.ov').forEach(o=>o.classList.remove('show')));
}
console.log(JSON.stringify(errs));await b.close()})();
