// Track format: {label, samples: [[seconds, x, y, width, height], ...]}.
// Coordinates use source video pixels. Split tracks at occlusions and cuts.
export function sample(samples,t) {
  if (!samples.length || t < samples[0][0] || t > samples.at(-1)[0]) return null;
  let lo=0, hi=samples.length-1;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(samples[mid][0]<t) lo=mid+1;
    else hi=mid;
  }
  const b=samples[lo],a=samples[lo-1];
  if(!a || b[0]===t) return b.slice(1);
  const k=(t-a[0])/(b[0]-a[0]);
  return b.slice(1).map((v,i)=>a[i+1]+k*(v-a[i+1]));
}

import tracks from './tracks.js?v=6';
function mountGameplay(host){
  const player=host.querySelector('.gameplay');
  const src='encounter.mp4';
  const byId=id=>document.getElementById(id);
  const clauses=player.querySelectorAll('.response p span');
  const boxes=byId('boxes');
  const video=player.querySelector('video'), [overlay,graph]=player.querySelectorAll('canvas');
  const seek=player.querySelector('.playback input[type=range]'),button=player.querySelector('.playback button');
  const note=player.querySelector('small');
  video.muted=true;
  video.src=src;
  video.loop=true;
  const speed=host.querySelector('select');
  speed.onchange=()=>video.defaultPlaybackRate=video.playbackRate=Number(speed.value);
  speed.onchange();
  boxes.onchange=()=>{overlay.hidden=!boxes.checked};
  const notes={
    frame:'The same game observation starts both branches. Toggle Boxes to see the raw pixels. The policy did not receive the detector’s labels.',
    yolo:'I used YOLOv8 to turn game pixels into object classes and bounding boxes. Here the boxes follow precomputed tracks. A and B identify the two Goombas.',
    graph:'Each tracked object becomes a node. The bright edge connects Mario to the closest tracked object by center-to-center distance in source pixels. Watch nodes disappear after each landing.',
    gat:'Our graph attention network estimated reward by combining information from neighboring nodes. The positive prediction comes from slide 10. We have no recorded attention scores for this video.',
    tokens:'We turned strong graph connections into text for the prompt. This replay uses the closest object as an illustration. A nearby object may have had little influence on the actual decision.',
    ppo:'Will trained a policy with Proximal Policy Optimization. It chose actions from game observations independently of the graph. Here the action is inferred from the recorded motion.',
    llama:'We supplied Llama 2 with scene relationships, a reward prediction and the policy action. The highlighted phrases show how those inputs appear in one saved explanation. The words were never evidence of what the policy actually considered.'
  };
  const diagram=player.querySelector('.architecture');
  const nodes={};
  const names={ppo:'PPO policy',gat:'GAT',tokens:'Tokens',graph:'Graph'};
  const values={ppo:'action',gat:'reward',tokens:'context'};
  let selected=null,active=null,dragging=false;
  for(const id of Object.keys(notes)){
    const node=nodes[id]=document.createElement('button');
    node.dataset.stage=id;
    const title=document.createElement('span');
    title.textContent=names[id]||byId(id).textContent;
    node.append(title);
    if(values[id]){
      node.id=id;
      const value=document.createElement('small');
      value.id=values[id];node.append(value);
    }
    node.setAttribute('aria-controls','stage-info');
    if(!values[id])node.onclick=()=>byId(id).click();
    diagram.append(node);
  }
  const edges=[['frame','yolo'],['frame','ppo'],['yolo','graph'],['graph','gat'],['graph','tokens'],['gat','llama'],['tokens','llama'],['ppo','llama']];

function draw(){
 const svg=diagram.querySelector('svg'),box=svg.getBoundingClientRect();
 svg.querySelectorAll('line').forEach(l=>l.remove());
 for(const [a,b] of edges){
  const rect=id=>{const r=nodes[id].getBoundingClientRect();return {x:r.left-box.left+r.width/2,y:r.top-box.top+r.height/2,w:r.width,h:r.height}};
  const u=rect(a),v=rect(b),dx=v.x-u.x,dy=v.y-u.y;
  const t=r=>Math.min(r.w/2/Math.abs(dx),r.h/2/Math.abs(dy));
  const line=document.createElementNS('http://www.w3.org/2000/svg','line');
  const start=t(u),end=t(v)+3/Math.hypot(dx,dy);
  for(const [k,n] of Object.entries({x1:u.x+dx*start,y1:u.y+dy*start,x2:v.x-dx*end,y2:v.y-dy*end}))line.setAttribute(k,n);
  line.dataset.ends=a+' '+b;
  svg.append(line);
 }
 highlight(active);
}
  new ResizeObserver(draw).observe(diagram);
  function highlight(id){
    active=id;
    for(const [key,node] of Object.entries(nodes)){
      node.classList.toggle('hot',key===id);
      node.setAttribute('aria-pressed',String(key===selected));
    }
    diagram.querySelectorAll('line').forEach(l=>l.classList.toggle('hot',l.dataset.ends.split(' ').includes(id)));
  }
  const info=byId('stage-info'),intro=info.innerHTML;
  function follow(){
    if(!selected)return;
    selected=null;info.innerHTML=intro;
    player.querySelectorAll('[aria-pressed]').forEach(b=>b.setAttribute('aria-pressed','false'));
  }
  for(const [id,description] of Object.entries(notes)){
    const node=byId(id);
    node.setAttribute('aria-pressed','false');
    node.setAttribute('aria-controls','stage-info');
    node.onclick=()=>{
      started=true;video.pause();selected=id;highlight(id);
      player.querySelectorAll('.head button').forEach(b=>b.setAttribute('aria-pressed',String(b===node)));
      player.querySelector('.inspect b').textContent=id==='tokens'?'Graph tokenizer':names[id]||node.textContent;
      player.querySelector('.inspect p').textContent=description;

    };
  }
  const colors=['#ff9499','#8ff6d9','#ffe286','#bfb4ff','#8ed4ff','#ffa964'];
  function context(el) {
    const scale=Math.min(2,devicePixelRatio);
    const {width:w,height:h}=el.getBoundingClientRect();
    if(!w||!h)return;
    if(el.width!==Math.round(w*scale)||el.height!==Math.round(h*scale)){
      el.width=Math.round(w*scale);el.height=Math.round(h*scale);
    }
    const ctx=el.getContext('2d');
    ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
    ctx.font='bold 12px monospace';ctx.lineWidth=2;
    return {ctx,w,h};
  }
  function label(ctx,x,y,name,color,width){
    const size=ctx.measureText(name).width+12;
    x=Math.max(0,Math.min(width-size,x-size/2));
    ctx.fillStyle=color;ctx.fillRect(x,y,size,19);
    ctx.fillStyle='#151515';ctx.fillText(name,x+6,y+14);
  }
  function render(t){
    const image=boxes.checked?context(overlay):{w:0,h:0},plot=context(graph);
    if(!video.videoWidth||!image||!plot)return;
    const {w,h,ctx}=plot;
    const visible=[];
    tracks.forEach(({label:name,samples},id)=>{
      const frameTime=Math.min(106,Math.floor(t*30+0.0001))/30;
      const rect=sample(samples,Math.round(frameTime*1e5)/1e5);if(!rect)return;
      const [x,y,bw,bh]=rect.map((n,i)=>n/(i%2?video.videoHeight:video.videoWidth));
      const color=colors[id%colors.length];
      if(boxes.checked){
        const c=image.ctx;
        c.strokeStyle='#161616';c.lineWidth=4;c.strokeRect(x*image.w,y*image.h,bw*image.w,bh*image.h);
        c.strokeStyle=color;c.lineWidth=2;c.strokeRect(x*image.w,y*image.h,bw*image.w,bh*image.h);
        if(image.w>=260&&(id===1||id===2))label(c,(x+bw/2)*image.w,image.h-18,name.at(-1),color,image.w);
        if(id===0&&image.w>=220)label(c,(x+bw/2)*image.w,Math.max(0,y*image.h-20),name,color,image.w);
      }
      visible.push({id,name,color,x:x+bw/2,y:y+bh/2});
    });
    const hero=visible.find(n=>!n.id);
    let closest;
    // Separate nearby nodes in the plot while measuring distances in source pixels.
    for(const n of visible){
      n.px=34+n.x*(w-68);
      n.py=23+n.y*(h-55);
      if(n.id>=3){
        n.px=n.id===4?28:n.id===5?w-28:Math.max(35,Math.min(w-35,n.px));
        n.py=Math.min(32,h*.20);
      }
    }
    const left=visible.find(n=>n.id===1),right=visible.find(n=>n.id===2);
    if(left&&right){
      left.px=Math.min(left.px,right.px-48);
    }
    if(hero){
      hero.py= Math.max(15,hero.y*(h-49)+10);
      hero.px=w*.48;
      const pipe=visible.find(n=>n.id===3);
      if(pipe)pipe.px=pipe.px<hero.px?Math.max(36,Math.min(hero.px-70,pipe.px)):Math.min(w-40,Math.max(hero.px+70,pipe.px));
      for(const n of [left,right])if(n)n.py=h-13;

      const others=visible.filter(n=>n!==hero);
      for(const n of others)n.d=Math.hypot((n.x-hero.x)*video.videoWidth,(n.y-hero.y)*video.videoHeight);
      closest=others.sort((a,b)=>a.d-b.d)[0];
      for(const n of others){
        ctx.beginPath();ctx.moveTo(hero.px,hero.py);
        ctx.lineTo(n.px,n.py);
        ctx.strokeStyle=n===closest?n.color:'#8d8988';ctx.lineWidth=n===closest?4:1;ctx.stroke();
      }
    }
    visible.forEach(n=>{
      const x=n.px,y=n.py;
      label(ctx,x,y-10,n.name.replace('Goomba ',''),n.color,w);
    });
    player.querySelector('.nearest').textContent=closest?'Nearest · '+closest.name+' · '+Math.round(closest.d)+' px':'Waiting for a pair';
    const phase=t<.75?0:t<1.5?1:t<2.9?2:3;
    const stage=['graph','tokens','ppo','gat'][phase];
    if(!selected&&active!==stage)highlight(stage);
    const action=t<.26?'Jump onto pipe':t<.68?'Land on pipe':t<1.46?'Jump toward B':t<1.84?'Bounce off B':t<2.35?'Move right':t<2.9?'Jump toward A':t<3.26?'Bounce off A':'Land on ground';
    byId('action').textContent=action;
    byId('reward').textContent='Reward +';
    byId('context').textContent=closest?closest.name:'—';
    clauses.forEach((el,i)=>el.classList.toggle('lit',i===phase));

    player.querySelector('output').textContent=t.toFixed(2)+' s';
    if(!video.seeking&&!dragging)seek.value=t;
  }
  let pending;
  function loop(){
    if(video.paused||pending!=null)return;
    const refresh=(_,meta)=>{pending=null;if(!video.paused)render(meta?.mediaTime??video.currentTime);loop()};
    pending=video.requestVideoFrameCallback?.(refresh)??requestAnimationFrame(refresh);
  }
  video.onloadedmetadata=()=>{seek.max=video.duration;render(0)};
  video.onloadeddata=video.onseeked=()=>render(video.currentTime);
  video.onplay=()=>{follow();button.textContent='Ⅱ Pause';player.classList.add('running');loop()};
  video.onpause=()=>{player.classList.remove('running');button.textContent='▶ Play';render(video.currentTime)};
  video.onerror=()=>{note.textContent='Video unavailable. Select any stage to inspect the architecture.';button.disabled=seek.disabled=true};
  let started=false;
  seek.onpointerdown=()=>{dragging=true;started=true;video.pause()};
  function finishDrag(){if(dragging){dragging=false;render(video.currentTime)}}
  window.addEventListener('pointerup',finishDrag);
  window.addEventListener('pointercancel',finishDrag);
  seek.oninput=()=>{
    const t=seek.valueAsNumber;
    started=true;follow();video.pause();video.currentTime=t;
    render(t);
  };
  button.onclick=()=>{started=true;video.paused?video.play():video.pause()};
  new ResizeObserver(()=>render(video.currentTime)).observe(player);
  new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)video.pause();
    else if(!started && entry.intersectionRatio>=.65 && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      started=true;video.play().catch(()=>{});
    }
  },{threshold:[0,.65]}).observe(video);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()});
  return video;
}

mountGameplay(document.getElementById('encounter'));
