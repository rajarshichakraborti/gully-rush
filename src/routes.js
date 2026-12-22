/* Highway Rush route names, short distances and illustrated diagrams.
   When available, mapped geometry (© OpenStreetMap contributors, ODbL)
   replaces the diagram for the race, atlas, mini-map and checkpoints. */
(() => {
  'use strict';
  const list=[];
const sectors={
 north:[
 ['Hebbal',-1,-7,'interchange','lake'],['Kempapura',.2,-6.8],['Veerannapalya',1.2,-6.6,'flyover'],['Manyata Tech Park',2.1,-6.1,'','tech'],['Nagawara',2.7,-5.8,'flyover'],['HBR Layout',3.8,-5.1],['Hennur',4.7,-4.2,'underpass'],['Kalyan Nagar',5.6,-3.6],['Banaswadi',6.3,-2.8,'flyover'],['Horamavu',7.25,-2.1,'underpass'],['Ramamurthy Nagar',8.2,-1.3,'underpass'],['Kasturi Nagar',8.6,-.5],['Tin Factory',8.8,.35],['KR Puram',9.3,.9,'crossing']],
 east:[
 ['KR Puram',9.3,.9,'crossing'],['Mahadevapura',9.9,1.9,'flyover','tech'],['Doddanekundi',10.6,2.9,'flyover','tech'],['Marathahalli',11,4.8,'underpass'],['Kadubeesanahalli',10.6,6.6,'underpass','tech'],['Devarabisanahalli',9.4,7.2,'flyover','tech'],['Ecospace',8.3,8.1,'','tech'],['Bellandur',7,8.4,'flyover','lake'],['Iblur',6.1,8.7,'flyover'],['Agara Lake',5.15,8.9,'flyover','lake'],['HSR Layout',4.2,9.25,'flyover'],['Silk Board',2.8,9.2,'interchange']],
 south:[
 ['Silk Board',2.8,9.2,'interchange'],['BTM Layout',1.5,9.2],['Jayadeva',.05,9.2,'crossing'],['JP Nagar',-.1,10.8],['Puttenahalli',-1.4,10.8,'underpass'],['Sarakki',-2.9,10.2],['Kadirenahalli',-4.3,9.4,'underpass'],['Rani Chennamma Circle',-4.7,8.25,'flyover'],['Kamakya',-5.4,7.9],['Kathriguppe',-6.1,7.1],['Hosakerehalli',-7.2,6.9,'flyover'],['Nayandahalli',-8.7,6.1,'flyover']],
 west:[
 ['Nayandahalli',-8.7,6.1,'flyover'],['Nagarbhavi',-9.2,4.9,'underpass'],['Papareddypalya',-9.9,3.8],['BDA Complex',-9.8,2.8],['Sumanahalli',-9.3,1.6,'flyover'],['Chowdeshwari Nagar',-8.9,.55],['Kanteerava Studio',-8,-.8],['CMTI',-7.4,-3.5,'crossing'],['Goraguntepalya',-6.55,-4.2],['Muthyalanagar',-5.6,-4.45],['BEL Circle',-4.5,-5.3,'underpass'],['Kuvempu Circle',-3.1,-6.5],['Bhadrappa Layout',-2.2,-6.4,'flyover'],['Hebbal Lake',-1.65,-6.75,'','lake'],['Hebbal',-1,-7,'interchange','lake']],
 kia:[
 ['Hebbal',-1,-7,'interchange','lake'],['Esteem Mall',-.9,-7.6],['Kodigehalli',-.75,-8.8,'flyover'],['Byatarayanapura',-.64,-9.65],['Jakkur Cross',-.6,-10.7],['Yelahanka',-.58,-12.2,'flyover'],['Kogilu Cross',.8,-13.3,'flyover'],['Bagalur Cross',1.9,-14.7,'crossing'],['Hunasamaranahalli',2.6,-16.2],['Bettahalasuru',3.2,-17.7,'flyover'],['Chikkajala',4.3,-18.9],['Sadahalli Toll',5.2,-20.4,'toll'],['Trumpet Interchange',6.4,-22.2,'interchange'],['Airport City',8.7,-22.6,'','airport'],['KIA Terminal 2',11,-22.3,'','airport']],
 strr:[
 ['Dobbaspet',-42,-31],['Railway Overbridge',-38,-32,'flyover'],['Hulikunte Toll',-32,-33,'toll'],['Doddaballapur',-26,-34,'flyover'],['Bypass Junction',-19,-33,'interchange'],['Nandi Hills Road',-9,-32,'crossing'],['Devanahalli',4,-32,'flyover'],['NH 44 Junction',9,-30,'interchange'],['Vijayapura Road',15,-28,'crossing'],['Nalluru Toll',19,-22,'toll'],['Hoskote Bypass',22,-12,'flyover'],['Hoskote',23,-7,'interchange']],
 future:[
 ['Hoskote',23,-7,'interchange'],['Chennai Expressway',26,-3,'flyover'],['Malur',31,4,'flyover'],['Bagalur',30,16,'toll'],['Hosur',26,29,'interchange'],['NH 844',20,33,'crossing'],['Mudugadapalli',13,34,'flyover'],['Anekal',6,32],['Kanakapura Road',-17,36,'flyover'],['Ramanagara',-31,26,'interchange'],['Magadi Road',-43,11,'flyover'],['Kunigal Road',-49,-5,'toll'],['Obalapura',-43,-23,'flyover'],['Dobbaspet',-42,-31]],
 nice:[
 ['Hosur Road',6,15,'interchange'],['Bannerghatta Road',-.36,16.5,'toll'],['Kanakapura Road',-6.8,14.7,'flyover'],['NICE Cloverleaf',-11,11.8,'interchange'],['Mysuru Road',-14.3,9.2,'flyover'],['Magadi Road',-14.6,1,'toll'],['Tumakuru Road',-11.4,-6,'interchange']],
 double:[
 ['Ragigudda',-1.4,9.15],['Jayadeva',.05,9.2],['BTM Layout',1.5,9.2],['Silk Board',2.8,9.2]],
 elevated:[
 ['Silk Board',2.8,9.2],['Bommanahalli',3.35,10.2],['Garvebhavipalya',3.8,11.2],['Kudlu Gate',4.2,12.2],['Singasandra',5.1,13.7],['Hosa Road',5.9,14.9],['Electronic City',7.5,17.4]],
 cable:[
 ['Benniganahalli',7.1,.85],['Tin Factory',8.6,.55],['KR Puram Bridge',9.3,.65,'bridge'],['ITI Gate',10.3,.4],['Bhattarahalli',12.6,-.65]],
 square:[
 ['Chico Square',-.9,.1],['Canopy Lane',-.5,-.35],['Bakery Corner',.18,-.35],['Market Street',.38,.18],['Garden Cross',-.42,.42],['Chico Square',-.9,.1]],
 delhi:[
 ['Dhaula Kuan',-7,1,'interchange'],['Moti Bagh',-5.6,3,'flyover'],['AIIMS',-2.8,4,'interchange'],['South Extension',-.8,4.2,'','tech'],['Moolchand',.84,4.5,'underpass'],['Lajpat Nagar',2.68,4.2],['Ashram',4,3.25,'flyover'],['Maharani Bagh',4.6,2.1],['Sarai Kale Khan',5.6,1]],
 delhiOuter:[
 ['Munirka',-5.2,5.7,'flyover'],['JNU',-4.1,6],['IIT Delhi',-3,6.3,'flyover'],['Panchsheel Park',-.8,6.6,'underpass'],['Chirag Dilli',.6,6.8,'flyover'],['Savitri Cinema',1.9,6.9,'flyover'],['Nehru Place',3.5,6.7,'flyover','tech'],['Kalkaji',4.3,6.5],['Modi Mill',5.1,6.1,'flyover']]
};

const stitch=(...segments)=>segments.flatMap((s,j)=>j?s.slice(1):s);
const orr=stitch(sectors.north,sectors.east,sectors.south,sectors.west);
const featureNames={interchange:'Interchange',flyover:'Flyover',underpass:'Underpass',bridge:'Cable bridge',crossing:'Crossing',toll:'Toll plaza',double:'Double decker',elevated:'Elevated road'};
const groups=['Ring roads','Flyovers','Highways','City drives','Delhi','Kolkata'];
const routes=[];

function defineRoute(id,name,group,points,km,longKm,tag,art,theme,about,settings={}){
  const city=group===4?'Delhi':group===5?'Kolkata':'Bengaluru';
  routes.push({id:id==='kol-howrah'?'howrah':id,name,group,city,points,km,tag,theme,
    loop:!!settings.loop,concept:!!settings.concept,stops:points.map(p=>p[0])});
}
defineRoute('full','Outer Ring Road',0,orr,16,60,'ORR','sky0','city','Go clockwise from Hebbal through KR Puram, Silk Board and Nayandahalli. All four sectors in one lap.',{loop:true});
defineRoute('north','ORR North',0,sectors.north,4.6,14.5,'ORR','sky0','tech','Run past Manyata, climb the split flyovers and dip under Hennur and Horamavu.');
defineRoute('east','ORR East',0,sectors.east,4.2,17,'ORR','sky0','tech','Pass the tech parks and Agara Lake on the flyovers to Silk Board.',{traffic:108});
defineRoute('south','ORR South',0,sectors.south,4.3,14,'ORR','sky0','city','Cross JP Nagar and the southern underpasses, then climb towards Mysuru Road.',{turns:1.13});
defineRoute('west','ORR West',0,sectors.west,4.5,14.5,'ORR','sky0','city','From Nagarbhavi to the Sumanahalli flyover, then past BEL Circle to Hebbal Lake.');
defineRoute('satellite','Satellite Ring Road',0,sectors.strr,8,80,'STRR','sky2','country','Northern arc via Doddaballapur and Devanahalli. Watch for trucks near the toll plazas.',{traffic:157,turns:.7,lanes:2});
defineRoute('concept','STRR Future Loop',0,stitch(sectors.strr,sectors.future),24,288,'STRR','sky2','country','A fictional completion of the planned ring via Malur, Hosur and Ramanagara. Some sections are still being built.',{loop:true,concept:true,traffic:177,turns:.78,lanes:2});
defineRoute('double','Silk Board Double Decker',1,sectors.double,2.2,3.5,'BLR','sky0','city','Climb the lower deck from Ragigudda with the Yellow Line overhead. Descend into Silk Board.',{deck:'double',lanes:2,traffic:140});
defineRoute('fly','Electronic City Elevated',1,sectors.elevated,4.3,10,'NH 44','sky0','tech','Rise above Hosur Road for an open run beside the metro.',{deck:'elevated',lanes:2,traffic:149,turns:.68});
defineRoute('bridge','KR Puram Bridge',1,sectors.cable,2.1,5,'OMR','sky0','city','Take the Old Madras Road approach and pass under the cable fans over the railway.',{lanes:2,turns:.82});
defineRoute('hebbal','Hebbal Flyover',1,sectors.kia.slice(0,7),3.1,8.3,'NH 44','sky0','city','Join the northbound airport highway and climb the Yelahanka elevated stretch.',{deck:'airport',turns:.81});
defineRoute('airport','KIA Airport Road',2,sectors.kia,6.5,30,'NH 44','sky1','airport','From the Hebbal interchange via Yelahanka and Sadahalli Toll to Terminal 2.',{deck:'airport',traffic:148,turns:.78});
defineRoute('nice','NICE Road',2,sectors.nice,6.4,41,'NICE','sky2','country','Sweep around the southwest bypass from Hosur Road to Tumakuru Road.',{traffic:164,turns:.79,lanes:3});
defineRoute('square','Chico Square',3,sectors.square,1.4,2.7,'BLR','nightsky','local','A fictional neighborhood lap with shaded lanes, parked scooters and two dogs on the pavement.',{loop:true,lanes:2,traffic:174,turns:1.1});
defineRoute('ring-del','Ring Road',4,sectors.delhi,3.9,17,'RR','delsky','city','The southern arc via AIIMS, Moolchand and Ashram.',{traffic:105,turns:1.17});
defineRoute('outer-del','Outer Ring Road',4,sectors.delhiOuter,4.4,14,'ORR','delsky','city','A run across South Delhi from Munirka to Modi Mill.',{traffic:115,turns:1.04});
// City routes use the same north-up illustration scale as the inner ring.
defineRoute('cooke','Cooke Town to Koramangala',3,[
 ['Cooke Town',2.65,-2.04],['Frazer Town',1.82,-1.34],['Ulsoor Lake',2.51,-.48,'','lake'],
 ['Trinity Circle',2.54,.86],['Victoria Layout',2.69,1.92],['Ejipura',3.79,4.62],
 ['Sony World',3.81,5.54],['Koramangala 5th Block',2.75,6.18]
],4.2,11.4,'BLR','sky0','city','From the leafy streets of Cooke Town past Ulsoor Lake and Trinity Circle to the 5th Block in Koramangala.',{urban:true,lanes:2,traffic:105,turns:1.28});
defineRoute('bsf','Cooke Town to Lavelle Road',3,[
 ['Cooke Town',2.65,-2.04],['Frazer Town',1.82,-1.34],['Shivajinagar',.52,-.27],
 ['Cubbon Road',.3,.38],['Lavelle Road',-.41,1],['Bar Spirit Forward',-.51,1.45]
],2.7,6.4,'BLR','sky0','city','Cut through Shivajinagar and Cubbon Road to the doors of Bar Spirit Forward on Lavelle Road.',{urban:true,lanes:2,traffic:100,turns:1.34});
defineRoute('sol55','Indiranagar to Koramangala',3,[
 ['Indiranagar',5.44,.35],['Domlur Flyover',5.19,2.02,'flyover'],['Embassy GolfLinks',5.23,3.13,'','tech'],
 ['Ejipura',3.79,4.62],['Sony World',3.81,5.54],['SOL55',4.31,6.43]
],3.4,7.6,'BLR','sky0','city','Climb the Domlur Flyover, pass the offices on the Inner Ring Road and reach SOL55 in 4th Block.',{urban:true,lanes:2,traffic:107,turns:1.23});
defineRoute('hosur','Hosur Road via Koramangala',3,[
 ...routes.find(r=>r.id==='cooke').points,
 ['Adugodi',1.82,6.04],['Madiwala',2.24,7.64],['Silk Board',2.8,9.2,'interchange'],
 ['Bommanahalli',3.35,10.2],['Kudlu Gate',4.2,12.2],['Hosa Road',5.9,14.9],['Electronic City',7.5,17.4,'','tech']
],9.8,26.6,'NH 44','sky2','city','From Cooke Town through Koramangala to Hosur Road. Follow the tree-lined divider past Madiwala, Silk Board and Kudlu Gate to Electronic City.',{urban:true,lanes:2,traffic:103,turns:1.14});
// Bypass signs mark the towns along NH 275, not a detour through their centres.
// Keep the same diagram coordinates where this drive crosses other routes.
defineRoute('sapa','Bengaluru to SAPA, Mysuru',2,[
 ['Nayandahalli',-8.7,6.1,'flyover','city'],['Kengeri',-14.3,9.2,'interchange','city'],
 ['Kumbalgodu',-18.2,12.4,'flyover'],['Kaniminike Toll',-20.6,14.6,'toll'],
 ['Bidadi',-24.4,19.7,'interchange'],['Ramanagara',-31,26,'interchange'],
 ['Channapatna',-40.3,32.7,'flyover'],['Maddur',-57.1,40.9,'interchange'],
 ['Mandya',-71,47.7,'flyover'],['Gananguru Toll',-82.9,53.8,'toll'],
 ['Srirangapatna',-90.7,58.6,'flyover','lake'],['Mysuru',-93.4,64.7,'interchange','city'],
 ['Gokulam',-97.1,67,'','local'],['SAPA',-98.8,68.7,'','local']
],9.6,140,'NH 275','sky2','country','Take the Mysuru Expressway past Ramanagara and Mandya. Cross the Kaveri at Srirangapatna and finish at SAPA Sourdough & Pastry in Gokulam.',{
 traffic:155,turns:.72,
 // Approximate game kilometres, with room for a final approach to the bakery.
 at:[0,6,11,15,23,40,53,71,90,107,117,131,135.5,140].map(km=>km/140)
});
// Kolkata diagrams: compact, fictionalized road geometry. Place spellings follow
// the audit approach in samitchaudhuri/wrangle-maps (Kolkata OSM extract).
// Only public road/place names are used; no historical raw map dump is shipped.
const kolkataName=name=>name.trim().replace(/\bRd\.?$/i,'Road').replace(/Saltlake/i,'Salt Lake');
const kolkataPoints=points=>points.map(([name,...p])=>[kolkataName(name),...p]);
sectors.kolkataCentral=kolkataPoints([
 ['Howrah Station',-3.0,-1.0],['Howrah Bridge',-2.0,-.65,'bridge','lake'],['Burrabazar',-1.1,-.5],['Central Avenue',-.65,.1],['B.B.D. Bagh',-.5,.85],['Esplanade',0,1.95],['Jawaharlal Nehru Road',.15,2.8],['Park Street · Olypub',.85,3.1]
]);
sectors.kolkataNorth=kolkataPoints([
 ['Allen Kitchen',1.3,-3.0],['Shobhabazar',.95,-2.8],['Girish Park',.8,-1.55],['Central Avenue',.6,-.2],['Bowbazar',.5,.75],['Esplanade',0,1.95],['Park Street · Olypub',.85,3.1]
]);
sectors.kolkataEast=kolkataPoints([
 ['Salt Lake Sector V',8.2,-1.5,'','tech'],['Mahishbathan',9.35,-1.3],['Major Arterial Road',10.7,-1.5,'flyover','tech'],['Biswa Bangla Gate',11.3,-2.05,'','tech'],['Eco Park',11.1,-4.1,'','lake']
]);
sectors.kolkataSouth=kolkataPoints([
 ['Kolkata Centre for Creativity',5.1,8.8],['EM Bypass',4.9,7.4,'flyover','tech'],['Ruby Crossing',4.0,7.1,'crossing'],['Rashbehari Avenue',2.6,6.75],['Gariahat',1.7,6.4],['Skinny Mo’s Jazz Club',.7,5.6,'','local'],['Oudh 1590 · Deshapriya Park',-.1,6.4,'','local']
]);
defineRoute('kol-howrah','Howrah Bridge to Park Street',5,sectors.kolkataCentral,3.8,7.1,'KOL','sky0','city','A fictional sprint across the Hooghly and into central Kolkata, ending near Olypub on Park Street.',{urban:true,lanes:2,traffic:117,turns:1.12});
defineRoute('kol-north','North Kolkata Food Run',5,sectors.kolkataNorth,3.2,6.2,'KOL','sky0','local','Collect a fictional order near Allen Kitchen and head south through Central Avenue and Esplanade.',{urban:true,lanes:2,traffic:109,turns:1.22});
defineRoute('kol-newtown','Salt Lake to New Town',5,sectors.kolkataEast,4.0,8.0,'KOL','sky2','tech','Sector V, Mahishbathan, Major Arterial Road, Biswa Bangla Gate and Eco Park. Simplified gameplay alignment.',{lanes:3,traffic:105,turns:.88});
defineRoute('kol-south','South Kolkata Culture Drive',5,sectors.kolkataSouth,4.5,9.2,'KOL','sky0','city','Drive from the KCC area past EM Bypass and Gariahat towards Skinny Mo’s and Deshapriya Park.',{urban:true,lanes:2,traffic:108,turns:1.17});
// Geometry of this VIP Road and Salt Lake grid is intentionally compressed.
sectors.kolkataVIP=kolkataPoints([
 ['Ultadanga',3.8,-2.25],['Lake Town Clock Tower',4.6,-3.5],['VIP Road',5.5,-4.15],['Baguiati',6.9,-5.3],['Teghoria',7.9,-6.4],['Haldiram Crossing',8.6,-7.3,'flyover']
]);
sectors.kolkataSaltLake=kolkataPoints([
 ['Salt Lake Stadium',4.3,2.0,'','lake'],['Broadway',5.5,1.1,'','local'],['City Centre Salt Lake',5.1,-.6,'','local'],['Central Park',6.25,-.65,'','lake'],['Karunamoyee',7.0,-.65,'crossing'],['Salt Lake Sector V',8.2,-1.5,'','tech']
]);
defineRoute('kol-vip','VIP Road · Baguiati',5,sectors.kolkataVIP,4.1,7.4,'VIP','sky0','city','Follow VIP Road from Ultadanga past the Lake Town Clock Tower and Baguiati towards Haldiram Crossing.',{urban:true,lanes:3,traffic:123,turns:1.0});
defineRoute('kol-saltlake','Salt Lake · Stadium to Sector V',5,sectors.kolkataSaltLake,3.6,6.0,'KOL','sky0','local','An illustrated Salt Lake grid drive through green blocks, Central Park and Karunamoyee to Sector V.',{urban:true,lanes:2,traffic:104,turns:1.25});


  // One north-up projection per course. Keep all axis scales identical so
  // bearings and relative distances survive fitting into the 180 × 100 HUD.
  function fit(coords){
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    for(const [x,y] of coords){
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    const scale=Math.min(152/Math.max(.000001,right-left),74/Math.max(.000001,bottom-top));
    const cx=(left+right)/2,cy=(top+bottom)/2;
    return ([x,y])=>[90+(x-cx)*scale,50+(y-cy)*scale];
  }
  function useStreetTrace(r,t){
    if(!t || r.concept || r.id==='square' || !Array.isArray(t.points) || t.points.length<2 ||
       !Number.isFinite(t.meters) || t.meters<1 || !Array.isArray(t.stops) ||
       t.stops.length!==r.places.length || t.stops[0]!==0 ||
       (!r.loop && t.stops.at(-1)!==t.points.length-1))return false;
    if(!t.stops.every((p,i)=>Number.isInteger(p)&&p>=0&&p<t.points.length&&(!i||p>t.stops[i-1])) ||
       !t.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))return false;
    const mean=t.points.reduce((sum,p)=>sum+p[0],0)/t.points.length;
    const lonScale=Math.cos(mean*Math.PI/180);
    const local=([lat,lon])=>[lon*lonScale,-lat];
    const scaled=fit(t.points.map(local));
    const project=ll=>scaled(local(ll));
    const roadPoints=[],prefix=[],index=[];
    let total=0;
    function append(point){
      const prev=roadPoints.at(-1);
      const step=prev?Math.hypot(point[0]-prev[0],point[1]-prev[1]):0;
      if(!prev||step>1e-9){
        total+=step;roadPoints.push(point);prefix.push(total);
      }
    }
    for(const ll of t.points){append(project(ll));index.push(roadPoints.length-1)}
    if(r.loop)append(roadPoints[0]);
    if(total<=0)return false;
    const length=Math.round(t.meters);
    const points=t.stops.map(i=>roadPoints[index[i]]);
    // Use the very same cumulative distance as the race's linear interpolator.
    const marks=t.stops.map(i=>Math.round(length*prefix[index[i]]/total));
    if(!marks.every((m,i)=>!i||m>marks[i-1]))return false;
    const nodes=points.map(([x,y],i)=>[r.places[i],x,y]);
    if(r.loop)nodes.push(nodes[0]);
    const atlas={...r.atlas,points:nodes,stops:nodes.map(p=>p[0]),mapped:true,
      polyline:roadPoints,project,geo:t.points};
    Object.assign(r,{mapped:true,kind:'Mapped',source:t.source||'OSRM',atlas,
      length,points,marks,roadPoints});
    return true;
  }
  const defaultOrder=['cooke','east','airport','nice'];
  const entry=r=>defaultOrder.indexOf(r.id)<0?100:defaultOrder.indexOf(r.id);
  // Arc-length marks use the same 24 samples per segment as the driving spline.
  function atKnot(points,loop,i){
    const n=points.length;
    if(loop)return points[(i+n)%n];
    if(i<0)return points[0].map((x,k)=>2*x-points[1][k]);
    if(i>=n)return points[n-1].map((x,k)=>2*x-points[n-2][k]);
    return points[i];
  }
  function marks(points,loop,meters,samples=null){
    const output=[0],n=points.length,pt=i=>atKnot(points,loop,i);
    let prev=points[0],total=0;
    if(samples)samples.push(prev);
    for(let i=0;i<n-(loop?0:1);i++){
      const a=pt(i-1),b=pt(i),c=pt(i+1),d=pt(i+2);
      for(let j=1;j<=24;j++){
        const t=j/24;
        const next=[0,1].map(k=>b[k]+t*.5*((c[k]-a[k])+t*((2*a[k]-5*b[k]+4*c[k]-d[k])+t*(3*b[k]-3*c[k]+d[k]-a[k]))));
        total+=Math.hypot(next[0]-prev[0],next[1]-prev[1]);prev=next;
        if(samples&&j%3===0)samples.push(next);
      }
      if(i<n-1)output.push(total);
    }
    return output.map(x=>Math.round(x/total*meters));
  }
  for(const r of routes.slice().sort((a,b)=>entry(a)-entry(b))){
    const coords=r.points.map(p=>p.slice(1,3));
    const points=coords.map(fit(coords));
    const places=r.stops.slice();
    if(r.loop && places[0]===places.at(-1)){points.pop();places.pop()}
    const length=Math.round(r.km*1000);
    list.push({...r,length,places,points,marks:marks(points,r.loop,length),atlas:r,category:groups[r.group]});
  }
  function course(id,city,name,length,places,points){
    const indices=places.map((_,i)=>Math.round(i*points.length/places.length));
    const distances=marks(points,true,length);
    const nodes=points.map(([x,y],i)=>[places[indices.indexOf(i)]||'',x,y]);
    nodes.push(nodes[0]);
    const atlas={id,city,theme:'city',loop:true,points:nodes,stops:nodes.map(p=>p[0]),local:true};
    list.push({id,city,name,length,places,points,loop:true,atlas,category:city,theme:'city',marks:indices.map(i=>distances[i])});
  }
  course('sea','Mumbai','Sea Link',4500,
    ['Bandra','Sea Link','Worli','Prabhadevi','Dadar','Mahim'],
    [[41,17],[68,23],[98,35],[128,47],[154,58],[161,72],[142,83],[119,79],
     [95,63],[72,63],[44,71],[23,63],[16,43],[21,25]]);
  course('marine','Mumbai','Marine Drive',3700,
    ['Colaba','Nariman Point','Marine Drive','Chowpatty','Marine Lines','Fort'],
    [[139,80],[116,76],[106,60],[85,53],[66,64],[48,79],[27,78],[17,61],
     [24,38],[46,22],[77,18],[105,16],[134,23],[154,40],[162,64]]);
  course('gate','Delhi','India Gate',3900,
    ['India Gate','Kartavya Path','Central Secretariat','Connaught Place','Barakhamba Road','Pragati Maidan'],
    [[104,78],[77,78],[55,65],[32,60],[17,46],[24,27],[44,22],[67,30],[87,27],
     [108,16],[133,17],[145,32],[159,45],[162,62],[146,79],[124,84]]);
  const cities=['Bengaluru','Mumbai','Delhi','Kolkata'];
  for(const r of list){
    r.mapped=false;
    r.kind=r.concept?'Concept':'Arcade';
    useStreetTrace(r,window.RoadTraces?.[r.id]);
  }
  // Cup sprints end at an existing mapped stop. Keep the full circuits and
  // their saved times intact, and never silently substitute an arcade layout.
  const sprints=[];
  for(const [base,id,finish,name] of [
    ['sea','cup-sea',2,'Bandra to Worli'],
    ['outer-del','cup-delhi',4,'Munirka to Chirag Dilli']
  ]){
    const parent=list.find(r=>r.id===base),trace=window.RoadTraces?.[base];
    if(!parent?.mapped||!trace)continue;
    const meters=parent.marks[finish],stops=trace.stops.slice(0,finish+1);
    const sprint={...parent,id,name,cup:true,parentId:base,loop:false,km:meters/1000,
      places:parent.places.slice(0,finish+1),atlas:{...parent.atlas,id,name,loop:false}};
    if(useStreetTrace(sprint,{...trace,meters,stops,points:trace.points.slice(0,stops.at(-1)+1)}))sprints.push(sprint)
  }
  // Prefer the familiar city drive. If missing, choose a short mapped stage
  // with several turns rather than a ring road that takes minutes to finish.
  const favorite=['bridge','cooke','sol55','bsf','double','east','fly'];
  function priority(r) {
    if(!r.mapped)return 100;
    const i=favorite.indexOf(r.id);
    return i>=0?i:10+Math.min(80,r.length/10000);
  }
  list.sort((a,b)=>cities.indexOf(a.city)-cities.indexOf(b.city)||priority(a)-priority(b));
  const km=r=>(r.length/1000).toFixed(1)+' km';
  function line(points,loop) {
    const n=points.length;
    let d='M'+points[0];
    const at=i=>atKnot(points,loop,i);
    for(let i=0;i<n-(loop?0:1);i++){
      const a=at(i-1), b=at(i), e=at(i+1), f=at(i+2);
      const p=b.map((x,j)=>(x+(e[j]-a[j])/6).toFixed(2));
      const q=e.map((x,j)=>(x-(f[j]-b[j])/6).toFixed(2));
      d+='C'+p+' '+q+' '+e;
    }
    return d+(loop?'Z':'');
  }
  const outlines=new WeakMap();
  function trace(route) {
    if(!outlines.has(route)){
      const path=route.mapped?'M'+route.roadPoints.map(([x,y])=>x.toFixed(3)+','+y.toFixed(3)).join('L')
        :line(route.points,route.loop);
      outlines.set(route,path);
    }
    const path=outlines.get(route),[x,y]=route.points[0];
    return `<g fill="none">
      <path d="${path}" stroke="#0b1a30" stroke-width="7"/>
      <path class="rr-track" d="${path}" stroke="#ffdc3d" stroke-width="3.6"/>
      <circle cx="${x}" cy="${y}" r="4.8" stroke="#0b1a30" stroke-width="1.8" fill="#fff"/>
    ${route.loop?'':`<circle cx="${route.points.at(-1)[0]}" cy="${route.points.at(-1)[1]}" r="4.5" stroke="#081326" stroke-width="1.8" fill="#c1ff29"/>`}</g>`;
  }
  function map(route) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 100" data-mapped="${route.mapped}" aria-label="${route.name} route${route.mapped?' · © OpenStreetMap contributors':''}" role="img">${trace(route)}</svg>`;
  }
  const ink='#06101d', lime='#c1ff29', paper='#f6fbff';
  const tau=Math.PI*2;
  const circle=(c,x,y,r,color,edge,w=1)=>{
    c.beginPath(); c.arc(x,y,r,0,tau);
    if(color){c.fillStyle=color;c.fill()}
    if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
  };
  const stroke=(c,points,color,width)=>{
    if(!points.length)return;
    c.beginPath();c.moveTo(...points[0]);
    for(let j=1;j<points.length;j++)c.lineTo(...points[j]);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  };
  function interpolate(knots,steps=8){
    const pts=[];
    for(let i=0;i<knots.length-1;i++){
      const a=knots[i-1]||knots[i],b=knots[i],d=knots[i+1],e=knots[i+2]||d;
      for(let j=0;j<steps;j++){
        const t=j/steps,t2=t*t,t3=t2*t;
        pts.push(b.map((v,k)=>v+(d[k]-v)*(3*t2-2*t3)+.42*((d[k]-a[k])*(t3-2*t2+t)+(e[k]-v)*(t3-t2))));
      }
    }
    pts.push(knots[knots.length-1]);return pts;
  }
  // Broad connecting corridors, water bodies and parkland anchor each inset.
  const bRoads=[
    [[-55,-40],[-11.4,-6],[-6.55,-4.2],[-4.8,-2.2],[-2,.5],[.1,.8],[1.7,1.2],[7.1,.85],[9.3,.65],[12.6,-.65],[23,-7],[55,-9]],
    [[-56,6],[-14.6,1],[-9.3,1.6],[-5.5,1.1],[-2,.5],[-.7,1.4],[.5,1.8],[2.3,2],[5.1,3.7],[11,4.8],[32,6]],
    [[-32,24],[-14.3,9.2],[-8.7,6.1],[-4.5,4.5],[-2,3.2],[.4,2.8],[2.1,3.8],[2.8,5.3],[4.3,7.6],[6.1,8.7],[13,13],[29,16]],
    [[-17,36],[-6.8,14.7],[-2.9,10.2],[-2.7,7.7],[-1,6],[-.9,3.5],[-.7,1.4],[-1.8,-1],[-1.3,-3.8],[-1,-7]],
    [[0,42],[-.36,16.5],[-.1,10.8],[.05,9.2],[-.8,5],[.4,2.8],[3,.9],[4.7,-4.2],[8,-12],[8.7,-22.6]],
    [[-.7,1.4],[.2,.1],[.8,-2.7],[2.7,-5.8],[4.3,-10],[4.4,-16]],
    [[-2,3.2],[-.7,5.7],[1.4,7.3],[2.8,9.2],[4.2,12.2],[7.5,17.4],[26,29],[41,48]],
    [[-2.2,-6.4],[-.58,-12.2],[-4,-19],[-16,-27],[-26,-34],[-29,-60]],
    [[6.4,-22.2],[7,-26],[9,-30],[5,-40],[3,-51]],
    [[-11,11.8],[-7.2,6.9],[-6,5.1],[-4.4,1],[-4.8,-2.2],[-4.5,-5.3]],
    [[-5.5,1.1],[-2.7,-1.3],[.8,-2.7],[3.8,-2.3],[6.3,-2.8]],
    [[-7,4.9],[-3,6.5],[.6,6.3],[3.3,6.8],[5.15,8.9]],
    [[.8,-2.7],[4,0],[5.1,3.7],[3.8,5.8],[2.8,5.3]]
  ];
  const dRoads=[
    [[-15,0],[-7,1],[-3,-.3],[-1,-1],[2,.3],[5.6,1],[14,1.2]],
    [[-16,13],[-7,1],[-7.7,-4],[-8,-10]],
    [[-4,16],[-3,6.3],[-2.8,4],[-1,-1],[-2,-7]],
    [[4,17],[.6,6.8],[.84,4.5],[2,.3],[1,-8]],
    [[2,.3],[4,3.25],[5.1,6.1],[9,11]],
    [[-12,6],[-5.2,5.7],[-4,4],[-5.6,3],[-5,-4]],
    [[-13,10],[-6,9],[-3,8.4],[.8,8.9],[4.3,6.5],[9,6.8],[12,9]]
  ];
  const bLakes=[[-1.85,-7.38,.77,.34],[1.25,-7.2,.65,.5],[.1,-10.7,.42,.88],[-1.1,-13.1,.85,.37],[6.8,6.86,1.5,.85],[5.2,8.25,.5,.39],[4.1,10,.39,.75],[9.5,5.82,.76,.51],[10.12,2.92,.37,.54],[8.21,.04,.34,.48],[11,-.82,.38,.77],[-.9,10.2,.22,.32],[-.4,8.65,.15,.22],[-5.24,-5.23,.44,.64],[-7.8,7.2,.47,.37]];
  function backdrop(c,w,h,mini,route,xy,sx,sy){
    const dl=route.city==='Delhi',kol=route.city==='Kolkata',rural=route.theme==='country';
    const grid=mini?7:12, G=c.createLinearGradient(0,0,w*.36,h);
    G.addColorStop(0,'#0b1523'); G.addColorStop(.5,'#132133');G.addColorStop(1,'#101928');
    c.fillStyle=G;c.fillRect(0,0,w,h);
    let seed=23113;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    // Angled neighbourhood block grids and hairline topographic contours.
    c.save();
    if(rural){
      for(let j=-80;j<h+64;j+=grid*.64){
        c.beginPath();
        for(let i=-5;i<w+8;i+=4)c.lineTo(i,j+10*Math.sin(.045*i+.012*j)+14*Math.cos(.018*i-.019*j)+4*Math.sin(.028*j-.08*i));
        c.strokeStyle='#29413f88';c.lineWidth=.65;c.stroke();
      }
    }
    const patch=grid*6;
    for(let j=-1;j<=h/patch+1;j++)for(let i=-1;i<=w/patch+1;i++){
      c.save(); c.translate((i+rand()*.35)*patch,(j+rand()*.38)*patch);
      c.rotate((rand()-.5)*1.35);
      const dense=!rural||rand()>.78;
      c.fillStyle=dense?(rand()>.5?'#142232':'#111e2e'):'#16293155';
      c.fillRect(-patch*.49,-patch*.49,patch*.98,patch*.98);
      if(dense){
        c.beginPath();
        for(let k=-3;k<=3;k++){
          const e=k*grid;
          c.moveTo(e,-patch/2);c.lineTo(e,patch/2);
          c.moveTo(-patch/2,e);c.lineTo(patch/2,e);
        }
        c.strokeStyle='#283c5073';c.lineWidth=mini ? .55 : .8;c.stroke();
        for(let k=0;k<5;k++){
          c.fillStyle=k===0?'#16302f':'#182939';
          c.fillRect((Math.floor(rand()*6)-3)*grid+1,(Math.floor(rand()*6)-3)*grid+1,grid-2,grid-2);
        }
      }
      c.restore();
    }
    c.restore();
    if(route.mapped){
      // Only neighboring mapped roads belong under a geographic trace.
      // Decorative blocks are subdued, arcade rivers and parks are omitted.
      for(const other of list){
        if(!other.mapped||other.atlas===route||other.city!==route.city)continue;
        c.beginPath();
        let lastX,lastY;
        for(const ll of other.atlas.geo){
          const [x,y]=xy(...route.project(ll));
          if(lastX!==undefined&&Math.abs(x-lastX)+Math.abs(y-lastY)<.6)continue;
          if(lastX===undefined || (x<0&&lastX<0)||(x>w&&lastX>w)||(y<0&&lastY<0)||(y>h&&lastY>h))c.moveTo(x,y);
          else c.lineTo(x,y);
          lastX=x;lastY=y;
        }
        c.lineWidth=3.2;c.strokeStyle='#0b1824';c.stroke();
        c.lineWidth=1.6;c.strokeStyle='#3b5672';c.stroke();
      }
      return;
    }
    if(route.local){
      if(route.city==='Mumbai'){
        const coast=interpolate([[-6,-30],[40,0],[33,25],[70,67],[124,110],[144,135]].map(p=>xy(...p)));
        c.fillStyle='#0d344b';c.beginPath();
        for(const p of coast)c.lineTo(...p);
        c.lineTo(0,h);c.lineTo(0,0);c.fill();
        stroke(c,coast,'#185874',2);
      }
      return;
    }
    const shape=(x,y,rx,ry,water=false)=>{
      const [X,Y]=xy(x,y);rx*=sx;ry*=sy;
      if(X+rx*1.5<0||Y+ry*1.5<0||X-rx*1.5>w||Y-ry*1.5>h)return;
      c.beginPath();
      for(let k=0;k<35;k++){
        const a=k*tau/35,b=1+.135*Math.sin(5*a+x)+.09*Math.cos(8*a+y)+.055*Math.sin(a*12);
        c.lineTo(X+rx*b*Math.cos(a),Y+ry*b*Math.sin(a));
      }
      c.closePath();c.fillStyle=water?'#0c3850':'#163435';c.fill();
      c.strokeStyle=water?'#205670':'#20443e';c.lineWidth=.8;c.stroke();
    };
    const parks=kol?[[.1,2.5,.7,.9],[10.65,-4.05,.7,.9],[6.25,-.65,.45,.48],[4.35,2,.42,.58],[1.4,6.2,.38,.44]]:dl?[[-6,1.6,1.4,.85],[-4.7,6.79,1.1,.56],[-1.7,3,.77,.5],[1.4,6,.6,.5],[4.1,5.8,.41,.5]]:
      [[-1.85,-7.4,.96,.52],[-.2,1.15,.43,.54],[-1.26,4.26,.62,.65],[-2.48,-2.8,.81,1.45],[-7.8,3.3,1.4,.93],[-1.45,-11.1,.66,.9],[3.2,-13.6,1.2,.6],[5.4,4,.62,.64],[7.05,6.71,1.86,1.06],[-.4,.15,.25,.11]];
    parks.forEach(p=>shape(...p));
    const kolGrid=[[ [4.15,2.3],[3.85,.5],[4.2,-1.2],[5.1,-2.2],[6.4,-2.1],[7.5,-1.3],[8.35,-.1],[7.55,1.35],[6.5,2.15],[5.25,2.45],[4.15,2.3] ],[[4.05,.2],[5.4,.15],[6.65,.12],[7.99,.28]],[[4.63,-1.65],[5.1,-.6],[5.4,.15],[5.6,1.4],[5.25,2.45]],[[6.0,-2.2],[6.15,-.8],[6.65,.12],[6.8,1.6]],[[4.3,1.25],[5.6,1.4],[6.8,1.6],[7.55,1.35]],[[7.5,-1.3],[6.15,-.8],[5.1,-.6],[3.95,-.65]],[[8.35,-.1],[9.2,-.25],[9.15,.85],[8.0,1.0]],[[8.5,.45],[9.15,.3]]];
    const lines=kol?kolGrid:dl?dRoads:bRoads;
    function artery(path,main=false){
      const line=interpolate(path.map(p=>xy(...p)),6);
      stroke(c,line,'#0a1420',mini?2:main?4.2:2.6);
      stroke(c,line,main?'#354961':'#293e54',mini?1.2:main?2.65:1.45);
    }
    lines.forEach(p=>artery(p));
    if(typeof sectors!=='undefined'){
      for(const k of kol?['kolkataCentral','kolkataNorth','kolkataEast','kolkataSouth','kolkataVIP','kolkataSaltLake']:dl?['delhi','delhiOuter']:['nice','kia','strr','elevated','cable','double','north','south','east','west']){
        if(sectors[k])artery(sectors[k].map(p=>p.slice(1,3)),true);
      }
    }
    if(kol){
      const river=interpolate([[-2.4,-6],[-2.25,-3],[-2.2,-1],[-2.45,1.4],[-3.8,6],[-5.6,9]].map(p=>xy(...p)));
      stroke(c,river,'#1d4657',sx*.8);stroke(c,river,'#0e344a',sx*.65);
    }else if(dl){
      const river=interpolate([[7.3,-5],[6.5,-.8],[6.6,1.6],[5.8,3],[6.95,6],[7.2,10]].map(p=>xy(...p)));
      stroke(c,river,'#1d4657',sx*.52);stroke(c,river,'#0e344a',sx*.4);
    }else bLakes.forEach(p=>shape(...p,true));
    const vignette=c.createRadialGradient(w/2,h/2,0,w/2,h/2,.57*w);
    vignette.addColorStop(.2,'#02091400');vignette.addColorStop(1,'#040a1385');
    c.fillStyle=vignette;c.fillRect(0,0,w,h);
  }
  function drawAtlas(canvas,r){
    const route=r.atlas,w=canvas.clientWidth,h=canvas.clientHeight;
    if(w<10||h<10)return;
    const mini=false,focus=-1,dpr=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    canvas.setAttribute('aria-label',r.name+' route map');
    const off=document.createElement('canvas');off.width=canvas.width;off.height=canvas.height;
    const c=off.getContext('2d');c.scale(dpr,dpr);
    c.lineJoin='round';c.lineCap='round';
    const extent=route.polyline||route.points.map(p=>p.slice(1,3));
    const xs=extent.map(p=>p[0]),ys=extent.map(p=>p[1]);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    const a=(w-(mini?24:Math.min(108,w*.24)))/Math.max(.05,x1-x0),b=(h-(mini?25:Math.min(69,h*.33)))/Math.max(.05,y1-y0);
    const sx=Math.min(a,b),sy=sx;
    const xy=(x,y)=>[w/2+(x-(x0+x1)/2)*sx,h/2+(y-(y0+y1)/2)*sy+(mini?2:3)];
    backdrop(c,w,h,mini,route,xy,sx,sy);
    const knots=route.points.map(p=>xy(p[1],p[2]));
    const line=[];
    if(route.polyline){
      for(const p of route.polyline)line.push(xy(...p));
    }else marks(route.loop?knots.slice(0,-1):knots,route.loop,r.length,line);
    const lw=mini?2.6:4,last=knots.length-1;
    stroke(c,line,ink,lw+4);c.shadowColor='#a8ff1799';c.shadowBlur=mini?4:9;
    stroke(c,line,lime,lw);c.shadowBlur=0;
    if(route.concept){
      const join=route.stops.indexOf('Hoskote');
      const future=join<0?[]:line.slice(join*8);
      if(future.length>1){
        c.setLineDash([3,6]);stroke(c,future,'#192d24',lw+.4);c.setLineDash([]);
      }
    }
    const important={full:['KR Puram','Silk Board','Nayandahalli','Marathahalli','Sumanahalli','Nagawara','JP Nagar','BEL Circle','Bellandur','Hennur','BTM Layout'],
      concept:['Hoskote','Hosur','Ramanagara','Devanahalli','Malur','Kunigal Road','Anekal','Magadi Road'],
      sapa:['Mandya','Ramanagara','Mysuru','Maddur','Channapatna','Srirangapatna'],
      north:['Manyata Tech Park','Hennur','Horamavu','Nagawara'],east:['Marathahalli','Bellandur','Agara Lake','Doddanekundi'],
      satellite:['Devanahalli','Doddaballapur','Nalluru Toll','Hulikunte Toll'],
      airport:['Yelahanka','Trumpet Interchange','Sadahalli Toll','Jakkur Cross','Bagalur Cross'],
      west:['Sumanahalli','BEL Circle','Nagarbhavi','CMTI'],south:['JP Nagar','Kadirenahalli','Jayadeva','Hosakerehalli']};
    const order=[...new Set([focus,0,route.loop?-1:last,...(important[route.id]||[]).map(s=>route.stops.indexOf(s)),Math.floor(last/2),...knots.map((_,i)=>i)])].filter(i=>i>=0&&i<=last);
    const boxes=[],labels=[],show=new Set();
    const edge=mini?3:6;
    // Move the compass away from end flags in the upper-right corner.
    const northX=knots[last][0]>w-(mini?31:43)&&knots[last][1]<(mini?36:60)?(mini?10:17):w-(mini?10:17);
    boxes.push([northX-10,0,northX+10,mini?21:36]);
    function overlap([l,t,r,b],[L,T,R,B],g=3){return r+g>L&&R+g>l&&b+g>T&&B+g>t}
    const size=mini?9:Math.min(12,Math.max(10.5,w/36));
    const maxCount=mini?0:Math.min(knots.length,Math.max(4,Math.round(w*h/11350)));
    const [fx,fy]=knots[last],loop=route.loop;
    const flagX=fx+(loop?(mini?4:8):0),flagY=fy-(mini?2:4);
    boxes.push([flagX-2,flagY-(mini?11:17),flagX+(mini?9:14),flagY+2]);
    // Place the selected stop first. The remaining labels must clear the route and each other.
    function place(name,x,y,color,style,primary,center=false){
      const fs=style==='area'?size*.88:size+(primary ? .45 : 0);
      c.font='700 '+fs+'px Body, Arial, sans-serif';
      const maxText=Math.max(48,Math.min(w-2*edge-10,w*.5));
      if(c.measureText(name).width>maxText){
        name=name.split(' · ')[0];
        if(c.measureText(name).width>maxText){
          while(name.length>1&&c.measureText(name+'…').width>maxText)name=name.slice(0,-1);
          name+='…';
        }
      }
      const tw=Math.ceil(c.measureText(name).width),bw=tw+10,bh=Math.ceil(fs+7);
      const gap=style==='focus'?12:primary?10:6;
      const ds=center?[[0,0]]:[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,-1],[1,1],[-1,1]];
      // Give an endpoint jammed between the flag and screen edge a second
      // row of candidate positions, without changing the map's zoom.
      if(style==='terminal')ds.push([1.4,0],[-1.4,0],[1.4,1],[-1.4,1],[0,-1.6],[1.4,-1.6],[-1.4,-1.6]);
      let best=Infinity,choice;
      for(let j=0;j<ds.length;j++){
        const [dx,dy]=ds[j], ox=x+dx*(gap+bw/2),oy=y+dy*(gap+bh/2);
        const X=Math.max(edge+bw/2,Math.min(w-edge-bw/2,ox)),Y=Math.max(edge+bh/2,Math.min(h-edge-bh/2,oy));
        const box=[X-bw/2,Y-bh/2,X+bw/2,Y+bh/2];
        const collisions=boxes.filter(r=>overlap(r,box,2)).length;
        let cuts=0;
        for(let k=0;k<line.length;k++){
          const [u,v]=line[k];
          if(u>=box[0]-2&&u<=box[2]+2&&v>=box[1]-2&&v<=box[3]+2){
            if(++cuts>=8||!primary)break;
          }
        }
        if((cuts||collisions)&&!primary)continue;
        const adj=Math.hypot(X-ox,Y-oy);
        if(!primary&&adj>15)continue;
        const score=collisions*1000+cuts*90+adj+j*1.2;
        if(score<best){best=score;choice={name,color,style,X,Y,bw,bh,box,font:c.font}}
      }
      if(!choice||best>=1000&&style!=='focus')return false;
      boxes.push(choice.box);labels.push(choice);return true;
    }
    if(!mini){
      for(const i of order){
        if(show.size>=maxCount)break;
        if(!route.stops[i])continue;
        if(loop&&i===last&&focus!==last||loop&&i===0&&focus===last)continue;
        const selected=i===focus, endpoint=i===0||i===last;
        if(place(route.stops[i],...knots[i],selected?ink:endpoint?paper:'#c4d5e5',selected?'focus':endpoint?'terminal':'normal',selected||endpoint))show.add(i);
      }
      if(!route.mapped&&['full','concept'].includes(route.id))place('BENGALURU',...xy(0,1.5),'#758fa9','area',false,true);
    }

    let prev;
    knots.forEach(([x,y],i)=>{
      if(!route.stops[i]||mini||i===0||i===last||i===focus||prev&&!show.has(i)&&Math.hypot(prev[0]-x,prev[1]-y)<6)return;
      prev=[x,y];circle(c,x,y,show.has(i)?3.8:2.4,ink,lime,1.3);
      if(show.has(i))circle(c,x,y,1.32,paper);
    });
    circle(c,...knots[0],mini?3.1:5.2,ink,lime,1.6);
    if(!loop)circle(c,fx,fy,mini?2.6:4.4,paper,ink,1.4);
    const f=mini?2:3.35;
    stroke(c,[[flagX,flagY+1],[flagX,flagY-5*f]],ink,3.4);
    stroke(c,[[flagX,flagY+1],[flagX,flagY-5*f]],paper,1.4);
    c.fillStyle=ink;c.fillRect(flagX,flagY-5*f,4*f,3*f);c.fillStyle=paper;
    for(let i=0;i<4;i++)for(let j=0;j<3;j++)if((i+j)%2===0)c.fillRect(flagX+i*f,flagY+(j-5)*f,f,f);
    if(focus>=0){
      const [x,y]=knots[focus];circle(c,x,y,10,'#c1ff2933',lime,1.2);circle(c,x,y,5,ink,paper,2);circle(c,x,y,2.5,lime);
    }
    c.textAlign='center';c.textBaseline='middle';
    for(const {name,color,style,X,Y,bw,bh,font} of labels){
      c.font=font;
      if(style==='focus'){
        c.fillStyle=lime;c.beginPath();c.roundRect(X-bw/2,Y-bh/2,bw,bh,4);c.fill();
      }else{
        c.strokeStyle='#081321';c.lineWidth=3.7;c.strokeText(name,X,Y+.6);
      }
      c.fillStyle=color;c.fillText(name,X,Y+.6);
    }
    c.fillStyle='#bdd1e1'; c.font='700 '+(mini?8:10)+'px Body, Arial, sans-serif';
    c.fillText('N',northX,mini?8:14);
    const ny=mini?13:21,ns=mini?3.2:5;
    c.beginPath();c.moveTo(northX,ny);c.lineTo(northX+ns,ny+2*ns);c.lineTo(northX,ny+1.4*ns);c.lineTo(northX-ns,ny+2*ns);c.fill();
    canvas.getContext('2d').drawImage(off,0,0);
  }
  function choose(currentRoute,onSelect,onCancel){
    let route=list.find(r=>r.id===currentRoute?.id)||list[0];
    const selected=new Map([[route.city,route]]);
    const panel=document.createElement('dialog');
    panel.className='rr-picker';
    panel.setAttribute('aria-labelledby','rr-title');
    panel.innerHTML=`<div class="rr-content">
      <header><h2 id="rr-title">Choose a track</h2><button class="square rr-close" aria-label="Close">×</button></header>
      <div class="rr-cities" role="group" aria-label="Cities"></div>
      <div class="rr-filters" role="group" aria-label="Filter routes"></div>
      <div class="rr-body">
        <div class="rr-list" role="group" aria-label="Tracks"></div>
        <div class="rr-preview">
          <div class="rr-atlas"><canvas role="img"></canvas></div>
          <div class="rr-stops"></div>
          <div class="rr-credit" hidden>
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>
            <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">ODbL</a>
            <a href="https://project-osrm.org/" target="_blank" rel="noopener noreferrer">OSRM</a>
            <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">Fix the map</a>
          </div>
        </div>
      </div>
      <footer><div aria-live="polite"><b class="rr-name"></b><small class="rr-length"></small></div>
        <button class="primary rr-confirm">Select track</button></footer>
    </div>`;
    const get=q=>panel.querySelector('.rr-'+q);
    const canvas=get('atlas').querySelector('canvas');
    const draw=()=>drawAtlas(canvas,route);
    const observer=window.ResizeObserver?new ResizeObserver(draw):null;
    function finish(save){
      observer?.disconnect();window.removeEventListener('resize',draw);
      panel.close();panel.remove();
      if(save)onSelect(route);else onCancel();
    }
    function paint(){
      for(const b of get('list').children)b.setAttribute('aria-pressed',b.dataset.track===route.id);
      get('name').textContent=route.name;
      get('length').textContent=[route.kind,route.loop?'1 lap':'Sprint',km(route)].join(' · ').toUpperCase();
      panel.dataset.kind=route.kind;
      const p=route.places;
      get('stops').textContent=route.loop?[p[0],p[Math.floor(p.length/2)],p[0]].join(' → '):[p[0],p.at(-1)].join(' → ');
      draw();
    }
    function cityPage(city){
      route=selected.get(city)||list.find(r=>r.city===city);
      for(const b of get('cities').children)b.setAttribute('aria-pressed',b.dataset.name===city);
      const filters=get('filters');
      const pool=list.filter(r=>r.city===city);
      const names=['All'];
      if(pool.some(r=>r.mapped)&&pool.some(r=>!r.mapped))names.push('Mapped');
      if(city==='Bengaluru')names.push(...groups.slice(0,4));
      filters.replaceChildren();filters.hidden=names.length<2;
      for(const name of names){
        const b=document.createElement('button');
        const compact={'Ring roads':'Ring','City drives':'City'}[name];
        if(compact){
          b.setAttribute('aria-label',name);
          b.innerHTML=`<span>${name}</span><span class="rr-compact">${compact}</span>`;
        }else b.textContent=name;
        b.dataset.filter=name;b.onclick=()=>filterPage(city,name);
        filters.append(b);
      }
      filters.scrollLeft=0;
      filterPage(city,'All');
    }
    function focusRow(){
      const box=get('list'),b=box.querySelector('[aria-pressed=true]');
      if(!b)return;
      const y=b.getBoundingClientRect().top-box.getBoundingClientRect().top;
      if(y<0||y+b.offsetHeight>box.clientHeight)box.scrollTop+=y-(box.clientHeight-b.offsetHeight)/2;
    }
    function filterPage(city,name){
      const pool=list.filter(r=>r.city===city&&(name==='All'||r.category===name||r.kind===name));
      get('credit').hidden=!pool.some(r=>r.mapped);
      if(!pool.includes(route))route=pool[0];
      selected.set(city,route);
      for(const b of get('filters').children)b.setAttribute('aria-pressed',b.dataset.filter===name);
      get('list').replaceChildren();
      for(const r of pool){
        const b=document.createElement('button');
        b.dataset.track=r.id;
        b.dataset.kind=r.kind;
        b.title=r.name+' · '+r.kind+' · '+r.length.toLocaleString('en-IN')+' m';
        b.innerHTML=map(r)+`<span>${r.name}<small><b>${r.kind}</b> · ${km(r)}</small></span>`;
        b.querySelector('svg').setAttribute('aria-hidden','true');
        b.onclick=()=>{route=r;selected.set(city,r);paint();focusRow()};
        get('list').append(b);
      }
      get('list').scrollTop=0;paint();focusRow();
    }
    panel.addEventListener('keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey)return;
      const from=e.target.closest('button');
      if(!from)return;
      const group=from.parentElement;
      if(![get('cities'),get('list'),get('filters')].includes(group))return;
      const buttons=[...group.children],index=buttons.indexOf(from);
      let next;
      const step=group===get('list')&&buttons.length>1&&buttons[0].offsetTop===buttons[1].offsetTop?2:1;
      if(e.key==='ArrowDown')next=Math.min(index+step,buttons.length-1);
      else if(e.key==='ArrowUp')next=Math.max(index-step,0);
      else if(e.key==='ArrowRight')next=index+1;
      else if(e.key==='ArrowLeft')next=index-1;
      else if(e.key==='Home')next=0;
      else if(e.key==='End')next=buttons.length-1;
      else return;
      e.preventDefault();
      const target=buttons[(next+buttons.length)%buttons.length];
      target.focus({preventScroll:true});target.click();
      if(group===get('filters'))target.scrollIntoView({block:'nearest',inline:'nearest'});
    });
    const pictures={'Bengaluru':'blr.webp','Delhi':'del.webp','Kolkata':'kolkata-city.webp'};
    for(const city of cities){
      const b=document.createElement('button');
      b.dataset.name=city;
      b.innerHTML=`<span>${city}</span>`;
      const paintSky=()=>{
        const sky=document.createElement('canvas');
        sky.width=410;sky.height=200;sky.setAttribute('aria-hidden','true');
        drawSkyline(sky.getContext('2d'),410,200,city);
        b.prepend(sky);
      };
      if(pictures[city]){
        const img=new Image(); img.alt='';
        img.onerror=()=>{img.remove();paintSky()};
        b.prepend(img);img.src='/'+pictures[city];
      }else paintSky();
      b.onclick=()=>cityPage(city);
      get('cities').append(b);
    }
    get('close').onclick=()=>finish(false);
    get('confirm').onclick=()=>finish(true);
    panel.addEventListener('cancel',e=>{e.preventDefault();finish(false)});
    panel.addEventListener('click',e=>{if(e.target===panel)finish(false)});
    cityPage(route.city);
    document.body.append(panel);
    panel.showModal();
    draw();focusRow();
    observer?.observe(get('atlas'));window.addEventListener('resize',draw);
    get('cities').querySelector('[aria-pressed=true]').focus({preventScroll:true});
  }
  const byId=id=>list.find(r=>r.id===id)||sprints.find(r=>r.id===id);
  window.RushRoutes={list,choose,map,sprints,byId};
})();
