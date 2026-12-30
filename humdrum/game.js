'use strict';
const $=id=>document.getElementById(id);
const body=document.body, reduce=matchMedia('(prefers-reduced-motion: reduce)');
const beats=Array.from({length:4},(_,i)=>{
  const node=document.createElement('i');node.textContent=i+1;
  document.querySelector('.beats').append(node);return node;
});
const pads=[...document.querySelectorAll('#pads button')];
const keys={KeyF:'snare',Space:'kick',KeyJ:'hat'};
const names={kick:'Kick',hat:'Hi-hat',snare:'Snare'};
// Titles are personal selections. The default exercises use generated practice material.
const records=[
  ['You Only Live Once','The Strokes','gold','#ffcf50',76],
  ['The Adults Are Talking','The Strokes','club','#a6c8fa',80],
  ['How Do I Make You Love Me?','The Weeknd','neon','#ff9ec6',74],
  ['Hard to Explain','The Strokes','static','#9ed6bf',82],
  ['R U Mine?','Arctic Monkeys','night','#dbd0ed',78]
];
let index=0;
const clips=new Map();
function opening(){
  if(clips.has(index))return clips.get(index);
  const back=['kick','snare','hat'];
  const variations=[[2,1],[2,2,1],[1,1,2],[2,1,2],[1,0,1]];
  const voices=['kick',...variations[index].map(n=>back[n])];
  return {pattern:voices.map((v,i)=>i*2),voices,bpm:records[index][4],easy:true,focus:'On the beat'};
}
let player=Groove.player(), lesson=opening();
let played=[],prepare,noise;
const timers=new Map();
let ctx,master,bus,stream,analyser,samples,detect,frame,session=0;
let muted=false,mic=false,period,start,listen,echo,finish,taps=[],lastTick,shown;
const phase=()=>body.dataset.phase;
function button(text,symbol='→'){
  $('action').textContent=text;
  const span=document.createElement('span');span.textContent=symbol;$('action').append(span);
}
function animate(el,frames,duration){
  if(reduce.matches)return;
  el.getAnimations().filter(a=>!a.animationName).forEach(a=>a.cancel());
  el.animate(frames,{duration,easing:'ease-out'});
}
function bounce(sing){
  animate($('bounce'),[{transform:'scale(1.08,.89)'},{transform:'translateY(-13px) scale(.97,1.04)'},{transform:'none'}],285);
  if(sing)animate($('jaw'),[{transform:'scaleY(1.95)'},{transform:'scaleY(1)'}],250);
}
function celebrate(){
  if(reduce.matches)return;
  for(let i=0;i<32;i++){
    const bit=document.createElement('i');
    const x=Math.random()*84-42;
    bit.style.background=['#fff4d0','#211d22','#53c9ae','#fb5135'][i%4];
    $('confetti').append(bit);
    bit.animate([{transform:'translate(0,0)'},{left:50+x+'%',top:Math.random()*-14+9+'%',offset:.35},{left:50+x+'%',top:'93%',transform:'rotate(450deg)',opacity:0}],{duration:850+Math.random()*800}).onfinish=()=>bit.remove();
  }
}
function stopMic(){
  if(stream)stream.getTracks().forEach(t=>t.stop());
  stream=analyser=null;
}
function stop(){
  session++;cancelAnimationFrame(frame);stopMic();
  if(bus)bus.disconnect();
  bus=null;body.classList.remove('singing');
  beats.forEach(b=>b.classList.remove('now'));
  for(const pad of pads)pad.classList.remove('next-hit','lit');
}
function home(){
  stop();body.dataset.phase='idle';body.dataset.mood='';
  $('title').textContent='Humdrum';$('meta').textContent='Ethan’s record shelf';
  $('prompt').textContent='Listen to my drums. After the four-count, play the same sounds back.';
  $('play').hidden=$('report').hidden=$('again').hidden=$('reset').hidden=true;
  $('intro').hidden=false;$('action').hidden=false;selectMic(mic);button('Play a round');
  player=Groove.player();lesson=opening();
  $('counter').textContent='01  /  Rhythm practice';
}
function selectMic(value){
  mic=value;
  $('pads').hidden=mic;
  $('prompt').textContent=mic?'Listen to the hums. After the four-count, clap the rhythm back.':'Listen to my drums. After the four-count, play the same sounds back.';
  $('manual').setAttribute('aria-pressed',String(!mic));$('microphone').setAttribute('aria-pressed',String(mic));
  if(clips.has(index))$('prompt').textContent=mic?'Listen to your clip, then clap the marked hits.':'Listen to your clip, then echo the marked drums.';
  $('hint').textContent=mic?'Use headphones and clap once per cue. Mic access lasts one round. Audio stays on this device.':'Try the pads first. Use F, Space and J, or tap.';
}
$('manual').onclick=()=>selectMic(false);
$('microphone').onclick=()=>selectMic(true);
$('explain').onclick=()=>{
  const show=$('details').hidden;
  $('details').hidden=!show;$('explain').setAttribute('aria-expanded',String(show));$('explain').textContent='How it learns '+(show?'−':'+');
  if(show)$('details').scrollIntoView({block:'nearest'});
};
$('sound').onclick=()=>{
  muted=!muted;$('sound').setAttribute('aria-pressed',String(!muted));
  $('sound').textContent=muted?'Sound off':'Sound on';
  if(master)master.gain.setTargetAtTime(muted?0:.65,ctx.currentTime,.01);
};
// Original synthesized hum. A gliding voiced source feeds nasal and vowel resonances.
function hum(at,pitch,length){
  const osc=ctx.createOscillator(),vibrato=ctx.createOscillator(),depth=ctx.createGain();
  osc.type='sawtooth';osc.frequency.setValueAtTime(pitch*.86,at);
  osc.frequency.exponentialRampToValueAtTime(pitch,at+.045);osc.frequency.exponentialRampToValueAtTime(pitch*.96,at+length);
  vibrato.frequency.value=5.8;depth.gain.value=2.5;vibrato.connect(depth).connect(osc.frequency);
  for(const [freq,q,volume] of [[290,2,.58],[740,4,.18],[1220,5,.11]]){
    const resonance=ctx.createBiquadFilter(),env=ctx.createGain();
    resonance.type='bandpass';resonance.Q.value=q;resonance.frequency.setValueAtTime(freq*.82,at);
    resonance.frequency.linearRampToValueAtTime(freq,at+.08);
    env.gain.setValueAtTime(0,at);env.gain.linearRampToValueAtTime(volume,at+.021);
    env.gain.exponentialRampToValueAtTime(volume*.65,at+length*.6);
    env.gain.exponentialRampToValueAtTime(.0001,at+length);
    osc.connect(resonance).connect(env).connect(bus);
  }
  for(const source of [osc,vibrato]){source.start(at);source.stop(at+length+.01)}
}
function drum(at,freq,volume,duration,output=bus){
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.frequency.setValueAtTime(freq,at);o.frequency.exponentialRampToValueAtTime(freq*.46,at+duration);
  g.gain.setValueAtTime(volume,at);g.gain.exponentialRampToValueAtTime(.0001,at+duration);
  o.connect(g).connect(output);o.start(at);o.stop(at+duration);
}
function audio(){
  if(ctx)return;
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  master=ctx.createGain();master.gain.value=muted?0:.65;
  master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
  noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
  const data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
}
function hiss(at,freq,volume,duration,output){
  const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
  n.buffer=noise;f.type='highpass';f.frequency.value=freq;
  g.gain.setValueAtTime(volume,at);g.gain.exponentialRampToValueAtTime(.0001,at+duration);
  n.connect(f).connect(g).connect(output);n.start(at,Math.random()*.4,duration);
}
function instrument(kind,at,output){
  if(kind==='hat'){
    hiss(at,6300,.55,.115,output);
    drum(at,8100,.055,.03,output);
  }else if(kind==='snare'){
    drum(at,220,.44,.18,output);hiss(at,1250,.68,.205,output);
  }else{
    const osc=ctx.createOscillator(),env=ctx.createGain();
    osc.frequency.setValueAtTime(155,at);osc.frequency.exponentialRampToValueAtTime(52,at+.09);
    env.gain.setValueAtTime(.94,at);env.gain.exponentialRampToValueAtTime(.0001,at+.47);
    osc.connect(env).connect(output);osc.start(at);osc.stop(at+.48);
    hiss(at,2700,.22,.03,output);
  }
}
function flash(kind){
  const pad=pads.find(p=>p.dataset.voice===kind);
  clearTimeout(timers.get(pad));
  pad.classList.add('lit');
  animate(pad.querySelector('svg'),[{transform:'rotate(-14deg) scale(1.2)'},{transform:'none'}],210);
  timers.set(pad,setTimeout(()=>pad.classList.remove('lit'),145));
}
function schedule(){
  period=60/lesson.bpm;
  start=ctx.currentTime+.1;listen=start+period*2;prepare=listen+4*period;
  echo=prepare+4*period;finish=echo+4*period;
  for(let i=0;i<14;i++){
    if(i<10||!mic){
      const count=i>=6&&i<10;
      drum(start+i*period,count?1050+i*65:850,(count||i<2) ? .28 : .08,.063);
    }
  }
  if(lesson.buffer)playClip(lesson,listen,bus);
  const pitches=[220,246.94,293.66,261.63,196,246.94];
  lesson.pattern.forEach((slot,i)=>{
    const at=listen+slot*period/2;
    if(lesson.buffer)return;
    if(mic)hum(at,pitches[i],Math.min(.35,period*.44));
    else instrument(lesson.voices[i],at,bus);
  });
}
function mark(id,time,voice){
  const dot=document.createElement('i');
  dot.style.left=Math.min(95,Math.max(5,(time/period+.25)*25))+'%';
  if(voice){
    dot.dataset.voice=voice;
    const icon=pads.find(pad=>pad.dataset.voice===voice).querySelector('svg').cloneNode(true);
    dot.append(icon);dot.title=names[voice];dot.setAttribute('aria-label',names[voice]);
  }
  $(id).append(dot);
}
function tap(time,voice){
  const early=lesson.easy ? .36 : .22;
  if(!bus||time<echo-early||time>=finish)return;
  const when=time-echo;
  if(taps.length&&when-taps.at(-1)<.055)return;
  taps.push(when);played.push(voice);
  mark('hits',when,voice);
  if(mic)bounce(false);
}
function playPad(voice){
  if(mic||phase()==='loading')return;
  if(phase()==='listen'||phase()==='count')return;
  try{
    audio();if(ctx.state!=='running')ctx.resume();
    flash(voice);bounce(false);instrument(voice,ctx.currentTime,master);
    if(['prepare','echo'].includes(phase()))tap(ctx.currentTime,voice);
  }catch{$('hint').textContent='Audio unavailable in this browser.'}
}
function feedback(result){
  const {bias,missing,extra,score}=result;
  if(!taps.length)return mic?'No claps detected. Try closer to the mic, or switch to pads.':'Tap on 1 after the four-count. The pads light up to help.';
  const wrong=result.pairs.find(p=>!p.correct);
  if(wrong)return 'Try '+names[lesson.voices[lesson.pattern.indexOf(wrong.slot)]]+' instead of '+names[played[wrong.tap]]+' on beat '+(1+wrong.slot/2)+'.';
  if(missing)return 'You missed '+missing+(missing===1?' beat.':' beats.')+' Follow the top row on the next pass.';
  if(extra)return extra+(extra===1?' extra hit.':' extra hits.')+' Leave room for the rests.';
  if(Math.abs(bias)>(lesson.easy?115:55))return 'You landed '+Math.abs(bias)+' ms '+(bias<0?'early':'late')+' on average. '+(bias<0?'Let the beat come to you.':'Try anticipating the pulse.');
  return score>90?'Right in the pocket. You nailed it!':'You caught every beat. Try keeping your spacing steady.';
}
function review(){
  const result=Groove.evaluate(lesson.pattern,taps,period,mic?[]:lesson.voices,played,lesson.easy);
  Array.from($('hits').children).forEach((dot,i)=>dot.classList.toggle('miss',!result.pairs.some(p=>p.tap===i&&p.correct)));
  $('pads').hidden=true;$('action').hidden=false;
  stop();body.dataset.phase='review';$('cursor').hidden=true;
  body.dataset.mood=result.score>=85?'happy':result.score<60?'stern':'';
  if(result.score>=85)celebrate();
  $('meta').textContent='Round '+player.round+'  /  '+(result.pairs.length-result.wrong)+' of '+lesson.pattern.length+' matched';
  $('title').textContent=result.score+' / 100';$('prompt').textContent=feedback(result);
  $('again').hidden=false;$('report').hidden=false;
  if(taps.length)player.learn(lesson.pattern,result);
  const next=taps.length&&!lesson.buffer?player.next(lesson.pattern):lesson;
  $('report').textContent='Next · '+next.focus+' · '+next.bpm+' BPM';
  $('counter').textContent='Streak  /  '+player.streak;
  button(lesson.buffer?'Replay clip':'Next round');
  $('again').hidden=!!lesson.buffer;
  const reviewedAt=performance.now();
  $('action').onclick=()=>{
    if(performance.now()-reviewedAt<220)return;
    lesson=next;begin();
  };
}
function draw(){
  const now=ctx.currentTime;
  if(now>=finish){review();return}
  const section=now<listen?'count':now<prepare?'listen':now<echo?'prepare':'echo';
  const local=now-({count:start,listen,prepare,echo})[section];
  const tick=Math.max(0,Math.floor(local/period));
  if(phase()!==section){
    body.dataset.phase=section;
    if(section==='listen'){
      $('title').textContent='Listen…';
      $('prompt').textContent=mic?'Remember the rhythm. Four clicks come next.':'Watch the pads. Remember the order.';
    }else if(section==='prepare'){
      $('prompt').textContent=mic?'Clap after the count of four.':lesson.buffer?'Follow the top row after four.':'After four, start with the kick on 1.';
    }else if(section==='echo'){
      $('title').textContent='Your turn!';
      $('prompt').textContent=mic?'Clap the rhythm back.':'Match the top row. Keep the beat!';
    }
    lastTick=-1;
  }
  if(lastTick!==tick){
    lastTick=tick;
    beats.forEach((beat,i)=>beat.classList.toggle('now',section!=='count'&&i===tick));
    if(section==='count')$('title').textContent=tick?'Set…':'Ready…';
    if(section==='prepare'){
      $('title').textContent=['One…','Two…','Three…','Four!'][tick];
      bounce(false);
    }
  }
  const pos=(now-listen)*2/period;
  while(shown<lesson.pattern.length && pos>=lesson.pattern[shown]){
    const voice=mic?null:lesson.voices[shown];
    mark('targets',lesson.pattern[shown]*period/2,voice);
    if(voice)flash(voice);
    shown++;bounce(true);
  }
  body.classList.toggle('singing',shown>0&&pos-lesson.pattern[shown-1]<.69);
  if(!mic){
    const next=lesson.pattern.findIndex(slot=>echo+slot*period/2>now-.09);
    const wait=echo+lesson.pattern[next]*period/2-now;
    for(const pad of pads)pad.classList.toggle('next-hit',lesson.easy&&wait<.47&&pad.dataset.voice===lesson.voices[next]);
  }
  $('cursor').hidden=section==='count'||section==='prepare';
  $('cursor').style.left=Math.min(100,(local/period+.25)*25)+'%';
  if(analyser&&now>=echo-.2){
    analyser.getFloatTimeDomainData(samples);
    const energy=Math.sqrt(samples.reduce((n,v)=>n+v*v,0)/samples.length);
    if(detect(energy,now))tap(now);
  }
  frame=requestAnimationFrame(draw);
}
async function begin(){
  stop();const token=session;body.dataset.phase='loading';body.dataset.mood='';
  $('action').hidden=true;$('pads').hidden=mic;
  $('action').onclick=()=>{};$('again').hidden=$('report').hidden=$('intro').hidden=true;
  $('reset').hidden=false;$('play').hidden=true;
  $('title').textContent='Ready…';$('prompt').textContent=mic?'Allow your microphone for this round.':'Get ready for two clicks.';

  try{
    audio();
    await ctx.resume();
    if(token!==session)return;
    bus=ctx.createGain();bus.connect(master);
    if(mic){
      const feed=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,autoGainControl:false,noiseSuppression:false}});
      if(token!==session){feed.getTracks().forEach(t=>t.stop());return}
      stream=feed;analyser=ctx.createAnalyser();analyser.fftSize=1024;
      ctx.createMediaStreamSource(stream).connect(analyser);
      samples=new Float32Array(1024);detect=Groove.detector();
    }
  }catch{
    if(token!==session)return;
    const denied=mic;reset();selectMic(false);
    $('hint').textContent=denied?'Mic unavailable. Tap mode is ready instead.':'Audio unavailable. Try another browser.';
    return;
  }
  $('meta').textContent='Round '+player.round+'  /  '+lesson.focus;
  $('counter').textContent=records[index][0];
  $('tempo').textContent=lesson.bpm+' BPM';
  $('targets').replaceChildren();$('hits').replaceChildren();$('play').hidden=false;
  $('prompt').textContent='Two clicks, then listen for four beats.';
  taps=[];played=[];shown=0;lastTick=-1;schedule();draw();
}
function reset(){home();$('action').onclick=begin}
$('again').onclick=begin;$('reset').onclick=reset;$('action').onclick=begin;
for(const pad of pads){
  pad.addEventListener('pointerdown',e=>{
    if(e.button===0){e.preventDefault();playPad(pad.dataset.voice)}
  });
  pad.addEventListener('click',e=>{if(e.detail===0)playPad(pad.dataset.voice)});
}
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return;
  if(e.key==='Escape'){reset();return}
  if(e.metaKey||e.ctrlKey||e.altKey||!keys[e.code])return;
  if(phase()==='review'||mic)return;
  if(phase()==='idle'&&e.code==='Space'&&e.target.closest('button,a'))return;
  e.preventDefault();
  if(!e.repeat)playPad(keys[e.code]);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!['idle','review'].includes(phase()))reset()});
window.addEventListener('pagehide',reset);
function choose(n){
  index=(n+records.length)%records.length;
  const [name,artist,look]=records[index];
  body.dataset.look=look;
  $('song').textContent=name;
  $('artist').textContent=artist+' · '+String(index+1).padStart(2,'0')+' / 05';
  $('sourceName').textContent=clips.has(index)?'Your four-beat clip':'Original practice rhythm';
  $('import').textContent=clips.has(index)?'Edit audio':'Use my audio';
  Array.from($('records').children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
  reset();
  animate($('bird'),[{transform:'scale(.92) rotate(-4deg)'},{transform:'none'}],310);
}
records.forEach(([name,artist,,color],i)=>{
  const el=document.createElement('button');
  el.innerHTML='<i aria-hidden="true"></i><span><b></b><small></small></span>';
  el.style.setProperty('--label',color);
  el.querySelector('b').textContent=name;el.querySelector('small').textContent=artist;
  el.onclick=()=>{$('crate').close();choose(i)};
  $('records').append(el);
});
$('prev').onclick=()=>choose(index-1);
$('next').onclick=()=>choose(index+1);
$('pick').onclick=()=>$('crate').showModal();
document.querySelectorAll('[data-close]').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());
let draft,previewSource,version=0;
function haltPreview(){
  if(previewSource)previewSource.stop();
  previewSource=null;$('preview').textContent='Play four beats';
}
function playClip(clip,at,destination){
  const source=ctx.createBufferSource(),gain=ctx.createGain();
  const length=240/clip.bpm;
  source.buffer=clip.buffer;
  gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.75,at+.008);
  gain.gain.setValueAtTime(.75,at+length-.04);gain.gain.linearRampToValueAtTime(0,at+length);
  source.connect(gain).connect(destination);
  source.start(at,clip.offset,length);
  return source;
}
function valid(){
  const t=$('offset').valueAsNumber,bpm=$('rate').valueAsNumber;
  if(!(t>=0 && bpm>=50 && bpm<=200 && t+240/bpm<=draft.buffer.duration)){
    $('fileState').textContent='Choose 50–200 BPM and leave four full beats after the start.';return false;
  }
  draft.offset=t;draft.bpm=bpm;
  $('fileState').textContent=draft.name+' · '+draft.buffer.duration.toFixed(1)+' s';
  return true;
}
const cycle=['','kick','snare','hat'];
function drawSlots(){
  const container=$('slots');container.replaceChildren();
  draft.notes.forEach((voice,i)=>{
    const el=document.createElement('button');
    const render=()=>{
      const kind=draft.notes[i],label=i%2?'&':String(i/2+1);
      el.dataset.voice=kind;
      el.innerHTML='<small>'+label+'</small>'+(kind?names[kind][0]:'–');
      el.setAttribute('aria-label','Slot '+(i+1)+' · '+(names[kind]||'Rest'));
    };
    el.onclick=()=>{
      draft.notes[i]=cycle[(cycle.indexOf(draft.notes[i])+1)%4];render();
      if(draft.notes[i]){ctx.resume();instrument(draft.notes[i],ctx.currentTime,master)}
    };
    render();container.append(el);
  });
}
// Approximate short transients with low, mid and high-frequency energy changes.
// Deliberately editable: this isn't source separation.
function estimateHits(){
  if(!valid())return;
  const {buffer,bpm,offset}=draft,rate=buffer.sampleRate,signal=buffer.getChannelData(0);
  const step=rate*30/bpm,first=Math.round(offset*rate);
  const lowAlpha=1-Math.exp(-2*Math.PI*160/rate),midAlpha=1-Math.exp(-2*Math.PI*2600/rate);
  let low=0,mid=0,prior=[0,0,0];
  const bins=Array.from({length:8},()=>[0,0,0]);
  const block=Math.max(1,Math.round(rate*.014));
  for(let base=first;base<first+step*8;base+=block){
    const energy=[0,0,0];
    for(let i=base;i<Math.min(signal.length,base+block);i++){
      low+=lowAlpha*(signal[i]-low);mid+=midAlpha*(signal[i]-mid);
      energy[0]+=low*low;energy[1]+=(mid-low)**2;energy[2]+=(signal[i]-mid)**2;
    }
    const slot=Math.round((base-first)/step);
    if(slot<8&&Math.abs((base-first)/step-slot)<.38){
      for(let k=0;k<3;k++)bins[slot][k]=Math.max(bins[slot][k],(Math.sqrt(energy[k])-Math.sqrt(prior[k]))*[1,1.25,2.8][k]);
    }
    prior=energy;
  }
  const cutoff=Math.max(.015,Math.max(...bins.flat())*.2);
  draft.notes=bins.map(bin=>Math.max(...bin)<cutoff?'':cycle[1+bin.indexOf(Math.max(...bin))]);
  drawSlots();
}
$('estimate').onclick=estimateHits;
$('import').onclick=()=>{
  const clip=clips.get(index);
  draft=clip?{...clip,notes:clip.notes.slice()}:null;
  $('audioFile').value='';$('fileState').textContent='';
  $('clearClip').hidden=!clip;$('editor').hidden=!clip;
  if(draft){$('offset').value=draft.offset;$('rate').value=draft.bpm;drawSlots();valid()}
  $('studio').showModal();
};
$('audioFile').onchange=async()=>{
  const file=$('audioFile').files[0];if(!file)return;
  const id=++version;
  haltPreview();$('editor').hidden=true;
  $('fileState').textContent='Reading audio on this device…';
  try{
    audio();await ctx.resume();
    const buffer=await ctx.decodeAudioData(await file.arrayBuffer());
    if(id!==version)return;
    if(buffer.duration<1.2)throw Error();
    draft={name:file.name,buffer,notes:Array(8).fill('')};
    $('offset').value=0;$('rate').value=Math.max(80,Math.ceil(240/buffer.duration));
    $('editor').hidden=false;estimateHits();
  }catch{if(id===version)$('fileState').textContent='Choose a longer audio file in a supported format, such as MP3 or WAV.'}
};
$('preview').onclick=async()=>{
  if(previewSource){haltPreview();return}
  if(!valid())return;
  await ctx.resume();if(!$('studio').open)return;
  const src=playClip(draft,ctx.currentTime+.05,master);
  previewSource=src;$('preview').textContent='Stop';
  src.onended=()=>{if(previewSource===src){previewSource=null;$('preview').textContent='Play four beats'}};
};
$('apply').onclick=()=>{
  if(!valid())return;
  const pattern=draft.notes.flatMap((n,i)=>n?[i]:[]);
  if(!pattern.length){$('fileState').textContent='Select at least one drum hit.';return}
  clips.set(index,{...draft,pattern,voices:draft.notes.filter(Boolean),easy:pattern.every(i=>i%2===0),focus:'Your clip'});
  $('studio').close();choose(index);
};
$('clearClip').onclick=()=>{clips.delete(index);$('studio').close();choose(index)};
$('studio').onclose=()=>{version++;haltPreview();draft=null;$('audioFile').value=''};
choose(0);
