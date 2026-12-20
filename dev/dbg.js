const s=require('fs').readFileSync('mp.js','utf8').replace(/await playTurn\(A\);[\s\S]*$/,`
const r=await A.evaluate(async()=>{const h=window.__hz,s=h.st;const me=s.cur;const i=s.owner.findIndex((o,i)=>o===me&&h.ADJA[i].some(j=>s.owner[j]!==me));const el=document.querySelector('.reg[data-i="'+i+'"]');el.dispatchEvent(new MouseEvent('click',{bubbles:true}));await new Promise(r=>setTimeout(r,100));return {i,el:!!el,res:window.__hz.st.reserve,sel:window.__hz.st.sel,same:s===window.__hz.st}});
console.log(JSON.stringify(r));console.log(JSON.stringify([...A.errs,...B.errs]));await b.close()})();`);
require('fs').writeFileSync('dbg2.js',s);
