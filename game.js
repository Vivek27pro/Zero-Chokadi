const $=q=>document.querySelector(q)
const marks=['×','○','△','✦','□','♥','◆','☀','♣','☾']
const colors=['#c1f96a','#bb9bff','#ff987b','#75defa','#ffcf57','#ff8fc8','#6beac4','#fff18f','#afaaff','#fff']
const offline=location.protocol==='file:'
let mode='create',count=4,room=null,local=false,pending=false,poll=null
let level='Medium',botTimer
const strategies={
  Easy:'The computer picks a random empty square.',
  Medium:'The computer takes a win or blocks yours when it can.',
  Hard:'The computer plans every move. Can you force a draw?'
}
function setLevel(value){
  level=value
  for(const button of document.querySelectorAll('#levels button')){
    button.setAttribute('aria-pressed',button.textContent===level)
    button.onclick=()=>setLevel(button.textContent)
  }
  $('#strategy').textContent=strategies[level]
}
setLevel(level)
function choose(m){
  const onDevice=m==='local'||m==='solo'
  $('#difficulty').hidden=m!=='solo'

  mode=m
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.mode===m))
  $('#title').textContent={solo:'Play the computer',local:'Pass & play',join:'Join your friends',create:'Create a room'}[m]
  $('#identity').hidden=onDevice
  $('#name').required=!onDevice
  $('#codeLabel').hidden=m!=='join'
  $('#code').required=m==='join'
  $('#picker').hidden=m!=='local'
  $('#submit').textContent={solo:'Play as × →',local:'Start game →',join:'Join room →',create:'Create room →'}[m]
  $('#submit').disabled=offline&&!onDevice
  $('#offline').hidden=!$('#submit').disabled
  $('#error').textContent=''
}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>choose(b.dataset.mode)
function select(n){
  count=n
  const size=fresh(n).size
  $('#hint').textContent=size+' × '+size+' board  ·  3 in a row to win'
  for(const b of $('#counts').children)b.classList.toggle('active',Number(b.textContent)===n)
}
for(let n=2;n<=10;n++){
  const b=document.createElement('button')
  b.type='button'
  b.textContent=n
  b.onclick=()=>select(n)
  $('#counts').append(b)
}
function reset(){
  room=null
  local=false
  sessionStorage.removeItem('zc')
  render()
}
async function request(action,index){
  if(local||pending)return
  const sync=action==='sync'
  if(sync&&poll)return
  if(!sync){pending=true;poll?.abort()}
  const controller=new AbortController()
  if(sync)poll=controller
  const timer=setTimeout(()=>controller.abort('timeout'),6000)
  try{
    const body={action,index,count,name:$('#name').value.trim(),id:room?.id||$('#code').value.trim().toUpperCase(),token:room?.token,version:room?.version}
    const res=await fetch('/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal})
    const data=await res.json()
    if(controller.signal.aborted)return
    $('#error').textContent=data.error||''
    if(data.gone||data.left){reset();return}
    if(data.error)return
    if(sync&&room?.version===data.version)return
    room=data
    sessionStorage.setItem('zc',JSON.stringify({id:data.id,token:data.token}))
    render()
  }catch(e){
    if(controller.signal.reason!=='timeout'&&controller.signal.aborted)return
    $('#error').textContent='Connection failed. Check Wi-Fi and run node server.js in VS Code.'
  }finally{
    clearTimeout(timer)
    if(sync){if(poll===controller)poll=null}
    else pending=false
  }
}
$('form').onsubmit=e=>{
  e.preventDefault()
  if(mode!=='local'&&mode!=='solo')return request(mode)
  if(pending)return
  local=true
  room=mode==='solo'?{solo:true,me:0,names:['You','Computer'],count:2,state:fresh(2)}:{names:Array.from({length:count},(_,i)=>'Player '+(i+1)),count,state:fresh(count)}
  render()
}
function person(i,lobby){
  const row=document.createElement('div')
  row.className='person'
  const symbol=document.createElement('i'),name=document.createElement('span'),extra=document.createElement('b')
  symbol.textContent=marks[i]
  symbol.style.color=colors[i]
  name.textContent=(room.names[i]||'Open seat')+(room.me===i?' (you)':'')
  row.append(symbol,name,extra)
  if(!lobby){
    extra.textContent=room.state.scores[i]
    if(room.state.turn===i&&!room.state.done)row.classList.add('current')
  }else if(i===0)extra.textContent='Host'
  else if(room.me===0&&room.names[i]){
    const remove=document.createElement('button')
    remove.textContent='Remove'
    remove.onclick=()=>request('remove',i)
    row.append(remove)
  }
  return row
}
function inviteBase(){
  return ['localhost','127.0.0.1'].includes(location.hostname)&&room.lan?room.lan:location.origin
}
function render(){
  clearTimeout(botTimer)
  const s=room?.state
  $('#home').hidden=!!room
  $('#lobby').hidden=!room||!!s
  $('#match').hidden=!s
  $('#leave').hidden=!room
  $('#leave').textContent=local?'← End game':'← Leave room'
  if(!room)return
  if(!s){
    $('#pin').textContent=room.id
    $('#address').textContent='On the same Wi-Fi, open '+inviteBase()+' and enter the code above.'
    $('#occupancy').textContent=room.names.length+' / '+room.count+' players'
    $('#seats').replaceChildren(...Array.from({length:room.count},(_,i)=>person(i,true)))
    $('#start').disabled=room.me!==0||room.names.length!==room.count
    $('#start').textContent=room.me!==0?'Waiting for host…':$('#start').disabled?'Waiting for players…':'Start game →'
    return
  }
  const p=s.turn
  if(room.solo&&!s.done&&p===1){
    botTimer=setTimeout(()=>{
      if(room?.state!==s||s.done||s.turn!==1)return
      play(s,botMove(s,level))
      render()
    },450)
  }
  $('#round').textContent='ROUND '+s.round+'  /  '+(room.solo?'SOLO · '+level.toUpperCase():local?'LOCAL':'ROOM '+room.id)
  $('#turn').textContent=s.done?(s.line.length?(room.solo&&p===0?'You win!':room.names[p]+' wins!'):'Draw!'):(room.me===p?'Your turn':room.solo?'Computer is thinking…':room.names[p]+'’s turn')+'  '+marks[p]
  $('#turn').style.color=s.done&&!s.line.length?'white':colors[p]
  $('#details').textContent='3 in a row  ·  Draws '+s.draws
  $('#scores').replaceChildren(...room.names.map((_,i)=>person(i,false)))
  $('#manage').hidden=local||room.me!==0
  $('#next').hidden=!s.done
  $('#next').disabled=!local&&room.me!==0
  $('#next').textContent=$('#next').disabled?'Waiting for host…':'Next round →'
  const board=$('#board')
  board.style.setProperty('--n',s.size)
  board.replaceChildren(...s.cells.map((v,i)=>{
    const b=document.createElement('button')
    b.textContent=marks[v]||''
    b.style.color=colors[v]||''
    b.classList.toggle('won',s.line.includes(i))
    b.disabled=s.done||v!==null||((!local||room.solo)&&room.me!==p)
    b.setAttribute('aria-label','Square '+(i+1)+', '+(room.names[v]||'empty'))
    b.onclick=()=>{
      if(local){if(!room.solo||s.turn===0){play(s,i);render()}}
      else request('move',i)
    }
    return b
  }))
}
$('#start').onclick=()=>request('start')
$('#next').onclick=()=>{
  if(local){room.state=nextRound(room.state);render()}
  else request('next')
}
$('#manage').onclick=()=>{if(confirm('End this match and reset scores for everyone?'))request('lobby')}
$('#leave').onclick=()=>{
  if(room.state&&!confirm('End this match for everyone?'))return
  if(local)reset()
  else request('leave')
}
$('#copy').onclick=async()=>{
  const url=inviteBase()+'/#'+room.id
  try{await navigator.clipboard.writeText(url);$('#address').textContent='Invite link copied!'}
  catch{prompt('Copy the invite link',url)}
}
$('#help').onclick=()=>$('dialog').showModal()
$('#close').onclick=()=>$('dialog').close()
select(4)
const invite=location.hash.slice(1)
choose(offline?'local':invite?'join':'create')
if(invite)$('#code').value=invite
if(!offline){
  const saved=JSON.parse(sessionStorage.getItem('zc')||'null')
  if(saved&&(!invite||invite===saved.id)){room=saved;request('sync')}
  setInterval(()=>{if(room&&!local)request('sync')},800)
}
