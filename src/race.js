/* Gully Rush — one-lap arcade racing. All simulation units are metres and seconds. */
(() => {
 'use strict';
 const {clamp,Run}=Gully;
 const {min,max,abs,cos,sin,floor}=Math;
 const pace={bike:81,scooter:79,auto:80,erickshaw:78,bus:77};
 const toSeed=s=>Array.from(s).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,1017);
 // Drive the same spline that is shown in the route picker. Sample by distance,
 // not by control point, so movement is uniform through short and long sectors.
 function circuit(route){
   const p=route.points,n=p.length,path=[],loop=route.loop!==false,segments=loop?n:n-1;
   // Map-sourced paths are already sampled along roads. Smoothing through their
   // control points would cut across corners and roundabouts.
   if(route.roadPoints?.length>1)path.push(...route.roadPoints);
   else if(window.THREE?.CatmullRomCurve3){
     const spline=new THREE.CatmullRomCurve3(p.map(([x,y])=>new THREE.Vector3(x,0,y)),loop,'catmullrom',.5);
     for(let i=0;i<segments*24;i++){const v=spline.getPoint(i/(segments*24));path.push([v.x,v.z])}
   }else for(let i=0;i<segments;i++){
     const b=p[i],c=p[(i+1)%n];
     const a=loop||i>0?p[(i+n-1)%n]:b.map((x,h)=>2*x-c[h]);
     const d=loop||i+2<n?p[(i+2)%n]:c.map((x,h)=>2*x-b[h]);
     for(let j=0;j<24;j++){
       const t=j/24;
       path.push([0,1].map(h=>b[h]+t*.5*((c[h]-a[h])+t*((2*a[h]-5*b[h]+4*c[h]-d[h])+t*(3*b[h]-3*c[h]+d[h]-a[h])))));
     }
   }
   if(!route.roadPoints)path.push(loop?path[0]:p[n-1]);
   const distances=[0];
   for(let i=1;i<path.length;i++)distances.push(distances[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
   const point=d=>{
     const x=(loop?((d/route.length%1)+1)%1:clamp(d/route.length,0,1))*distances.at(-1);
     let l=0,r=distances.length-1;
     while(l<r-1){let m=l+r>>1;if(distances[m]>x)r=m;else l=m}
     const f=(x-distances[l])/max(.001,distances[r]-distances[l]);
     return [path[l][0]*(1-f)+path[r][0]*f,path[l][1]*(1-f)+path[r][1]*f];
   };
   // Smooth only the steering signal. The plotted path and its distance
   // lookup stay exact. Some loops double back along the same start road,
   // where sampling a tangent across the join would reverse left and right.
   const length=route.length,steps=Math.ceil(length/10),spacing=length/steps;
   const heading=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
   const reversal=loop&&cos(heading(point(-20),point(0))-heading(point(0),point(20)))<-.8;
   const wrap=loop&&!reversal;
   const sample=d=>point(wrap?d:clamp(d,0,length));
   const raw=new Float64Array(steps+1);
   for(let i=0;i<=steps;i++){
     const mid=wrap?i*spacing:clamp(i*spacing,2,length-2);
     const a=sample(mid-66),b=sample(mid),c=sample(mid+94);
     const diff=heading(b,c)-heading(a,b),angle=Math.atan2(sin(diff),cos(diff));
     // Nearly opposite headings make the sign of a turn ambiguous.
     raw[i]=Math.tanh(1.18*angle)*min(1,(Math.PI-abs(angle))*2);
   }
   // A symmetric 50 m radius preserves the location of each corner and
   // damps short sign changes independently of speed and frame rate.
   const weights=[1,2,3,4,5,5,5,4,3,2,1];
   const weight=weights.reduce((sum,x)=>sum+x,0);
   const turns=raw.map((_,i)=>{
     let sum=0;
     for(let k=-5;k<=5;k++)sum+=weights[k+5]*raw[wrap?(i+k+steps)%steps:clamp(i+k,0,steps)];
     const fade=reversal?min(1,min(i,steps-i)*spacing/50):1;
     return sum/weight*fade;
   });
   const bend=d=>{
     const f=clamp(d/spacing,0,steps),j=min(steps-1,floor(f));
     return turns[j]+(turns[j+1]-turns[j])*(f-j)
   };
   return {point,bend,path}
 }
 const top=500/3.6,boost=460/3.6;
 const cityTraffic={
   Bengaluru:['bike','auto','bus','bike','truck','scooter'],
   Delhi:['auto','taxi','truck','bus','erickshaw','bike'],
   Kolkata:['taxi','erickshaw','bus','taxi','auto','scooter'],
   Mumbai:['taxi','auto','truck','taxi','bus','bike']
 };
 const modes=['minute','wrongway','delivery','elimination','escape','autos','boss'];
 const hazard=k=>k==='wrongway'||k==='cow'||k==='barrier'||k==='police';
 const laneNames=['← Left','Centre','Right →'];
 // Locate pools in the empty space *between* traffic groups. Cars can move
 // 24 metres each side of a slot. No pool can hide a crossing or a ramp.
 function rainPools(run,seed){
   const slots=(run.pending||run.items).filter(o=>o.slot&&!o.secondary).map(o=>o.slot).sort((a,b)=>a-b);
   const salt=toSeed(run.route.id+'-'+(seed??0)),pools=[];
   let next=330;
   for(let i=0;i<slots.length;i++){
     const d=Math.round(slots[i]+29),len=42;
     if(d<next||d+len+28>(slots[i+1]??run.length))continue;
     if(run.open.some(([a,b])=>d+len>=a-20&&d<=b+20)||run.crossings.some(c=>abs(c.d-d-len/2)<114))continue;
     const lane=((salt+2*pools.length)%3)-1;
     pools.push({d,lane,len});
     next=d+765+((salt+i*137)%150)
   }
   return pools
 }
 class Race extends Run{
   populate(){}
   constructor(ride,route,emit,variant="sport"){
     super(ride,route.city,toSeed(route.id),emit,variant);
     this.race=true;this.v=53;this.pullback=0;this.route=route;this.length=route.length;this.track=circuit(route);
     this.bend=0;this.cam=0;this.delta=0;this.input={left:false,right:false,gas:false,brake:false,analog:0};
     this.throttle=0;this.brakeTap=0;this.driftAngle=0;this.peakDrift=0;this.slideVelocity=0;this.yaw=0;
     this.steerTime=0;this.drift=0;this.wall=0;this.kick=0;this.stun=0;this.pad=0;
     this.pulses=0;this.pulseTime=0;this.fuel=12;this.rank=6;this.cuts=0;this.hits=0;this.pass=0;this.pulseHits=0;this.peak=0;this.items=[];
     this.penalty=0;this.pedHits=0;this.bumps=0;
     this.punch=0;this.cooldown=0;this.protect=0;this.lateralKick=0;this.impact=null;this.reactions=[];this.taken=0;
     this.weather='Clear';this.upgrades={engine:0,tyres:0,exhaust:0};this.trafficLevel='Normal';
     this.floods=[];this.floodIndex=0;this.rain=this.fog=this.night=this.wading=0;
     this.strikeTime=0;this.strikeSide=1;this.nextAttack=0;
     this.draft=0;this.drafts=0;this.driftHold=0;this.perfectDrifts=0;
     this.overdrive=0;this.overdriveReady=false;this.overdrives=0;
     this.heat=0;this.pursuit=0;this.fines=0;this.escapes=0;this.coolOff=0;this.lastOffence=-30;
     this.chaseLevel=0;this.roadblocks=[];this.nextBlock=0;this.escapeLines=0;this.lastExit=null;
     this.extraTraffic=[];this.mode='';this.gridSize=this.remaining=6;
     this.nextCut=Infinity;this.deadline=0;this.knockouts=0;this.blocksCleared=0;this.oncomingPasses=0;
     this.nearMiss=0;this.nearSide=1;this.precision=0;
     this.openIndex=0;
     // The grid shares a single model and engine class. Street traffic stays mixed.
     this.rivals=this.grid(6);
     this.open=[[0,135]];
     // Repeat stunt sectors at human-scale intervals on the new full-length roads.
     const distance=this.length, sectors=max(1,Math.round(distance/1630));
     const short=distance>=2800&&distance<=5600;
     const splits=Array.from({length:sectors},(_,i)=>i);
     const crossMarks=short?[.12,.419,.752]:splits.map(i=>(i+.266)/sectors);
     this.crossings=crossMarks.map((f,i)=>{
       const crossing={kind:'pedestrian',lane:0,d:Math.round(f*this.length),phase:(i*1.9+.41+this.rand())%4.9,dir:i%2?-1:1};
       this.items.push(crossing);return crossing
     });
     this.flight=null;this.spinAngle=0;this.spins=0;this.landings=0;this.streak=0;this.maxStreak=0;
     this.gaps=(short?[.225,.591,.864]:splits.map(i=>(i+.675)/sectors)).map(f=>Math.round(f*this.length));
     for(const x of this.gaps){
       this.add('gap',0,x,{len:27});this.add('ramp',0,x-11);
       this.open.push([x-97,x+248]);
       const target=this.landingLane(x);
       // Two stunt cars pace the player in adjacent lanes and take the ramp first.
       for(const [i,lane] of [-1,0,1].filter(l=>l!==target).entries())
         this.add('car',lane,x+350,{stunt:true,paint:i+1,g:x,lead:i?23:12,origin:lane,lift:0});
       for(let j=0;j<9;j++){
         const f=(j+1)/10;
         this.add('coin',target,x-11+f*103,{rise:4*f*(1-f)*1.15});
       }
     }
     this.open.push([this.length-205,this.length]);
     this.add('finish',0,this.length);
     this.add('pad',0,81);
     for(let j=0;j<5;j++)this.add('coin',0,16+j*10);
     const lane=()=>floor(this.rand()*3)-1,veh=cityTraffic[this.city]||cityTraffic.Bengaluru;
     // Traffic groups have a maximum depth of 48 m, well below the 89 m
     // minimum interval. Even Heavy leaves a clear lane in every group.
     let idx=0;
     for(let at=176;at<this.length-190;at+=89+this.rand()*45){
       if(this.open.some(([a,b])=>at>=a-25&&at<b+25)||this.crossings.some(c=>abs(at-c.d)<68))continue;
       const slot=idx%15;
       const ln=idx===0?1:slot===7?(idx%2?1:-1):lane(),safe=slot===7?-ln:ln===1?-1:ln+1;
       const kind=idx===0?'bus':slot===2?'hole':slot===4?'wrongway':slot===6?'barrier':
         slot===7?'auto':slot===9?'cow':slot===12?'hole':veh[floor(this.rand()*veh.length)];
       if(kind==='hole'||kind==='cow'||kind==='barrier')this.add(kind,ln,at,{slot:at});
       else{
         const v=kind==='wrongway'?-23:12+this.rand()*16;
         this.add(kind,ln,at,{v,slot:at,origin:ln,drift:this.rand()*5,turn:slot===7});
       }
       if(slot!==7&&idx>0){
         const extra={kind:'taxi',lane:-ln-safe,d:at+6,slot:at,origin:-ln-safe,v:18,drift:1.8,secondary:true,race:true};
         if(slot===3||slot===11)this.items.push(extra);
         else if(slot%3!==0)this.extraTraffic.push(extra)
       }
       if(idx%3===0)this.add(idx%9===6?'pulse':'bolt',safe,at-35);
       else if(idx%5===1)this.add('pad',safe,at-15);
       else for(let j=0;j<4;j++)this.add('coin',safe,at+j*10-20);
       idx++
     }
     this.add('pulse',0,134);this.add('bolt',0,this.length-215);
     this.items.push(...this.rivals);
     this.items.forEach(it=>{it.race=true});
     if(this.length>8500){
       // Only tick the visible neighbourhood. Keep traffic aligned to race time.
       this.pending=this.items.filter(o=>!o.rival&&o.kind!=='finish').sort((a,b)=>a.d-b.d);
       this.items=this.items.filter(o=>o.rival||o.kind==='finish');this.nextItem=0;this.refresh=-1
     }
   }
   grid(count){
     const names=['Zoya','Bunty','Mani','Tara','Raja','Farah','Sunny'];
     const slots=count===8?[9,14,21,26,32,38,44]:[11,19,31,43,56];
     return names.slice(0,count-1).map((name,i)=>({
       kind:this.ride,rival:true,race:true,id:i,variant:this.variant,bounce:0,push:0,lock:0,name,strikeTime:0,strikeSide:1,
       color:['#ff5985','#b398ff','#38eeec','#a5f854','#ff9549','#7fbcff','#fee045'][i],
       lane:[-.72,.77,-.32,.72,-.96,.04,.9][i],d:slots[i],v:51+i,
       goal:(this.spec.pace||pace[this.ride])-6+i*(count===8?2.8:4),stun:0,finish:0,jump:0,gapIndex:0
     }))
   }
   prepareMode(mode,seed,boss){
     this.mode=mode;
     if(mode==='delivery')RushDelivery.prepare(this);
     if(mode==='elimination')this.nextCut=20;
     if(mode==='boss'||mode==='autos'){
       this.gridSize=this.remaining=this.rank=mode==='boss'?2:8;
       this.rivals=this.grid(this.gridSize);
       this.items=this.items.filter(a=>!a.rival).concat(this.rivals);
       if(mode==='boss'){
         const name=String(boss?.name||boss||'Viper').slice(0,20);
         const tier=clamp(floor(Number(boss?.tier)||(['Guru','Mili','Sultan','Zeenat'].indexOf(name)+1)),1,4);
         Object.assign(this.rivals[0],{boss:true,tier,name,color:/^#[\da-f]{6}$/i.test(boss?.color)?boss.color:'#ffca36',
           goal:94+tier*3,d:10+tier*7,lane:.64,v:56+tier*2})
       }
     }
     // One seed describes the whole field. No frame-rate-dependent random calls.
     const minute=mode==='minute',reverse=mode==='wrongway';
     if(minute||reverse){
       this.seed=toSeed(this.route.id+'-'+mode+'-'+(seed??0));
       for(const o of this.pending||this.items){
         if(o.kind==='pedestrian')o.phase=5.2*this.rand();
         if(o.slot==null||!o.v)continue;
         if(reverse){
           o.kind='wrongway';o.v=-28-11*this.rand();o.turn=false;
           // Some drivers edge in from the shoulder. Leave a clean line
           // through the centre when the two outside lanes are occupied.
           if(o.origin&&this.rand()<.48)o.origin*=.73
         }else{
           o.v=o.v<0?-22-7*this.rand():11+18*this.rand();
           // All runs use the same absolute pace schedule for the visible traffic.
           o.meet=o.slot/111+.53;
         }
         o.drift=this.rand()*Math.PI*2
       }
     }
   }
   configure({weather,traffic,upgrades={},mode='',seed,boss}={}){
     if(this.t||this.mode)return this;
     this.weather=['Rain','Fog','Dusk'].includes(weather)?weather:'Clear';
     for(const k of ['engine','tyres','exhaust']){
       const n=mode==='minute'?0:upgrades?.[k];this.upgrades[k]=Number.isFinite(n)?clamp(floor(n),0,3):0
     }
     const heavy=mode==='minute'||traffic==='Heavy';
     if(heavy!==(this.trafficLevel==='Heavy')){
       this.trafficLevel=heavy?'Heavy':'Normal';
       const queue=this.pending||this.items;
       if(heavy)queue.push(...this.extraTraffic);
       else for(let i=queue.length-1;i>=0;i--)if(this.extraTraffic.includes(queue[i]))queue.splice(i,1);
       if(this.pending)queue.sort((a,b)=>a.d-b.d)
     }
     if(modes.includes(mode))this.prepareMode(mode,seed,boss);
     this.floods=this.weather==='Rain'?rainPools(this,seed):[];
     this.floodIndex=0;this.conditions();
     return this
   }
   // Distance, rather than device time, keeps a shared challenge reproducible.
   // Route weather stays constant for leaderboard validation and ghost files.
   conditions(){
     const d=this.d,sky=this.weather;
     this.night=sky==='Dusk'?.3+.7*min(1,d/min(1700,this.length*.8)):0;
     this.fog=sky==='Fog'?.65+.27*sin(d*.004)+.08*cos(d*.009):0;
     this.rain=sky==='Rain'?.45+.55*min(1,d/720)*(.75+.25*sin(d*.003)):0;
     this.wading=0;
     if(!this.floods.length)return;
     let pool=this.floods[this.floodIndex];
     while(pool&&d>=pool.d+pool.len)pool=this.floods[++this.floodIndex];
     if(!pool||this.air||this.flight||d<pool.d)return;
     const edge=clamp((.52-abs(this.x-pool.lane))/.18,0,1);
     this.wading=edge*min(1,(d-pool.d)/5,(pool.d+pool.len-d)/5)
   }
   // Start the timed approach before the vehicle enters the camera. Bound
   // travel around its marker so a slower player never gets a three-lane wall
   // of cars accumulating over long races, even after multiple collisions.
   moveTraffic(it,dt){
     if(it.slot==null){it.d+=it.v*dt;return}
     if(it.slot-this.d>324)return;
     if(it.meet==null)it.meet=this.t+max(0,it.slot-this.d)/clamp(this.v,65,top);
     const age=this.t-it.meet;
     const span=it.secondary?18:24;
     const p=clamp(age*it.v/span,-1.5,1.5);
     it.d=it.slot+(it.secondary?6:0)+span*p*(1-4*p*p/27);
     if(it.turn){
       // An auto crosses from the shoulder into the middle, then returns
       // towards the player. The opposite outside lane stays unobstructed.
       const u=clamp((age+1.3)/1.56,0,1);
       it.turnAngle=it.origin*Math.PI*u;
       it.lane=it.origin*(.5+.5*cos(Math.PI*u));
       it.d=it.slot-15+17*sin(Math.PI*u)-min(9,max(0,age-.26)*15)
     }else{
       // Kolkata cabs pull in for a fare. Bengaluru buses queue by stops,
       // Delhi traffic weaves faster, and vehicles slow through Mumbai rain.
       const taxi=this.city==='Kolkata'&&it.kind==='taxi';
       const wave=this.city==='Delhi'?1.35:.93;
       const swing=this.mode==='wrongway'?.07:taxi?.19:this.city==='Delhi'?.14:.095;
       it.lane=it.origin+sin(this.t*wave+it.drift)*swing;
       if((this.city==='Bengaluru'&&it.kind==='bus')||taxi)it.d=it.slot+(it.d-it.slot)*.40;
       else if(this.city==='Mumbai'&&this.weather==='Rain')it.d=it.slot+(it.d-it.slot)*.62
     }
   }
   chargeSkill(){
     if(this.nitro>.65){
       if(!this.overdrive)this.startOverdrive()
     }else{this.overdriveReady=true;this.fuel=12}
   }
   startOverdrive(){
     this.overdriveReady=false;this.overdrive=min(3,this.nitro);this.overdrives++;this.emit('overdrive')
   }
   skillStep(dt){
     const slip=a=>a&&a.active!==false&&!a.done&&!a.finish&&!a.lock&&a.d-this.d>=6&&a.d-this.d<=45&&abs(a.lane-this.x)<.38;
     const clear=!this.air&&!this.flight&&!this.stun&&!this.wall;
     const towing=clear&&this.v>45&&(slip(this.peer)||this.pack?.some(slip)||this.rivals.some(slip)||this.traffic.some(a=>a.v>0&&!a.turn&&slip(a)));
     if(towing){
       if(this.draft<1){
         this.draft=min(1,this.draft+dt/.8);
         if(this.draft>=1&&!this.draftPaid){this.draftPaid=true;this.drafts++;this.emit('draft');this.chargeSkill()}
       }
     }else{this.draft=max(0,this.draft-dt*3.2);if(!this.draft)this.draftPaid=false}
     if(!clear||this.impact?.age<.38)this.driftHold=0;
     else if(this.brakeTap&&abs(this.driftAngle)>=22)this.driftHold+=dt;
     else if(abs(this.driftAngle)<8){
       if(this.driftHold>=.18&&!this.input.brake){
         this.perfectDrifts++;this.emit('perfectDrift');this.chargeSkill();this.award(125)
       }
       this.driftHold=0
     }
   }
   offence(points){
     if(this.pursuit||this.t<this.coolOff)return;
     this.heat=min(3,this.heat+points);this.lastOffence=this.t
   }
   patrol(dt){
     const manhunt=this.mode==='escape';
     if(this.pursuit){
       // Keep an announced gate on the road until the player crosses it.
       this.pursuit=max(this.roadblocks.length?.01:0,this.pursuit-dt);
       if(!this.pursuit||this.d>this.length-12){this.endPursuit(false);return}
     }else if(!manhunt){
       if(this.heat&&this.t-this.lastOffence>9){this.heat--;this.lastOffence=this.t}
       if(this.heat<3||this.d<350||this.length-this.d<520)return
     }
     if(this.t<this.coolOff||this.roadblocks.length||this.d<this.nextBlock||this.pursuit&&this.pursuit<3.6)return;
     this.nextBlock=this.d+8;
     const level=min(3,1+this.blocksCleared);
     // Reuse one intact group outside the camera frustum. Even in overdrive
     // the shortest warning distance gives at least 2.5 seconds to steer.
     const reach=level===1?400:level===2?375:350;
     const block=this.items.find(o=>!o.secondary&&!o.done&&o.kind!=='police'&&o.slot-this.d>=reach&&o.slot-this.d<reach+156&&
       o.slot<this.length-160&&!this.floods.some(p=>abs(p.d+p.len/2-o.slot)<105));
     if(!block)return;
     const d=block.slot;
     const wing=this.items.find(o=>o.secondary&&o.slot===d);
     const free=[-1,0,1].filter(l=>l!==block.lane);
     // First gate is forgiving, then two vehicles form a slalom. Freeze the
     // indicated opening when it appears so it never moves under the player.
     const exit=level===1?free[Math.round(d)%2]:free.find(l=>l!==this.lastExit);
     if(wing)wing.done=true;
     Object.assign(block,{kind:'police',d,v:0,turn:false,lift:0,exit});
     if(level>1){
       block.wing={kind:'police',d,lane:-block.lane-exit,race:true,support:true};
       this.items.push(block.wing)
     }
     for(const o of this.items)if(abs(o.d-d)<=36&&['coin','bolt','pad','pulse'].includes(o.kind))o.lane=exit;
     this.lastExit=exit;this.chaseLevel=level;this.roadblocks=[{d,lane:exit}];
     this.nextBlock=d+(level===1?55:level===2?28:0);
     if(!this.pursuit){this.pursuit=manhunt?11:8;this.heat=3;this.emit('pursuit')}
   }
   checkpoint(it,z){
     if(it.support||z>1.8)return;
     const near=min(abs(this.x-it.lane),it.wing?abs(this.x-it.wing.lane):Infinity);
     const contact=near<.53+(this.spec.hit-.44)*.8;
     if(contact&&this.height<=.32){this.endPursuit(true);return}
     if(!contact&&z> -1.8)return;
     it.done=true;if(it.wing)it.wing.done=true;
     this.roadblocks=[];this.blocksCleared++;
     if(contact){
       this.refuel(12);this.emit('clear',this.award(75))
     }else if(abs(this.x-it.exit)<.41&&!this.air&&!this.stun){
       this.escapeLines++;this.refuel(12);
       this.emit('slipPolice',this.award(125*this.chaseLevel))
     }
   }
   endPursuit(caught){
     this.coolOff=this.t+(this.mode==='escape'?1.2:24);this.heat=this.pursuit=this.chaseLevel=0;
     this.roadblocks=[];
     for(const o of this.items)if(o.kind==='police')o.done=true;
     if(caught){this.fines++;this.penalty+=3;this.emit('fine',3)}
     else{this.escapes++;this.award(350);this.refuel(12);this.emit('escaped')}
   }
   landingLane(g){return [0,-1,1][this.gaps.indexOf(g)%3]??0}
   jump(){
     if(!this.flight)return super.jump();
     const a=this.flight;
     if(a.spinAt==null&&a.f<=.55){
       a.spinAt=a.f;
       a.direction=this.x>0?-1:1;
       this.emit('spin')
     }
   }
   launch(g){
     const trick=this.air>this.spec.air-.28;
     this.flight={g,f:0,target:this.landingLane(g)};
     this.buffer=0;this.air=this.spec.air;this.height=0;this.spinAngle=0;
     this.v=max(72,this.v);this.pad=max(this.pad,1.12);
     this.emit('jump');if(trick)this.jump()
   }
   fly(){
     const a=this.flight;
     // Tie touchdown to the marked deck even if Nitro starts or ends in the air.
     const f=a.f=clamp((this.d-a.g+11)/103,0,1);
     this.air=this.spec.air*(1-f);
     this.height=4*f*(1-f)*1.22;
     if(a.spinAt!=null){
       const t=clamp((f-a.spinAt)/(.96-a.spinAt),0,1);
       this.spinAngle=a.direction*Math.PI*2*t*t*(3-2*t)
     }
     if(f<1)return;
     const perfect=abs(this.x-a.target)<=.48,spin=a.spinAt!=null;
     if(spin)this.spins++;
     this.streak=perfect?this.streak+1:0;
     this.maxStreak=max(this.streak,this.maxStreak);
     if(perfect){
       this.landings++;this.fuel=12;this.pad=2.25;this.v=max(this.v,min(120,this.v+17));this.chargeSkill()
     }else this.refuel(4);
     const points=this.award((spin?300:0)+(perfect?(this.ride==='car'?500:250)*this.streak:0));
     this.flight=null;this.spinAngle=0;this.squash=1;this.emit('land');
     this.emit('touchdown',{perfect,spin,points,streak:this.streak})
   }
   stuntCar(o){
     // Approach from the distance, jump together, then fall back for the pass.
     const u=this.d-o.g;
     if(u< -265)return;
     const z=o.lead+max(0,-u-11)*.89-max(0,u-94)*.59;
     if(z< -7){o.done=true;return}
     o.d=this.d+z;
     const f=clamp((o.d-o.g+11)/103,0,1);
     o.lift=4*f*(1-f)*(o.paint===1?1.09:1.25);
     o.pitch=.26*sin(2*Math.PI*f);
     o.lane=o.origin+(o.origin||-this.landingLane(o.g))*.11*o.lift
   }
   get locality(){let p=this.route.places;return p[min(p.length-1,this.zone)]}
   move(dir){this.steerTime=.105;this.delta=dir}
   fire(){
     if(!super.fire())return false;
     this.kick=.08;if(this.overdriveReady)this.startOverdrive();
     return true
   }
   horn(){
     if(!this.pulses||this.over)return false;
     this.pulses--;this.pulseTime=.63;
     let hits=0;
     for(let a of this.rivals)if(!a.finish&&a.d>this.d-12&&a.d<this.d+145){
       a.stun=1.45;hits++;a.v*=.56
     }
     this.pulseHits+=hits;this.award(100*hits);this.emit('blast',hits);return true
   }
   get official(){return this.t+this.penalty}
   closePass(lane,precision=false){
     if(precision&&this.v>=55&&!this.air&&!this.flight&&!this.stun){
       this.nearSide=lane>=this.x?1:-1;
       this.nearMiss=1;this.precision++;
       this.v=max(this.v,min(120,this.v+7));this.award(65);
       this.emit('nearMiss',this.nearSide)
     }
     this.refuel(this.variant==='rapido'?12:6);this.cuts++;
     this.combo=this.t-(this.lastPass??-99)<=3.4?min(5,this.combo+1):1;
     this.lastPass=this.t;
     if(this.combo===2)this.chargeSkill();
     if(this.combo>=3){
       this.pad=max(this.pad,1.1);this.v=max(this.v,min(120,this.v+8));this.award(50*this.combo);
       this.emit('combo',this.combo)
     }else this.emit('cut')
   }
   // A short input buffer lets a driver time a side-swipe on the approach.
   hit(){
     if(this.over||this.cooldown>0||this.protect>0||this.flight||this.air>0)return false;
     let closest=8,side=0;
     for(const a of this.peer?[this.peer]:this.rivals){
       const z=abs(a.d-this.d);
       if(!a.finish&&!a.lock&&z<closest&&abs(a.lane-this.x)<1.05){closest=z;side=Math.sign(a.lane-this.x)}
     }
     this.strikeSide=side||Math.sign(this.drift)||(this.x>0?-1:1);
     this.strikeTime=.32;
     this.punch=.32;this.cooldown=1.25;this.emit('swipe');this.onStrike?.();return true
   }
   inRange(){
     if(this.cooldown||this.protect||this.air||this.flight)return false;
     if(this.peer)return this.t>=1.25&&abs(this.peer.d-this.d)<=7&&abs(this.peer.lane-this.x)<1.05&&this.peer.lift<.25;
     if(this.gaps.some(g=>abs(this.d-g)<40))return false;
     return this.rivals.some(o=>!o.lock&&!o.finish&&!o.jump&&abs(o.d-this.d)<=7&&abs(o.lane-this.x)<1.05)
   }
   impactAt(type,side,strength,actor=null){
     const event={type,side:side||1,strength,age:0,duration:.92,x:this.x,actor};
     this.impact=event;
     this.reactions.push(event);if(this.reactions.length>3)this.reactions.shift();
     this.lateralKick=-event.side*strength*2.15;this.squash=1;
   }
   duelContact(won,side){
     this.protect=1.6;this.punch=0;this.cooldown=max(.85,this.cooldown);
     if(won){
       if(this.peer)Object.assign(this.peer,{tumbleAt:this.t,push:side,startLane:this.peer.lane});
       this.impactAt('hit',side,.68);this.bumps++;this.emit('shove',this.peer?.name||'Rival')
     }else{
       this.impactAt('taken',side,1.48);
       this.taken++;this.v=max(28,this.v*.82);this.stun=max(.29,this.stun);
       this.combo=0;this.emit('struck')
     }
   }
   crossing(it,z){
     const phase=(it.phase+this.t*.64)%5.2;
     it.dir=phase<2.6?1:-1;
     it.lane=phase<2.6?phase-1.3:3.9-phase;
     if(z< -4){it.done=true;return}
     if(!it.touched&&z>0&&z<this.v*2.1+12)this.warn='Pedestrian crossing';
     if(it.touched||z>1.5||z< -1.5||this.height>.34)return;
     if(abs(this.x-it.lane)<this.spec.hit+.06){
       it.touched=true;this.combo=0;this.pedHits++;this.penalty+=5;this.offence(2);
       this.flash=1;this.stun=.46;this.v=max(31,this.v*.69);
       this.impactAt('pedestrian',this.x>.94?-1:this.x<-.94?1:Math.sign(it.lane-this.x)||it.dir,1.13,{lane:it.lane});
       this.warn='';this.emit('pedestrian',it.lane)
     }
   }
   knockOut(){
     // Once just two riders remain, the finish line decides their duel.
     let last=null;
     for(const a of this.rivals)if(!a.finish&&a.d<this.d&&(!last||a.d<last.d))last=a;
     if(!last){
       this.over='eliminated';this.rank=this.remaining;this.emit('finish');return
     }
     this.knockouts++;this.remaining--;
     this.nextCut=this.remaining>2?this.nextCut+20:Infinity;
     last.active=false;last.done=true;
     this.rivals.splice(this.rivals.indexOf(last),1);
     this.items=this.items.filter(o=>o!==last);
     this.award(250);this.emit('knockout',last.name)
   }
   passAI(dt,settling=false){
     let pos=1;
     for(const a of this.rivals){
       if(a.finish){pos++;continue}
       const before=a.d-(this.d-dt*this.v),i=a.id;
       const line=clamp(1.05*sin(a.d*.008+i*2.46)+.18*sin(this.t*2.1+i),-1.06,1.06);
       a.stun=max(0,a.stun-dt);a.lock=max(0,a.lock-dt);a.bounce=max(0,a.bounce-dt);
       if(a.bounce>0){
         a.lane=clamp(a.lane+a.push*dt*3.4*(a.bounce/.58),-1.23,1.23);
       }
       const brawl=this.mode==='autos';
       const duel=a.boss||brawl;
       // Higher-level bosses and autos initiate challenges from close range.
       // A clean ordinary race only gets retaliation after contact.
       const aggressive=duel&&this.t>3&&abs(a.d-this.d)<17&&
         (!brawl||a.id===floor(this.t/2)%7);
       const revenge=!settling&&!this.peer&&!a.lock&&(a.swingAt||(a.grudgeUntil>this.t||aggressive)&&this.t>=this.nextAttack);
       let ideal=a.swingAt?a.targetLane:revenge?clamp(this.x+(a.id%2?1:-1)*.63,-1.08,1.08):line;
       for(const o of this.traffic){
         if(!o.done&&o.d-a.d>0&&o.d-a.d<58&&abs(o.lane-ideal)<.53)
           ideal=o.lane>.1?o.lane-.85:o.lane+.85
       }
       const steerRate=revenge?2.35:brawl?1.88:1.5;
       if(!a.bounce)a.lane+=clamp(ideal-a.lane,-steerRate*dt,steerRate*dt);
       let target= a.goal+5*sin(this.t*.94+i)+3*cos(this.t*1.6+i*.73)-abs(this.track.bend(a.d))*4.6;
       if(sin(this.t*.665+i)> .82)target+=9;
       target+=clamp((this.d-a.d-36)*.20,0,20);
       // Match the faster pace of a full-throttle race. A clean lead survives
       // at the speed limit, but braking or clipping traffic lets the pack close.
       const fast=clamp((this.v-89)/27,0,1);
       const chase=120-clamp((a.d-this.d+20)*.14,0,12)-max(0,2.5-i);
       target=clamp(target+fast*max(0,chase-target),0,120);
       if(a.boss){
         // Each boss has a legible boost cycle. A clean drift or launch is
         // worth racing for: boosts have a cooldown and never teleport the AI.
         const every=13.5-a.tier,phase=(this.t+a.tier*.83)%every;
         const sprint=phase<1.4+.33*a.tier;
         target=clamp(a.goal+5*sin(this.t*.91)-abs(this.track.bend(a.d))*6+
           6*fast+(sprint?16:0)+clamp((this.d-a.d)*.21,-9,this.d<this.length-550?24:4),72,boost)
       }else if(brawl){
         const burst=sin(this.t*1.3+i*.91)>.75;
         const trail=this.d-a.d;
         // A trailing auto can draft back into contention. Stop awarding
         // catch-up help on the home stretch so a late clean pass sticks.
         const tow=this.d<this.length-1250?clamp((trail-36)*.22,0,9):0;
         target=clamp(target+(burst?10:0)-i*.75+tow,55,tow?top:boost)
       }
       if(revenge){
         const retaliate=a.grudgeUntil>this.t;
         const catchup=retaliate&&this.length-this.d>230?top:boost;
         target=clamp(this.v+(this.d-a.d+1)*.84,52,catchup)
       }
       if(a.stun)target=33;
       const pull=(this.t<4?8.7:15)+fast*(17+i*2.1)+(revenge?14:duel?4:0);
       a.v+=clamp(target-a.v,-37*dt,dt*pull);
       a.d+=a.v*dt;
       a.jump=0;
       while(this.gaps[a.gapIndex]+92<=a.d)a.gapIndex++;
       const gap=this.gaps[a.gapIndex];
       if(a.d>=gap-11&&a.d<gap+92)a.jump=1-(a.d-gap+11)/103;
       if(a.d>=this.length)a.finish=this.t-(a.d-this.length)/a.v;
       if(settling)continue;
       const diff=a.d-this.d;
       a.strikeTime=max(0,a.strikeTime-dt);
       const safe=()=>!this.air&&!this.flight&&!a.jump&&!this.protect&&!a.stun&&!this.gaps.some(g=>abs(this.d-g)<96);
       // A rival must have been hit first. The rider pulls alongside and
       // telegraphs the return swing so the player can dodge, honk or jump.
       if(a.swingAt&&this.t>=a.swingAt){
         a.swingAt=a.grudgeUntil=0;
         if(safe()&&abs(diff)<6.5&&abs(a.lane-this.x)<1.05&&!this.punch){
           a.strikeTime=.32;a.strikeSide=Math.sign(this.x-a.lane)||1;
           if(!this.nitro&&!this.power){
             this.taken++;this.protect=1.3;this.v=max(32,this.v*.83);this.stun=.29;this.combo=0;
             this.impactAt('taken',-a.strikeSide,1.08);this.emit('retaliation',a.name)
           }
         }
       }else if(revenge&&!a.swingAt&&diff>=-2&&diff<4&&abs(a.lane-this.x)<1&&safe()&&!this.nitro&&!this.power){
         this.nextAttack=this.t+(brawl?4:a.boss?7-.45*a.tier:6.5);
         a.targetLane=a.lane;a.swingAt=this.t+.68;this.emit('revenge',a.name)
       }
       // A rival approaching from behind must not trigger a player-initiated shove.
       const armed=this.punch>0&&abs(diff)<=7&&abs(a.lane-this.x)<1.05;
       const span=this.ride==='bus'?5.8:this.ride==='car'?4.25:2.7;
       const closing=this.v>a.v||this.drift*(a.lane-this.x)>.02;
       const body=!a.swingAt&&diff>-.1&&diff<span&&closing&&abs(a.lane-this.x)<contactWidth(this);
       if(!a.lock&&(body||armed&&!this.protect)&&this.height<.32&&!this.flight&&!a.jump&&!this.gaps.some(g=>abs(this.d-g)<40)){
         a.push=Math.sign(a.lane-this.x)||(a.id%2?-1:1);
         if(a.push*a.lane>1.14&&abs(a.lane-this.x)<.14)a.push*=-1;
         a.tumbleAt=this.t;a.startLane=a.lane;
         a.grudgeUntil=this.t+(armed?32:23);a.swingAt=0;
         if(armed)this.strikeSide=a.push;
         this.offence(1);
         a.bounce=.58;a.lock=2.3;a.stun=armed?.95:.70;a.v*=armed?.68:.77;
         this.impactAt('hit',a.push,armed?.86:.58);
         this.punch=0;this.protect=.28;if(armed){this.refuel(3);this.award(90)}
         this.bumps++;this.emit('shove',a.name)
       }
       if(a.d>this.d)pos++;
       else if(before>=0&&a.d<this.d){
         this.pass++;this.award(120);
         if(a.lock)continue;
         if(abs(a.lane-this.x)<.82)this.closePass(a.lane,abs(a.lane-this.x)<contactWidth(this)+.18);
         else this.emit('pass',a.name)
       }
     }
     if(!settling)this.rank=pos
   }
   step(dt){
     if(this.over)return;
     if(this.pending&&this.d>=this.refresh){
       this.refresh=this.d+60;
       this.items=this.items.filter(o=>!o.done||o.kind==='gap'&&o.d>this.d-50);
       const nearby=this.d+760;
       while(this.pending[this.nextItem]?.d<nearby)this.items.push(this.pending[this.nextItem++]);
       this.traffic=this.items.filter(o=>o.v&&!o.rival&&!o.done)
     }
     if(!this.traffic)this.traffic=this.items.filter(it=>it.v&&!it.rival);
     this.t+=dt;
     this.conditions();
     this.nearMiss=max(0,this.nearMiss-dt/.38);
     const inp=this.input,hand=Number(inp.right)-Number(inp.left);
     this.steerTime=max(0,this.steerTime-dt);
     if(this.reactions.length){
       for(let i=this.reactions.length-1;i>=0;i--){
         const e=this.reactions[i];e.age+=dt;
         if(e.age>=e.duration)this.reactions.splice(i,1)
       }
       this.impact=this.reactions.at(-1)||null
     }
     const steer=clamp(hand||inp.analog||(this.steerTime?this.delta:0),-1,1);
     for(let key of ['pad','stun','pulseTime','kick','grace','cooldown','protect','punch','strikeTime','overdrive'])this[key]=max(0,this[key]-dt);
     this.bend+=(this.track.bend(this.d)-this.bend)*min(1,dt*7);
     this.drift+=(steer-this.drift)*min(1,dt*(steer?14:21));
     const gas=inp.gas&&!inp.brake&&!this.stun;
     this.throttle+=((gas?1:0)-this.throttle)*min(1,dt*8.6);
     // Keep the contacted side latched until the tyres move clear of the rail.
     if(this.wall&&this.x*this.wall<1.21)this.wall=0;
     const grounded=!this.flight&&!this.air&&!this.stun&&!this.wall;
     this.brakeTap=grounded&&inp.brake?.26:max(0,this.brakeTap-dt);
     // The nose turns before the rear tyres regain grip. Measure the difference
     // between the heading and the velocity vector in the road's local frame.
     const gripLoss=grounded&&abs(steer)>.18
       ?this.brakeTap?clamp((this.v-33)/28,0,1):gas||this.v>100?clamp((this.v-69)/33,0,1)*.56:0
       :0;
     const sideForce=this.drift*(1.97+.239*this.spec.turn)-this.bend*(.23+.55*(this.v/90)**2);
     const sliding=max(gripLoss,abs(this.driftAngle)/38);
     const grip=1-.22*this.rain-.18*this.wading+.07*this.upgrades.tyres;
     const traction=sliding>.08?min(1,dt*(11-5*sliding)*grip):1;
     this.slideVelocity+=(sideForce*(1-.44*gripLoss)-this.slideVelocity)*traction;
     if(this.wall*this.slideVelocity>0||abs(this.slideVelocity)<.001)this.slideVelocity=0;
     const side=this.slideVelocity;
     const heading=Math.atan2(side*3.65,this.v)*180/Math.PI;
     if(this.wall&&!this.flight&&!this.air){
       this.driftAngle*=Math.exp(-11*dt);
       if(abs(this.driftAngle)<.05)this.driftAngle=0;
       this.yaw=heading+this.driftAngle
     }else if(grounded&&sliding>.08){
       const desired=heading+gripLoss*steer*38;
       this.yaw+=(desired-this.yaw)*min(1,dt*(gripLoss?10:8));
       this.driftAngle=clamp(this.yaw-heading,-38,38);
       this.peakDrift=max(this.peakDrift,abs(this.driftAngle))
     }else{this.yaw=heading;this.driftAngle=0}
     this.x+=(side+this.lateralKick)*dt;
     this.lateralKick*=Math.exp(-7.6*dt);
     if(abs(this.x)>1.27&&!this.wall){
       this.wall=Math.sign(this.x);
       if(this.wall*side>.12){this.v*=.91;this.emit('rub',this.x)}
       if(this.wall*side>0)this.slideVelocity=0
     }
     this.x=clamp(this.x,-1.28,1.28);this.cam+=(this.x-this.cam)*min(dt*8,1);
     this.lean+=(clamp(this.drift+.32*this.bend,-1,1)-this.lean)*min(1,dt*13);
     this.squash=max(0,this.squash-6*dt);this.flash=max(0,this.flash-3*dt);
     this.pullback+=((this.nitro||this.pad?1:this.throttle*.65)-this.pullback)*min(1,dt*7);
     while(this.open[this.openIndex]?.[1]<=this.d)this.openIndex++;
     const free=this.d>=this.open[this.openIndex]?.[0];
     this.surge=clamp(this.surge+(free?dt*1.6:-dt*1.35),0,1);
     const paceLimit=this.spec.pace||pace[this.ride];
     const cruise=paceLimit-abs(this.bend)*5+this.surge*14+(this.pad?14:0)+(this.nitro?28:0);
     this.skillStep(dt);
     this.patrol(dt);
     const limit=this.overdrive?top:this.nitro?boost:120;
     const dryTarget=inp.brake?25:this.stun?40:this.nitro||gas?limit:min(120,cruise+9*this.draft);
     // A pool temporarily lowers the achievable speed without an impact,
     // stun or abrupt position change. Better tyres reduce the effect.
     const drag=this.wading*(.085-.012*this.upgrades.tyres);
     const target=dryTarget<=40?dryTarget:dryTarget*(1-drag);
     const acceleration=gas?(this.nitro?60:this.pad?46:30+(paceLimit-77)*.85):this.nitro?38:this.pad?25:this.v<56?12:10.5;
     const pull=acceleration*(1+.08*this.upgrades.engine+.09*this.draft+(this.nitro?.12*this.upgrades.exhaust:0));
     this.v+=clamp(target-this.v,-(inp.brake?70:27)*dt,pull*dt);
     if(this.flight)this.v=max(72,this.v);
     let last=this.d;this.d+=this.v*dt;this.peak=max(this.v,this.peak);
     if(this.nitro){
       this.nitro=max(0,this.nitro-dt);const b=floor(this.d)-floor(last);this.bonus+=b;this.nitroBonus+=b;
     }
     this.power=max(0,this.power-dt);this.buffer=max(0,this.buffer-dt);
     if(this.flight)this.fly();
     else if(this.air>0){
       this.air=max(0,this.air-dt);
       const f=this.air/this.spec.air;this.height=4*f*(1-f);
       if(!this.air){this.squash=1;this.emit('land');if(this.buffer)this.jump()}
     }
     this.passAI(dt);
     this.warn='';
     for(const it of this.items){
       if(it.done||it.rival||it.kind==='finish')continue;
       if(it.stunt){
         this.stuntCar(it);
         // The lead cars are catchable after landing.
         if(it.done||it.d-this.d>2.5||this.d<it.g+92)continue;
         it.done=true;
         if(abs(this.x-it.lane)<.72){this.award(100);this.closePass(it.lane)}
         continue
       }
       if(it.v){
         this.moveTraffic(it,dt);
         if(it.d-this.d>320)continue;
         if(it.d>this.length-70){it.done=true;continue}
         it.lift=0;
         for(const g of this.gaps)if(it.d>=g-11&&it.d<=g+44){
           const f=(it.d-g+11)/55;
           it.lift=4*f*(1-f)*.85
         }
       }
       const z=it.d-this.d,off=abs(this.x-it.lane);
       if(it.kind==='police'){this.checkpoint(it,z);continue}
       if(it.kind==='pedestrian'){this.crossing(it,z);continue}
       if(it.kind==='gap'){
         if(z<=-it.len){it.done=true;this.bridges++;this.emit('bridge',this.award(200))}
         continue
       }
       if(it.kind==='ramp'){
         if(z>0&&z<this.v*1.75)this.warn='Flyover · '+['← Left','Centre','Right →'][1+this.landingLane(it.d+11)];
         if(z<0){
           it.done=true;
           this.launch(it.d+11)
         }
         continue
       }
       if(z< -9){it.done=true;continue}
       if(!this.warn&&z>0&&z<this.v*1.42){
         if(it.kind==='wrongway')this.warn='Oncoming traffic';
         else if(it.kind==='cow')this.warn='Cow crossing';
         else if(it.turn)this.warn='Auto turning'
       }
       if(z>1.8)continue;
       if(it.kind==='coin'){
         if(off<(this.spec.magnet||.55)||this.power)this.coin(it);
       }else if(it.kind==='bolt'||it.kind==='pulse'||it.kind==='pad'){
         if(off>.56||z< -3)continue;
         it.done=true;this.award(60);
         if(it.kind==='bolt'){this.fuel=12;this.emit('charged')}
         if(it.kind==='pulse'){this.pulses=1;this.emit('pulse')}
         if(it.kind==='pad'){this.pad=1.85;this.v=min(120,this.v+12);this.emit('pad')}
       }else{
         const width=(it.kind==='hole'?.30:['bike','scooter'].includes(it.kind)?.37:.53)+(this.spec.hit-.44)*.8;
         if(off<width){
           it.done=true;
           if(this.height>.32||it.lift>.32){
             this.refuel(12);this.emit('clear',this.award(75))
           }
           else{
             if(it.kind==='cow'){
               // Emergency brake instead of a collision animation.
               this.v=max(30,this.v*.72);this.stun=.22;this.combo=0;this.emit('rub',this.x);continue
             }
             const smash=this.power||this.nitro||(this.ride==='bus'&&it.kind!=='bus'&&it.kind!=='truck');
             const direction=it.lane>.9?-1:it.lane<-.9?1:Math.sign(it.lane-this.x)||1;
             if(it.kind!=='hole')this.offence(1);
             const actor=it.kind==='hole'||hazard(it.kind)?null:{lane:it.lane,kind:it.kind,variant:it.variant};
             if(smash){
               this.impactAt('hit',direction,.42,actor);
               this.smashes++;this.award(100);this.emit('smash',it.lane)
             }else if(this.grace){
               if(actor)this.impactAt('traffic',direction,.3,actor)
             }else{
               this.impactAt('traffic',direction,1.05,actor);
               this.grace=.76;this.stun=this.variant==='splendor'?.12:.34;this.v=max(30,this.v*(this.variant==='splendor'?.86:it.kind==='hole'?.75:.62));this.hits++;this.combo=0;this.flash=1;
               this.emit('bump',it.lane)
             }
           }
         }else if(z<=-1.8){
           it.done=true;
           if(off<width+.36&&this.v>39){
             if(it.kind==='wrongway')this.oncomingPasses++;
             this.award(75);this.closePass(it.lane,off<width+.23&&!!it.v)
           }
         }
       }
     }
     const gate=this.roadblocks[0],pool=this.floods[this.floodIndex];
     if(gate&&gate.d-this.d<max(130,this.v*2.1)&&(!this.warn||gate.d-this.d<68))
       this.warn='Escape · '+laneNames[gate.lane+1];
     else if(pool&&!this.warn&&pool.d>this.d&&pool.d-this.d<max(75,this.v*1.55)&&abs(this.x-pool.lane)<.58)
       this.warn='Flood · Jump or steer';
     if(this.flight){
       const a=this.flight;
       this.warn=a.spinAt==null&&a.f<.55?'Jump again to spin':a.spinAt!=null?'360°  ·  '+['← Left','Centre','Right →'][1+a.target]:'Aim for green';
     }
     let zone=this.zone;
     if(this.route.marks){while(zone+1<this.route.marks.length&&this.d>=this.route.marks[zone+1])zone++}
     else zone=floor(this.d/this.length*this.route.places.length);
     if(zone!==this.zone&&zone<this.route.places.length){this.zone=zone;if(this.t-(this.lastSign||0)>2.6&&this.length-this.d>100){this.lastSign=this.t;this.emit('checkpoint',this.locality)}}
     if(this.delivery)RushDelivery.step(this);
     this.score=floor(this.d)+this.bonus;
     if(this.d<this.length){
       if(this.deadline&&this.official+1e-8>=this.deadline){
         if(this.official-this.deadline<=dt+1e-8)this.t=this.deadline-this.penalty;
         this.over='timeout';this.emit('finish');return
       }
       if(this.t+1e-8>=this.nextCut)this.knockOut();
       return
     }
     this.t-=(this.d-this.length)/this.v;this.d=this.length;
     // Allow trailing racers to cross the line during added time. Keep the
     // displayed road and raw clock frozen at the player's actual finish.
     this.lineRank=1+this.rivals.filter(a=>a.finish&&Math.round(a.finish*100)<Math.round(this.t*100)).length;
     if(this.penalty){
       const raw=this.t,racers=this.rivals;
       this.rivals=racers.map(a=>({...a}));
       for(let i=0;i<this.penalty*60;i++){
         this.t+=1/60;this.passAI(1/60,true);
         if(this.rivals.every(a=>a.finish))break
       }
       this.t=raw;
       this.rank=1+this.rivals.filter(a=>a.finish&&Math.round(a.finish*100)<Math.round(this.official*100)).length;
       this.rivals=racers
     }else this.rank=this.lineRank;
     this.over=this.deadline&&this.official>this.deadline?'timeout':'finish';
     this.emit('finish')
   }
 }
 // The first player (the host online) resolves each contact once for both.
 function contactWidth(r){return r.ride==='bus'?.69:r.ride==='car'?.59:r.spec.hit+.08}
 function duelImpact(a,b){
   if(a.over||b.over||a.t<1.25||a.protect>0||b.protect>0||a.flight||b.flight||
      a.height>.25||b.height>.25||abs(a.x-b.x)>=1.05||abs(a.d-b.d)>7)return null;
   const dz=b.d-a.d,dv=a.v-b.v;
   const span=a.ride==='bus'?5.8:a.ride==='car'?4.25:2.8;
   const toward=Math.sign(b.x-a.x),steerA=(a.drift||0)*toward,steerB=-(b.drift||0)*toward;
   const lateral=steerA+steerB>.26;
   const touch=abs(dz)<span&&abs(a.x-b.x)<contactWidth(a)&&(lateral||abs(dv)>2&&dz*dv>=0);
   if(!touch&&!a.punch&&!b.punch)return null;
   const won=!!a.punch!==!!b.punch?!!a.punch:lateral&&abs(dv)<2?steerA>steerB:dv>=0;
   const side=Math.sign(b.x-a.x)||(won?1:-1);
   a.duelContact(won,side);b.duelContact(!won,-side);
   return {won,side}
 }
 // Shared presentation for the chase camera and the canvas fallback. The visual arc
 // stays in front of the camera while race distance and scoring continue normally.
 function contactPose(run,o){
   if(o.tumbleAt==null)return null;
   const f=(run.t-o.tumbleAt)/.92;
   if(f<0||f>=1)return null;
   const side=o.push||1;
   const behind=(o.d??run.d)-run.d< -4;
   const blend=behind?0:clamp((f-.70)/.3,0,1);
   const current=o.lane??run.x;
   const lane=clamp((o.startLane??current)+side*1.04*(1-(1-f)**3),-1.4,1.4);
   const z=2.2+3*sin(Math.PI*f)-11*f**5;
   return {lane:lane+(current-lane)*blend,z:max((o.d??run.d)-run.d,z),f,side}
 }
 function tumble(f,side,kind){
   const a=clamp(f/.82,0,1),bounce=max(0,(f-.82)/.18);
   const heavy=kind==='bus'||kind==='truck',peak=kind==='pedestrian'?3.55:heavy?2.88:3.28;
   const lift=peak*(4*a*(1-a)+.1*4*bounce*(1-bounce));
   const turn=side*2*Math.PI*a*(1.24-.24*a);
   return {lift,roll:turn+.14*side*sin(bounce*Math.PI),yaw:side*(heavy?.38:.85)*sin(2*Math.PI*a)}
 }
 Object.assign(window.Gully,{duelImpact,contactPose,tumble});
 window.Gully.Race=Race;
})();
