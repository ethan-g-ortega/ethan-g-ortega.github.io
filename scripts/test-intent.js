const {interpret}=require('../intent');
const assert=require('node:assert/strict');
(async()=>{
 const times=['2026-12-18T18:00:00.000Z','2026-12-18T21:00:00.000Z'];
 const msg='I need my tires rotated Friday morning';
 const a=await interpret(msg,'coast',times,{});
 assert.deepEqual(a.slots,[times[0]]);
 assert.equal(a.payload.opcode,'ROT');
 const b=await interpret(msg,'hills',times,{});
 assert.equal(b.payload.services[0],203);
 assert.ok((await interpret('Oil change','coast',times,{})).clarify.includes('day'));
 const mock=async(url,opts)=>{
   assert.equal(JSON.parse(opts.body).input,msg);
   assert(!opts.body.includes('C-125'));
   return {ok:true,json:async()=>({output:[{content:[{type:'output_text',text:JSON.stringify({...a.intent,store:'override'})}]}]})};
 };
 const model=await interpret(msg,'coast',times,{OPENAI_API_KEY:'test'},mock);
 assert.equal(model.payload.store_id,'CA-8');
 assert.deepEqual(model.intent,a.intent);
 console.log('Routing, clarification and mock structured extraction passed.');
})();
