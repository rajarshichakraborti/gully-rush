// One bounded, deployment-scoped rendezvous. No names, addresses, room secrets
// or race frames are stored. Every search uses a different ticket and key pair.
import { getDeployStore } from '@netlify/blobs';
import { createHash, ECDH } from 'node:crypto';

export const config={rateLimit:{windowLimit:70,windowSize:60,aggregateBy:['ip','domain']}};
const headers={'Cache-Control':'private, no-store','Content-Type':'application/json',
  'X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer'};
const reply=(status,body={})=>new Response(JSON.stringify(body),{status,headers});
const key='quick-v1000',cap=256,wait=27000,lease=9500,handshake=22000;
const hash=ticket=>createHash('sha256').update('quick-v1000:'+ticket).digest('hex');

function respond(row,id){
  if(row.left)return reply(410);
  if(!row.guest)return reply(202);
  const host=row.owner===id;
  return reply(200,{host,course:row.course,peer:host?row.guestKey:row.ownerKey})
}
async function update(action,id,pub){
  const store=getDeployStore('gully-match',{consistency:'strong'});
  // A claim changes both seats in one compare-and-set. Replaying the same
  // ticket after a lost response returns its match, never a second opponent.
  for(let attempt=0;attempt<5;attempt++){
    const entry=await store.getWithMetadata(key,{type:'json'});
    const now=Date.now(),rows=(entry?.data||[]).filter(row=>row.until>now);
    let own=rows.find(row=>row.owner===id||row.guest===id);
    if(action==='cancel'){
      if(own?.left)return reply(200);
      // Suppress a late join from an in-flight request, even if cancellation
      // arrived first. Remove the public keys as soon as either player leaves.
      if(!own&&rows.length>=cap)return reply(200);
      if(own)rows.splice(rows.indexOf(own),1);
      rows.push({owner:id,guest:own?.guest?(own.owner===id?own.guest:own.owner):null,left:true,until:now+wait});
    }else if(own){
      if(own.left||own.guest)return respond(own,id);
      if(own.until-now>lease-4000||own.until===own.limit)return reply(202);
      own.until=Math.min(now+lease,own.limit)
    }else{
      if(action!=='find')return reply(410);
      if(rows.some(r=>r.ownerKey===pub||r.guestKey===pub))return reply(409);
      own=rows.find(r=>!r.left&&!r.guest&&r.limit-now>2500);
      if(own){
        own.guest=id;own.guestKey=pub;own.course=Math.floor(now/900000)%8;
        own.until=now+handshake
      }else{
        if(rows.length>=cap)return reply(429);
        own={owner:id,ownerKey:pub,until:now+lease,limit:now+wait};
        rows.push(own)
      }
    }
    const result=await store.setJSON(key,rows,entry?{onlyIfMatch:entry.etag}:{onlyIfNew:true});
    if(result.modified)return action==='cancel'?reply(200):respond(own,id);
    await new Promise(done=>setTimeout(done,15+Math.random()*40))
  }
  return reply(503)
}
let tail=Promise.resolve(),active=0;
export default async function match(req){
  if(req.method!=='POST')return reply(405);
  if(req.headers.get('origin')!==new URL(req.url).origin||req.headers.get('x-gully-match')!=='1000')return reply(403);
  if(req.headers.get('content-type')?.split(';')[0]!=='application/json')return reply(415);
  if(Number(req.headers.get('content-length'))>512)return reply(413);
  let data;
  try{
    const bytes=await req.arrayBuffer();
    if(bytes.byteLength>512)return reply(413);
    data=JSON.parse(new TextDecoder().decode(bytes))
  }catch{return reply(400)}
  if(!data||typeof data!=='object'||Array.isArray(data))return reply(400);
  const {ticket,action,pub}=data;
  if(typeof ticket!=='string'||!/^[a-f0-9]{32}$/.test(ticket)||!['find','poll','cancel'].includes(action)||
    Object.keys(data).length!==(action==='find'?3:2))return reply(400);
  if(action==='find'){
    if(typeof pub!=='string'||!/^04[0-9a-f]{128}$/.test(pub))return reply(400);
    try{ECDH.convertKey(pub,'prime256v1','hex','hex','uncompressed')}catch{return reply(400)}
  }
  // Serialize local writers. Conditional blob writes also protect across workers.
  if(active>=32)return reply(429);
  active++;
  const task=tail.then(()=>update(action,hash(ticket),pub)).catch(()=>reply(503));
  tail=task.then(()=>{active--});
  return task
}
