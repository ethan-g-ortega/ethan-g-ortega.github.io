'use strict';
const menu=document.querySelector('.menu');
function setMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  menu.textContent=open?'Close':'Menu';
  $('nav').classList.toggle('open',open);
}
menu.onclick=()=>setMenu(!$('nav').classList.contains('open'));
document.querySelector('header').addEventListener('click',e=>{if(e.target.closest('a')) setMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && $('nav').classList.contains('open')) { setMenu(false);menu.focus(); }
});
const flip=$('flip'), caption=document.querySelector('.caption');
flip.onclick=caption.onclick=()=>{
  const reverse=flip.getAttribute('aria-pressed')!=='true';
  flip.setAttribute('aria-pressed',String(reverse));
  flip.setAttribute('aria-label','Flip the record to side '+(reverse?'A':'B'));
  caption.textContent=reverse?'Back to A':'Flip to side B';
  caption.nextElementSibling.hidden=!reverse;
};
$('email').textContent=content.email+' ↗';
$('email').href='mailto:'+content.email;

content.career.forEach((job,i)=>{
  const role=el('details',undefined,'role');
  const head=el('summary');
  const icon=el('span',undefined,'monogram');
  icon.setAttribute('aria-hidden','true');
  icon.innerHTML=i
    ? '<svg viewBox="0 0 40 40"><path d="M20 0Q22 18 40 20Q22 22 20 40Q18 22 0 20Q18 18 20 0Z" fill="currentColor"/></svg>'
    : '<svg viewBox="0 0 40 40"><path d="M6 22v-5m7-6v17m7-23v30m7-22v14m7-9v4" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/></svg>';
  const position=el('span',undefined,'position');
  position.append(el('strong',job.company),el('span',job.role));
  head.append(icon,position,el('span',job.dates.split(' · ')[0],'dates'),el('span','+','toggle'));
  const body=el('div',undefined,'work-description');
  body.append(el('p',job.summary));
  const stats=el('div',undefined,'metrics');
  for(const [value,label] of job.metrics){
    const stat=el('div');stat.append(el('strong',value),el('span',label));stats.append(stat);
  }
  if(job.metrics.length) body.append(stats);
  const list=el('ul');
  for(const [,description] of job.highlights) list.append(el('li',description));
  body.append(list,el('p',job.stack,'stack'));
  role.open=i===0;
  role.append(head,body);
  $('roles').append(role);
});
const study=$('study');
const studies = [...document.querySelectorAll('[data-case]')];
function syncStudy() {
  if (location.hash === '#evaluations') {
    location.replace('model-evaluation/');
    return;
  }
  const link = studies.find(item => item.hash === location.hash);
  if (!link) {
    if (study.open) study.close();
    return;
  }
  const story = study.querySelector('article');
  story.replaceChildren($(link.dataset.case).content.cloneNode(true));
  story.querySelector('h2').id = 'story-title';
  study.setAttribute('aria-labelledby','story-title');
  if (!study.open) study.showModal();
  story.scrollTop = 0;
}
study.addEventListener('close', () => {
  const link = studies.find(item => item.hash === location.hash);
  if (link && !study.open) {
    history.replaceState(null, '', '#cases');
    link.focus({preventScroll:true});
    $('cases').scrollIntoView();
  }
});
study.onclick = event => {
  const box = study.getBoundingClientRect();
  if (event.target === study && (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom)) study.close();
};
window.addEventListener('hashchange', syncStudy);
syncStudy();
