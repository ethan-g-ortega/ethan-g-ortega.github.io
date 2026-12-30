'use strict';
const $=id=>document.getElementById(id);
const body=document.body, reduce=matchMedia('(prefers-reduced-motion: reduce)');
const beats=Array.from({length:4},(_,i)=>{
  const node=document.createElement('i');node.textContent=i+1;
  document.querySelector('.beats').append(node);return node;
});
let player=Groove.player(), lesson={pattern:[0,2,4],bpm:84,focus:'On the beat'};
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
}
function home(){
  stop();body.dataset.phase='idle';body.dataset.mood='';
  $('title').textContent='Humdrum';$('meta').textContent='A call & response game';
  $('prompt').textContent='I hum a rhythm for four beats. You get the next four to play it back.';
  $('play').hidden=$('report').hidden=$('again').hidden=$('reset').hidden=true;
  $('intro').hidden=false;button('Play a round');
  player=Groove.player();lesson={pattern:[0,2,4],bpm:84,focus:'On the beat'};
  $('counter').textContent='01  /  Rhythm practice';
}
function selectMic(value){
  mic=value;
  $('manual').setAttribute('aria-pressed',String(!mic));$('microphone').setAttribute('aria-pressed',String(mic));
  $('hint').textContent=mic?'Use headphones and clap once per hum. Mic access lasts one round. Audio stays on this device.':'Tap the pad or press Space once for each hum.';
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
function drum(at,freq,volume,duration){
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.frequency.setValueAtTime(freq,at);o.frequency.exponentialRampToValueAtTime(freq*.46,at+duration);
  g.gain.setValueAtTime(volume,at);g.gain.exponentialRampToValueAtTime(.0001,at+duration);
  o.connect(g).connect(bus);o.start(at);o.stop(at+duration);
}
function schedule(){
  period=60/lesson.bpm;
  start=ctx.currentTime+.16;listen=start+2*period;echo=listen+4*period;finish=echo+4*period;
  for(let i=0;i<10;i++){
    if(i<6||!mic)drum(start+i*period,i<2?1040:830,i<2 ? .28 : .105,.054);
  }
  const pitches=[220,246.94,293.66,261.63,196,246.94];
  lesson.pattern.forEach((slot,i)=>hum(listen+slot*period/2,pitches[i],Math.min(.35,period*.44)));
}
function mark(id,time){
  const dot=document.createElement('i');
  dot.style.left=Math.min(97,Math.max(3,(time/period+.25)*25))+'%';
  $(id).append(dot);
}
function tap(time){
  if(!bus||time<echo-Math.min(.2,period*.31)||time>=finish)return;
  const when=time-echo;
  if(taps.length&&when-taps.at(-1)<.058)return;
  taps.push(when);mark('hits',when);bounce(false);
  if(!mic)drum(ctx.currentTime,355,.62,.14);
  animate($('action'),[{transform:'translateY(5px)',background:'#fff3d1'},{transform:'none'}],125);
}
function feedback(result){
  const {bias,missing,extra,score}=result;
  if(!taps.length)return mic?'No claps detected. Try closer to the mic, or switch to taps.':'Wait for “Your turn,” then tap once for each hum.';
  if(missing)return 'You missed '+missing+(missing===1?' hum.':' hums.')+' Follow the red dots on the next pass.';
  if(extra)return extra+(extra===1?' extra hit.':' extra hits.')+' Leave a little silence between the hums.';
  if(Math.abs(bias)>35)return 'You landed '+Math.abs(bias)+' ms '+(bias<0?'early':'late')+' on average. '+(bias<0?'Let the beat come to you.':'Try anticipating the pulse.');
  return score>90?'Right in the pocket. You caught every hum.':'You caught every hum. Try keeping your spacing a little steadier.';
}
function review(){
  const result=Groove.evaluate(lesson.pattern,taps,period);
  stop();body.dataset.phase='review';$('cursor').hidden=true;
  body.dataset.mood=result.score>=85?'happy':result.score<60?'stern':'';
  if(result.score>=85)celebrate();
  $('meta').textContent='Round '+player.round+'  /  '+result.pairs.length+' of '+lesson.pattern.length+' matched';
  $('title').textContent=result.score+' / 100';$('prompt').textContent=feedback(result);
  $('again').hidden=false;$('report').hidden=false;
  if(taps.length)player.learn(lesson.pattern,result);
  const next=taps.length?player.next(lesson.pattern):lesson;
  $('report').textContent='Next · '+next.focus+' · '+next.bpm+' BPM';
  $('counter').textContent='Streak  /  '+player.streak;
  button('Next round');
  const reviewedAt=performance.now();
  $('action').onclick=()=>{
    if(performance.now()-reviewedAt<220)return;
    lesson=next;begin();
  };
}
function draw(){
  const now=ctx.currentTime;
  if(now>=finish){review();return}
  const section=now<listen?'count':now<echo?'listen':'echo';
  const local=now-(section==='count'?start:section==='listen'?listen:echo);
  const tick=Math.max(0,Math.floor(local/period));
  if(phase()!==section){
    body.dataset.phase=section;
    if(section==='listen'){
      $('title').textContent='Listen…';$('prompt').textContent='Remember the rhythm. You’re up next.';
      button('My turn','♪');
    }else if(section==='echo'){
      $('title').textContent='Your turn!';
      $('prompt').textContent=mic?'Clap the rhythm back.':'Match the rhythm. Tap or press Space.';
      button(mic?'Clap now':'Tap here',mic?'●':'↓');
    }
    lastTick=-1;
  }
  if(lastTick!==tick){
    lastTick=tick;
    beats.forEach((beat,i)=>beat.classList.toggle('now',section!=='count'&&i===tick));
    if(section==='count')$('title').textContent=tick?'Set…':'Ready…';
    if(section==='listen' && tick===3){
      button(mic?'Clap on the next beat':'Start on the next beat','→');
      $('prompt').textContent='Your turn starts on 1. Ready?';
      animate($('action'),[{background:'#71d6bf'},{background:'#fff3d1'}],period*940);
    }
  }
  const pos=(now-listen)*2/period;
  while(shown<lesson.pattern.length && pos>=lesson.pattern[shown]){
    mark('targets',lesson.pattern[shown]*period/2);
    shown++;bounce(true);
  }
  body.classList.toggle('singing',shown>0&&pos-lesson.pattern[shown-1]<.69);
  $('cursor').hidden=section==='count';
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
  $('action').focus({preventScroll:true});
  $('action').onclick=()=>{};$('again').hidden=$('report').hidden=$('intro').hidden=true;
  $('reset').hidden=false;$('play').hidden=true;
  $('title').textContent='Ready…';$('prompt').textContent=mic?'Allow your microphone for this round.':'Get ready for two clicks.';
  button('Getting ready…','♪');
  try{
    if(!ctx){
      ctx=new (window.AudioContext||window.webkitAudioContext)();
      master=ctx.createGain();master.gain.value=muted?0:.65;master.connect(ctx.destination);
    }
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
  $('tempo').textContent=lesson.bpm+' BPM';
  $('targets').replaceChildren();$('hits').replaceChildren();$('play').hidden=false;
  $('prompt').textContent='Two clicks, then listen for four beats.';button('Count in','••');
  taps=[];shown=0;lastTick=-1;schedule();draw();
}
function reset(){home();$('action').onclick=begin}
$('again').onclick=begin;$('reset').onclick=reset;$('action').onclick=begin;
$('action').addEventListener('pointerdown',e=>{
  if(e.button===0&&!mic&&['echo','listen'].includes(phase()))tap(ctx.currentTime);
});
$('action').addEventListener('click',e=>{
  if(e.detail===0&&phase()==='echo'&&!mic)tap(ctx.currentTime);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){reset();return}
  if(e.code!=='Space'||e.metaKey||e.ctrlKey||e.altKey)return;
  if(['count','listen','echo'].includes(phase())){
    e.preventDefault();if(!e.repeat&&!mic)tap(ctx.currentTime);
  }else if(e.target===body){e.preventDefault();if(!e.repeat)$('action').click()}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!['idle','review'].includes(phase()))reset()});
window.addEventListener('pagehide',reset);
