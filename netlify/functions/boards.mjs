// Opt-in, unverified guest results. No account, room ID, replay or user text.
// Only a weekly pseudonym, ride and finish are indexed. Write immutable results
// so concurrent finishes never overwrite each other. Aggregate on read.
import { getStore, getDeployStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';

export const config = {
  rateLimit:{windowLimit:36,windowSize:60,aggregateBy:['ip','domain']}
};
const routes={
  Bengaluru:{bridge:4920,cooke:13055,sol55:5603,bsf:6392,double:4223,east:17344,fly:10240,
    hebbal:7325,south:12185,north:12364,west:17895,airport:25631,hosur:27919,nice:38581,
    full:59787,satellite:85985,sapa:132663,concept:24000,square:1400},
  Mumbai:{marine:11870,sea:15126,'cup-sea':5428},
  Delhi:{'cup-delhi':5474,'outer-del':10990,gate:11903,'ring-del':14726},
  Kolkata:{'kol-north':5322,'kol-saltlake':5479,howrah:6146,'kol-vip':6505,'kol-newtown':7084,'kol-south':7495}
};
const courses=new Map();
for(const [city,tracks] of Object.entries(routes))for(const [id,length] of Object.entries(tracks))
  courses.set(id,{city,length});
const vehicles=['bike/sport','bike/delivery','bike/electric','bike/rapido','bike/splendor',
  'scooter/sport','auto/sport','car/sport','erickshaw/sport','bus/sport'];
const daily=['cooke','howrah','marine','gate','double','kol-north','sea','outer-del'];
const rides=[1,6,7,9,4,5,8,3];
const conditions=['Rain','Dusk','Rain','Fog','Clear','Dusk','Clear','Fog'];
// Shared with the race hub. Indexed by the number of days since epoch in IST.
const minutes=[
  ['sol55','bike','splendor','Clear'],
  ['kol-north','auto','sport','Dusk'],
  ['double','bus','sport','Rain'],
  ['howrah','bike','delivery','Clear'],
  ['bridge','bike','electric','Fog'],
  ['kol-saltlake','scooter','sport','Rain'],
  ['bsf','bike','sport','Clear'],
  ['kol-vip','bike','rapido','Dusk']
];
// Keep each invitation out of URLs on the server, the public ranking index and replies.
const validGroup=key=>typeof key==='string'&&/^[0-9a-f]{32}$/.test(key);
const crewPrefix=(group,day)=>'private-'+day+'-'+createHash('sha256').update('crew/'+group).digest('hex')+'-';
const weekly=week=>week%2?['bridge','howrah','gate']:['double','kol-vip','marine'];
const paints='Amber Aero Turbo Bold Neon Swift Urban Solar Blue Gold Jade Royal Ruby Nova Rapid Wild'.split(' ');
const totems='Kite Cobra Lynx Tiger Falcon Fox Myna Wolf Eagle Yak Panda Lion Gecko Rhino Hare Viper'.split(' ');
const nickname=id=>paints[parseInt(id[0],16)]+' '+totems[parseInt(id[1],16)]+' '+id.slice(2,6).toUpperCase();
const headers={
  'Cache-Control':'private,no-store','Content-Type':'application/json',
  'X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer'
};
const reply=(status,body={})=>new Response(JSON.stringify(body),{status,headers});
const valid=(id,cs)=>courses.has(id)&&Number.isSafeInteger(cs)&&cs>=Math.round(courses.get(id).length*.72)&&cs<=1800000;
function resultKey(body,day,week){
  if(!body||typeof body!=='object'||Array.isArray(body))return;
  const {route,cs,penalty,ride,variant,secret,kind,event,weather,traffic}=body;
  const fields=['route','cs','penalty','ride','variant','secret','kind','event','weather','traffic'];
  if(kind==='minute'&&Object.hasOwn(body,'group')){
    if(!validGroup(body.group))return;
    fields.push('group')
  }
  if(Object.keys(body).length!==fields.length || !fields.every(f=>Object.hasOwn(body,f)))return;
  if(!valid(route,cs)||!Number.isSafeInteger(penalty)||penalty<0||!valid(route,cs-100*penalty))return;
  if(typeof secret!=='string'||!/^[0-9a-f]{32}$/.test(secret)||typeof ride!=='string'||typeof variant!=='string')return;
  const car=vehicles.indexOf(ride+'/'+variant);
  if(car<0||!conditions.includes(weather)||!['Heavy','Normal'].includes(traffic))return;
  let bucket='t';
  if(kind==='minute'){
    const [course,type,model,sky]=minutes[day%minutes.length];
    if(event!==day||route!==course||ride!==type||variant!==model||weather!==sky||traffic!=='Heavy')return;
    bucket='m'+day
  }else if(kind==='daily'){
    if(event!==day||daily[day%8]!==route||car!==rides[day%8]||weather!==conditions[day%8]||traffic!=='Heavy')return;
    bucket='d'+day
  }else if(kind==='weekly'){
    if(event!==week||!weekly(week).includes(route)||car!==0||weather!=='Clear'||traffic!=='Normal')return;
    bucket='w'
  }else if(kind!=='track'||event!==0)return;
  const id=createHash('sha256').update(week+'/'+secret).digest('hex').slice(0,24);
  return [route,cs,car,id,bucket].join('.')
}
async function standings(store,prefix,track,kind,day){
  const leaders=new Map(),scores=new Map();
  let pages=0,partial=false;
  for await(const {blobs} of store.list({prefix,paginate:true})){
    if(++pages>8){partial=true;break}
    for(const {key} of blobs){
      const [route,time,car,id,bucket]=key.slice(prefix.length).split('.');
      const cs=Number(time),model=vehicles[Number(car)];
      if(!model||!valid(route,cs)||!/^[a-f0-9]{24}$/.test(id))continue;
      // One best speed per guest per city. No benefit from reposting a time.
      const {city,length}=courses.get(route),points=Math.min(1000,Math.round(720*length/cs));
      if(!scores.has(city))scores.set(city,new Map());
      const drivers=scores.get(city);
      drivers.set(id,Math.max(points,drivers.get(id)||0));
      if(route!==track||kind==='track'&&bucket?.startsWith('m')||kind==='minute'&&bucket!=='m'+day||kind==='daily'&&bucket!=='d'+day||kind==='weekly'&&bucket!=='w')continue;
      if(leaders.has(id)&&leaders.get(id).cs<=cs)continue;
      const [ride,variant]=model.split('/');
      leaders.set(id,{name:nickname(id),ride,variant,cs})
    }
  }
  const rows=[...leaders.values()].sort((a,b)=>a.cs-b.cs||a.name.localeCompare(b.name)).slice(0,10);
  const cities=[...scores].map(([city,drivers])=>({city,points:[...drivers.values()].reduce((a,b)=>a+b,0)}))
    .sort((a,b)=>b.points-a.points);
  return {rows,cities,partial}
}
// The cup counts public track finishes only, before the top-ten cutoff. A
// guest can qualify for both cities, but only once per city in each IST week.
async function cupTrack(store,weekPrefix,route,vehicle){
  const prefix=weekPrefix+route+'.',model=String(vehicles.indexOf(vehicle));
  const guests=new Set();
  let best=null,pages=0;
  for await(const {blobs} of store.list({prefix,paginate:true})){
    // Never report a winner from an incomplete scan.
    if(++pages>8)throw Error('Incomplete cup results');
    for(const {key} of blobs){
      if(!key.startsWith(prefix))continue;
      const parts=key.slice(prefix.length).split('.');
      const [time,car,id,bucket]=parts,cs=Number(time);
      if(parts.length!==4||bucket!=='t'||car!==model||!/^[a-f0-9]{24}$/.test(id)
        ||!valid(route,cs)||String(cs)!==time)continue;
      if(best===null||cs<best)best=cs;
      if(cs<6000)guests.add(id)
    }
  }
  return {count:guests.size,best}
}
export default async function boards(req){
  if(!['GET','POST'].includes(req.method))return reply(405);
  const url=new URL(req.url),origin=req.headers.get('origin'),site=req.headers.get('sec-fetch-site');
  if(origin&&origin!==url.origin&&!(origin==='null'&&site==='same-origin'))return reply(403);
  if(site&&site!=='same-origin'&&site!=='none')return reply(403);
  const day=Math.floor((Date.now()+19800000)/86400000),week=Math.floor((day+3)/7);
  let prefix='r100-'+week+'-',isCrew=false;
  let suffix,route,kind;
  if(req.method==='POST'){
    if((origin!==url.origin&&site!=='same-origin')||req.headers.get('x-gully-run')!=='100')return reply(403);
    if(req.headers.get('content-type')?.split(';')[0]!=='application/json')return reply(415);
    if(Number(req.headers.get('content-length'))>512)return reply(413);
    try{
      const raw=await req.arrayBuffer();
      if(raw.byteLength>512)return reply(413);
      const body=JSON.parse(new TextDecoder().decode(raw));
      if(body.kind==='friends'){
        const today=minutes[day%minutes.length][0];
        if(!validGroup(body.group)||body.route!==today||Object.keys(body).length!==3)return reply(400);
        isCrew=true;kind='minute';route=today;prefix=crewPrefix(body.group,day)
      }else{
        suffix=resultKey(body,day,week);
        if(!suffix)return reply(400);
        if(body.group)prefix=crewPrefix(body.group,day)
      }
    }catch{return reply(400)}
  }else{
    route=url.searchParams.get('route');kind=url.searchParams.get('kind')||'track';
    if(kind==='citycup'){
      if(url.searchParams.size!==1)return reply(400)
    }else if(!courses.has(route)||!['track','daily','weekly','minute'].includes(kind))return reply(400)
  }
  try{
    const scope=process.env.CONTEXT;
    const open=scope&&scope!=='production'?getDeployStore:getStore;
    const store=open('gully-guest-times-v1',{consistency:'strong'});
    if(suffix){
      await store.set(prefix+suffix,'1',{onlyIfNew:true});
      return reply(200,{ok:true})
    }
    if(kind==='citycup'){
      const [blr,kol,mum,del]=await Promise.all([
        cupTrack(store,prefix,'sol55','bike/splendor'),
        cupTrack(store,prefix,'kol-north','auto/sport'),
        cupTrack(store,prefix,'cup-sea','car/sport'),
        cupTrack(store,prefix,'cup-delhi','bike/electric')
      ]);
      return reply(200,{week,blr,kol,mum,del})
    }
    const board=await standings(store,prefix,route,kind,day);
    if(isCrew)board.cities=[];
    return reply(200,board);
  }catch{return reply(503)}
}
