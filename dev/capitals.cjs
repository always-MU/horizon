// Run with node dev/capitals.cjs
const assert=require('node:assert/strict');
const engine=require('node:fs').readFileSync(__dirname+'/engine.js','utf8');
const transitions=engine.slice(engine.indexOf('function growCapitals('),engine.indexOf('function checkWin('));
const play=new Function('st',`const REG=[['A'],['B'],['C'],['D']],log=()=>{},beginTurn=()=>{},snap=()=>{}; ${transitions};return {nextPlayer,growCapitals}`);
let state={players:[{alive:false},{alive:true},{alive:true}],turn:1,cur:1,armies:[1,1,1,1],caps:[0,1,2],owner:[2,1,2,1],setup:false};
for(let t=1;t<=15;t++){
 const before=1+Math.floor((t-1)/3),after=1+Math.floor(t/3);
 play(state).nextPlayer();assert.equal(state.turn,t);assert.deepEqual(state.armies,[1,before,before,1]);
 state=JSON.parse(JSON.stringify(state));
 play(state).nextPlayer();assert.equal(state.turn,t+1);assert.equal(state.cur,1);
 assert.deepEqual(state.armies,[1,after,after,1]);
}
state.owner[1]=2;
for(let t=16;t<=19;t++){
 play(state).nextPlayer();play(state).nextPlayer();
}
assert.deepEqual(state.armies,[1,6,7,1]);
state=JSON.parse(JSON.stringify(state));state.owner[1]=1;
for(let t=20;t<=21;t++){
 play(state).nextPlayer();play(state).nextPlayer();
}
assert.deepEqual(state.armies,[1,7,8,1]);
state.turn=24;state.owner[1]=-1;
for(const key of ['setup','winner'])play(state).growCapitals({...state,[key]:true});
assert.deepEqual(state.armies,[1,7,8,1]);
play(state).growCapitals(state);play(state).growCapitals(state);
assert.deepEqual(state.armies,[1,7,9,1]);
console.log('OK 3/6/9/12/15, occupied at 18, restored at 21, no arrears, eliminated player, resume and neutral regions');
