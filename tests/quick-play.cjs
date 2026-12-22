/* node tests/quick-play.cjs */
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const store=new Map();
global.window=global;
global.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
let clock=Date.parse('2026-12-21T03:00:00Z');
Date.now=()=>clock;
const load=f=>vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8'),{filename:f+'.js'});
['physics','three-r180','traces','routes','race','hub','quick'].forEach(load);
function race(config){
  const run=new Gully.Race(config.ride,config.route,()=>{},config.variant);
  run.configure({...config,mode:'minute',upgrades:{engine:3,exhaust:2,tyres:1}});
  return run
}
const day=RushQuick.today(),originals=JSON.stringify(RushRoutes.list);
const skies=new Set(),cities=new Set(),rides=new Set();
for(let i=0;i<120;i++){
  const group=new Set();
  for(let s=0;s<3;s++){
    const cfg=RushQuick.pick(s,day+i);
    assert.deepEqual(RushQuick.pick(s,day+i),cfg);
    const r=race(cfg),route=cfg.route;
    group.add(route.city);cities.add(route.city);skies.add(cfg.weather);rides.add(cfg.ride==='bike'?cfg.variant:cfg.ride);
    assert(route.mapped);assert.match(RushRoutes.map(route),/OpenStreetMap/);
    assert.equal(r.length,2500+500*s);assert.equal(r.upgrades.engine,0);
    assert.equal(r.locality,route.places[0]);assert.ok(r.locality);
    assert.equal(route.places.length,route.marks.length);
    assert.ok(route.roadPoints.every(([x,y])=>x>0&&x<180&&y>0&&y<100));
    const [x,y]=r.track.point(r.length);
    assert(Math.hypot(x-route.points.at(-1)[0],y-route.points.at(-1)[1])<1e-6);
    assert.deepEqual(r.pending,race(cfg).pending)
  }
  assert.equal(group.size,3)
}
assert.equal(JSON.stringify(RushRoutes.list),originals);
assert.equal(cities.size,4);assert.equal(skies.size,4);assert.equal(rides.size,10);
const finish=(time,cfg=RushQuick.pick())=>RushQuick.finish({over:'finish',official:time,route:cfg.route},cfg);
assert.equal(RushQuick.finish({over:'quit',official:10},RushQuick.pick()),undefined);
const cfg=RushQuick.pick(),one=finish(33.49,cfg);
assert.equal(cfg.quickBonus,50);assert.equal(one.days,1);assert.equal(one.next,1);assert.equal(one.best,33.49);
load('quick');
assert.equal(RushQuick.pick().slot,1);assert.equal(RushQuick.pick(0).seconds,33.49);
const retried=finish(34,cfg);
assert.equal(retried.record,false);assert.equal(retried.best,33.49);assert.equal(retried.days,1);
assert.equal(cfg.quickBonus,0);
assert.equal(finish(29.32,cfg).best,29.32);
assert.equal(finish(31).count,2);
const last=RushQuick.pick();assert.equal(last.slot,2);
const final=finish(33,last);
assert.equal(final.days,1);assert.equal(final.count,3);assert.equal(final.next,0);assert.equal(last.quickBonus,200);
clock=Date.parse('2026-12-21T18:29:59Z');assert.equal(RushQuick.today(),day);
clock+=1000;assert.equal(RushQuick.today(),day+1);assert.equal(RushQuick.pick().personal,false);
assert.equal(RushQuick.pick().route.city,final.tomorrow);
assert.equal(finish(26).days,2);assert.equal(finish(42,last).rollover,true);
assert.equal(RushQuick.pick().slot,1);
clock+=2*86400000;assert.equal(finish(32).days,1);
localStorage.setItem=()=>{throw Error('blocked')};
assert.equal(finish(28).sessionOnly,true);assert.equal(RushQuick.pick().slot,2);
// Drive all three race objects to the finish without a DOM or a renderer.
for(let i=0;i<3;i++){
  const run=race(RushQuick.pick(i));
  run.input.gas=true;
  for(let j=0;!run.over&&j<120*90;j++)run.step(1/120);
  assert.equal(run.over,'finish');assert.ok(run.official>10&&run.official<90)
}
console.log('Quick Play passed: 360 schedules, 4 cities, 10 vehicles, fixed traffic, real map geometry, 3 simulated finishes, streak, bonuses, reload, midnight rollover, blocked storage.');
