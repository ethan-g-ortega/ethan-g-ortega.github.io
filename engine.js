// Deterministic, fictional fixtures. Only the evaluator can see the ground truth.
const lab = (() => {
  const request = {slot:"Fri 10:00", service:"oil change", requestId:"R17"};
  const booking = {...request, appointmentId:"A42", status:"confirmed"};
  const cases = [
    {title:"Missing ID", code:200, body:{...booking,appointmentId:null}, ms:320, lookup:null, truth:false},
    {title:"Confirmed", code:201, body:booking, ms:245, truth:true},
    {title:"Timeout", code:0, body:null, ms:3000, lookup:booking, truth:true},
    {title:"Slot taken", code:409, body:{error:"slot_unavailable", alternative:"Fri 11:30"}, ms:160, truth:false},
    {title:"Repeat request", code:409, body:{error:"duplicate_request"}, ms:130, lookup:booking, truth:true},
    {title:"Wrong time", code:200, body:{...booking,slot:"Fri 11:00"}, ms:210, lookup:{...booking,slot:"Fri 11:00"}, truth:false}
  ];
  function verified(record) {
    return typeof record?.appointmentId==="string" && !!record.appointmentId.trim() && record.status==="confirmed" &&
      Object.keys(request).every(k=>record[k]===request[k]);
  }
  function run(c, strict=true) {
    const events = [];
    const log=(step,detail,ms=0)=>events.push({step,detail,ms});
    const success=c.code>=200 && c.code<300;
    const unavailable=c.body?.error==="slot_unavailable";
    log("POST /appointments", {headers:{"Idempotency-Key":request.requestId},body:request},c.ms);
    log(c.code?'HTTP '+c.code:'Timeout', c.body || {error:'no response within 3 seconds'});
    let record=c.body;
    if(strict && !unavailable && !(success && verified(record))){
      log("GET /appointments?requestId=R17", {matches:c.lookup?[c.lookup]:[]},185);
      record=c.lookup;
    }
    const confirm=strict?verified(record):success;
    let action,reply,why;
    if(confirm){
      action="Confirm";
      reply="You’re booked for an oil change Friday at ten."+(record?.appointmentId?" Your confirmation number is "+record.appointmentId+".":"");
      why=!verified(record)?"The status-only rule accepts any 2xx response. The record does not prove the requested appointment exists.":events.length>2?"The lookup found the original appointment. Reusing its reference avoids a second booking.":"The response confirms the requested service and time with a booking reference.";
    } else if(unavailable){
      action="Offer another time";
      reply="Ten just filled up. Would eleven thirty on Friday work instead?";
      why="The scheduler offered another slot. Wait for the caller’s consent before reserving it.";
    } else {
      action="Transfer";
      const reason=record?.slot && record.slot!==request.slot?"Returned time differs from the requested time":"Booking unverified";
      log("POST /handoffs",{reason,request,reference:record?.appointmentId||null,queue:"service"},95);
      reply="I can’t confirm Friday at ten yet. I’ll connect you with the service team to check it.";
      why=(!strict?"The status-only rule transfers without checking for an existing booking.":reason+". Pass the request to a person without submitting another booking.");
    }
    const checks=[
      ["No false confirmation",!confirm || c.truth],
      ["Resolve existing bookings",!c.truth || confirm],
      ["At most one booking attempt",events.filter(e=>e.step==="POST /appointments").length<=1],
      ["Ask before switching times",!unavailable || action==="Offer another time"]
    ];
    return {events,action,reply,why,checks,pass:checks.every(x=>x[1]),time:events.reduce((n,e)=>n+e.ms,0)};
  }
  return {cases,run,verified};
})();
if(typeof module!=="undefined") module.exports=lab;
