'use strict';
const content = window.SITE_CONTENT;
const el = (tag, text, className) => { const n = document.createElement(tag); if(text !== undefined) n.textContent = text; if(className) n.className = className; return n; };
const safeURL = value => { try { const url = new URL(value, location.href); return ['https:', 'http:', 'file:'].includes(url.protocol) ? url.href : ''; } catch { return ''; } };
const $ = id => document.getElementById(id);
let selected=0, generation=0;
const synth=window.speechSynthesis;
const speech=synth && window.SpeechSynthesisUtterance;
const bars=Array.from({length:103},(_,i)=>{
  const line=document.createElementNS("http://www.w3.org/2000/svg","rect");
  const height=3+Math.abs(Math.sin(i*.151)*Math.cos(i*.42))*49;
  Object.entries({x:i*4,y:27-height/2,width:2,height,rx:1}).forEach(([k,v])=>line.setAttribute(k,v));
  $('wave').append(line);
  return line;
});
let frame, playing=false;
function stopAudio(msg=""){
  generation++;
  cancelAnimationFrame(frame);
  if(playing) synth.cancel();
  playing=false;
  $('listen').textContent="▶";
  $('listen').setAttribute('aria-label','Play call');
  $('playlabel').textContent='Play call';
  $('audioStatus').textContent=msg;
  for(const id of ['caller','agent']) $(id).classList.remove('speaking');
  bars.forEach(b=>b.style.fill='');
}
if(!speech){
  $('listen').disabled=true;
  $('playlabel').textContent="Text only";
  $('audioStatus').textContent="Speech unavailable in this browser.";
}
$('listen').onclick=()=>{
  if(playing) return stopAudio();
  const token=++generation;
  const voices=synth.getVoices().filter(v=>v.lang.startsWith('en'));
  playing=true;
  $('listen').textContent="■";
  $('listen').setAttribute('aria-label','Stop playback');
  $('playlabel').textContent="Stop";
  $('audioStatus').textContent='';
  function read(i){
    const section=$(i?'agent':'caller');
    const utterance=new SpeechSynthesisUtterance($(i?'reply':'question').textContent);
    utterance.lang="en-US";
    if(voices.length) utterance.voice=voices[i]||voices[0];
    utterance.pitch=i ? 0.94 : 1.06;
    utterance.onstart=()=>{
      if(token!==generation)return;
      section.classList.add('speaking');
      const start=performance.now();
      const animate=()=>{
        if(token!==generation)return;
        const idx=((performance.now()-start)/35)%bars.length;
        bars.forEach((b,j)=>b.style.fill=Math.abs(j-idx)<8?'white':'');
        frame=requestAnimationFrame(animate);
      };
      animate();
    };
    utterance.onerror=()=>{if(token===generation)stopAudio("Playback unavailable. Read the transcript above.");};
    utterance.onend=()=>{
      if(token!==generation)return;
      cancelAnimationFrame(frame);
      section.classList.remove('speaking');
      if(i) stopAudio(); else read(1);
    };
    synth.speak(utterance);
  }
  read(0);
};
window.addEventListener('pagehide',()=>{if(playing)stopAudio();});
const scenarios=lab.cases.map((c,i)=>{
  const b=el('button',c.title);
  b.onclick=()=>{selected=i;render();};
  $('scenarios').append(b);
  return b;
});
const tools=[...document.querySelectorAll('.tools button')];
function inspect(n){
  tools.forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
  ['trace','checks','cost'].forEach((id,i)=>$(id).hidden=i!==n);
}
tools.forEach((b,i)=>b.onclick=()=>inspect(i));
function render(){
  if(speech)stopAudio();
  const c=lab.cases[selected], r=lab.run(c,$('policy').value==='strict');
  scenarios.forEach((b,i)=>b.setAttribute('aria-pressed',i===selected));
  $('num').textContent='CALL 0'+(selected+1);
  $('reply').textContent=r.reply;
  $('action').textContent=r.action;
  $('action').className=r.pass?'pass':'fail';
  $('why').textContent=r.why;
  $('timing').textContent=r.time+' ms · API';
  $('trace').replaceChildren();
  r.events.forEach((e,i)=>{
    const d=el('details'), summary=el('summary',e.step);
    if(e.ms)summary.append(el('small',e.ms+' ms'));
    d.open=i===1;
    d.append(summary,el('pre',JSON.stringify(e.detail,null,2)));
    $('trace').append(d);
  });
  $('checks').replaceChildren(el('p',r.pass?'All checks passed':'Review this outcome',r.pass?'pass':'fail'));
  r.checks.forEach(([name,ok])=>$('checks').append(el('p',(ok?'✓  ':'✕  ')+name,ok?'':'fail')));
  $('checks').append(el('small','Checks use the known outcome of each fictional case.'));
}
$('policy').onchange=render;
const inputs=[...document.querySelectorAll('.rates input')];
function estimate(){
  const [a,b,c,d]=inputs.map(n=>n.valueAsNumber);
  const usd=(a*b+c*d)/1e6;
  $('total').textContent=inputs.some(n=>!n.validity.valid)||!Number.isFinite(usd)?'Enter valid nonnegative numbers.':'$'+usd.toFixed(5)+' / call · $'+(usd*1000).toFixed(2)+' / 1,000 calls';
}
inputs.forEach(n=>n.oninput=estimate);
const results=$('results');
$('suite').setAttribute('aria-expanded','false');
$('suite').setAttribute('aria-controls','results');
$('suite').onclick=()=>{
  results.hidden=!results.hidden;
  $('suite').setAttribute('aria-expanded',!results.hidden);
  $('suite').textContent=results.hidden?'Compare policies ↗':'Hide comparison ↑';
  if(results.hidden)return;
  const table=el('table');
  const header=table.createTHead().insertRow();
  for(const label of ['Test case','HTTP status only','Verify booking'])header.append(el('th',label));
  const score=[0,0];
  for(const c of lab.cases){
    const row=table.insertRow();
    row.append(el('th',c.title));
    for(const [i,strict] of [false,true].entries()){
      const r=lab.run(c,strict);
      score[i]+=Number(r.pass);
      row.append(el('td',r.action+(r.pass?' ✓':' ✕'),r.pass?'':'bad'));
    }
  }
  const end=table.insertRow();
  end.append(el('th','Cases passed'),...score.map(n=>el('td',n+' / '+lab.cases.length)));
  results.replaceChildren(table,el('p','A case passes when every check passes. These six examples illustrate specific failure modes and do not measure production accuracy.'));
};
inspect(0);
estimate();
render();

content.books.forEach((b,i) => {
  const row=el('article',undefined,'book'), details=el('div',undefined,'book-details');
  if(b.cover && safeURL(b.cover)){const img=el('img',undefined,'book-cover');img.src=safeURL(b.cover);img.alt=`${b.title} by ${b.author} — book cover`;img.loading='lazy';row.append(img);}
  details.append(el('span',String(i+1).padStart(2,'0'),'book-num'),el('h4',b.title),el('p',b.author,'book-author'));
  if(b.note) details.append(el('p',b.note,'book-note'));
  row.append(details);document.querySelector('#books').append(row);
});
const gallery=el('div',undefined,'photo-grid');
content.places.forEach(p => { const figure=el('figure',undefined,'photo'); if(p.image && safeURL(p.image)){ const img=el('img'); img.src=safeURL(p.image); img.alt=p.name; img.loading='lazy'; if(p.orientation==='sideways'){const frame=el('div',undefined,'photo-rotate-frame');frame.append(img);figure.append(frame);}else{figure.classList.add('photo-portrait');figure.append(img);} }else{const empty=el('div',undefined,'photo-empty'); empty.append(el('b','＋'),el('span','A moment to keep')); figure.append(empty);} figure.append(el('figcaption',p.caption ? `${p.name} / ${p.caption}` : p.name));gallery.append(figure); });
document.querySelector('#places').append(gallery);
const videoSlot=document.querySelector('#video-slot');
if(content.drummingVideo && safeURL(content.drummingVideo)){const v=el('video');v.controls=true;v.playsInline=true;v.preload='metadata';v.src=safeURL(content.drummingVideo);v.setAttribute('aria-label',content.videoCaption);videoSlot.append(v,el('p',content.videoCaption,'small'));}else{const empty=el('div',undefined,'video-empty'); empty.append(el('div','Ⅱ','disc'),el('p','FROM BEHIND THE KIT'),el('small','A drumming video is on its way.'));videoSlot.append(empty);}
