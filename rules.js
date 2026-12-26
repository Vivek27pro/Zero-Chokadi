function fresh(n,round=1,scores=Array(n).fill(0),draws=0){
  const size=Math.ceil(Math.sqrt(n*4))
  return {size,round,scores,draws,turn:(round-1)%n,cells:Array(size*size).fill(null),line:[],done:false}
}
function nextRound(s){
  return fresh(s.scores.length,s.round+1,s.scores,s.draws)
}
function play(s,i){
  if(s.done || !Number.isInteger(i) || s.cells[i]!==null)return false
  const {size,cells,turn}=s
  cells[i]=turn
  const x=i%size,y=Math.floor(i/size)
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
    const line=[i]
    for(const sign of [-1,1]){
      let a=x+sign*dx,b=y+sign*dy
      while(a>=0&&a<size&&b>=0&&b<size&&cells[b*size+a]===turn){
        line.push(b*size+a)
        a+=sign*dx
        b+=sign*dy
      }
    }
    if(line.length>=3){
      s.line=line
      s.scores[turn]++
      s.done=true
      return true
    }
  }
  if(cells.includes(null))s.turn=(turn+1)%s.scores.length
  else {s.done=true;s.draws++}
  return true
}
if(typeof module!=='undefined')module.exports={fresh,nextRound,play,botMove}

// Solo games always use a 3 x 3 board. Player 1 (O) is the computer.
function botMove(state,level){
  if(state.done||state.turn!==1||state.size!==3)return null
  const order=[4,0,2,6,8,1,3,5,7]
  const options=order.filter(i=>state.cells[i]===null)
  function after(s,i,turn=s.turn){
    const copy={...s,turn,cells:s.cells.slice(),scores:s.scores.slice()}
    play(copy,i)
    return copy
  }
  if(level==='Medium'){
    for(const turn of [1,0]){
      const win=options.find(i=>after(state,i,turn).line.length)
      if(win!==undefined)return win
    }
  }
  if(level!=='Hard')return options[Math.floor(Math.random()*options.length)]

  // Minimax with a per-turn cache. Prefer earlier wins and later losses.
  const memo=new Map()
  function score(s,depth){
    if(s.done)return s.line.length?(s.turn===1?10-depth:depth-10):0
    const key=s.cells.join(',')+':'+s.turn
    if(memo.has(key))return memo.get(key)
    const values=order.filter(i=>s.cells[i]===null).map(i=>score(after(s,i),depth+1))
    const best=s.turn===1?Math.max(...values):Math.min(...values)
    memo.set(key,best)
    return best
  }
  const scores=options.map(i=>score(after(state,i),1))
  return options[scores.indexOf(Math.max(...scores))]
}
