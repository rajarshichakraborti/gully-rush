/* Quick Play · three fixed sprints per Indian calendar day. */
(() => {
  'use strict';
  const key='gully-quick-1000',dayMs=86400000,ist=19800000;
  const today=()=>Math.floor((Date.now()+ist)/dayMs);
  const tracks=[
    ['double','bridge','sol55','hebbal','cooke'],
    ['marine','sea'],
    ['kol-north','kol-saltlake','howrah','kol-vip','kol-newtown'],
    ['outer-del','gate','ring-del']
  ];
  const fleet=['sport','auto','delivery','car','electric','scooter','rapido','bus','splendor','erickshaw'];
  const skies=['Dusk','Clear','Rain','Fog','Clear','Dusk','Rain'];
  let session=null;
  function read(day){
    let data=session;
    if(!data)try{data=JSON.parse(localStorage.getItem(key))}catch{}
    const last=Number.isInteger(data?.day)?data.day:-1;
    const streak=last>=day-1&&Number.isInteger(data?.streak)&&data.streak>0?data.streak:0;
    const bests=[0,1,2].map(i=>{
      const t=data?.bests?.[i];
      return day===last&&Number.isSafeInteger(t)&&t>0?t:0
    });
    return {last,streak,bests}
  }
  function spec(day,slot){
    const pool=tracks[(day+slot)%tracks.length];
    const id=pool[(Math.floor(day/4)+slot)%pool.length];
    const route=RushRoutes.list.find(r=>r.id===id);
    const vehicle=fleet[(day+slot*3)%fleet.length];
    const bike=Object.hasOwn(Gully.bikes,vehicle);
    const weather=skies[(day+slot)%skies.length];
    const label=bike?Gully.bikes[vehicle].display:Gully.rides[vehicle].name;
    return {route,weather,label,ride:bike?'bike':vehicle,variant:bike?vehicle:'sport'}
  }
  // Clip the mapped centreline by distance, then fit it to the existing HUD.
  // Both the minimap and physics interpolate this same polyline.
  function section(route,length){
    const points=route.roadPoints;
    const distances=[0];
    for(let i=1;i<points.length;i++){
      distances.push(distances[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
    }
    const end=distances.at(-1)*length/route.length;
    const i=distances.findIndex(d=>d>=end);
    const f=(end-distances[i-1])/(distances[i]-distances[i-1]);
    const path=points.slice(0,i);
    path.push(points[i-1].map((v,j)=>v+(points[i][j]-v)*f));
    const xs=path.map(p=>p[0]),ys=path.map(p=>p[1]);
    const l=Math.min(...xs),w=Math.max(...xs)-l,t=Math.min(...ys),h=Math.max(...ys)-t;
    const k=Math.min(158/w,78/h);
    const roadPoints=path.map(([x,y])=>[90+(x-l-w/2)*k,50+(y-t-h/2)*k]);
    const marks=route.marks.filter(m=>m<length);
    return {...route,loop:false,length,marks,places:route.places.slice(0,marks.length),
      roadPoints,points:[roadPoints[0],roadPoints.at(-1)]}
  }
  function pick(slot,day=today()){
    const {bests}=read(day);
    if(![0,1,2].includes(slot))slot=Math.max(0,bests.indexOf(0));
    const race=spec(day,slot);
    const route=section(race.route,2500+slot*500);
    const objective='Sprint '+(slot+1)+'/3 · '+route.city+' · '+race.label+' · '+race.weather;
    return {...race,route,objective,kind:'quick',day,slot,seed:day*3+slot,
      seconds:bests[slot]/100||30+slot*5,personal:!!bests[slot]}
  }
  function finish(run,meta){
    if(run.over!=='finish'||!Number.isFinite(run.official)||run.official<=0)return;
    const {day,slot}=meta;
    const {last,streak,bests}=read(day);
    const time=Math.round(run.official*100),prior=bests[slot];
    const record=!prior||time<prior;
    if(record)bests[slot]=time;
    const count=bests.filter(Boolean).length;
    const days=streak+Number(last<day);
    // A second tab might already have completed the new day's opening race.
    if(last<=day){
      const data={day,streak:days,bests};
      try{localStorage.setItem(key,JSON.stringify(data));session=null}catch{session=data}
    }
    meta.quickBonus=prior||last>day?0:count===3?200:50;
    const reward=RushHub.finish(run,meta);
    const rollover=today()!==day;
    const next=rollover?undefined:count===3?(slot+1)%3:bests.indexOf(0);
    const city=rollover?pick().route.city:spec(day,next).route.city;
    return {record,prior,best:bests[slot]/100,count,days,next,reward,rollover,
      tomorrow:spec(today()+1,0).route.city,city,sessionOnly:!!session}
  }
  let refresh;
  function paint(){
    const day=today(),{streak,bests}=read(day);
    const done=bests.filter(Boolean).length,slot=Math.max(0,bests.indexOf(0));
    const race=spec(day,slot);
    const button=document.getElementById('quickPlay');
    document.getElementById('quickHint').textContent=done===3?'✓ 3/3 · '+streak+'d':race.route.city+' · '+(slot+1)+'/3';
    button.title=race.route.name+' · '+race.label+' · '+race.weather+' · '+
      (streak?streak+'-day streak':'Finish to start a streak')+' · New sprints at midnight IST';
    clearTimeout(refresh);
    refresh=setTimeout(paint,(day+1)*dayMs-ist-Date.now()+100)
  }
  window.RushQuick={pick,finish,paint,today};
  if(typeof document!=='undefined'){
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)paint()});
    window.addEventListener('storage',e=>{if(e.key===key)paint()})
  }
})();
