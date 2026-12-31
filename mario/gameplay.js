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

export function mountGameplay(host,{src,tracks,credit}) {
  const player=document.createElement('div');
  player.className='gameplay';
  player.innerHTML=`<div class="live-grid">
    <div class="footage"><video muted playsinline preload="auto" poster="preview.jpg" aria-label="Mario jumps on two Goombas in World 1-1"></video>
    <canvas aria-hidden="true"></canvas></div>
    <div class="relations"><strong>Scene graph</strong>
    <canvas aria-label="Positions of visible objects connected to the player"></canvas>
    <div class="nearest"></div></div></div>
    <div class="playback"><button type="button">▶ Play</button>
    <input aria-label="Gameplay position" type="range" min="0" max="1" value="0" step="0.001">
    <output>0.00 s</output></div><small></small>`;
  host.append(player);
  const video=player.querySelector('video'), [overlay,graph]=player.querySelectorAll('canvas');
  const seek=player.querySelector('input'),button=player.querySelector('button');
  const note=player.querySelector('small');
  note.textContent=credit+' The bright edge marks the nearest object.';
  video.muted=true;
  video.src=src;
  video.loop=true;
  video.defaultPlaybackRate=video.playbackRate=0.5;
  const colors=['#ff9499','#8ff6d9','#ffe286','#bfb4ff'];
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
    const image=context(overlay),plot=context(graph);
    if(!video.videoWidth||!image||!plot)return;
    const {w,h,ctx}=plot;
    const visible=[];
    tracks.forEach(({label:name,samples},id)=>{
      const rect=sample(samples,t);if(!rect)return;
      const [x,y,bw,bh]=rect.map((n,i)=>n/(i%2?video.videoHeight:video.videoWidth));
      const color=colors[id%colors.length];
      const c=image.ctx;
      c.strokeStyle='#161616';c.lineWidth=4;c.strokeRect(x*image.w,y*image.h,bw*image.w,bh*image.h);
      c.strokeStyle=color;c.lineWidth=2;c.strokeRect(x*image.w,y*image.h,bw*image.w,bh*image.h);
      if(id===1||id===2)label(c,(x+bw/2)*image.w,image.h-18,name.at(-1),color,image.w);
      if(id===0)label(c,(x+bw/2)*image.w,Math.max(0,y*image.h-20),name,color,image.w);
      visible.push({id,name,color,x:x+bw/2,y:y+bh/2});
    });
    const hero=visible.find(n=>!n.id);
    let closest;
    // Separate nearby nodes in the plot while measuring distances in source pixels.
    for(const n of visible){
      n.px=34+n.x*(w-68);
      n.py=23+n.y*(h-55);
      if(n.id===3){
        n.px=Math.max(26,n.px-50);
        n.py=Math.max(32,n.py-40);
      }
    }
    const left=visible.find(n=>n.id===1),right=visible.find(n=>n.id===2);
    if(left&&right){
      left.px=Math.min(left.px,right.px-48);
    }
    if(hero){
      hero.py=Math.max(32,hero.py-22);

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
      ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fillStyle=n.color;ctx.fill();
      label(ctx,x,n.id===0||n.id===3?y-31:y+9,n.name.replace('Goomba ',''),n.color,w);
    });
    player.querySelector('.nearest').textContent=closest?'Nearest · '+closest.name+' · '+Math.round(closest.d)+' px':'Waiting for a pair';
    player.querySelector('output').textContent=t.toFixed(2)+' s';
    if(!video.seeking)seek.value=t;
  }
  let pending;
  function loop(){
    if(video.paused||pending!=null)return;
    const refresh=(_,meta)=>{pending=null;render(meta?.mediaTime??video.currentTime);loop()};
    pending=video.requestVideoFrameCallback?.(refresh)??requestAnimationFrame(refresh);
  }
  video.onloadedmetadata=()=>{seek.max=video.duration;render(0)};
  video.onloadeddata=video.onseeked=()=>render(video.currentTime);
  video.onplay=()=>{button.textContent='Ⅱ Pause';loop()};
  video.onpause=()=>{button.textContent='▶ Play';render(video.currentTime)};
  video.onerror=()=>{note.textContent='Video unavailable. Explore the diagram below.';button.disabled=seek.disabled=true};
  let started=false;
  seek.oninput=()=>{started=true;video.pause();video.currentTime=Number(seek.value)};
  button.onclick=()=>{started=true;video.paused?video.play():video.pause()};
  new ResizeObserver(()=>render(video.currentTime)).observe(player);
  new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)video.pause();
    else if(!started && entry.intersectionRatio>=.65 && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      started=true;video.play().catch(()=>{});
    }
  },{threshold:[0,.65]}).observe(video);
  return video;
}
