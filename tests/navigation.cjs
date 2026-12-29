'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
global.window=global;global.localStorage={getItem:()=>null,setItem:()=>{}};
for(const n of ['physics','three-r180','traces','routes','navigation','delivery','race'])vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../src',n+'.js'),'utf8'),{filename:n+'.js'});
const route={length:200,marks:[0,100,200],places:['A','B','C'],loop:false};
for(const [expected,sign] of [['right',1],['left',-1]]){
 const nav=RushNavigation.make(route,{point:d=>d<100?[d,0]:[100,sign*(d-100)]});
 assert.equal(nav.turns.length,1);assert.equal(nav.turns[0].side,expected);
 assert.equal(nav.at(50).name,'B');assert.equal(nav.at(50).stop,50);
 assert.equal(nav.at(50).heading,'E');assert.equal(nav.at(50).turn.side,expected);
 assert.equal(nav.at(200).ended,true);
}
let mapped=0,turns=0,checked=0;
for(const r of [...RushRoutes.list,...RushRoutes.sprints]){
 const race=new Gully.Race('auto',r,()=>{}),n=RushNavigation.make(r,race.track);
 if(r.mapped)mapped++;
 turns+=n.turns.length;
 assert.ok(n.turns.every((b,i)=>b.d>0&&b.d<r.length&&(i===0||b.d-n.turns[i-1].d>=50)));
 for(let d=0;d<r.length;d+=Math.max(10,r.length/100)){
  const a=n.at(d);assert.ok(a.name);assert.ok(a.stop>=0&&a.stop<=r.length);
  assert.ok(['N','NE','E','SE','S','SW','W','NW'].includes(a.heading));
  if(a.turn)assert.ok(a.turnDistance>=0&&a.turnDistance<=420);
  checked++;
 }
 assert.equal(n.at(r.length).ended,true);
}
assert.equal(RushRoutes.list.length,30);
console.log({mapped,courses:RushRoutes.list.length+sprints(),turns,checked});
function sprints(){return RushRoutes.sprints.length}
