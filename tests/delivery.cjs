'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
global.window=global;const store=new Map();
global.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
for(const n of ['physics','three-r180','traces','routes','delivery','race','hub','streets']){
  vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../src',n+'.js'),'utf8'),{filename:n+'.js'});
}
let cases=0;
for(const route of RushRoutes.list.filter(RushDelivery.eligible))for(const ride of ['auto','bike']){
  const events=[],r=new Gully.Race(ride,route,(e,v)=>events.push([e,v]),ride==='bike'?'delivery':'sport');
  r.configure({mode:'delivery'});
  const m=r.delivery;assert.equal(m.stations.length,4);
  assert.ok(m.stations.every((s,i)=>i===0||s.d>m.stations[i-1].d+100));
  assert.ok(m.stations.every(s=>s.d>100&&s.d<r.length-100&&r.gaps.every(g=>Math.abs(g+38-s.d)>134)&&r.crossings.every(c=>Math.abs(c.d-s.d)>134)));
  // No rewards before the correct speed and bay.
  let s=m.stations[0];r.d=s.d;r.x=s.lane;r.v=100;RushDelivery.step(r);assert.equal(m.index,0);
  r.v=25;r.x=-s.lane;RushDelivery.step(r);assert.equal(m.index,0);
  r.x=s.lane;RushDelivery.step(r);assert.equal(m.index,1);assert.equal(m.collected[0],true);
  r.hits++;RushDelivery.step(r);assert.equal(m.integrity,ride==='auto'?96:95);
  for(s of m.stations.slice(1)){r.d=s.d;r.x=s.lane;r.v=25;RushDelivery.step(r);}
  assert.equal(m.done,2);assert.equal(m.missed,0);assert.ok(RushDelivery.won(r));
  const quality=RushDelivery.rating(r);
  assert.equal(quality.score,ride==='auto'?96:95);
  assert.equal(quality.grade,'S');assert.ok(quality.bonus>0&&quality.bonus<=120);
  assert.deepEqual(m.stations.map(s=>s.place).filter(Boolean).length,4);
  assert.ok(m.stations.every(s=>route.places.includes(s.place)));
  assert.equal(new Set(m.stations.map(s=>s.name)).size,2);
  assert.equal(RushDelivery.status(r).station,null);
  assert.deepEqual(events.map(([e])=>e),['deliveryPickup','deliveryDrop','deliveryPickup','deliveryDrop']);
  r.t=m.limit+1;assert.equal(RushDelivery.won(r),false);assert.equal(RushDelivery.rating(r).bonus,0);
  cases++;
}
const route=RushRoutes.list.find(r=>r.id==='cooke');
assert.deepEqual(RushDelivery.invite('#delivery=cooke.auto',RushRoutes.list),{route,ride:'auto'});
assert.deepEqual(RushDelivery.invite('#delivery',RushRoutes.list),{route:null,ride:null});
assert.equal(RushDelivery.invite('#delivery=bad.auto',RushRoutes.list),null);
assert.equal(RushDelivery.invite('#delivery=cooke.bus',RushRoutes.list),null);
assert.equal(RushDelivery.invite('#delivery=sapa.auto',RushRoutes.list),null);
assert.ok(RushRoutes.list.filter(RushDelivery.eligible).every(r=>RushDelivery.deadline(r.length)>r.length/75));
const race=new Gully.Race('auto',route,()=>{});race.configure({mode:'delivery'});
const m=race.delivery;
const first=m.stations[0];race.d=first.d-220;race.v=130;
assert.ok(RushDelivery.status(race).near);assert.match(RushDelivery.status(race).detail,/BRAKE/);
race.d=first.d;race.x=-first.lane;race.v=25;assert.match(RushDelivery.status(race).detail,/MOVE/);
assert.ok(RushDelivery.status(race).detail.includes(first.place));
for(const city of ['Bengaluru','Kolkata','Mumbai','Delhi']){
  assert.notDeepEqual(RushDelivery.jobs(city,'auto'),RushDelivery.jobs(city,'bike'));
  assert.notEqual(RushDelivery.call(city,'pick'),RushDelivery.call(city,'drop'));
}
race.d=m.stations[0].d+35;RushDelivery.step(race);assert.equal(m.missed,1);assert.equal(m.index,2);assert.equal(m.stations[1].state,'missed');
race.d=m.stations[1].d;race.x=m.stations[1].lane;race.v=25;RushDelivery.step(race);assert.equal(m.done,0);
assert.equal(RushDelivery.won(race),false);assert.equal(RushDelivery.rating(race).bonus,0);
// An untouched ordinary race does not acquire package state, time limits or edited traffic.
const normal=new Gully.Race('auto',route,()=>{});normal.configure({mode:''});assert.equal(normal.delivery,undefined);assert.equal(normal.deadline,0);
// Full driving simulation: correct service lane, braking through bays; no teleporting.
function drive(ride,hz){
  const r=new Gully.Race(ride,route,()=>{},ride==='bike'?'delivery':'sport');
  r.configure({mode:'delivery',weather:'Clear'});
  for(let i=0;i<hz*600&&!r.over;i++){
    const s=r.delivery.stations[r.delivery.index],dist=s?s.d-r.d:Infinity;
    const aim=s&&dist<360?s.lane:0;
    r.input.analog=Math.max(-1,Math.min(1,(aim-r.x)*2.7));
    r.input.brake=!!s&&dist<140&&dist> -42;
    r.input.gas=!r.input.brake;
    r.step(1/hz);
  }
  assert.equal(r.over,'finish');assert.equal(r.delivery.done,2);assert.ok(RushDelivery.won(r));return {ride,hz,done:r.delivery.done,integrity:r.delivery.integrity,seconds:Math.round(r.official),hits:r.hits,ped:r.pedHits,fines:r.fines,bumps:r.bumps,smashes:r.smashes};
}
console.log('Delivery station assertions:',cases,'route x vehicle combinations');
for(const ride of ['auto','bike'])for(const hz of [30,60])console.log(drive(ride,hz));

