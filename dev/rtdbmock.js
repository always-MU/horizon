const http=require('http');let root={};const subs=[];
const get=p=>p.split('/').filter(Boolean).reduce((o,k)=>o==null?null:o[k]??null,root);
const put=(p,v)=>{const k=p.split('/').filter(Boolean);if(!k.length){root=v||{};return}let o=root;for(let i=0;i<k.length-1;i++){o[k[i]]=o[k[i]]&&typeof o[k[i]]==='object'?o[k[i]]:{};o=o[k[i]]}if(v==null)delete o[k[k.length-1]];else o[k[k.length-1]]=v};
const clean=v=>JSON.parse(JSON.stringify(v,(k,x)=>x===null?undefined:(Array.isArray(x)&&x.length===0?undefined:x)));
http.createServer((q,r)=>{const u=new URL(q.url,'http://x');const p=decodeURIComponent(u.pathname.replace(/\.json$/,''));
 r.setHeader('Access-Control-Allow-Origin','*');r.setHeader('Access-Control-Allow-Methods','GET,PUT,PATCH,DELETE');r.setHeader('Access-Control-Allow-Headers','Content-Type');
 if(q.method==='OPTIONS'){r.end();return}
 if(q.method==='GET'&&(q.headers.accept||'').includes('text/event-stream')){r.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Access-Control-Allow-Origin':'*'});
   const s={p,r};subs.push(s);r.write(`event: put\ndata: ${JSON.stringify({path:'/',data:get(p)})}\n\n`);q.on('close',()=>subs.splice(subs.indexOf(s),1));return}
 let b='';q.on('data',c=>b+=c);q.on('end',()=>{const d=b?clean(JSON.parse(b)):null;
  if(q.method==='GET'){r.end(JSON.stringify(get(p)));return}
  if(q.method==='PUT')put(p,d);if(q.method==='DELETE')put(p,null);if(q.method==='PATCH')for(const k in d)put(p+'/'+k,d[k]);
  subs.forEach(s=>{if(p.startsWith(s.p)||s.p.startsWith(p))s.r.write(`event: put\ndata: ${JSON.stringify({path:'/',data:get(s.p)})}\n\n`)});
  r.end(JSON.stringify(d))})}).listen(8799,()=>console.log('mock up'));
