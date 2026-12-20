const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/horizon/index.html');await p.waitForTimeout(4600);await p.click('#bGuest');
for(const m of process.argv.slice(2)){await p.evaluate(()=>{document.getElementById('setup').style.display='block';showView&&0});
 await p.evaluate(()=>{document.querySelectorAll('#setup .wrap > div').forEach(d=>d.hidden=d.id!=='vLocal')});
 await p.click(`#segMap [data-m=${m}]`);await p.click('#segDeal [data-v=random]');await p.click('#bStart');await p.waitForTimeout(2500);
 await p.evaluate(()=>document.getElementById('zfit').click());await p.waitForTimeout(600);await p.screenshot({path:`W_${m}.png`});
 await p.evaluate(()=>{for(let i=0;i<3;i++)document.getElementById('zin').click()});await p.waitForTimeout(500);await p.screenshot({path:`W_${m}z.png`});
 await p.evaluate(()=>document.getElementById('zreg').click());await p.waitForTimeout(300);await p.screenshot({path:`W_${m}r.png`});await p.evaluate(()=>document.getElementById('zreg').click());
}
console.log(JSON.stringify(errs));await b.close()})();
