// node dev/arenas.test.cjs — tarayıcı ve ağ gerektirmez
const assert=require('node:assert/strict');
const read=p=>require('node:fs').readFileSync(__dirname+'/'+p,'utf8');
const src=read('src.html'),web=read('../index.html'),engine=read('engine.js');
function part(s,a,b){
  const i=s.indexOf(a),j=s.indexOf(b,i);
  assert(i>=0&&j>i,a);
  return s.slice(i,j);
}
const boards=part(src,'function makeArena(','let CUR=null,MAP');
assert(web.includes(boards)&&web.includes(engine));
new Function(part(web,'// ---------- Haritalar','</script>').trim().slice(0,-1));
const MAPS={};
new Function('MAPS',boards)(MAPS);
const snippet=(a,b)=>part(engine,a,b);
// Arayüz yerine küçük bir tıklama düzeneği, kurallar doğrudan motordan.
const play=new Function('MAPS','cfg',`
  let MD, CUR, MAP, ADJA, KING, REG, camRaf, battle;
  const COLORS=Array.from({length:6},(_,i)=>[i,'P'+i]);
  const noop=()=>{}, fit=noop, render=noop, save=noop, log=noop, banner=noop, cancelAnimationFrame=noop;
  const camTo=noop,fxMarch=noop,fxRoute=noop,toast=noop,tauntHint=noop;
  const nodes={},document={getElementById:id=>nodes[id]??={style:{},classList:{add:noop,remove:noop}}};
  const svg={addEventListener(k,f){this[k]=f}};
  function openBattle(a,b){battle=[a,b]}
  function loadMap(id){
    CUR=id; MD=MAPS[id]; MAP=MD.P; KING=MD.K; ADJA=MAP.map(p=>p.a);
    REG=MAP.map((p,i)=>[p.n,KING.findIndex(k=>k.m.includes(i))]);
  }
  ${snippet('let st=null','function save(')}
  ${snippet('function arenaId(', 'function arenaArt(')}
  ${snippet('function newGame(', '// ---------- Hazırlık')}
  ${snippet('function beginTurn(', 'function showPass(')}
  ${snippet('function checkWin(', 'function toSetup(')}
  ${snippet('function conquer(', '// ---------- Çizim')}
  ${snippet('function targets(', 'function phStrip(')}
  ${snippet("svg.addEventListener('click'", '// ---------- Paneller')}
  ${snippet("let mv=null;", "$('bLog').onclick")}
  NET.on=!!cfg.online;
  newGame(cfg);
  st.fast=true;
  return {st,targets,connected,click:i=>svg.click({target:{closest:()=>({dataset:{i}})}}),
    confirm:()=>$('mOk').onclick(),battle:()=>battle};
`);
for(const [key,n,size] of [['vs',2,10],['tria',3,12],['tac4',4,9],['tac5',5,9],['tac6',6,9]]){
  const id=key+'v2', {P,K,caps,sea,hub}=MAPS[id];
  assert(MAPS[key].alt);
  assert.equal(P.length,n*size+(n>=4?1:0));
  const rotate=i=>i===hub?hub:(i+size)%(size*n);
  for(const [i,p] of P.entries()){
    assert(p.a.length&&!p.a.includes(i));
    assert.equal(new Set(p.a).size,p.a.length);
    for(const j of p.a)if(i!==hub)assert(P[j].a.includes(i));
    assert.deepEqual(p.a.map(rotate).sort(),P[rotate(i)].a.slice().sort());
  }
  const seen=new Set([0]);
  for(const i of seen)for(const j of P[i].a)seen.add(j);
  assert.equal(seen.size,P.length);
  if(n===2){
    assert.equal(sea.length,2);
    assert.equal(K[0].m.filter(i=>P[i].a.some(j=>j>=size)).length,5);
  }
  if(n===3){
    assert.equal(sea.length,9);
    for(let k=0;k<3;k++){
      const a=k*12,b=(k+1)%3*12;
      const links=sea.filter(([i,j])=>K[k].m.includes(i)&&K[(k+1)%3].m.includes(j));
      assert.equal(new Set(links.map(l=>l[0])).size,3);
      assert.equal(new Set(links.map(l=>l[1])).size,3);
      assert(P[a+3].a.includes(b+3)&&P[a+3].units===1);
    }
  }
  for(const mode of ['full','quick','turbo'])for(const online of [false,true]){
    const players=Array.from({length:n},(_,i)=>({ai:!!i}));
    const game=play(MAPS,{map:n>=4?'tac4v2':id,players,mode,online});
    const {st,click}=game;
    assert.equal(st.map,id);
    assert.deepEqual(st.caps,caps);
    assert.equal(st.phase,'reinforce');
    for(const [k,realm] of K.entries()){
      assert.equal(realm.m.length,size);
      assert(realm.m.every(i=>st.owner[i]===k));
      assert.equal(st.armies[caps[k]],3);
      assert.equal(realm.m.reduce((s,i)=>s+st.armies[i],0),st.total);
    }
    if(hub!=null){
      assert.equal(st.owner[hub],-1);
      assert.equal(st.armies[hub],0);
      assert.equal(P[hub].a.length,hub);
      assert.equal(sea.length,3*n);
      st.phase='attack';
      const shore=7;
      st.armies[shore]+=3;
      click(shore);assert(game.targets().includes(hub));click(hub);game.confirm();
      assert.equal(st.owner[hub],0);
      assert.equal(st.armies[hub],4);
      assert.equal(st.armies[shore],1);
      assert(st.players.every(p=>p.alive));
      assert(game.connected(hub).includes(0));
      const far=caps[Math.floor(n/2)];
      assert(game.targets().includes(far));
      click(far);assert.deepEqual(game.battle(),[hub,far]);
    }
  }
  console.log(id,'OK');
}
