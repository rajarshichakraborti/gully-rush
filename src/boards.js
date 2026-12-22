/* Times stay on this device unless the player explicitly posts a finish. */
(()=>{
 'use strict';
 const endpoint='/.netlify/functions/boards',storeKey='gully-board-times-v100',guestKey='gully-guest-v100';
 const paints='Amber Aero Turbo Bold Neon Swift Urban Solar Blue Gold Jade Royal Ruby Nova Rapid Wild'.split(' ');
 const totems='Kite Cobra Lynx Tiger Falcon Fox Myna Wolf Eagle Yak Panda Lion Gecko Rhino Hare Viper'.split(' ');
 const calendar=()=>{
   const day=Math.floor((Date.now()+19800000)/86400000);
   return {day,week:Math.floor((day+3)/7)}
 };
 const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const write=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 // Joining or creating a crew never posts a time. The link grants access to
 // anyone who holds it. Keep the invitation out of all public result requests.
 const crewKey='gully-crew-200';
 const validGroup=k=>typeof k==='string'&&/^[0-9a-f]{32}$/.test(k);
 let savedGroup=read(crewKey),invited='';
 if(!validGroup(savedGroup))savedGroup='';
 function acceptInvite(hash){
   const token=/^#crew=([0-9a-f]{32})$/.exec(hash)?.[1];
   if(!token)return false;
   invited=token===savedGroup?'':token;return true
 }
 function join(){
   try{
     const next=invited||savedGroup||hex(crypto.getRandomValues(new Uint8Array(16)));
     if(!validGroup(next))return false;
     savedGroup=next;invited='';write(crewKey,savedGroup);return true
   }catch{return false}
 }
 function leave(){
   if(invited){invited='';return}
   savedGroup='';write(crewKey,'')
 }
 const crew=()=>({group:savedGroup,invite:invited});
 let secret=read(guestKey),alias='',epoch=-1,identity;
 const finishes=new WeakMap(),pending=new WeakMap(),published=new WeakSet(),renders=new WeakMap();
 function prepare(){
   const {week}=calendar();
   if(epoch===week)return identity;
   epoch=week;alias='';
   identity=(async()=>{
     try{
       if(!/^[a-f0-9]{32}$/.test(secret)){
         secret=hex(crypto.getRandomValues(new Uint8Array(16)));
         write(guestKey,secret)
       }
       const bytes=new TextEncoder().encode(week+'/'+secret);
       const id=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));
       if(week===epoch)alias=paints[parseInt(id[0],16)]+' '+totems[parseInt(id[1],16)]+' '+id.slice(2,6).toUpperCase();
     }catch{}
   })();
   return identity
 }
 prepare();
 const name=()=>{prepare();return alias||'Guest'};
 const routeById=id=>RushRoutes.byId(id);
 const validTime=(route,cs)=>Number.isSafeInteger(cs)&&cs>=Math.round(route.length*.72)&&cs<=1800000;
 const vehicle=row=>row?.ride==='bike'?Gully.bikes[row.variant]?.display:Gully.rides[row?.ride]?.name;
 let cache={};
 try{
   const raw=read(storeKey),obj=raw&&raw.length<30000?JSON.parse(raw):null;
   if(obj?.week===calendar().week&&obj.times&&typeof obj.times==='object')cache=obj.times
 }catch{}
 const keyFor=(r,k,d,w)=>w+'/'+r.id+'/'+k+(['daily','minute'].includes(k)?d:'');
 function record(run,meta){
   if(!run||run.over!=='finish'||!run.route||run.d<run.route.length||!vehicle(run))return false;
   const route=routeById(run.route.id),cs=Math.round(run.official*100),{day,week}=calendar();
   if(!route||route.length!==run.route.length||!validTime(route,cs))return false;
   const kind=['minute','daily','weekly'].includes(meta?.kind)?meta.kind:'track';
   const event=['daily','minute'].includes(kind)?meta.day:kind==='weekly'?meta.week:0;
   if(meta?.group&&(kind!=='minute'||!validGroup(meta.group)))return false;
   const row={route:route.id,cs,penalty:run.penalty||0,ride:run.ride,variant:run.ride==='bike'?run.variant:'sport',
     weather:run.weather||'Clear',traffic:run.trafficLevel||'Normal',event,kind};
   if(meta?.group)row.group=meta.group;
   finishes.set(run,row);
   const {group,...local}=row;
   for(const k of kind==='minute'?['minute']:new Set(['track',kind])){
     const key=keyFor(route,k,['daily','minute'].includes(kind)?event:day,kind==='weekly'?event:week);
     if(!validTime(route,cache[key]?.cs)||cache[key].cs>cs)cache[key]=local;
   }
   cache=Object.fromEntries(Object.entries(cache).filter(([key])=>key.startsWith(week+'/')).slice(-80));
   write(storeKey,JSON.stringify({week,times:cache}));prepare();return true
 }
 const eligible=run=>finishes.has(run)&&!published.has(run);
 async function request(suffix,body){
   if(location.protocol==='file:'||location.hostname.endsWith('.chatgpt.site')||
     (['127.0.0.1','localhost'].includes(location.hostname)&&location.port!=='8888'))throw Error('offline');
   const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),6000);
   try{
     const opts={credentials:'omit',redirect:'error',signal:stop.signal,cache:'no-store'};
     if(body)Object.assign(opts,{method:'POST',headers:{'content-type':'application/json','x-gully-run':'100'},body:JSON.stringify(body)});
     const res=await fetch(endpoint+suffix,opts);
     if(!res.ok)throw Error(String(res.status));
     return await res.json()
   }finally{clearTimeout(timer)}
 }
 // A receipt stays on this device, separate from private and unposted times.
 // It never changes the server's one-point-per-guest calculation.
 const receiptKey='gully-cup-posts-1000';
 function cupTimes(){
   try{
     const saved=JSON.parse(read(receiptKey));
     if(saved?.week===calendar().week&&saved.times&&typeof saved.times==='object')return saved.times
   }catch{}
   return {}
 }
 function rememberCup(row){
   if(row.kind!=='track'||row.cs>=6000||!window.CityShare?.courses)return;
   const code=Object.keys(CityShare.courses).find(k=>{
     const c=CityShare.courses[k];
     return row.route===c.id&&row.ride+'.'+row.variant===c.variant
   });
   if(!code)return;
   const times=cupTimes(),prev=times[code];
   times[code]=Number.isSafeInteger(prev)&&prev>0?Math.min(prev,row.cs):row.cs;
   write(receiptKey,JSON.stringify({week:calendar().week,times}))
 }
 async function publish(run){
   try{
     await prepare();
     if(!alias)throw Error('unavailable');
     const res=await request('',{...finishes.get(run),secret});
     if(res?.ok!==true)throw Error('unavailable');
     published.add(run);rememberCup(finishes.get(run));
     return {ok:true,message:(finishes.get(run).group?'Group only · ':'Time posted · ')+name()}
   }catch(e){
     const message=e.message==='400'?'Time ineligible or event expired.':e.message==='429'?'Too many posts. Try again in a minute.':'Board unavailable. Your time is saved on this device.';
     return {ok:false,message}
   }finally{pending.delete(run)}
 }
 async function post(run){
   if(!eligible(run))return {ok:false,message:published.has(run)?'Time already posted.':'Finish a race first.'};
   if(!pending.has(run))pending.set(run,publish(run));
   return pending.get(run)
 }
 const stamp=cs=>Math.floor(cs/6000)+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+'.'+String(cs%100).padStart(2,'0');
 async function list(route,kind='track',group=''){
   const {day,week}=calendar(),key=keyFor(route,kind,day,week),saved=cache[key];
   const device=saved&&validTime(route,saved.cs)&&vehicle(saved)?saved:null;
   try{
     await prepare();
     if(group&&(!validGroup(group)||kind!=='minute'))throw Error('group');
     const data=group?await request('',{kind:'friends',group,route:route.id}):
       await request('?route='+encodeURIComponent(route.id)+'&kind='+encodeURIComponent(kind));
     if(!Array.isArray(data.rows)||!Array.isArray(data.cities))throw Error('offline');
     const rows=data.rows.filter(row=>typeof row?.name==='string'&&row.name.length<40&&validTime(route,row.cs)&&vehicle(row))
       .slice(0,10).map(row=>({...row,time:row.cs/100,mine:row.name===alias}));
     return {rows,cities:data.cities.filter(c=>Gully.cities.includes(c?.city)&&Number.isSafeInteger(c.points)),
       partial:!!data.partial,offline:false,name:name(),device}
   }catch{return {rows:[],cities:[],device,name:name(),offline:true}}
 }
 async function render(el,route,kind='track',group=''){
   el.classList.add('rh-board');
   const job={};renders.set(el,job);
   const node=(type,cls,text)=>{
     const n=document.createElement(type);n.className=cls;n.textContent=text;return n;
   };
   const add=(cls,text)=>el.append(node('div',cls,text));
   const line=(label,value)=>{
     const n=node('div','rh-strip','');
     n.append(node('span','',label),node('strong','',value));el.append(n)
   };
   el.replaceChildren();add('rh-copy','Loading times…');
   const {rows,cities,device,offline,partial}=await list(route,kind,group);
   if(renders.get(el)!==job)return;
   el.replaceChildren();
   const today=['daily','minute'].includes(kind);
   add('rh-kicker',offline?'Device results':group?'Your group · Today':kind==='minute'?'All India · Today':today?'Today’s top times':'Weekly top times');
   if(!rows.length)add('rh-copy',offline?'Online rankings unavailable.':'No times yet. Finish and post your time to take the lead.');
   rows.forEach((r,i)=>line((i+1)+'. '+(r.mine?'You':r.name)+' · '+vehicle(r),stamp(r.cs)));
   if(device&&kind!=='minute')line('Your local best · '+vehicle(device),stamp(device.cs));
   if(offline&&!device)add('rh-copy','Finish on this track to save a local time.');
   if(!offline){
     add('rh-copy','Guest times are unverified. '+(today?'Resets at midnight IST.':'Resets on Monday IST.'));
     if(!group&&(kind==='track'||kind==='weekly')){
       add('rh-kicker','City championship · This week');
       const table=Gully.cities.map(city=>({city,points:cities.find(c=>c.city===city)?.points||0})).sort((a,b)=>b.points-a.points);
       const max=table[0]?.points||1;
       for(const {city,points} of table){
         const row=node('div','rh-city',''),bar=node('progress','',null);
         bar.max=max;bar.value=points;bar.setAttribute('aria-label',city);
         row.append(node('span','',city),bar,node('strong','',points.toLocaleString('en-IN')+' pts'));el.append(row)
       }
       add('rh-copy','Your fastest publicly posted average speed earns up to 1,000 points for each city you race in. Standings reset on Monday IST.');
     }
     if(partial)add('rh-copy','Showing a partial set of results.');
   }
 }
 window.RushBoards={record,eligible,cupTimes,name,post,list,render,join,leave,crew,acceptInvite};
})();
