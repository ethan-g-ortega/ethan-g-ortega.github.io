const $=id=>document.getElementById(id);
const edges=[['frame','yolo'],['frame','ppo'],['yolo','graph'],['graph','gat'],['graph','tokens'],['gat','llama'],['tokens','llama'],['ppo','llama']];
let current=0;
function draw(){
 const svg=$('wires'),box=svg.getBoundingClientRect();
 svg.querySelectorAll('line').forEach(l=>l.remove());
 for(const [a,b] of edges){
  const rect=id=>{const r=$(id).getBoundingClientRect();return {x:r.left-box.left+r.width/2,y:r.top-box.top+r.height/2,w:r.width,h:r.height}};
  const u=rect(a),v=rect(b),dx=v.x-u.x,dy=v.y-u.y;
  const t=r=>Math.min(r.w/2/Math.abs(dx),r.h/2/Math.abs(dy));
  const line=document.createElementNS('http://www.w3.org/2000/svg','line');
  const start=t(u),end=t(v)+3/Math.hypot(dx,dy);
  for(const [k,n] of Object.entries({x1:u.x+dx*start,y1:u.y+dy*start,x2:v.x-dx*end,y2:v.y-dy*end}))line.setAttribute(k,n);
  line.classList.toggle('active',[a,b].includes(stages[current][0]));
  svg.append(line);
 }
}
const stages=[
 ['frame','One frame, two paths','Look just to Mario’s right. There’s a Goomba underneath him. The policy sees game pixels. My explanation pipeline starts with those same pixels and looks for objects.','Frame → YOLOv8 + PPO policy'],
 ['yolo','Find the objects','YOLOv8 turns pixels into labeled regions. Watch the boxes pick out Mario, a Goomba and the two pipes. An object missed here never gets a node in the graph.','Selected detections → 4 boxes'],
 ['graph','Build the scene graph','Each box becomes a node. The edges give the model a way to compare objects. Mario is much closer to the Goomba than to either pipe.','Nodes → objects   /   Edges → relationships'],
 ['gat','Weight the connections','The graph attention network combines information from neighboring nodes to estimate reward. Here the bold edge illustrates a connection that gets more weight.','Highlighted pair → Mario + Goomba'],
 ['tokens','Put the graph into words','We selected strong connections and described them in text for Llama 2. This step condensed the graph into a few details the model could use.','Example context → Mario is close to a Goomba.'],
 ['ppo','Follow the other branch','Will trained the policy with PPO. It picked a move from the game observation, independently of the graph. The jump here illustrates the action we would pass to Llama 2.','Policy action → Jump'],
 ['llama','What Llama 2 said','Llama 2 combined the scene description, the predicted reward and the policy action. Here’s an excerpt from our original output.','“Mario is currently facing a group of goombas, and he’s been paying a lot of attention to them. Based on his past behavior and the current state of the environment, it’s likely that he’s going to try to jump on top of them to defeat them.”']
];
const objects=[
 // Label, detection rectangle, graph position, label position
 ['Mario',397,411,48,51,363,137,308,364],
 ['Goomba',432,451,58,43,522,254,553,406],
 ['Pipe',145,336,104,157,120,239,197,303],
 ['Pipe',700,336,102,157,699,130,733,303]
];
function badge(x,y,label,color='#fff1d6'){
 const w=label.length*18+32;
 return `<g transform="translate(${x} ${y})"><rect x="${-w/2}" y="-24" width="${w}" height="48" rx="8" fill="${color}"/><text y="10">${label}</text></g>`;
}
function scene(i){
 const svg=$('overlay');
 let content='';
 const showBoxes=i>=1&&i<=4;
 if(i===1)content='<path class="scan" d="M0 0H804" stroke="#adffe6" stroke-width="5"/>';
 if(showBoxes)objects.forEach(([name,x,y,w,h,nx,ny,lx,ly],j)=>{
  const color=j===0?'#ff9799':'#94ffe3';
  content+=`<g class="detect" style="--delay:${i===1?0.6+j*.24:0}s"><rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${color}" stroke-width="5" fill="none"/>`;
  if(i===1) content+=`<path stroke="${color}" stroke-width="4" d="M${x+w/2} ${y}L${lx} ${ly}"/>`+badge(lx,ly,name,color);
  content+='</g>';
 });
 if(i>=2&&i<=4){
  const build=i===2;
  objects.forEach(([,x,y,w,h,nx,ny])=>{
   content+=`<path class="guide" d="M${x+w/2} ${y}L${nx} ${ny}"/>`;
  });
  [[2,0],[3,1],[0,1]].forEach(([a,b],j)=>{
   const u=objects[a],v=objects[b];
   content+=`<path pathLength="1" class="edge ${build?'build':''} ${i>=3&&j===2?'hot':''}" style="--delay:${.95+j*.27}s" d="M${u[5]} ${u[6]}L${v[5]} ${v[6]}"/>`;
  });
  objects.forEach(([name,x,y,w,h,nx,ny],j)=>{
   content+=`<g class="${build?'lift':''}" style="--dx:${x+w/2-nx}px;--dy:${y+h/2-ny}px;--delay:${.12*j}s">${badge(nx,ny,name,j===0?'#ff9799':'#94ffe3')}</g>`;
  });
 }
 if(i===3)content+='<g class="pop">'+badge(216,320,'Reward: positive')+'</g>';
 if(i===4)content+='<g class="pop">'+badge(375,322,'Mario near Goomba')+'</g>';
 if(i===5)content+='<path class="arc" pathLength="1" d="M420 405 Q482 174 629 301" fill="none" stroke="#fff1d6" stroke-width="8"/><g class="pop"><path d="M595 301L637 308L619 267" fill="#fff1d6"/>'+badge(499,191,'Jump ↑')+'</g>';
 if(i===6)content=['Scene','Reward','Action'].map((label,j)=>`<g class="merge" style="--delay:${j*.24}s">${badge(198+j*204,141,label,'#94ffe3')}</g>`).join('')+'<path class="join" d="M198 170L402 265L606 170M402 170V265" stroke="#191919" stroke-width="5" fill="none"/><g class="pop">'+badge(402,265,'Llama 2','#ff9799')+'</g>';
 svg.innerHTML=content;
}
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const lab=document.querySelector('.lab');
let playing=false,elapsed=0,last=0,raf=0;
const duration=[4200,5400,5800,5600,5200,5500,10500];
function paint(){
 const ratio=elapsed/duration[current];
 $('progress').style.setProperty('--fill',((current+ratio)/7*100)+'%');
 if(current===6){
  const words=stages[6][3].split(' ');
  const count=motion.matches?words.length:Math.max(0,Math.ceil((elapsed-1100)/105));
  $('output').textContent=words.slice(0,count).join(' ');
 }
}
function tick(now){
 elapsed+=Math.min(100,now-last);last=now;
 if(elapsed>=duration[current]){
  if(current===6){elapsed=duration[current];paint();pause();return}
  select(current+1);
 }
 paint();raf=requestAnimationFrame(tick);
}
function pause(){
 playing=false;cancelAnimationFrame(raf);lab.classList.add('paused');
 $('play').textContent=elapsed>=duration[6]?'↻ Replay':'▶ Play';
}
function play(){
 if(playing)return;
 if(current===6&&elapsed>=duration[6])select(0);
 playing=true;lab.classList.remove('paused');$('play').textContent='Ⅱ Pause';
 last=performance.now();raf=requestAnimationFrame(tick);
}
function select(i){
 current=i;elapsed=0;
 const [id,title,detail,output]=stages[i];
 stages.forEach(([key])=>$(key).setAttribute('aria-pressed',String(key===id)));
 $('step').textContent='0'+(i+1)+' / 07  ·  '+$(id).textContent;
 $('name').textContent=title;$('detail').textContent=detail;
 $('output').textContent=output;
 $('output').classList.toggle('quote',i===6);
 $('output').setAttribute('aria-label',output);
 $('prev').disabled=i===0;
 $('next').setAttribute('aria-label',i===6?'Start again':'Next stage');
 $('next').textContent=i===6?'↺':'→';
 scene(i);draw();paint();
}
function jump(i){
 observer.disconnect();pause();select(i);$('play').textContent="▶ Play";lab.classList.remove('paused');
 if(i===6){elapsed=duration[6];paint();$('play').textContent='↻ Replay'}
}
stages.forEach(([id],i)=>$(id).onclick=()=>jump(i));
$('prev').onclick=()=>jump(Math.max(0,current-1));
$('next').onclick=()=>jump((current+1)%7);
$('play').onclick=()=>{observer.disconnect();playing?pause():play()};
const observer=new IntersectionObserver(entries=>{
 if(entries[0].isIntersecting&&entries[0].intersectionRatio>=.6&&!motion.matches){observer.disconnect();play()}
},{threshold:.6});
select(0);
observer.observe($('visual'));
new ResizeObserver(draw).observe(document.querySelector('.map'));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause()});
motion.addEventListener('change',()=>{if(motion.matches)jump(current)});
