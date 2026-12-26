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
if(typeof module!=='undefined')module.exports={fresh,nextRound,play}
