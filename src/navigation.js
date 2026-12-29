/* Live course guidance derived from the route polyline, not invented street
   instructions. Coordinates and checkpoints share RushRoutes' OSM traces.
   Arcade racing only: a bend does not imply a legal junction or traffic rule. */
(() => {
  'use strict';
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rad=Math.PI/180;
  const compass=['E','SE','S','SW','W','NW','N','NE'];
  const bearing=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
  const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  const nameAngle=angle=>compass[(Math.round(angle/(Math.PI/4))+8)%8];
  const distanceLabel=m=>m>=1000?(m/1000).toFixed(m>=10000?0:1)+' km':Math.max(0,Math.round(m/10)*10)+' m';
  function make(route,track){
    const len=route.length, point=d=>track.point(clamp(d,0,len-.001));
    const sample=10, span=36, candidates=[];
    // Detect angle changes over a small arc and consolidate nearby peaks.
    // North-up x/east, y/south means positive angular change is right.
    let group=null;
    for(let d=span;d<len-span;d+=sample){
      const a=point(d-span),b=point(d),c=point(d+span);
      const angle=delta(bearing(a,b),bearing(b,c));
      if(Math.abs(angle)>=24*rad){
        if(group&&Math.sign(group.angle)===Math.sign(angle)&&d-group.last<=30){
          group.last=d;if(Math.abs(angle)>Math.abs(group.angle)){group.d=d;group.angle=angle;}
        }else{if(group)candidates.push(group);group={d,angle,last:d};}
      }else if(group&&d-group.last>30){candidates.push(group);group=null;}
    }
    if(group)candidates.push(group);
    const turns=[];
    for(const c of candidates){
      const last=turns.at(-1);
      const bend={d:c.d,angle:c.angle,side:c.angle>0?'right':'left',
        kind:Math.abs(c.angle)>105*rad?'Hairpin':Math.abs(c.angle)>62*rad?'Sharp bend':'Bend'};
      if(last&&bend.d-last.d<50){
        if(Math.abs(bend.angle)>Math.abs(last.angle))turns[turns.length-1]=bend;
      }else turns.push(bend);
    }
    function at(d){
      const pos=clamp(d,0,len), ended=pos>=len;
      const marks=route.marks||route.places.map((_,i)=>len*i/route.places.length);
      let next=marks.findIndex(m=>m>pos+1);
      const final=next<0;
      if(final)next=route.loop?0:route.places.length-1;
      const name=ended?'Finish':route.places[next]||'Finish';
      const stop=Math.max(0,(final?len:marks[next])-pos);
      const turn=ended?null:turns.find(t=>t.d>=pos-12)||null;
      const heading=nameAngle(bearing(point(pos-12),point(pos+12)));
      const near=turn&&turn.d-pos<=420;
      return {name,stop,heading,turn:near?turn:null,turnDistance:near?Math.max(0,turn.d-pos):null,ended};
    }
    return {turns,at};
  }
  window.RushNavigation=Object.freeze({make,distanceLabel});
})();
