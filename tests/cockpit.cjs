/* Exercise the actual race, driver camera and HUD against a recording Canvas stub. */
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const route=path.join(__dirname,'../src');
const read=f=>fs.readFileSync(path.join(route,f+'.js'),'utf8');
const load=f=>vm.runInThisContext(read(f),{filename:f+'.js'});
let made=0,steering=[],labels=[],last,depth=0,skyHeight,road=false,reduced={matches:false};
const brush=new Proxy({},{
  get(o,method){
    if(method in o)return o[method];
    return (...args)=>{
      for(const a of args)if(typeof a==='number')assert(Number.isFinite(a),method+' got invalid coordinate');
      if(method==='save')depth++;
      if(method==='restore')depth--;
      if(method==='rotate')steering.push(args[0]);
      if(method==='fillText')labels.push(args[0]);
      if(/^create.*Gradient$/.test(method))return {addColorStop(){}};
    }
  }
});
const canvas=()=>({hidden:true,width:1,height:1,clientWidth:1280,clientHeight:720,getContext:()=>brush});
const win=canvas(),gpu=canvas(),store=new Map();
let clearance=0;
win.parentElement={style:{setProperty(name,value){if(name==='--driver-clearance')clearance=parseFloat(value)}}};
global.window=global;global.devicePixelRatio=1;
global.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
global.matchMedia=()=>reduced;
global.document={getElementById:k=>k==='windshield'?win:gpu,createElement:()=>{made++;return canvas()}};
global.arcadeArt={surface:(w,h,f)=>{f(brush);return canvas()}};
global.drawSkyline=(c,w,h)=>skyHeight=h;
global.drawRaceRoad=()=>road=true;
global.makeThreeRace=()=>({lost:()=>false,draw:input=>last=input});
['physics','three-r180','traces','routes','race','cockpit','render'].forEach(load);
const r=new Gully.Race('car',RushRoutes.list[0],()=>{});
r.configure({weather:'Rain'});r.x=.96;r.lean=.5;
const view=makeView(canvas()),draw=()=>view.render({run:r,t:r.t,city:r.city,ride:r.ride,variant:r.variant},1/60);
assert(!RushCockpit.enabled());draw();assert(!last.cockpit);assert(win.hidden);
assert(RushCockpit.toggle());load('cockpit');assert(RushCockpit.enabled());draw();
assert.equal(last.follow,.96);assert(last.cockpit);assert(last.F<9);assert(!win.hidden);assert.equal(skyHeight,Math.ceil(720*.385));
assert(labels.includes(Math.round(r.v*3.6)));assert(steering.length>=3);
const first=steering.slice(-3);steering=[];r.t=.55;r.lean=-.5;draw();
assert.notEqual(first[0],steering[0]);assert.notEqual(first[2],steering[2]);
r.gridShot=.48;draw();assert(!last.cockpit);assert(win.hidden);
r.gridShot=0;draw();assert(!win.hidden);r.over='finish';draw();assert(!last.cockpit&&win.hidden);r.over=null;
const split=makeView(canvas(),canvas());split.render({run:r,t:r.t,city:r.city,ride:r.ride},1/60);
assert(!last.cockpit);assert(win.hidden);
for(const ride of Object.keys(Gully.rides)){
  const run=new Gully.Race(ride,RushRoutes.list[0],()=>{});
  run.configure({weather:'Rain'});
  for(const [w,h] of [[1280,720],[1440,900],[393,852],[320,568],[390,610],[844,390],[568,320],[768,1024],[960,960],[2560,1440]]){
    const eye=RushCockpit.camera(run,w,h,.385*h,0);
    assert(eye.L>0&&eye.B>0&&eye.F>0&&eye.V>0);
    RushCockpit.draw(run,w,h,2);
    assert(win.width*win.height<1054000);
    const scale=Math.min(w/820,h/1050),offset=w<h*.93?Math.min(h*.19,164,Math.max(123,w*.34)):0;
    const steering=['car','bus'].includes(ride);
    assert(clearance>=(steering?239:177)*scale+offset,'timing chip must clear the full dashboard');
    assert(clearance<h*.46,'dashboard consumed too much of the viewport');
    const cached=made;
    for(let i=0;i<20;i++){
      run.step(1/120);RushCockpit.draw(run,w,h,2)
    }
    assert.equal(cached,made,'frame reallocated cockpit textures');
    assert.equal(depth,0)
  }
}
reduced.matches=true;steering=[];draw();assert.equal(steering.length,1);
reduced.matches=false;
// Fallback renderer, without WebGL. No visible player model or external view assets required.
global.makeThreeRace=()=>null;global.makeGLRace=()=>null;
const cpu=makeView(canvas());r.items=[];r.rivals=[];r.gaps=[];r.pack=null;
cpu.render({run:r,t:r.t,city:r.city,ride:'car'},1/60);
assert(road);assert(!win.hidden);assert.equal(depth,0);
assert(!RushCockpit.toggle());draw();assert(win.hidden);assert(!last.cockpit);

// If a browser blocks storage, the current player can still switch views.
global.localStorage = {
  getItem() { throw new Error('storage blocked'); },
  setItem() { throw new Error('storage blocked'); }
};
load('cockpit');
assert.equal(RushCockpit.enabled(), false);
assert.equal(RushCockpit.toggle(), true);
assert.equal(RushCockpit.active(r), true);
assert.equal(RushCockpit.toggle(), false);
assert.equal(RushCockpit.active(r), false);

console.log('Cockpit passed: view switching, persistence, blocked storage, grid and finish, split screen, six rides, ten viewports, steering, rain, reduced motion and Canvas fallback.');
