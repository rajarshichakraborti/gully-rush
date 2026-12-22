// Daily counters only. Counter shards are never keyed by a player or client.
// Anonymous writes can be fabricated. These are directional estimates only.
import {getStore,getDeployStore} from '@netlify/blobs';
import {createHash, timingSafeEqual, randomInt} from 'node:crypto';

export const config={rateLimit:{windowLimit:40,windowSize:60,aggregateBy:['ip','domain']}};
const digest=process.env.GULLY_METRICS_TOKEN_SHA256;
const headers={'Cache-Control':'private, no-store','Content-Type':'application/json',
  'X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin',
  'Referrer-Policy':'no-referrer'};
const reply=(status,body={})=>new Response(JSON.stringify(body),{status,headers});
const courses=new Set(('bridge cooke sol55 bsf double east fly hebbal south north west airport hosur nice full satellite sapa concept square marine sea outer-del gate ring-del kol-north kol-saltlake howrah kol-vip kol-newtown kol-south cup-delhi cup-sea').split(' '));
const vehicles=new Set('bike/sport bike/delivery bike/electric bike/rapido bike/splendor scooter auto car erickshaw bus'.split(' '));
const modes=new Set('quick minute wrongway delivery elimination escape autos boss daily weekly career online sprint challenge split solo'.split(' '));
const players=new Set('unknown first replay yesterday returning'.split(' '));
const sources=new Set('x wa ig yt reddit vibegamer openplayer loveaigame promoteindex indieradar citycup arcadeindex just1more yokily gggames krillionverse playlin ottersplay pwastore pwadirectory avatarplay pwalive copy share direct unknown'.split(' '));
const range=(n,low,high)=>Number.isSafeInteger(n)&&n>=low&&n<=high;

function valid(body,today){
  if(!body || typeof body!=='object' || Array.isArray(body))return false;
  const {kind,player,course,mode,vehicle,day,collisions,pedestrians,fps,stalls}=body;
  // Pre-attribution versions still report races without a source field.
  const tagged=Object.hasOwn(body,'source');
  if(tagged && ((kind!=='start' && kind!=='finish') || !sources.has(body.source)))return false;
  const n=Object.keys(body).length-Number(tagged);
  if(kind==='error')return n===1;
  if(!range(day,today-1,today+1)||!courses.has(course)||!modes.has(mode)||!vehicles.has(vehicle))return false;
  if(kind==='start')return n===6&&players.has(player);
  return n===9 && ['finish','quit','out'].includes(kind) && range(collisions,0,999)
    && range(pedestrians,0,999) && range(fps,0,240) && range(stalls,0,100)
}
function add(counters,key,value=1){counters[key]=(counters[key]||0)+value}
function count(counters,row){
  add(counters,row.kind);
  if(row.kind==='error')return;
  if(row.kind==='start'||row.kind==='finish'){
    for(const dim of ['course','vehicle','mode'])add(counters,dim+'.'+row.kind+'.'+row[dim]);
    if(row.source)add(counters,'source.'+row.kind+'.'+row.source);
  }
  if(row.kind==='start'){add(counters,'player.'+row.player);return}
  add(counters,'collisions',row.collisions);
  add(counters,'pedestrians',row.pedestrians);
  if(row.fps){
    add(counters,'samples');add(counters,'fps',row.fps);add(counters,'stalls',row.stalls);
    if(row.fps<45)add(counters,'lowFps')
  }
}
// A rolling ring keeps writes and reads bounded. Keep an extra day so the
// dashboard can estimate next-day returns from the previous day's starts.
const shards=2;
const key=(day,shard)=>'v200-'+(day%29)+'-'+shard;
// Serialize writers in the same worker. Across workers, ETags and retries
// protect against stale updates without a globally shared process lock.
const tails=new Map();
async function increment(store,day,row){
  const id=key(day,randomInt(shards));
  const task=(tails.get(id)||Promise.resolve()).catch(()=>{}).then(()=>change(store,id,day,row));
  tails.set(id,task);
  try{return await task}finally{if(tails.get(id)===task)tails.delete(id)}
}
async function change(store,id,day,row){
  for(let i=0;i<8;i++){
    const old=await store.getWithMetadata(id,{type:'json'});
    if(old&&!old.etag)return false;
    const counters=old?.data?.day===day?old.data.counters:{};
    count(counters,row);
    const options=old?{onlyIfMatch:old.etag}:{onlyIfNew:true};
    const result=await store.setJSON(id,{day,counters},options);
    if(result.modified)return true;
    await new Promise(resolve=>setTimeout(resolve,randomInt(10,40)*(1+i)))
  }
  return false
}
async function report(store,today,days){
  const rows=Array.from({length:days+1},(_,i)=>({day:today-days+i,counters:{}}));
  const queue=rows.flatMap(row=>Array.from({length:shards},(_,i)=>[row,key(row.day,i)]));
  async function worker(){
    while(queue.length){
      const [row,id]=queue.pop(),v=await store.get(id,{type:'json'});
      if(v?.day===row.day){
        for(const [k,n] of Object.entries(v.counters))add(row.counters,k,n)
      }
    }
  }
  await Promise.all(Array.from({length:6},worker));
  return rows
}
function authorized(req){
  if(!digest || !/^[a-f0-9]{64}$/.test(digest))return false;
  const token=req.headers.get('authorization')||'';
  if(!/^Bearer [0-9a-f]{64}$/.test(token))return false;
  const supplied=createHash('sha256').update(token.slice(7)).digest();
  return timingSafeEqual(supplied,Buffer.from(digest,'hex'))
}
export default async function metrics(req){
  const url=new URL(req.url);
  const today=Math.floor((Date.now()+19800000)/86400000);
  let row,days;
  if(req.method==='GET'){
    if(!authorized(req))return reply(401);
    days=Number(url.searchParams.get('days')||7);
    if(![1,7,28].includes(days))return reply(400)
  }else if(req.method==='POST'){
    const origin=req.headers.get('origin'),site=req.headers.get('sec-fetch-site');
    if((origin!==url.origin&&!(origin==='null'&&site==='same-origin')) ||
      (site&&site!=='same-origin')||req.headers.get('x-gully-stats')!=='200' ||
      req.headers.get('dnt')==='1'||req.headers.get('sec-gpc')==='1')return reply(403);
    if(req.headers.get('content-type')?.split(';')[0]!=='application/json')return reply(415);
    if(Number(req.headers.get('content-length'))>256)return reply(413);
    try{
      const raw=await req.arrayBuffer();
      if(raw.byteLength>256)return reply(413);
      row=JSON.parse(new TextDecoder().decode(raw))
    }catch{return reply(400)}
    if(!valid(row,today))return reply(400)
  }else return reply(405);
  try{
    const scope=process.env.CONTEXT;
    const open=scope&&scope!=='production'?getDeployStore:getStore;
    const store=open('gully-aggregate-v1',{consistency:'strong'});
    if(row)return await increment(store,Math.min(today,row.day||today),row)?reply(200,{ok:true}):reply(503);
    return reply(200,{rows:await report(store,today,days)})
  }catch{return reply(503)}
}
