// node dev/arenas.test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = path => fs.readFileSync(__dirname + '/' + path, 'utf8');
const src = read('src.html'), engine = read('engine.js'), web = read('../index.html');
function between(text, start, end) {
  const first = text.indexOf(start), last = text.indexOf(end, first);
  assert(first >= 0 && last > first, start);
  return text.slice(first,last);
}
const generator = between(src,'function makeArena(', 'let CUR=null,MAP');
assert(web.includes(generator) && web.includes(engine) && web.includes(read('net.js')));
const MAPS = {};
new Function('MAPS',generator)(MAPS);

// Gerçek kurulum ve gelir hesabı. Tarayıcı, kamera, kayıt ve bildirimleri dışarıda tut.
const start = new Function('MAPS','cfg',`
  let MD, MAP, KING, ADJA, REG, CUR, camRaf;
  const COLORS=Array.from({length:6},(_,i)=>[i,'P'+i]);
  const document={getElementById:()=>({style:{}})};
  const noop=()=>{}, fit=noop, render=noop, save=noop, log=noop, banner=noop, cancelAnimationFrame=noop;
  const toast=()=>null;
  function loadMap(id){
    CUR=id; MD=MAPS[id]; MAP=MD.P; KING=MD.K; ADJA=MAP.map(p=>p.a);
    REG=MAP.map((p,i)=>[p.n,KING.findIndex(k=>k.m.includes(i))]);
  }
  ${between(engine,'let st=null','function save(')}
  ${between(engine,'function plFit(', 'function arenaArt(')}
  ${between(engine,'function newGame(', '// ---------- Hazırlık')}
  ${between(engine,'function beginTurn(', 'function showPass(')}
  newGame(cfg);
  return st;
`);
for(const [id,n,count] of [['vs',2,16],['tria',3,21],['tac4',4,24],['tac5',5,30],['tac6',6,36]]){
  const {P,K,caps}=MAPS[id], size=count/n;
  assert.equal(P.length,count);
  assert.equal(K.length,n);
  assert.equal(new Set(caps).size,n);
  const rotate=i=>(i+size)%count;
  for(const [i,p] of P.entries()){
    assert(p.a.length && !p.a.includes(i));
    assert.equal(new Set(p.a).size,p.a.length);
    for(const j of p.a) assert(P[j].a.includes(i));
    assert.deepEqual(p.a.map(rotate).sort(),P[rotate(i)].a.slice().sort());
  }
  const profiles=caps.map((c,k)=>{
    assert(K[k].m.includes(c));
    assert.equal(K[k].m.length,size);
    const d=new Map([[c,0]]);
    for(const [i,h] of d) for(const j of P[i].a) if(!d.has(j)) d.set(j,h+1);
    assert.equal(d.size,count);
    return caps.map(j=>d.get(j)).sort();
  });
  for(const profile of profiles) assert.deepEqual(profile,profiles[0]);
  const players=Array.from({length:n},(_,i)=>({ai:i!==0}));
  for(const mode of ['quick','full','turbo']){
    const game=start(MAPS,{players,mode,map:n>3?'tac4':id});
    assert.equal(game.map,id);
    assert.deepEqual(game.caps,caps);
    assert.equal(game.setup,false);
    assert.equal(game.phase,'reinforce');
    assert.equal(game.reserve,mode==='turbo'?8:4);
    for(const [k,realm] of K.entries()){
      assert(realm.m.every(i=>game.owner[i]===k));
      assert.equal(game.armies[caps[k]],3);
      assert.equal(realm.m.reduce((sum,i)=>sum+game.armies[i],0),game.total);
    }
  }
  console.log(id,'OK',count,'territories, capital distances',profiles[0]);
}
assert.equal(start(MAPS,{players:[{},{}],map:'tac4'}),null);
