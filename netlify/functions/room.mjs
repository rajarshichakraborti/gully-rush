// Single-use handshake. Race frames and scores never go through this endpoint.
import { getDeployStore } from '@netlify/blobs';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

export const config = {
  rateLimit: { windowLimit: 110, windowSize: 60, aggregateBy: ['ip','domain'] }
};
const lifetime = 180000, cap = 16384, hex = /^[0-9a-f]{32}$/;
const headers = {
  'Cache-Control':'private, no-store',
  'Content-Type':'application/json',
  'X-Content-Type-Options':'nosniff',
  'Cross-Origin-Resource-Policy':'same-origin',
  'Referrer-Policy':'no-referrer'
};
const reply = (status,body={}) => new Response(JSON.stringify(body),{headers,status});
const digest = value => createHash('sha256').update(value).digest();
const keyFor = id => digest('room:'+id).toString('hex');

// The invitation secret never appears in the key or value of a stored blob.
// Bind the room's random 128-bit secret to one purpose per key.
function seal(id,type,sdp){
  const iv=randomBytes(12);
  const cipher=createCipheriv('aes-256-gcm',digest(type+':'+id),iv);
  return Buffer.concat([iv,cipher.update(sdp,'utf8'),cipher.final(),cipher.getAuthTag()]).toString('base64');
}
function open(id,type,value){
  const data=Buffer.from(value,'base64');
  const cipher=createDecipheriv('aes-256-gcm',digest(type+':'+id),data.subarray(0,12));
  cipher.setAuthTag(data.subarray(-16));
  return Buffer.concat([cipher.update(data.subarray(12,-16)),cipher.final()]).toString('utf8');
}
function description(sdp){
  if(typeof sdp!=='string'||sdp.length>12000||!/^[\x20-\x7e\r\n]+$/.test(sdp))return false;
  const lines=sdp.trim().split(/\r?\n/);
  const media=lines.filter(l=>l.startsWith('m='));
  return lines[0]==='v=0'&&lines.length<=110&&lines.every(l=>l.length<620)&&
    media.length===1&&/^m=application \d+ (?:UDP\/)?DTLS\/SCTP (?:webrtc-datachannel|\d+)$/i.test(media[0])&&
    lines.some(l=>l.startsWith('a=fingerprint:'))&&lines.some(l=>l.startsWith('a=ice-ufrag:'))&&
    lines.some(l=>l.startsWith('a=ice-pwd:'))&&lines.some(l=>l.startsWith('a=candidate:'));
}
export default async function room(req){
  if(req.method!=='POST')return reply(405);
  const origin=req.headers.get('origin'),site=req.headers.get('sec-fetch-site');
  if((origin&&origin!==new URL(req.url).origin)||(site&&site!=='same-origin'&&site!=='none'))return reply(403);
  if(req.headers.get('content-type')?.split(';')[0]!=='application/json')return reply(415);
  if(Number(req.headers.get('content-length'))>cap)return reply(413);
  let data;
  try{
    const bytes=await req.arrayBuffer();
    if(bytes.byteLength>cap)return reply(413);
    data=JSON.parse(new TextDecoder().decode(bytes));
  }catch{return reply(400)}
  if(!data||typeof data!=='object')return reply(400);
  const {action,id,secret,sdp}=data;
  if(typeof id!=='string'||!hex.test(id)||!['create','offer','answer','poll','close'].includes(action))return reply(400);
  const host=['create','poll','close'].includes(action),write=['create','answer'].includes(action);
  if(host&&(typeof secret!=='string'||!hex.test(secret)))return reply(400);
  if(write&&!description(sdp))return reply(400);
  if(Object.keys(data).length!==2+Number(host)+Number(write))return reply(400);
  const key=keyFor(id),owner=host?digest('host:'+secret).toString('hex'):'';
  try{
    const store=getDeployStore('gully-rooms',{consistency:'strong'});
    if(action==='create'){
      const value={expires:Date.now()+lifetime,owner,offer:seal(id,'offer',sdp)};
      const {modified}=await store.setJSON(key,value,{onlyIfNew:true});
      if(modified)return reply(201);
      // A retry following a dropped response may repeat creation safely.
      const old=await store.get(key,{type:'json'});
      return reply(old?.owner===owner&&old.expires>Date.now()?200:409);
    }
    const entry=await store.getWithMetadata(key,{type:'json'});
    if(!entry)return reply(action==='offer'?202:410);
    const value=entry.data;
    if(value.expires<=Date.now()){await store.delete(key);return reply(410)}
    if(host&&value.owner!==owner)return reply(403);
    if(action==='close'){
      await store.delete(key);return reply(200);
    }
    if(action==='poll')return value.answer?reply(200,{sdp:open(id,'answer',value.answer)}):reply(202);
    if(action==='offer')return value.answer?reply(409):reply(200,{sdp:open(id,'offer',value.offer)});
    if(value.answer)return reply(open(id,'answer',value.answer)===sdp?200:409);
    const updated={expires:value.expires,owner:value.owner,answer:seal(id,'answer',sdp)};
    const result=await store.setJSON(key,updated,{onlyIfMatch:entry.etag});
    return reply(result.modified?200:409);
  }catch{return reply(503)}
}
