'use strict';
(() => {
  const room=document.querySelector('.drum-app'), status=document.querySelector('#kit-status');
  if(matchMedia('(pointer:coarse)').matches)status.textContent='Tap any drum to play.';
  const volume=document.querySelector('#kit-volume'), bpm=document.querySelector('#kit-bpm'), metro=document.querySelector('#metronome');
  const pads=[...document.querySelectorAll('[data-drum]')];
  // Draw the kit at pad size so the keys stay sharp and the hit areas stay native buttons.
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const ink='#1b191b', paper='#f8ebcd';
  const repeat=(n,make)=>Array.from({length:n},(_,i)=>make(i)).join('');
  const spark='M0 -24 Q2 -3 15 0 Q2 3 0 24 Q-2 3 -15 0 Q-2 -3 0 -24';
  const marks=[[51,118,1.15],[302,180,.85],[496,41,.92],[702,203,.85],[947,80,1.1],[27,343,.85],[259,360,.8],[495,390,.9],[746,362,.9],[966,298,1.2]];
  room.querySelector('.kit-print').innerHTML=`<svg viewBox="0 0 1000 439" preserveAspectRatio="none">
    <defs><pattern id="kit-dots" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#b34b26"/></pattern></defs>
    <path fill="url(#kit-dots)" opacity=".6" d="M0 0h240L0 150ZM1000 0H770l230 155ZM0 439V310l279 129ZM1000 439V310L725 439Z"/>
    ${marks.map(([x,y,s],i)=>`<g transform="translate(${x} ${y}) scale(${s})"><path class="spark" d="${spark}" fill="${i%3===0?ink:'#ea3b26'}"/></g>`).join('')}
    <g fill="#ea3b26">${[[35,195,-22],[970,166,207],[283,32,54],[715,36,124],[492,207,-90]].map(([x,y,a])=>`<path transform="translate(${x} ${y}) rotate(${a})" d="M0 -17L48 0L3 -9ZM-10 6L47 5L-6 14ZM12 26L48 10L18 30Z"/>`).join('')}</g>
    </svg>`;
  function drawPad(p) {
    const cymbal=p.classList.contains('cymbal');
    const name=p.dataset.drum;
    const shell=name==='snare'?'#69c5bc':name==='low'?'#277673':'#c82727';
    const ring=(r,c,w=2)=>`<circle r="${r}" fill="${c}" stroke-width="${w}"/>`;
    const grooves=repeat(15,i=>ring(24+4.7*i,'none',i%4===0?1.1:.45));
    const brass=`
      <g transform="scale(1 .88)">
       ${ring(96,'var(--paint)',4)}
       <path fill="#fff0aa" stroke="none" d="M0 0L-87 -32Q-76 -61 -54 -75ZM0 0L30 87Q61 77 75 56Z"/>
       <path fill="#e58b22" stroke="none" d="M0 0L-86 35Q-75 63 -45 80ZM0 0L61 -70Q83 -52 90 -22Z"/>
       <g opacity=".6">${grooves}</g>
       <path stroke="var(--paint)" stroke-width="22" d="M-14 -54H14M-53 39H53"/>
       ${ring(20,'#e58b22',3)}${ring(14,'#ffda73')}${ring(7,ink)}
       <path d="M-9 -5Q0 -13 8 -5" fill="none" stroke="${paper}" stroke-width="3"/>
       <path d="M-75 -43Q-60 -71 -33 -80M68 53Q79 42 83 27" stroke-width="4" fill="none" stroke="#fff5c3"/>
      </g>`;
    const skin=`
      <g transform="scale(1 .93)">
        ${ring(95,ink,4)}${ring(91,paper,2)}${ring(86,ink)}${ring(81,'var(--paint)',2)}
        <path d="M-75 9 A76 76 0 0 1 22 -72" fill="none" stroke="#fff7d9" stroke-width="3" opacity=".8"/>
        <path d="M68 28Q52 66 17 72M56 38L52 44M35 59L28 62" stroke-width="2" fill="none"/>
        ${repeat(10,i=>`<g transform="rotate(${i*36+18}) translate(0 -88)"><rect x="-5" y="-10" width="10" height="16" rx="3" fill="${paper}" stroke-width="2"/><circle cy="-5" r="2.8" fill="${ink}"/></g>`)}
        ${repeat(18,i=>`<path transform="rotate(${i*5+122})" d="M0 -78L-2 -72" opacity=".6"/>`)}
        <path d="M-19 43Q0 47 19 43" fill="none" stroke-width="2"/>
      </g>`;
    const face=document.createElement('span');
    face.className='pad-face';
    face.innerHTML=`<svg aria-hidden="true" viewBox="-105 -105 210 210" stroke="${ink}" stroke-linejoin="round" stroke-linecap="round">
      <g transform="translate(0 ${cymbal?(name==='open'?16:7):13}) scale(1 ${cymbal ? .88 : .93})">${ring(96,cymbal?'#c57b29':shell,4)}</g>
      ${cymbal?brass:skin}</svg>`;
    face.append(...p.children);
    const shadow=document.createElement('span');
    shadow.className='pad-shadow';
    p.append(shadow,face);
  }
  pads.forEach(drawPad);
  const scope=room.querySelector('#kit-scope'),pen=scope.getContext('2d');
  let analyser,samples,frame,drawUntil=0;
  const drawPulse=()=>{
    drawUntil=performance.now()+1200;
    if(!frame)wave();
  };
  function wave(){
    pen.clearRect(0,0,480,72);
    const live=analyser && performance.now()<drawUntil && !reduced.matches;
    if(live)analyser.getByteTimeDomainData(samples);
    pen.lineWidth=3;pen.strokeStyle='#ff8069';pen.beginPath();
    for(let x=0;x<480;x++){
      const level=live?(samples[x*2]-128)*.55:Math.sin(x*.17)*Math.cos(x*.028)*8;
      pen.lineTo(x,36+Math.min(33,Math.max(-33,level))*Math.sin(x*Math.PI/480));
    }
    pen.stroke();
    frame=live?requestAnimationFrame(wave):null;
  }
  wave();
  function strike(p){
    const face=p.querySelector('.pad-face');
    face.getAnimations().forEach(a=>a.cancel());
    if(reduced.matches){
      face.animate([{filter:'brightness(1.35)'},{filter:'none'}],180);
      return;
    }
    const cymbal=p.classList.contains('cymbal');
    const frames=cymbal?[1,.72,1.12,.87,1.06,.96,1]:[1,.91,1.05,.98,1];
    face.animate(frames.map((scale,i)=>({
      transform:`rotate(var(--angle)) translateY(${i===1?4:0}%) scale(${cymbal?1:scale},${scale})`,
      filter:i===1?'brightness(1.35)':'brightness(1)'
    })),{duration:cymbal?550:310,easing:'ease-out'});
    const burst=document.createElement('span');
    burst.className='pad-burst';
    burst.innerHTML=`<svg viewBox="-110 -110 220 220" aria-hidden="true">${repeat(12,i=>`<path fill="${['#ec3022',ink,'#ed7d22'][i%3]}" transform="rotate(${30*i+Math.random()*12})" d="M-3 -94L0 ${-111-Math.random()*14}L4 -93Z"/>`)}</svg>`;
    p.append(burst);
    burst.animate([{transform:'scale(.8)',opacity:0},{transform:'scale(1)',opacity:1,offset:.22},{transform:'scale(1.22)',opacity:0}],{duration:360,easing:'ease-out'}).onfinish=()=>burst.remove();
    drawPulse();
  }
  let ctx, master, noise, clock, beat=0, running=false, next=0;
  const keys={KeyF:'snare',KeyJ:'hat',KeyK:'open',KeyR:'high',KeyU:'low',KeyE:'crash',KeyI:'ride',Space:'kick'};
  const secret=['kick','hat','snare','hat','open','snare'];
  let recent=[], lastHit=0;
  const encore=document.createElement('div');
  encore.className='kit-encore';encore.hidden=true;
  encore.innerHTML='<div class="encore-header"><div><span class="eyebrow">SECRET TRACK UNLOCKED</span><h3>The Adults Are Talking</h3><p>The Strokes · You found the groove.</p></div><button type="button">Close</button></div><div class="encore-player"></div><p class="small"><a href="https://www.youtube.com/watch?v=ewOPQZZn4SY" target="_blank" rel="noopener noreferrer">Listen on YouTube ↗</a></p>';
  room.after(encore);
  encore.querySelector('button').addEventListener('click',()=>{encore.querySelector('.encore-player').replaceChildren();encore.hidden=true;recent=[];room.focus({preventScroll:true});});
  function trackHit(kind){
    const now=performance.now();
    if(now-lastHit>4000)recent=[];
    lastHit=now;recent.push(kind);recent=recent.slice(-secret.length);
    if(recent.length!==secret.length||!recent.every((hit,i)=>hit===secret[i]))return;
    recent=[];
    if(!encore.hidden)return;
    stop();
    const photo=document.createElement('img');
    photo.alt='The Strokes in Philadelphia';
    photo.src=window.SITE_CONTENT.places.find(place=>place.name.includes('The Strokes')).image;
    encore.querySelector('.encore-player').replaceChildren(photo);
    encore.hidden=false;
    status.textContent='Secret track unlocked: The Adults Are Talking by The Strokes.';
    encore.scrollIntoView({behavior:reduced.matches?'auto':'smooth',block:'nearest'});
  }
  async function ready(){
    if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=Number(volume.value)/100*.7;const limiter=ctx.createDynamicsCompressor();master.connect(limiter);limiter.connect(ctx.destination);analyser=ctx.createAnalyser();analyser.fftSize=1024;samples=new Uint8Array(analyser.fftSize);limiter.connect(analyser);noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}
    if(ctx.state!=='running') await ctx.resume();
  }
  function tone(freq,end,duration,level,t,type='sine'){
    const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+duration*.65);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(level,t+.002);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g);g.connect(master);o.start(t);o.stop(t+duration+.01);o.onended=()=>{o.disconnect();g.disconnect();};
  }
  function hiss(duration,level,freq,t){const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=noise;filter.type='highpass';filter.frequency.value=freq;g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);src.connect(filter);filter.connect(g);g.connect(master);src.start(t);src.stop(t+duration);src.onended=()=>{src.disconnect();filter.disconnect();g.disconnect();};}
  function sound(kind,t){switch(kind){case 'kick':tone(160,43,.38,.9,t);hiss(.018,.1,2200,t);break;case 'snare':tone(190,100,.14,.25,t,'triangle');hiss(.19,.55,1300,t);break;case 'high':tone(260,115,.29,.65,t);break;case 'low':tone(170,65,.43,.7,t);break;case 'hat':hiss(.055,.31,7500,t);tone(6200,6000,.04,.035,t,'square');break;case 'open':hiss(.42,.33,6500,t);break;case 'crash':hiss(1.25,.43,2800,t);[311,503,727,1093].forEach(f=>tone(f,f*.98,.8,.035,t,'square'));break;case 'ride':hiss(.6,.16,6000,t);[2100,3350,4770].forEach(f=>tone(f,f,.55,.06,t));break;}}
  async function hit(kind){
    const pad=pads.find(p=>p.dataset.drum===kind);
    strike(pad);
    status.textContent=pad.querySelector('strong').textContent;
    trackHit(kind);
    try{await ready();sound(kind,ctx.currentTime);}
    catch{status.textContent='Audio unavailable. Try a browser with Web Audio support.';}
  }
  pads.forEach(p=>{p.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();p.focus({preventScroll:true});hit(p.dataset.drum);});p.addEventListener('click',e=>{if(e.detail===0)hit(p.dataset.drum);});});
  room.addEventListener('pointerdown',e=>{if(!e.target.closest('button,input,label'))room.focus({preventScroll:true});});
  room.addEventListener('keydown',e=>{
    if(e.key==='Escape'){stop();e.preventDefault();document.activeElement.blur();status.textContent='Keyboard play paused. Click the kit to play again.';return;}
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,[contenteditable=true]'))return;
    // Keep Space and Enter native on toolbar buttons; pads use Space for kick.
    if(e.target.closest('.kit-toolbar') && e.code==='Space')return;
    const kind=keys[e.code];if(kind){e.preventDefault();hit(kind);}
  });
  volume.addEventListener('input',()=>{if(master)master.gain.setTargetAtTime(Number(volume.value)/100*.7,ctx.currentTime,.02);});
  function tempo(){return Math.min(240,Math.max(40,Number(bpm.value)||100));}
  bpm.addEventListener('change',()=>{bpm.value=tempo();});
  const lights=[...document.querySelectorAll('.beat-lights i')];
  function stop(){running=false;clearInterval(clock);metro.textContent='Start metronome';metro.setAttribute('aria-pressed','false');lights.forEach(l=>l.classList.remove('on'));}
  function tick(){if(!running)return;while(next<ctx.currentTime+.08){const index=beat++%4;const when=next;tone(index===0?1500:1000,index===0?1500:1000,.035,.2,when);setTimeout(()=>{if(running){
      lights.forEach((l,i)=>l.classList.toggle('on',i===index));
      if(!reduced.matches)drawPulse();
    }},Math.max(0,(when-ctx.currentTime)*1000));next+=60/tempo();}}
  metro.addEventListener('click',async e=>{if(e.detail)room.focus({preventScroll:true});if(running){stop();status.textContent='Metronome stopped.';return;}try{await ready();running=true;beat=0;next=ctx.currentTime+.04;metro.textContent='Stop metronome';metro.setAttribute('aria-pressed','true');tick();clock=setInterval(tick,25);status.textContent='Metronome on. Play along.';}catch{status.textContent='Audio unavailable in this browser.';}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('pagehide',stop);
})();
