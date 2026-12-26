const assert=require('node:assert/strict')
const {fresh,play}=require('./rules')
const handler=require('./server').listeners('request')[0]
const totals=[0,0,0]
function explore(s){
  if(s.done){totals[s.line.length?s.turn:2]++;return}
  for(let i=0;i<9;i++)if(s.cells[i]===null){
    const copy={...s,cells:s.cells.slice(),scores:s.scores.slice()}
    assert(play(copy,i));explore(copy)
  }
}
explore(fresh(2))
assert.deepEqual(totals,[131184,77904,46080])
console.log('Classic game outcomes:',totals)
async function call(action,user={},args={}){
  let result
  const req={method:'POST',url:'/room',headers:{'content-type':'application/json'},async *[Symbol.asyncIterator](){
    yield JSON.stringify({action,id:user.id,token:user.token,version:user.version,...args})
  }}
  await handler(req,{setHeader(){},end(data){result=JSON.parse(data)}})
  return result
}
async function test(count){
  const host=await call('create',{},{count,name:'Host'})
  const players=[host]
  assert.equal((await call('start',host)).state,null)
  for(let i=1;i<count;i++)players.push(await call('join',host,{name:'P'+i}))
  assert((await call('join',host,{name:'Extra'})).error)
  const latest=await call('sync',host)
  assert.equal((await call('start',players.at(-1))).state,null)
  let data=await call('start',latest)
  assert.equal(data.state.scores.length,count)
  assert.equal((await call('move',players[1],{version:data.version,index:0})).state.cells[0],null)
  for(let i=0;i<=2*count;i++){
    const index=i%count===0?i/count:i+3
    const player=players[i%count]
    data=await call('move',player,{index,version:data.version})
    assert.equal(data.state.cells[index],i%count)
    if(!i)assert.equal((await call('move',players[1],{index:0,version:data.version})).version,data.version)
  }
  assert.equal(data.state.scores[0],1)
  const next=await call('next',data)
  assert.equal(next.state.turn,1)
  await call('leave',host)
  const changed=await call('sync',players[1])
  assert.equal(changed.me,0)
  assert.equal(changed.state,null)
  console.log(count,'players passed')
}
;(async()=>{for(let n=2;n<=10;n++)await test(n)})()

const {botMove}=require('./rules')
const threat=fresh(2)
for(const i of [0,4,1])play(threat,i)
assert.equal(botMove(threat,'Medium'),2)
assert.equal(threat.cells[botMove(threat,'Easy')],null)
const attack=fresh(2)
for(const i of [0,3,1,4,8])play(attack,i)
assert.equal(botMove(attack,'Medium'),5)
assert.equal(botMove(attack,'Hard'),5)
function checkHard(s){
  if(s.done){
    assert.equal(s.scores[0],0)
    return 1
  }
  const before=JSON.stringify(s)
  const choices=s.turn===1?[botMove(s,'Hard')]:s.cells.map((_,i)=>i).filter(i=>s.cells[i]===null)
  assert.equal(JSON.stringify(s),before)
  let paths=0
  for(const i of choices){
    const copy={...s,cells:s.cells.slice(),scores:s.scores.slice()}
    assert(play(copy,i))
    paths+=checkHard(copy)
  }
  return paths
}
console.log('Hard bot paths without a loss:',checkHard(fresh(2))+checkHard(fresh(2,2)))
