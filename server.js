const {fresh,nextRound,play}=require('./rules'),crypto=require('node:crypto'),fs=require('node:fs')
const addresses=Object.values(require('node:os').networkInterfaces()).flat()
  .filter(n=>!n.internal&&n.family==='IPv4')
  .map(n=>'http://'+n.address+':8080')
const rooms=new Map(),key=()=>crypto.randomBytes(16).toString('hex')
const cleanup=setInterval(()=>{for(const [id,r] of rooms)if(Date.now()-r.time>3600000)rooms.delete(id)},60000)
cleanup.unref()
const server=require('node:http').createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 const send=data=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data))}
 if(req.method==='GET' && ['/','/index.html','/rules.js','/game.js','/style.css'].includes(req.url)){
 const file=req.url==='/'?'index.html':req.url.slice(1)
 res.setHeader('Content-Type',file.endsWith('js')?'text/javascript':file.endsWith('css')?'text/css':'text/html; charset=utf-8')
 return res.end(fs.readFileSync(__dirname+'/'+file))
 }
 if(req.url!='/room'||req.method!='POST'||req.headers['content-type']!=='application/json'){res.writeHead(404);return res.end()}
 try{
 let body=''
 for await(const part of req){body+=part;if(body.length>1024)throw Error()}
 let {id,token,action,index,version,count,name}=JSON.parse(body)
 if(['create','join'].includes(action)){
   if(typeof name!=='string'||!name.trim()||name.length>16)return send({error:'Enter a name up to 16 characters.'})
   name=name.trim()
 }
 if(action==='create'){
   if(!Number.isInteger(count)||count<2||count>10)return send({error:'Choose 2 to 10 players.'})
   if(rooms.size>=500)return send({error:'Server full'})
   do{id=crypto.randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(id))
   rooms.set(id,{count,players:[],state:null,version:0})
 }
 const r=rooms.get(id)
 if(!r)return send({error:'Room not found or expired.',gone:true})
 if(action==='join'||action==='create'){
   if(r.players.length>=r.count)return send({error:'Room is full.'})
   if(r.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))return send({error:'Name already taken.'})
   token=key()
   r.players.push({name,token})
   r.version++
 }
 const me=r.players.findIndex(p=>p.token===token)
 if(me<0)return send({error:'You left the room.',gone:true})
 r.time=Date.now()
 if(action==='leave'||(action==='remove'&&me===0&&version===r.version&&Number.isInteger(index)&&index>0&&index<r.players.length)){
   r.players.splice(action==='leave'?me:index,1)
   r.state=null
   r.version++
   if(!r.players.length)rooms.delete(id)
   if(action==='leave')return send({left:true})
 }
 const s=r.state
 if(version===r.version){
   if(action==='start'&&!s&&me===0&&r.players.length===r.count){r.state=fresh(r.count);r.version++}
   if(action==='move'&&s&&me===s.turn&&play(s,index))r.version++
   if(action==='next'&&s?.done&&me===0){r.state=nextRound(s);r.version++}
   if(action==='lobby'&&s&&me===0){r.state=null;r.version++}
 }
 send({id,token,me,lan:addresses[0],count:r.count,names:r.players.map(p=>p.name),version:r.version,state:r.state})
 }catch{send({error:'Invalid request'})}
})
module.exports=server
if(require.main===module)server.listen(8080,()=>{
 console.log('Open http://localhost:8080')
 for(const url of addresses)console.log('Wi-Fi: '+url)
})
