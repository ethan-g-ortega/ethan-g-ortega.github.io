// One bar, eight possible attacks. All timings in seconds, relative to the first beat.
(function(root){
  function evaluate(pattern,taps,period,voices=[],played=[],easy=false){
    const target=pattern.map(i=>i*period/2);
    const window=easy?Math.min(.365,period*.47):Math.min(.23,period*.37);
    const grace=easy ? .115 : .055;
    // Order-preserving alignment. Missing and extra notes cost one each.
    const grid=Array.from({length:target.length+1},()=>[]);
    for(let i=0;i<=target.length;i++)for(let j=0;j<=taps.length;j++){
      const choices=[];
      if(i===0 && j===0)choices.push({cost:0,pairs:[]});
      if(i)choices.push({...grid[i-1][j],cost:grid[i-1][j].cost+1});
      if(j)choices.push({...grid[i][j-1],cost:grid[i][j-1].cost+1});
      if(i&&j){
        const error=taps[j-1]-target[i-1];
        const correct=!voices.length || voices[i-1]===played[j-1];
        const prev=grid[i-1][j-1];
        if(Math.abs(error)<=window)choices.push({cost:prev.cost+Math.abs(error)/window+(correct?0:.55),
          pairs:[...prev.pairs,{slot:pattern[i-1],tap:j-1,error,correct}]});
      }
      grid[i][j]=choices.sort((a,b)=>a.cost-b.cost)[0];
    }
    const {pairs}=grid[target.length][taps.length];
    const extra=taps.length-pairs.length,missing=target.length-pairs.length;
    const wrong=pairs.filter(p=>!p.correct).length;
    const points=pairs.reduce((n,p)=>{
      const timing=1-(easy ? .6 : .8)*Math.max(0,Math.abs(p.error)-grace)/(window-grace);
      return n+timing*(p.correct?1:.25);
    },0);
    const score=Math.round(100*points/(target.length+extra));
    const bias=pairs.length?Math.round(1000*pairs.reduce((n,p)=>n+p.error,0)/pairs.length):null;
    return {pairs,score,bias,extra,missing,wrong};
  }
  // Beta-Bernoulli estimates for on-beat and offbeat accuracy, reset each session.
  function player(){
    const stats=[[1,1],[1,1]];
    let level=0,round=1,streak=0;
    const estimate=k=>stats[k][0]/(stats[k][0]+stats[k][1]);
    return {
      learn(pattern,result){
        for(const slot of pattern){
          const good=result.pairs.some(p=>p.slot===slot&&p.correct&&Math.abs(p.error)<(level<2 ? .15 : .095));
          stats[slot%2][good?0:1]++;
        }
        streak=result.score>=85?streak+1:0;
        level=Math.max(0,Math.min(4,level+(result.score>=82?1:result.score<60?-1:0)));
        round++;
      },
      next(previous=[]){
        // Sample under constraints, favoring practice of a weaker subdivision.
        const weakOffbeat=estimate(1)<estimate(0)-.1;
        const count=[3,4,4,5,6][level];
        const odds=[0,0,weakOffbeat?2:1,2,3][level];
        const sample=(xs,n)=>Array.from({length:n},()=>xs.splice(Math.floor(Math.random()*xs.length),1)[0]);
        let pattern;
        for(let n=0;n<12;n++){
          pattern=[0,...sample([2,4,6],count-odds-1),...sample([1,3,5,7],odds)].sort((a,b)=>a-b);
          if(pattern.join()!=previous.join())break;
        }
        const voices=pattern.map((slot,i)=>{
          if(!i)return 'kick';
          if(slot%2)return 'hat';
          if(slot===2||slot===6)return 'snare';
          return level===1||Math.random()<.55?'hat':'kick';
        });
        return {pattern,voices,easy:level<2,bpm:[76,82,88,96,104][level],focus:odds?(weakOffbeat?'Offbeat practice':'Syncopation'):'On the beat'};
      },
      get streak(){return streak}, get round(){return round},estimate
    };
  }
  // Detect rising energy above a moving background level, with a refractory period.
  function detector(){
    let floor=.004,armed=true,last=-1,prior=0;
    return (energy,time)=>{
      const threshold=Math.max(.016,floor*3.1);
      if(energy<threshold*.65)armed=true;
      const hit=(armed||energy>prior*2.4)&&energy>threshold&&time-last>.132;
      if(hit){last=time;armed=false}
      floor+=.055*(Math.min(energy,.08)-floor);
      prior=energy;
      return hit;
    };
  }
  root.Groove={evaluate,player,detector};
})(globalThis);
