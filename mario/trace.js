const $=id=>document.getElementById(id);
const graphView=`<svg viewBox="0 0 280 190" aria-hidden="true" font-family="monospace" font-size="13" text-anchor="middle"><path d="M54 93L206 41L206 150Z" stroke="#999" fill="none" stroke-width="2"/><path d="M54 93L206 150" stroke="#ff8186" stroke-width="5"/><g fill="#eee9de"><rect x="10" y="73" width="88" height="40" rx="6"/><rect x="160" y="21" width="92" height="40" rx="6"/><rect x="160" y="130" width="92" height="40" rx="6"/></g><g fill="#222"><text x="54" y="98">Mario</text><text x="206" y="46">Block</text><text x="206" y="155">Goomba</text></g></svg>`;
const stages=[
 ['frame','One image, two paths','A game observation goes to the policy that plays Mario and to a separate pipeline that tries to explain him. Follow the YOLOv8 branch to see what evidence the explanation gets.','Output → game pixels','frame.jpg','Frame from slide 4'],
 ['yolo','Find the objects','I used YOLOv8 to locate Mario, enemies and blocks. The boxes show which parts of the image survived detection. If the detector misses an enemy, the graph has no node for it.','Output → object labels and bounding boxes','objects.jpg','Detection example · slide 6'],
 ['graph','Connect the scene','Each detected object becomes a node. Edges represent relationships. This sketch highlights Mario and a nearby enemy. The graph feeds both the attention model and the step that turns relationships into text.','Output → objects and their connections',graphView,'Illustrative scene graph'],
 ['gat','Estimate the reward','My graph attention network (GAT) learned to give some neighbors more weight than others when combining their features. We used those weights to select relationships and passed the predicted reward to Llama 2.','Output → attention weights and predicted reward','Mario ↔ Goomba\n    strongest link\n\nPredicted reward\n    positive','Illustrative prediction'],
 ['tokens','Give the graph words','We pulled out the strongest connections and wrote them into the language model’s prompt. This is what we meant by graph tokenizer. The text is a compact description of the scene, with weaker relationships left out.','Output → scene context for Llama 2','Scene\n  Mario faces Goombas.\n\nSalient connection\n  Mario ↔ nearby enemy','Example context · paraphrased'],
 ['ppo','Who chose the jump?','On the other branch, Will’s policy picked an action from the game observation. PPO was the algorithm he used to train it. The graph model never chose the move, which is why its attention could be misleading.','Output → selected action for Llama 2','Game observation\n        ↓\nTrained policy\n        ↓\nAction · jump','Illustrative policy branch'],
 ['llama','Turn the evidence into a sentence','Llama 2 received the scene description, reward prediction and policy action. In the example from our slides it suggested Mario would jump on the Goombas. The policy’s own reasoning was never part of the prompt.','“The graph predicts a positive reward for this action…”','result.jpg','Example output · slide 10']
];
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
function select(i){
 current=i;
 const [id,title,detail,output,visual,caption]=stages[i];
 stages.forEach(([key])=>$(key).setAttribute('aria-pressed',String(key===id)));
 $('step').textContent='0'+(i+1)+' / 07  ·  '+$(id).textContent;
 $('name').textContent=title;
 $('detail').textContent=detail;
 $('output').textContent=output;
 const v=$('visual');
 v.replaceChildren();
 if(visual.endsWith('.jpg')){
  const img=new Image();img.src=visual;img.alt={frame:'Mario jumping above a pipe in the game.',yolo:'Green bounding boxes around Mario, blocks and an enemy.',llama:'Mario between two pipes next to Goombas.'}[id];v.append(img);
 }else if(visual===graphView)v.innerHTML=graphView;
 else {const pre=document.createElement('pre');pre.textContent=visual;v.append(pre)}
 const label=document.createElement('figcaption');label.textContent=caption;v.append(label);
 $('prev').disabled=i===0;
 $('next').textContent=i===6?'Start again ↺':'Next stage →';
 draw();
}
stages.forEach(([id],i)=>$(id).onclick=()=>select(i));
$('prev').onclick=()=>select(Math.max(0,current-1));
$('next').onclick=()=>select((current+1)%stages.length);
select(0);
new ResizeObserver(draw).observe(document.querySelector('.map'));
