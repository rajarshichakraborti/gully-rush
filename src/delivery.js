/* Delivery Rush — two curbside jobs, separate from racing times and rankings. */
(() => {
  'use strict';
  const menu={
    Bengaluru:{bike:['Filter coffee','Masala dosa'],auto:['Indiranagar parcel','Market crate']},
    Kolkata:{bike:['Kathi roll','Mishti doi'],auto:['College Street books','Market crate']},
    Mumbai:{bike:['Vada pav','Dabbas'],auto:['Dadar parcel','Market crate']},
    Delhi:{bike:['Chole bhature','Momos'],auto:['Market parcel','Shop supplies']}
  };
  const label=(city,ride,job)=>(menu[city]||menu.Bengaluru)[ride==='auto'?'auto':'bike'][job];
  const speed=run=>run.ride==='auto'?32:36; // m/s; arcade service zone, not real driving advice.
  const eligible=route=>!!route&&route.length>=3200&&route.length<=30000;
  const deadline=length=>Math.min(600,Math.max(95,Math.ceil(length/65)+55));
  function prepare(run){
    const stations=[];
    const half=34;
    for(let i=0;i<4;i++){
      const ideal=run.length*[.16,.36,.57,.81][i];
      const near=(p,d)=>Math.abs(p-d)<=half+100;
      // Find a safe zone away from jumps and crossings. A fixed sequence makes retries fair.
      const offsets=[0,...Array.from({length:Math.ceil(run.length*.1/15)},(_,j)=>[(j+1)*15,-(j+1)*15]).flat()];
      const candidates=offsets.map(o=>Math.round(ideal+o)).filter(d=>d>180&&d<run.length-180&&
        run.gaps.every(g=>!near(g+38,d))&&run.crossings.every(c=>!near(c.d,d))&&
        stations.every(s=>Math.abs(s.d-d)>240));
      const d=candidates[0]??Math.round(ideal);
      stations.push({d,lane:i<2?-.92:.92,kind:i%2?'drop':'pick',job:i>>1,name:label(run.city,run.ride,i>>1),state:'waiting'});
    }
    run.delivery={stations,index:0,collected:[false,false],done:0,missed:0,integrity:100,baseline:0,limit:deadline(run.length)};
    run.deadline=run.delivery.limit;
    // Clear only delivery-mode traffic in the service bays; normal race layouts remain unchanged.
    run.rivals=[];run.gridSize=run.remaining=run.rank=1;
    // Shift traffic is lighter than a race. No rival combat or police-combat
    // goals: deliberate braking and taking care of the cargo are the challenge.
    const safe=o=>!o.rival&&(o.slot==null||(Math.floor(o.slot/100)%3!==0&&stations.every(s=>Math.abs(o.slot-s.d)>half+85)));
    for(const list of [run.items,run.pending,run.extraTraffic])if(list){
      for(let i=list.length-1;i>=0;i--)if(!safe(list[i]))list.splice(i,1);
    }
  }
  function impact(run){
    return (run.hits||0)+(run.pedHits||0)*2+(run.fines||0)+(run.smashes||0);
  }
  function step(run){
    const m=run.delivery;if(!m)return;
    const s=m.stations[m.index];if(!s)return;
    const carrying=m.collected.some(Boolean);
    const bumps=impact(run);
    if(carrying&&bumps>m.baseline)m.integrity=Math.max(0,m.integrity-(bumps-m.baseline)*(run.ride==='auto'?4:5));
    m.baseline=bumps;
    const delta=s.d-run.d,near=Math.abs(delta)<=34;
    const onLane=Math.abs(run.x-s.lane)<.58;
    if(near&&onLane&&run.v<=speed(run)&&!run.air&&!run.flight&&!run.stun){
      s.state='done';
      if(s.kind==='pick'){m.collected[s.job]=true;run.emit('deliveryPickup',s.name)}
      else if(m.collected[s.job]){
        m.collected[s.job]=false;m.done++;run.emit('deliveryDrop',s.name);
      }else{s.state='missed';m.missed++;run.emit('deliveryMiss',s.name)}
      m.index++;
    }else if(delta< -34){
      s.state='missed';m.missed++;
      if(s.kind==='drop')m.collected[s.job]=false;
      m.index++;
      // A missed pickup makes its matching drop-off impossible. Skip the
      // empty stop immediately instead of directing the player to it.
      if(s.kind==='pick'&&m.stations[m.index]?.job===s.job){
        m.stations[m.index].state='missed';m.index++;
      }
      run.emit('deliveryMiss',s.name);
    }
  }
  function status(run){
    const m=run.delivery;if(!m)return null;
    const s=m.stations[m.index];
    if(!s)return {text:m.done===2?'Jobs complete — reach the finish':'Reach the finish · retry missed jobs',near:false,station:null};
    const gap=Math.max(0,Math.ceil(s.d-run.d));
    const side=s.lane<0?'← LEFT':'RIGHT →';
    return {text:(s.kind==='pick'?'PICK UP ':'DROP OFF ')+s.name+' · '+side+(gap>34?' · '+gap+' m':' · BRAKE'),near:gap<220,station:s,loaded:m.collected.some(Boolean)};
  }
  // A campaign can deep-link a particular city course and courier without
  // sending any personal identifier or changing the referral query parameter.
  function invite(hash,routes){
    if(hash==='#delivery')return {route:null,ride:null};
    const match=/^#delivery=([a-z0-9-]{1,40})\.(auto|bike)$/.exec(hash);
    if(!match)return null;
    const route=routes.find(r=>r.id===match[1]&&eligible(r));
    return route?{route,ride:match[2]}:null;
  }
  const won=run=>!!run.delivery&&run.delivery.done===2&&run.delivery.integrity>=50&&run.official<=run.delivery.limit;
  window.RushDelivery={prepare,step,status,won,deadline,speed,invite,eligible};
})();
