(async()=>{
  if(!/^https?:$/.test(location.protocol))return;
  const find=id=>document.getElementById(id);
  const form=find('reserve');
  const scope=new URLSearchParams(location.search).get('scope')==='hills'?'hills':'coast';
  const api=path=>'/api/'+path+'?scope='+scope;

  const slot=form.elements.slot;
  const format=t=>new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(new Date(t));
  const stamp=t=>new Date(t).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
  function show(records){
    const rows=records.map(r=>{
      const row=document.createElement('div');
      const service=form.elements.service.querySelector('option[value="'+r.service+'"]').textContent;
      row.textContent=service+' · '+format(r.slot);
      const link=document.createElement('a');
      link.textContent='Download calendar file ↓';
      const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Ethan Ortega//Demo//EN','BEGIN:VEVENT','UID:'+r.id+'@ethan-demo','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(r.slot),'DTEND:'+stamp(Date.parse(r.slot)+1800000),'SUMMARY:Demo only - '+service,'TRANSP:TRANSPARENT','END:VEVENT','END:VCALENDAR',''].join('\r\n');
      link.href='data:text/calendar;charset=utf-8,'+encodeURIComponent(ics);
      link.download='demo-'+r.id+'.ics';
      row.append(link);
      return row;
    });
    find('bookings').replaceChildren(...rows);
  }
  let data,translate;
  try{
    const response=await fetch(api('desk'));
    if(!response.ok)return;
    data=await response.json();
    data.times.forEach(t=>slot.add(new Option(format(t),t)));
    show(data.records);
    translate=find('translate');
    const panel=find('translation');
    translate.elements.scope.value=scope;
    translate.elements.intent.value=sessionStorage.getItem('demo-intent')||translate.elements.intent.value;
    sessionStorage.removeItem('demo-intent');
    translate.elements.scope.onchange=()=>{
      sessionStorage.setItem('demo-intent',translate.elements.intent.value);
      location.href='?scope='+translate.elements.scope.value+'#desk';
    };
    find('method').textContent=data.model?'OpenAI extraction · use fictional details only':'Local rule extraction · no model connected';
    let revision=0;
    translate.oninput=()=>{revision++;panel.replaceChildren()};
    translate.onsubmit=async event=>{
      event.preventDefault();
      const version=++revision;
      panel.textContent='Resolving…';
      try{
        const response=await fetch(api('intent'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(translate)))});
        const result=await response.json();
        if(version!==revision)return;
        if(!response.ok){panel.textContent=result.error;return}
        panel.replaceChildren();
        for(const [title,value] of [['Extracted fields',result.intent],['Session context',result.context],['Provider mapping',result.payload||{ask_for:result.clarify}]]){
          const item=document.createElement('div'),pre=document.createElement('pre');
          item.textContent=title;
          pre.textContent=JSON.stringify(value,null,2);
          item.append(pre);panel.append(item);
        }
        const prompt=document.createElement('p');
        prompt.textContent=result.clarify?'Clarify '+result.clarify.join(', ')+' before booking.':result.slots.length?'Select an available time, then confirm it below.':'No matching times left. Try a different window.';
        panel.append(prompt);
        for(const t of result.slots||[]){
          const use=document.createElement('button');
          use.textContent=format(t);
          use.onclick=()=>{slot.value=t;form.elements.service.value=result.intent.service;form.querySelector('button').focus();find('receipt').textContent='Selection ready. Review before reserving.'};
          panel.append(use);
        }
      }catch{if(version===revision)panel.textContent='Could not reach the scheduler.'}
    };
    if(!data.model)translate.requestSubmit();
    find('wire').textContent='Choose a slot to see the booking response.';
    find('desk').hidden=false;
    if(data.voice){
      const widget=document.createElement('script');
      widget.id='retell-widget';
      widget.src='https://dashboard.retellai.com/retell-widget-v2.js';
      Object.assign(widget.dataset,{voicePublicKey:data.voice.key,voiceAgentId:data.voice.agent,title:'Demo service desk',fabText:'Call the desk',color:'#c83020',showAiPopup:'false'});
      widget.onload=()=>find('retell').hidden=false;
      document.body.append(widget);
    }
  }catch{return}
  form.onsubmit=async e=>{
    e.preventDefault();
    form.querySelector('button').disabled=true;
    try{
      const res=await fetch(api('book'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
      const result=await res.json();
      find('wire').textContent='HTTP '+res.status+'\n'+JSON.stringify(result,null,2);
      if(result.records){show(result.records);if(!data.model)translate.requestSubmit();else translate.oninput();}
      find('receipt').textContent=({confirmed:'Demo appointment saved.',already_booked:'Already booked. The original booking was reused.',slot_taken:'That time is taken. Choose another slot.'})[result.outcome]||'Could not verify that slot. Refresh for current times.';
    }catch{find('receipt').textContent='Connection lost. Reload to check your bookings before retrying.'}
    finally{form.querySelector('button').disabled=false}
  };
})();
