/* Distance-indexed ghosts. The simulation never consumes a ghost as traffic.
   The raw replay clock and accumulated penalties are stored independently. */
(() => {
  'use strict';
  const {min,max,round,floor,PI}=Math, tau=2*PI, limit=2200, sharedLimit=240;
  const records=new WeakMap();
  const ticks=s=>round(100*s), mix=(a,b,t)=>a+t*(b-a);
  const validRide=(ride,variant)=>Object.hasOwn(Gully.rides,ride)&&
    (ride==='bike'?Object.hasOwn(Gully.bikes,variant):variant==='sport');
  const key=(r,ride,variant)=>'gr-replay-1.'+r.id+'.'+r.length+'.'+ride+'.'+variant;
  const bestKey=r=>'gr-ride-1.'+r.id+'.'+r.length;
  const angle=(a,b,s)=>a+s*Math.atan2(Math.sin(b-a),Math.cos(b-a));
  const pack=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  const unpack=txt=>Uint8Array.from(atob(txt.replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0));
  const side=x=>round(99*Gully.clamp(x,-1.28,1.28))+128;
  const decodeSide=x=>Gully.clamp((x-128)/99,-1.28,1.28);
  function buffer(n){
    const field=()=>new Float32Array(n+1);
    return {n,time:field(),fine:field(),x:field(),h:field(),lean:field(),drift:field(),spin:field()}
  }
  function encode(b,shared){
    // Long challenges still fit in messages and remain a complete lap.
    const n=shared?min(sharedLimit,b.n):b.n,bytes=new Uint8Array((n+1)*(shared?5:8));
    for(let i=0,p=0;i<=n;i++){
      const f=i/n*b.n,j=min(floor(f),b.n-1),u=f-j;
      const sample=a=>mix(a[j],a[j+1],u);
      const t=round(sample(b.time)*(shared?65535/b.time[b.n]:100));
      if(!shared)bytes[p++]=t>>16;
      bytes[p++]=t>>8;bytes[p++]=t;
      bytes[p++]=min(255,b.fine[round(f)]);
      bytes[p++]=side(sample(b.x));
      const h=round(sample(b.h)*12);
      const rot=angle(b.spin[j],b.spin[j+1],u);
      bytes[p++]=h*16+(shared?(round(rot*16/tau)&15):round(7*sample(b.lean))+7);
      if(!shared){
        bytes[p++]=round(2*sample(b.drift))+128;
        bytes[p++]=round(rot*256/tau)&255;
      }
    }
    return pack(bytes)
  }
  function parse(txt,route,seconds,shared){
    if(typeof txt!=='string'||txt.length>(shared?1610:34145)||!/^[\w-]+$/.test(txt))return null;
    const a=unpack(txt),width=shared?5:8,n=a.length/width-1;
    if(!Number.isInteger(n)||n<4||n>(shared?sharedLimit:limit))return null;
    const b=buffer(n),raw=seconds-a[n*width+(shared?2:3)];
    if(raw<route.length/140||raw>=18000)return null;
    for(let i=0,p=0;i<=n;i++){
      const hi=shared?0:a[p++]*65536;
      const t=(hi+a[p++]*256+a[p++])*(shared?raw/65535:.01);
      b.time[i]=t;b.fine[i]=a[p++];b.x[i]=decodeSide(a[p++]);
      if(!i?(t||b.fine[i]):(t<=b.time[i-1]||b.fine[i]<b.fine[i-1]))return null;
      const flags=a[p++];
      b.h[i]=(flags>>4)/12;
      if(shared)b.spin[i]=(flags&15)*tau/16;
      else{
        b.lean[i]=((flags&15)-7)/7;b.drift[i]=(a[p++]-128)/2;b.spin[i]=a[p++]*tau/256;
      }
    }
    return Math.abs(b.time[n]-raw)<.011?b:null
  }
  function decode(hash){
    if(typeof hash!=='string'||hash.length>1800)return null;
    const parts=/^#beat=([a-z0-9-]{1,40})\.(\d{3,6})\.(\d{1,7})\.([a-z]{1,14})\.([a-z]{1,14})(?:\.([\w-]+))?$/.exec(hash);
    if(!parts)return null;
    const [,id,metres,cs,ride,variant,encoded]=parts;
    const route=RushRoutes.byId(id),seconds=Number(cs)/100;
    if(!route||route.length!==Number(metres)||!validRide(ride,variant)||seconds<route.length/140||seconds>=18000)return null;
    let ghost=null;
    // A clipped replay in a message should not make the time challenge unusable.
    if(encoded)try{ghost=parse(encoded,route,seconds,true)}catch{}
    return {route,seconds,ride,variant,ghost}
  }
  function read(route,ride,variant){
    try{
      if(!validRide(ride,variant))return null;
      const raw=localStorage.getItem(key(route,ride,variant));
      if(!raw||raw.length>34200)return null;
      const [cs,txt]=raw.split('.'),seconds=Number(cs)/100;
      if(!Number.isSafeInteger(+cs)||seconds<route.length/140||seconds>=18000)return null;
      const ghost=parse(txt,route,seconds,false);
      if(ghost)return {route,ride,variant,seconds,ghost}
    }catch{}
    return null
  }
  function start(r,challenge=null){
    const best=read(r.route,r.ride,r.variant);
    const friend=challenge?.route?.id===r.route.id&&challenge.ride===r.ride&&challenge.variant===r.variant&&challenge.ghost;
    const target=friend?challenge:best;
    const b=buffer(min(limit,4*Math.ceil(r.length/32)));
    records.set(r,{b,i:1,j:0,t:0,d:0,x:r.x,h:0,lean:0,drift:0,spin:0,
      prev:target?.ghost,sector:1,gap:0});
    r.ghostName=friend?'FRIEND':'PB';
    r.ghostTime=target?.seconds||0;r.ghostDelta=null;r.ghost=null;r.sectorDeltas=[];
  }
  function splitAt(p,f){
    const j=min(p.n-1,floor(f));
    return mix(p.time[j],p.time[j+1],f-j)+p.fine[round(f)]
  }
  function step(r){
    const rec=records.get(r);if(!rec)return;
    const {b,prev:p}=rec;
    const f=Gully.clamp(r.d/r.length,0,1);
    // Capture at fixed distance, interpolating if a frame crosses several marks.
    while(rec.i<=b.n&&rec.i<=b.n*f){
      const i=rec.i++,u=Gully.clamp((i*r.length/b.n-rec.d)/max(.0001,r.d-rec.d),0,1);
      b.time[i]=mix(rec.t,r.t,u);b.fine[i]=r.penalty;
      b.x[i]=mix(rec.x,r.x,u);b.h[i]=mix(rec.h,r.height,u);
      b.lean[i]=mix(rec.lean,r.lean,u);b.drift[i]=mix(rec.drift,r.driftAngle,u);
      b.spin[i]=angle(rec.spin,r.spinAngle,u);
    }
    rec.d=r.d;rec.t=r.t;rec.x=r.x;rec.h=r.height;rec.lean=r.lean;
    rec.drift=r.driftAngle;rec.spin=r.spinAngle;
    if(!p)return;
    r.ghostDelta=r.official-splitAt(p,f*p.n);
    while(rec.sector<=4&&rec.sector<=4*f){
      const part=rec.sector++/4;
      r.sectorDeltas.push(splitAt(b,part*b.n)-splitAt(p,part*p.n));
    }
    if(r.t>=p.time[p.n]){r.ghost=null;return}
    while(rec.j<p.n-1&&p.time[rec.j+1]<=r.t)rec.j++;
    const j=rec.j,dt=p.time[j+1]-p.time[j],u=Gully.clamp((r.t-p.time[j])/dt,0,1);
    const g=r.ghost||(r.ghost={kind:r.ride,ride:r.ride,variant:r.variant,name:r.ghostName,color:'#76f9ff',air:0});
    g.d=r.length*(j+u)/p.n;g.v=Gully.clamp(r.length/p.n/dt,0,140);
    g.x=g.lane=mix(p.x[j],p.x[j+1],u);g.height=g.lift=mix(p.h[j],p.h[j+1],u);
    g.lean=mix(p.lean[j],p.lean[j+1],u);g.driftAngle=mix(p.drift[j],p.drift[j+1],u);
    g.spinAngle=angle(p.spin[j],p.spin[j+1],u);
    // A very long shared lap can have wider samples than the flyovers.
    // Reuse the exact ramp/landing curve even between compressed samples.
    while(rec.gap<r.gaps.length&&g.d>r.gaps[rec.gap]+92)rec.gap++;
    const progress=(g.d-r.gaps[rec.gap]+11)/103;
    if(progress>=0&&progress<=1)g.height=g.lift=4*progress*(1-progress)*1.22;
    else if(r.length/p.n>103){g.height=g.lift=0;g.spinAngle=0}
  }
  function finish(r){
    const rec=records.get(r);
    if(!rec||r.d<r.length||!Number.isFinite(r.official))return;
    step(r);records.delete(r);
    const cs=ticks(r.official);
    if(cs<ticks(r.length/140)||cs>=1800000||r.penalty>255)return;
    const {route,ride,variant}=r;
    const prior=read(route,ride,variant);
    r.ghostPB=!prior||cs<ticks(prior.seconds);
    r.ghostBest=r.ghostPB?cs/100:prior.seconds;
    if(!r.ghostPB)return;
    try{
      localStorage.setItem(key(route,ride,variant),cs+'.'+encode(rec.b,false));
      const marker=localStorage.getItem(bestKey(route));
      const current=marker?.split('.');
      if(!current||!Number.isFinite(+current[0])||cs<=Number(current[0]))localStorage.setItem(bestKey(route),[cs,ride,variant].join('.'));
    }catch{/* Local storage may be full. Saving a ghost never blocks results. */}
  }
  function forShare(route,seconds,r){
    let best=null;
    if(r?.route?.id===route.id&&(ticks(r.official)===ticks(seconds)||ticks(r.ghostBest)===ticks(seconds))){
      best=read(route,r.ride,r.variant);
      if(!best||ticks(best.seconds)!==ticks(seconds))return {ride:r.ride,variant:r.variant};
    }
    if(!best)try{
      const [cs,ride,variant]=(localStorage.getItem(bestKey(route))||'').split('.');
      if(Number(cs)===ticks(seconds))best=read(route,ride,variant)
    }catch{}
    if(!best||ticks(best.seconds)!==ticks(seconds))return null;
    return {ride:best.ride,variant:best.variant,encoded:encode(best.ghost,true)}
  }
  window.Ghost100={start,step,finish,decode,forShare,read};
})();
