// Run with Node 24+ behind HTTPS in production. Only serve public assets.
const {createServer}=require('node:http');
const {DatabaseSync}=require('node:sqlite');
const {randomUUID}=require('node:crypto');
const {readFileSync}=require('node:fs');
const {join,extname}=require('node:path');
const services={OIL:'Oil change',TIRE:'Tire rotation',BRAKE:'Brake inspection'};
function times(now=new Date()){
  const d=new Date(now);
  d.setUTCDate(d.getUTCDate()+((5-d.getUTCDay()+7)%7||7));
  return [18,19,21].map(h=>{d.setUTCHours(h,0,0,0);return d.toISOString()});
}
function createDesk(path=':memory:',env={}){
  const db=new DatabaseSync(path);
  db.exec(`CREATE TABLE IF NOT EXISTS bookings(
    owner TEXT, slot TEXT, service TEXT, id TEXT UNIQUE, PRIMARY KEY(owner,slot))`);
  const list=db.prepare('SELECT slot,service,id FROM bookings WHERE owner=? ORDER BY slot');
  const save=db.prepare('INSERT OR IGNORE INTO bookings VALUES(?,?,?,?)');
  function book(owner,args){
    const {slot,service}=args;
    if(!times().includes(slot)||typeof service!=='string'||!Object.hasOwn(services,service))return {outcome:'invalid_request'};
    const inserted=save.run(owner,slot,service,randomUUID()).changes;
    const record=list.all(owner).find(r=>r.slot===slot);
    if(record.service!==service)return {outcome:'slot_taken'};
    return {outcome:inserted?'confirmed':'already_booked',record};
  }
  const voice=env.RETELL_VOICE_PUBLIC_KEY && env.RETELL_AGENT_ID && env.RETELL_TOOL_SECRET?.length>=32;
  const server=createServer(async(req,res)=>{
    function send(data,status=200){
      res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
      res.end(JSON.stringify(data));
    }
    try{
      const url=new URL(req.url,'http://localhost');
      const p=url.pathname;
      if(!p.startsWith('/api/')){
        const file=p==='/'?'index.html':p.slice(1);
        if(!/^((build-log\/)?index\.html|(style|kit|playground)\.css|(engine|content|app|desk|portfolio|drums)\.js|media\/[\w.-]+\.(png|jpg|jpeg|mp4))$/i.test(file))return send({},404);
        const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.mp4':'video/mp4','.png':'image/png'};
        const data=readFileSync(join(__dirname,file));
        res.writeHead(200,{'Content-Type':mime[extname(file).toLowerCase()]||'image/jpeg'});
        return res.end(data);
      }
      const tool=p==='/api/retell';
      if(tool&&(!voice||req.headers.authorization!=='Bearer '+env.RETELL_TOOL_SECRET))return send({},403);
      if(!tool&&req.headers['sec-fetch-site']==='cross-site')return send({},403);
      db.prepare('DELETE FROM bookings WHERE slot < ?').run(new Date().toISOString());
      let cookie=req.headers.cookie?.match(/(?:^|; *)desk=([a-f0-9-]{36})(?:;|$)/)?.[1];
      if(!cookie&&!tool){
        cookie=randomUUID();
        res.setHeader('Set-Cookie','desk='+cookie+'; Path=/api; SameSite=Strict; HttpOnly; Max-Age=604800'+(env.SECURE_COOKIE==='1'?'; Secure':''));
      }
      const owner='web:'+cookie+':'+(url.searchParams.get('scope')==='hills'?'hills':'coast');
      if(req.method==='GET'&&p==='/api/desk')return send({
        model:env.ALLOW_WEB_LLM==='1' && !!env.OPENAI_API_KEY,times:times(),records:list.all(owner),voice:voice?{key:env.RETELL_VOICE_PUBLIC_KEY,agent:env.RETELL_AGENT_ID}:null
      });
      if(req.method!=='POST'||!['/api/book','/api/retell','/api/intent'].includes(p))return send({},404);
      if(!req.headers['content-type']?.startsWith('application/json'))return send({},415);
      let buf='';
      req.setEncoding('utf8');
      for await(const part of req){buf+=part;if(buf.length>262144)return send({},413)}
      const body=JSON.parse(buf);
      if(p==='/api/intent'||(tool&&body?.args?.action==='interpret')){
        if(tool&&(!body.call?.call_id||body.call.agent_id!==env.RETELL_AGENT_ID))return send({},403);
        const text=tool?body.args.intent:body?.intent;
        const scope=tool?(env.DEMO_DEALER||'coast'):body?.scope;
        if(!tool&&!owner.endsWith(':'+scope))return send({},400);
        const model=tool||env.ALLOW_WEB_LLM==='1'?env:{};
        try{
          const used=list.all(tool?'call:'+body.call.call_id:owner).map(r=>r.slot);
          const result=await require('./intent').interpret(text,scope,times().filter(t=>!used.includes(t)),model);
          return send(result,result.error?400:200);
        }catch{return send({error:'Could not interpret request. Ask for clarification.'},503)}
      }
      if(tool){
        const id=body?.call?.call_id;
        if(!id||body.call.agent_id!==env.RETELL_AGENT_ID)return send({},403);
        const scope='call:'+id;
        const args=body.args||{};
        if(args.action==='list')return send({services,timesUTC:times(),bookings:list.all(scope),timezone:'America/Los_Angeles'});
        if(args.action==='book')return send(book(scope,args));
        return send({outcome:'invalid_request'},400);
      }
      const result=book(owner,body||{});
      send({...result,records:list.all(owner)},result.outcome==='slot_taken'?409:result.outcome==='invalid_request'?400:result.outcome==='confirmed'?201:200);
    }catch(e){send({error:'Request failed'},e instanceof SyntaxError?400:500)}
  });
  server.on('close',()=>db.close());
  return server;
}
if(require.main===module)createDesk(process.env.DB_PATH||join(require('node:os').tmpdir(),'ethan-portfolio-desk.sqlite'),process.env).listen(Number(process.env.PORT||8395),process.env.HOST||'127.0.0.1');
module.exports={createDesk};
