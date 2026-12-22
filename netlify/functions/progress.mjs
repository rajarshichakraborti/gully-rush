import {getStore,getDeployStore} from '@netlify/blobs';
import {createHash,randomUUID} from 'node:crypto';

export const config={rateLimit:{windowLimit:16,windowSize:60,aggregateBy:['ip','domain']}};
const headers={'content-type':'application/json','cache-control':'no-store, private','referrer-policy':'no-referrer',
 'cross-origin-resource-policy':'same-origin','x-content-type-options':'nosniff'};
const reply=(status,data={})=>new Response(JSON.stringify(data),{status,headers});
const number=(v,max,fallback=0)=>Number.isInteger(v)&&v>=0&&v<=max?v:fallback;
const time=n=>Number.isFinite(n)&&n>0&&n<18000?Math.round(n*100)/100:0;
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const courses=new Set('bridge cooke sol55 bsf double east fly hebbal south north west airport hosur nice full satellite sapa concept square marine sea outer-del gate ring-del kol-north kol-saltlake howrah kol-vip kol-newtown kol-south cup-delhi cup-sea'.split(' '));
// Keep each slot small and store only game progress. Exclude plate, lobby,
// telemetry, account state, replay coordinates and arbitrary strings.
function clean(s){
 if(!s||s.version!==1||!s.driver||!s.street||!s.game||!Array.isArray(s.driver.tunes))return;
 const {game:g,driver:d,street:b}=s;
 const laps={},lengths={};
 for(const k of courses){
   const n=time(g.laps?.[k]),len=number(g.lengths?.[k],150000);
   if(len>0&&n>=len/140){laps[k]=n;lengths[k]=len}
 }
 return {version:1,game:{laps,lengths},
   street:{level:number(b.level,4),preferred:number(b.preferred,4),arcade:list(5,i=>b.arcade?.[i]===true),badges:list(4,i=>b.badges?.[i]===true)},
   driver:{day:number(d.day,100000),week:number(d.week,20000),dayBest:time(d.dayBest),minuteBest:time(d.minuteBest),
     cup:list(3,i=>time(d.cup?.[i])),...(d.finishes==null?{}:{finishes:number(d.finishes,999999)}),credits:number(d.credits,9999999,180),levels:list(5,i=>number(d.levels?.[i],3)),
     driver:number(d.driver,4),weather:['Clear','Rain','Fog','Dusk'].includes(d.weather)?d.weather:'Clear',
     tunes:list(10,i=>{const q=d.tunes[i];return {paint:number(q?.paint,9),engine:number(q?.engine,3),tyres:number(q?.tyres,3),exhaust:number(q?.exhaust,3)}})}
 }
}
export default async function progress(req){
 if(req.method!=='POST')return reply(405);
 const url=new URL(req.url),h=req.headers,origin=h.get('origin'),site=h.get('sec-fetch-site');
 if(url.search||(origin!==url.origin&&!(origin==='null'&&site==='same-origin'))||site&&site!=='same-origin'||h.get('x-gully-save')!=='200')return reply(403);
 if(h.get('content-type')!=='application/json'||Number(h.get('content-length'))>12000)return reply(400);
 let key,action,slot,revision;
 try{
   const text=await req.text();if(text.length>12000)return reply(413);
   const body=JSON.parse(text);
   if(typeof body.key!=='string'||!/^[A-Za-z0-9_-]{32}$/.test(body.key))return reply(400);
   key='save-'+createHash('sha256').update('gully-200/'+body.key).digest('hex');
   action=body.action;revision=body.revision;
   if(!['read','create','update'].includes(action))return reply(400);
   if(action!=='read'){slot=clean(body.slot);if(!slot)return reply(400)}
 }catch{return reply(400)}
 try{
   const open=process.env.CONTEXT&&process.env.CONTEXT!=='production'?getDeployStore:getStore;
   const db=open('gully-private-progress-v1',{consistency:'strong'});
   const old=action==='create'?null:await db.getWithMetadata(key,{type:'json'});
   if(action!=='create'&&!old)return reply(404);
   if(action==='read')return reply(200,old.data);
   if(action==='update'&&(!old.etag||!revision||revision!==old.data.revision))return reply(409);
   const entry={revision:randomUUID(),when:Date.now(),slot};
   const result=await db.setJSON(key,entry,old?{onlyIfMatch:old.etag}:{onlyIfNew:true});
   if(!result.modified)return reply(409);
   return reply(200,entry)
 }catch{return reply(503)}
}
