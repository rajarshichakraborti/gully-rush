// A private heat uses a star of existing data-only links. One disposable offer
// per seat, one invite, and no persistent score or identity on the relay.
(() => {
 'use strict';
 const labels=['Host','Mint','Coral','Gold','Sky','Violet','Peach','Lime'];
 const colors=['#ffdc00','#68ffcd','#ff6f80','#ffa434','#66d8ff','#cfadff','#ffbba5','#adff54'];
 const valid=i=>Number.isInteger(i)&&i>=0&&i<8;
 const format=t=>Math.floor(t/6000)+':'+String(Math.floor(t/100)%60).padStart(2,'0')+'.'+String(t%100).padStart(2,'0');
 const el=id=>document.getElementById(id);
 const set=(id,msg)=>{const node=el(id);if(node)node.textContent=msg};
 const first=()=>document.querySelector('#choices button');
 const now=()=>performance.now();
 function open({route,setup,keys,title,dialog,menu,pick,play,share,names,choice,vehicleKey,routeKey}){
   const host=!keys;
   const opts=names.map((n,i)=>'<option '+(i===choice(setup)?'selected':'')+'>'+n.name+'</option>').join('');
   const label=host?'<label class="driver">Shared ride<select id="partyRide">'+opts+'</select></label>':'';
   dialog(host?'Private room':'Join private room',title+label+
    '<p>2–8 players · Three heats · One ride</p><p>Race together without contact. Earn points for each rival you beat. Fastest time after penalties wins each heat.</p>'+
    '<p class="muted">Stay connected to the host. A direct connection can share your IP address with the host or invited guests.</p>',
    [[host?'Open room':'Join heat',()=>lobby(host?names[el('partyRide').selectedIndex]:null)],['Back',host?pick:menu]],host?pick:menu);
   function lobby(ride){
     let me=host?0:-1,stage='lobby',closed=false,guest,run,heat=1,round=0;
     let countdownTimer,heartbeat,quitTimer,timeout,endWait,joinLimit,rank='—',lead='',url='';
     let field=[0],positions=new Map(),times=new Map(),points=Array(8).fill(0),actors=new Map(),dnf=new Set(),ready=new Set();
     let sent=-1,allGone=false,offers=0,matchKey=routeKey(route);
     const seats=new Map(),peers=new Map(),offered=new Set();
     const broadcast=msg=>{for(const link of peers.values())link.send(msg)};
     function clear(){
       clearInterval(countdownTimer);clearTimeout(timeout);clearInterval(heartbeat);clearTimeout(quitTimer);clearTimeout(joinLimit)
     }
     function exit(){
       if(closed)return;
       closed=true;clear();
       if(host)for(const link of seats.values())link.close();
       else guest?.close()
     }
     function leave(){exit();menu()}
     function fail(reason){
       exit();dialog('Room closed','<p id="partyError"></p>',[['Multiplayer',pick],['Garage',menu]],menu);set('partyError',reason)
     }
     const roster=()=>[0,...peers.keys()].sort((a,b)=>a-b);
     const validField=a=>Array.isArray(a)&&a.length>=1&&a.length<=8&&a[0]===0&&a.every(valid)&&new Set(a).size===a.length;
     const name=id=>id===me?'You · '+labels[id]:labels[id];
     function drawRoster(){
       if(closed||stage!=='lobby')return;
       if(host){
         field=roster();broadcast({t:'lobby',field});
         first().disabled=field.length<2;
         const copy=el('partyCopy');if(copy)copy.disabled=!offered.size;
         set('partyStatus',field.length===8?'Full grid. Start when ready.':!offered.size?(offers?'No open seats.':'Creating private invites…'):'Send this link to your friends. Seats expire in 2½ minutes.')
       }else set('partyStatus','You’re in. Waiting for the host to start.');
       set('partyCount',field.length+' / 8 · '+ride.name);
       set('partyGrid',field.map(name).join('  ·  '))
     }
     function room(){
       const input=host?'<input id="roomLink" readonly aria-label="Private room invite">':'';
       const actions=host?[['Start heat',begin],['Copy invite',copy]]:[];
       if(host&&navigator.share)actions.push(['Share',()=>navigator.share({title:'Gully Rush',url,text:'Join my private heat on '+route.name+'!'}).catch(()=>{})]);
       actions.push(['Leave',leave]);
       dialog('Private room',title+'<div class="duelStanding" id="partyCount"></div><p id="partyGrid"></p>'+input+'<p id="partyStatus" role="status"></p>',actions,leave);
       if(host){
         el('roomLink').value=url;
         const buttons=document.querySelectorAll('#choices button');buttons[1].id='partyCopy';
       }
       drawRoster()
     }
     async function copy(){
       try{await navigator.clipboard.writeText(url);set('partyStatus','Invite copied. Send the same link to each friend.')}
       catch{el('roomLink')?.select();set('partyStatus','Select and copy the invitation.')}
     }
     function connected(id,link,data){
       if(closed||stage!=='lobby'||peers.has(id))return;
       if(data.t!=='join'||data.course!==matchKey||data.version!==100){link.close();offered.delete(id);drawRoster();return}
       peers.set(id,link);offered.delete(id);
       link.send({t:'welcome',id,course:matchKey,ride:vehicleKey(ride),field:roster()});
       drawRoster()
     }
     function hostLobby(){
       for(let id=1;id<=7;id++){
         const link=GullyLink.host({
           onOffered(){if(closed||stage!=='lobby')return;offered.add(id);offers++;if(offered.size===1||offers===7)drawRoster()},
           onData(data){
             if(closed)return;
             if(!peers.has(id))return connected(id,link,data);
             if(data.round!==round)return;
             if(data.t==='car'&&stage==='race'&&!times.has(id)&&validCar(data.p))positions.set(id,data.p);
             if(data.t==='finish'&&stage==='race'&&validTime(data.cs))finish(id,data.cs);
             if(data.t==='again'&&stage==='results'){ready.add(id);readyState()}
           },
           onClose(){
             if(closed)return;
             offered.delete(id);seats.delete(id);
             if(peers.delete(id)){
               if(stage==='race'||stage==='countdown'){
                 if(!times.has(id))dnf.add(id);
                 if(stage==='race')checkFinish()
               }
               if(stage==='results')readyState()
             }
             if(stage==='lobby'){
               if(!seats.size)return fail('No seats open. Create a new room or try a time challenge.');
               drawRoster()
             }
           }
         },true);
         seats.set(id,link)
       }
       url=location.origin+'/#party='+matchKey+'.'+[...seats.values()].map(link=>link.id).join('');
       room()
     }
     function joinLobby(){
       const pool=keys.match(/.{32}/g);
       dialog('Joining heat',title+'<p id="partyStatus" role="status">Finding a seat…</p>',[['Cancel',leave]],leave);
       const next=()=>{
         if(closed)return;
         if(!pool.length){fail('No available seats. The room may be full or the race has started.');return}
         // Shuffle seats to spread concurrent joins. Try a different seat on
         // a consumed invite. Never dial every candidate at once.
         const key=pool.splice(Math.floor(Math.random()*pool.length),1)[0];
         set('partyStatus','Connecting to the host…');
         guest=GullyLink.join(key,{
           onReady(){guest.send({t:'join',course:matchKey,version:100})},
           onData:data=>{
             if(closed)return;
             if(data.t==='welcome'&&stage==='lobby'&&me<0&&valid(data.id)&&data.id&&validField(data.field)&&data.field.includes(data.id)){
               ride=names.find(r=>vehicleKey(r)===data.ride);
               if(!ride||data.course!==matchKey)return fail('Track or vehicle mismatch. Refresh the game.');
               clearTimeout(joinLimit);me=data.id;field=data.field;room();return
             }
             if(me<0)return;
             if(data.t==='lobby'&&stage==='lobby'&&validField(data.field)&&data.field.includes(me)){field=data.field;drawRoster()}
             if(data.t==='go'&&(stage==='lobby'||stage==='results'&&ready.has(me))&&data.round===round+1&&validField(data.field)&&data.field.includes(me)&&[1,2,3].includes(data.heat)){
               field=data.field;heat=data.heat;begin();return
             }
             if(round!==data.round)return;
             if(data.t==='field'&&stage==='race'&&Array.isArray(data.cars)&&data.cars.length<=8){
               for(const row of data.cars){
                 if(!Array.isArray(row)||row.length!==10||!field.includes(row[0]))continue;
                 const [id,cs,...car]=row;
                 if(id!==me&&validCar(car))positions.set(id,car);
                 if(cs===-1)dnf.add(id);else if(validTime(cs))times.set(id,cs)
               }
               refresh()
             }
             if(data.t==='result'&&stage==='race'&&run?.over&&Array.isArray(data.rows)&&data.rows.length===field.length&&
                 data.rows.every(row=>Array.isArray(row)&&row.length===3&&field.includes(row[0])&&(row[1]===-1||validTime(row[1]))&&Number.isInteger(row[2])&&row[2]>=0&&row[2]<=21)){
               results(data.rows)
             }
             if(data.t==='ready'&&stage==='results'&&validField(data.field)&&Number.isInteger(data.n)){
               set('partyStatus',data.n+' / '+data.field.length+' ready for the next race.')
             }
           },
           onClose:reason=>{
             if(closed)return;
             if(me<0){if(/two racers|expired|unavailable\. Ask/.test(reason))next();else fail(reason);return}
             if(stage==='results'){endSeries();return}
             if(stage==='race'){
               allGone=true;session.disconnected=true;clear();session.onDrop?.();endWait?.(null)
             }else fail('Host left the room.')
           }
         },true)
       };
       joinLimit=setTimeout(()=>fail('Couldn’t join the host. Ask for a fresh invite.'),54000);
       next()
     }
     function begin(){
       if(closed||!['lobby','results'].includes(stage))return;
       if(host){
         field=roster();if(field.length<2)return;
         if(stage==='results'){heat=heat%3+1;if(heat===1)points.fill(0)}
         for(const [id,link] of seats)if(!peers.has(id))link.close();
         broadcast({t:'go',round:round+1,field,heat})
       }
       stage='countdown';round++;ready.clear();times.clear();positions.clear();dnf.clear();actors.clear();run=null;sent=-1;endWait=null;
       dialog('Heat '+heat+' of 3',title+'<div class="duelStanding" id="partyStatus"></div><p>'+field.length+' racers · '+ride.name+'</p>',[['Leave',leave]],leave);
       const launch=now()+3000;
       const update=()=>set('partyStatus','Race starts in '+Math.max(1,Math.ceil((launch-now())/1000)));
       update();countdownTimer=setInterval(update,120);
       timeout=setTimeout(()=>{
         clearInterval(countdownTimer);if(closed)return;
         stage='race';play(session,ride);
         if(host)heartbeat=setInterval(pulse,105)
       },3000)
     }
     // Eighths of a metre in longitudinal motion, thousandths for lane/pose.
     const pack=r=>[Math.round(r.d*8),Math.round(r.x*1000),Math.round(r.height*1000),Math.round(r.lean*1000),Math.round(r.spinAngle*1000),Math.round(r.v*10),Math.round(r.driftAngle*10),r.penalty];
     const validCar=p=>Array.isArray(p)&&p.length===8&&p.every(Number.isInteger)&&p[0]>=0&&p[0]<=route.length*8&&Math.abs(p[1])<=1400&&p[2]>=0&&p[2]<=1350&&Math.abs(p[3])<=1100&&Math.abs(p[4])<=6400&&p[5]>=0&&p[5]<=1400&&Math.abs(p[6])<=480&&p[7]>=0&&p[7]<=1200;
     const validTime=n=>Number.isInteger(n)&&n>=route.length/140*100&&n<1800000;
     const empty=[0,0,0,0,0,0,0,0];
     function pulse(){
       if(stage!=='race'||closed)return;
       broadcast({t:'field',round,cars:field.map(id=>[id,dnf.has(id)?-1:times.get(id)||0,...(positions.get(id)||empty)])});
       refresh()
     }
     function refresh(){
       if(!run)return;
       let ahead=0,best=0;
       for(const [id,a] of actors){
         a.active=!dnf.has(id);
         if(!a.active)continue;
         const p=positions.get(id)||empty;
         const d=times.has(id)?route.length:p[0]/8;
         Object.assign(a,{goal:d,pose:p,v:p[5]/10,age:now()});
         if(d>run.d)ahead++;best=Math.max(best,d)
       }
       rank=['1st','2nd','3rd','4th','5th','6th','7th','8th'][ahead]+' / '+field.length;
       const remaining=field.length-dnf.size;
       lead='Heat '+heat+' / 3 · '+(remaining<=1?'Rivals left':ahead?Math.round(best-run.d)+' m behind':'Leading');
       if(run.over)set('partyStatus',times.size+' / '+field.length+' finished')
     }
     function finish(id,cs){
       if(times.has(id)||dnf.has(id)||stage!=='race')return;
       times.set(id,cs);
       if(id===0&&!quitTimer)quitTimer=setTimeout(()=>{
         if(closed||stage!=='race')return;
         for(const i of field)if(!times.has(i)&&i!==me){
           dnf.add(i);peers.get(i)?.send({t:'timeout',round});peers.get(i)?.close();peers.delete(i)
         }
         checkFinish()
       },90000);
       checkFinish()
     }
     function checkFinish(){
       if(stage!=='race'||field.some(id=>!times.has(id)&&!dnf.has(id)))return;
       const rows=field.map(id=>[id,times.get(id)??-1,0]).sort((a,b)=>(a[1]<0?Infinity:a[1])-(b[1]<0?Infinity:b[1]));
       for(const row of rows){
         if(row[1]>=0)points[row[0]]+=rows.filter(other=>other[1]<0||other[1]>row[1]).length;
         row[2]=points[row[0]]
       }
       broadcast({t:'result',round,rows});results(rows)
     }
     function endSeries(){
       first().disabled=true;set('partyStatus','Room closed. You can share your best time or return to the garage.')
     }
     function readyState(){
       if(!peers.size){endSeries();return}
       const seats=roster(),n=seats.filter(id=>ready.has(id)).length;
       broadcast({t:'ready',round,field:seats,n});
       set('partyStatus',n+' / '+seats.length+' ready for the next race.');
       if(n===seats.length)begin()
     }
     function again(){
       if(stage!=='results'||ready.has(me)||closed)return;
       ready.add(me);first().disabled=true;set('partyStatus','Waiting for other players…');
       if(host)readyState();else guest.send({t:'again',round})
     }
     function results(rows){
       stage='results';clear();quitTimer=null;
       const final=heat===3;
       if(final)rows.sort((a,b)=>b[2]-a[2]);
       const board=rows.map(([id,t,p])=>'<div class="row'+(id===me?' mine':'')+'"><b>'+name(id)+'</b><span>'+(t===-1?'DNF':format(t))+' · '+p+' pts</span></div>').join('');
       dialog(final?'Cup results':'Heat '+heat+' results','<p>'+route.name+' · '+ride.name+'</p>'+board+
         '<p id="partyStatus" role="status">'+(final?'Most points across three races wins.':'Penalties included · One point per racer beaten.')+'</p>',
        [[final?'New cup':'Next heat',again],['Share best',share],['Garage',leave]],leave,'over');
       if(host&&!peers.size)endSeries()
     }
     const session={
       exit,leave,onDrop:null,disconnected:false,get vehicle(){return ride},rank:()=>rank,
       prepare(r){
         run=r;r.rivals=[];r.items=r.items.filter(a=>!a.rival);r.peer=null;r.pack=[];rank='— / '+field.length;lead='Heat '+heat+' / 3';
         for(const group of [r.items,r.pending||[]])for(const item of group)if(item.kind==='pulse')item.kind='bolt';
         for(const id of field)if(id!==me){
           const a={kind:ride.ride,variant:ride.variant,lane:0,d:0,lean:0,lift:0,spinAngle:0,driftAngle:0,goal:0,v:0,age:0,name:labels[id],color:colors[id],active:true};
           actors.set(id,a);r.pack.push(a)
         }
       },
       frame(){
         if(allGone){run.pack=[];return 'Host left'}
         if(run.t-sent>=.088){
           sent=run.t;const p=pack(run);positions.set(me,p);if(!host)guest.send({t:'car',round,p})
         }
         const frameTime=now();
         for(const a of actors.values())if(a.active&&a.pose){
           // Interpolate the presentation only. Positions and placings are
           // computed from received samples, not per-client frame rates.
           const ease=1-Math.exp(-Math.min(200,frameTime-(a.last??0))/44),p=a.pose;
           a.last=frameTime;
           a.lane+=(p[1]/1000-a.lane)*ease;
           a.lift+=(p[2]/1000-a.lift)*ease;
           a.lean+=(p[3]/1000-a.lean)*ease;
           a.driftAngle+=(p[6]/10-a.driftAngle)*ease;
           const angle=p[4]/1000-a.spinAngle;
           a.spinAngle+=Math.atan2(Math.sin(angle),Math.cos(angle))*ease;
           const projection=Math.min(route.length,a.goal+a.v*Gully.clamp((now()-a.age)/1000,0,.22));
           a.d=Math.abs(projection-a.d)>40?projection:a.d+ease*(projection-a.d)
         }
         return lead
       },
       complete(time,fn){
         if(allGone||closed){fn(null);return}
         const cs=Math.round(time*100);endWait=fn;
         dialog('Heat complete','<div class="result">'+format(cs)+'</div><p id="partyStatus" role="status">Waiting for the remaining racers…</p><p class="muted">Finish within 90 seconds of the host. The host must stay until results.</p>',[['Share best',share],['Leave',leave]],leave);
         if(host)finish(0,cs);
         else{times.set(me,cs);guest.send({t:'finish',round,cs})}
       }
     };
     if(host)hostLobby();else joinLobby()
   }
 }
 window.GullyParty={open}
})();
