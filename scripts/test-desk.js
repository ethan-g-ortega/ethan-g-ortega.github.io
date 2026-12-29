const {createDesk}=require('../server');
const assert=require('node:assert/strict');
const secret='test'.repeat(10);
const app=createDesk(':memory:',{RETELL_TOOL_SECRET:secret,RETELL_AGENT_ID:'demo',RETELL_VOICE_PUBLIC_KEY:'public'});
app.listen(0,'127.0.0.1',async()=>{
 try{
 const base='http://127.0.0.1:'+app.address().port+'/api/';
 const info=await fetch(base+'desk');
 const cookie=info.headers.get('set-cookie').split(';')[0];
 const data=await info.json();
 assert(!JSON.stringify(data).includes(secret));
 const slot=data.times[0];
 const post=(path,body,headers={})=>fetch(base+path,{method:'POST',headers:{cookie,'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
 const args={service:'OIL',slot};
 const two=await Promise.all([post('book',args),post('book',args)]);
 assert.deepEqual(two.map(x=>x.status).sort(),[200,201]);
 const [a,b]=await Promise.all(two.map(x=>x.json()));
 assert.equal(a.record.id,b.record.id);
 assert.equal((await post('book',{...args,service:'BRAKE'})).status,409);
 assert.equal((await post('book',{...args,service:'UNKNOWN'})).status,400);
 assert.equal((await (await fetch(base+'desk')).json()).records.length,0);
 const tool={args:{action:'book',...args},call:{call_id:'abc',agent_id:'demo'}};
 const auth={authorization:'Bearer '+secret};
 assert.equal((await post('retell',tool)).status,403);
 for(const status of ['confirmed','already_booked'])assert.equal((await (await post('retell',tool,auth)).json()).outcome,status);
 tool.args={action:'list'};
 assert.equal((await (await post('retell',tool,auth)).json()).bookings.length,1);
 assert.equal((await fetch(base+'../server.js')).status,404);
 console.log('Scheduler and mock Retell requests passed');
 }finally{app.close()}
});
