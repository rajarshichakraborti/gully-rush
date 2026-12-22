/* Gully Rush. Two friends, one seeded course. No remote HTML or remote input events. */
(() => {
 'use strict';
 const {rides,bikes,clamp}=Gully;
 const tick=t=>Math.round(t*100),clock=()=>performance.now();
 const format=n=>{
   const t=tick(n);return Math.floor(t/6000)+':'+String(Math.floor(t/100)%60).padStart(2,'0')+'.'+String(t%100).padStart(2,'0')
 };
 const names=[...Object.keys(bikes).map(variant=>({ride:'bike',variant,name:bikes[variant].display})),
   ...Object.keys(rides).filter(v=>v!=='bike').map(ride=>({ride,variant:'sport',name:rides[ride].name}))];
 const choice=({ride,variant})=>Math.max(0,names.findIndex(n=>n.ride===ride&&(ride!=='bike'||n.variant===variant)));
 const routeKey=r=>r.id+'.'+r.length;
 // Use stable, allow-listed identifiers so different menu order cannot change a ride.
 const vehicleKey=spec=>spec.ride+'/'+spec.variant;
 const protocol=100;
 function decode(hash){
   if(typeof hash!=='string'||hash.length>1800)return null;
   if(/^#beat=[a-z0-9-]{1,40}\.\d{3,6}\.\d{1,7}\./.test(hash))return window.Ghost100?.decode(hash)||null;
   const result=/^#(beat|duel|party)=([a-z0-9-]{1,40})\.(\d{3,6})\.([a-f0-9]{1,224})$/.exec(hash);
   if(!result)return null;
   const [,kind,id,length,value]=result,route=RushRoutes.list.find(r=>r.id===id&&r.length===Number(length));
   if(!route)return null;
   if(kind==='party')return value.length===224?{route,id:'p'+value}:null;
   if(kind==='duel')return value.length===32?{route,id:value}:null;
   const seconds=Number(value)/100;
   return /^\d{1,7}$/.test(value)&&seconds>=route.length/140&&seconds<18000?{route,seconds}:null
 }
 function player(initial){
   const label='Shared ride';
   return '<label class="driver"><b>'+label+'</b><select aria-label="Vehicle for both players">'+names.map((n,i)=>'<option value="'+i+'"'+(i===choice(initial)?' selected':'')+'>'+n.name+'</option>').join('')+'</select></label>'
 }
 const selection=()=>names[document.querySelector('#info select').selectedIndex];
 const note='<p class="muted">Invite someone you trust. A direct connection can reveal each player’s IP address to the other.</p>';
 function open({route,setup,dialog,menu,hostId,play,solo,split,scores,best,share,tracks}){
   const courseTitle=route=>'<div class="courseLine">'+RushRoutes.map(route)+'<div><em>'+route.city+'</em><br>'+route.name+' · '+(route.length/1000).toFixed(1)+' km</div></div>';
   const title=courseTitle(route);
   const fail=msg=>dialog('Room closed','<p id="roomError"></p>',[['Multiplayer',pick],['Garage',menu]],menu)||set('roomError',msg);
   const party=keys=>GullyParty.open({route,setup,keys,title,dialog,menu,pick,play,share,names,choice,vehicleKey,routeKey});
   function pick(){
     dialog('Multiplayer','<div class="quickDuel"><strong>Quick Match · 1 vs 1</strong><p>Find a live rival on a rotating course. Same ride, same traffic. Best of three.</p>'+
       '<p class="quickPrivacy">A direct connection can reveal your IP address to a stranger. Choose Quick Match only if you’re comfortable sharing it.</p></div>'+
       '<div class="duelTrack">Private races · '+route.city+' / '+route.name+'</div>',
       [['Quick Match',find],['Invite online',()=>setupLive()],['Private room',()=>party()],['Split screen',local],['Time challenge',()=>best?share():scores()],['Tracks',tracks]],menu)
   }
   function fallback(msg){
     dialog('Quick Match','<div class="quickDuel"><strong id="quickMessage" role="status"></strong><p>Race solo or invite a friend.</p><p class="quickPrivacy">Trying again can reveal your IP address to another racer.</p></div>'+title,
       [['Race solo',solo],['Try again',find],['Invite online',()=>setupLive()],['Back',pick]],pick);
     set('quickMessage',msg)
   }
   function find(){
     if(!window.GullyLink?.search||!window.crypto?.getRandomValues)return fallback('Live racing isn’t supported in this browser.');
     const search=GullyLink.search({
       progress:seconds=>set('matchTime',seconds+'s'),
       failed:fallback,
       found:pair=>{
         // The server picks one slot per 15 minutes for the whole queue.
         const [id,ride]=[
           ['sol55','bike/splendor'],['kol-north','auto/sport'],['marine','car/sport'],['gate','bike/rapido'],
           ['double','bike/delivery'],['howrah','scooter/sport'],['sea','bike/sport'],['outer-del','bike/electric']
         ][pair.course];
         const course=RushRoutes.list.find(r=>r.id===id),shared=names.find(n=>vehicleKey(n)===ride);
         if(!course||!shared){pair.release?.();return fallback('Refresh the game to get this course.')}
         connect(null,shared,pair,course)
       }
     });
     const cancel=()=>{search.cancel();pick()};
     dialog('Quick Match','<div class="quickDuel looking"><strong role="status">Finding a live rival…</strong>'+
       '<span id="matchTime">25s</span><p>Keep this window open. The countdown starts when you connect.</p></div>',
       [['Cancel',cancel],['Race solo',()=>{search.cancel();solo()}]],cancel)
   }
   function local(){
     dialog('Split screen',title+player(setup)+
       '<div class="controlsList"><p><b>P1</b> A / D steer · W gas · S brake<br>E jump · F hit · Left Shift Nitro</p>'+
       '<p><b>P2</b> ← / → steer · ↑ gas · ↓ brake<br>Right Shift jump · Enter hit · Space Nitro</p></div>'+
       '<p class="muted">Hold Gas to accelerate. Brake while steering to drift. Each player has touch controls. Fastest time after penalties wins.</p>',
       [['Start race',()=>{const ride=selection();split(ride,ride)}],['Back',pick]],pick)
   }
   const set=(id,s)=>{const e=document.getElementById(id);if(e)e.textContent=s};
   function setupLive(id){
     dialog(id?'Race invite':'Invite online',title+
       (id?'<p>The host picks the ride for both players. You’ll see it before the race starts.</p>':player(setup))+
       '<p>Hold Gas to accelerate. Brake while steering to drift. Press F or tap Hit alongside your friend. Fastest time after penalties wins.</p>'+note,
       [[id?'Join race':'Create room',()=>connect(id,id?null:selection())],['Back',id?menu:pick]],id?menu:pick)
   }
   function connect(id,me,quick=null,course=route){
     const host=quick?quick.host:!id,route=course,title=courseTitle(course);
     const rival=quick?'Rival':'Friend',them=quick?'your rival':'your friend';
     let deadlineJob;
     const failed=msg=>quick?fallback(msg):fail(msg);
     let closed=false,connected=false,ready=false,otherReady=false,matched=false,sequence=0,stage='lobby',lastSent=-1,lastUpdate=0;
     let wins=0,losses=0,round=1,localTime=null;
     let guestSwingUntil=0,nextRequest=0,lastContact=0,contactSeq=0;
     let localRun=null,remoteFinish=null,remote=null,rtt=0,sentAt=0,finishWait=null,deadline=0,readyTimeout,timer;
     const cancel=()=>{closed=true;clearInterval(timer);clearTimeout(readyTimeout);clearTimeout(deadlineJob);link.close()};
     const leave=()=>{cancel();menu()};
     const link=quick?GullyLink.match(quick,hooks()):host?GullyLink.host(hooks()):GullyLink.join(id,hooks());
     function hooks(){return {
       onState:msg=>set('roomState',msg),
       onReady:()=>{
         connected=true;sentAt=clock();
         link.send({type:'hi',protocol,track:routeKey(route),vehicle:host?vehicleKey(me):null});
         set('roomState','Checking track and ride…')
       },
       onClose:reason=>{
         if(closed)return;
         closed=true;clearInterval(timer);clearTimeout(readyTimeout);clearTimeout(deadlineJob);
         if(stage==='playing'){
           session.disconnected=true;
           if(remoteFinish!=null)return;
           if(finishWait)finishWait(null);else session.onDrop?.()
         }else if(stage==='results'){
           set('roomState',rival+' left. You can still share your time.');
           const next=document.querySelector('#choices button');if(next)next.disabled=true
         }else failed(quick?'Could not connect to the other racer.':reason)
       },
       onData:data=>{
         if(closed||!connected||!data)return;
         if(data.type==='hi'&&stage==='lobby'&&!matched){
           // Only the host supplies a model. Never trust a peer-provided display name.
           if(!host&&!quick)me=names.find(spec=>vehicleKey(spec)===data.vehicle);
           if(data.protocol!==protocol||data.track!==routeKey(route)||!me||(host&&data.vehicle!==null)||(!host&&quick&&data.vehicle!==vehicleKey(me))){
             cancel();failed('The game versions, tracks or vehicles don’t match. Refresh both games and create a new room.');return
           }
           matched=true;clearTimeout(deadlineJob);link.send({type:'pong'});
           if(quick){
             confirm();
             deadlineJob=setTimeout(()=>{if(stage==='lobby'){cancel();fallback('Rival did not join the grid.')}},12000);
             return
           }
           dialog('Grid ready',title+'<p>Both players · <em>'+me.name+'</em></p><p id="roomState" role="status">Best of three · Both players must be ready.</p>',[['Ready',confirm],['Leave',leave]],leave);
           return
         }
         if(!matched)return;
         if(data.type==='pong'){rtt=clamp(clock()-sentAt,0,1400);return}
         if(data.type==='ready'&&(stage==='lobby'||stage==='results')&&data.round===round){
           if(data.vehicle!==vehicleKey(me)){cancel();failed('Vehicle mismatch. Create a new room.');return}
           otherReady=true;set('roomState',rival+' ready.');sync();return
         }
         if(data.type==='go'&&!host&&(stage==='lobby'||stage==='results')&&ready&&otherReady&&data.round===round){countdown();return}
         if(stage!=='playing'||remoteFinish!=null||data.round!==round)return;
         // A guest can request a swipe. Only the host resolves contact against the race state.
         if(data.type==='swing'&&host){
           if(clock()>=nextRequest&&localRun&&!localRun.protect&&!localRun.over){
             guestSwingUntil=clock()+320;nextRequest=clock()+1200
           }
           return
         }
         if(data.type==='contact'&&!host){
           if(!remote||!localRun||localRun.over||localRun.protect||localRun.t<1||localRun.flight||
              typeof data.won!=='boolean'||![1,-1].includes(data.side)||!Number.isSafeInteger(data.n)||data.n<=lastContact||
              clock()-lastUpdate>600||Math.abs(remote.d-localRun.d)>Math.min(43,12+(rtt*.5+clock()-lastUpdate)*.140))return;
           lastContact=data.n;localRun.duelContact(!data.won,-data.side);
           return
         }
         if(data.type==='done'&&Number.isInteger(data.cs)&&data.cs>=route.length/140*100&&data.cs<1800000){
           remoteFinish=data.cs/100;
           if(finishWait)finishWait(remoteFinish);
           return
         }
         if(data.type!=='frame'||!Array.isArray(data.p)||data.p.length!==9||!data.p.every(Number.isFinite))return;
         const [seq,d,lane,lift,lean,spin,v,penalty,driftAngle]=data.p;
         if(!Number.isSafeInteger(seq)||seq<=(remote?.seq||0)||d<0||d>route.length||Math.abs(lane)>1.4||lift<0||lift>1.35||Math.abs(lean)>1.1||Math.abs(spin)>6.4||v<0||v>140||!Number.isInteger(penalty)||penalty<0||penalty>500||Math.abs(driftAngle)>50)return;
         remote={seq,d,lane,lift,lean,spinAngle:spin,v,penalty,driftAngle};lastUpdate=clock()
       }
     }}
     function confirm(){
       if(ready||closed)return;
       ready=true;link.send({type:'ready',round,vehicle:vehicleKey(me)});set('roomState','Waiting for '+them+'…');
       if(!quick||stage==='results')document.querySelector('#choices button').disabled=true;sync()
     }
     function sync(){
       if(host&&ready&&otherReady&&(stage==='lobby'||stage==='results')){link.send({type:'go',round});countdown()}
     }
     function countdown(){
       clearTimeout(deadlineJob);
       if(stage==='results'){
         if(wins>=2||losses>=2)wins=losses=0;
         dialog('Rematch',title+'<p id="roomState" role="status"></p>',[['Ready',confirm],['Leave',leave]],leave)
       }
       remote=null;remoteFinish=null;finishWait=null;localTime=null;localRun=null;
       lastSent=-1;guestSwingUntil=nextRequest=lastUpdate=0;
       stage='countdown';deadline=clock()+3000-(host?0:rtt/2);
       if(!quick||round>1)document.querySelector('#choices button').hidden=true;
       const update=()=>{
         const left=Math.ceil((deadline-clock())/1000);
         set('roomState','Race starts in '+Math.max(1,left))
       };
       update();timer=setInterval(update,100);
       readyTimeout=setTimeout(()=>{
         clearInterval(timer);if(closed)return;
         stage='playing';play(session,me);
       },Math.max(0,deadline-clock()))
     }
     const session={
       exit:cancel,leave,disconnected:false,onDrop:null,course:quick?course:null,
       get vehicle(){return me},
       prepare(r){
         if(!host)r.onStrike=()=>{if(!closed)link.send({type:'swing',round})};
         r.x=r.cam=host?-.38:.38;
         localRun=r;r.rivals=[];r.items=r.items.filter(o=>!o.rival);
         for(const group of [r.items,r.pending||[]])for(const o of group)if(o.kind==='pulse')o.kind='bolt';
         r.peer={kind:me.ride,variant:me.variant,lane:-r.x,d:0,lean:0,lift:0,spinAngle:0,driftAngle:0,name:'Rival',color:'#66ffe9'};
       },
       frame(){
         const r=localRun;
         if(session.disconnected){r.peer=null;return rival+' left'}
         if(!closed&&r.t-lastSent>=.058){
           lastSent=r.t;
           link.send({type:'frame',round,p:[++sequence,r.d,r.x,r.height,r.lean,r.spinAngle,r.v,r.penalty,clamp(r.driftAngle||0,-50,50)]})
         }
         if(remoteFinish!=null){r.peer.d=route.length;return rival+' finished'}
         if(!remote)return 'Side by side';
         const age=(clock()-lastUpdate+rtt*.5)/1000;
         const d=Math.min(route.length,remote.d+remote.v*clamp(age,0,.18));
         Object.assign(r.peer,remote,{d});
         if(host&&age<.4&&r.t>=1.25&&!r.protect&&d<route.length){
           const opponent={x:remote.lane,d,height:remote.lift,v:remote.v,drift:remote.lean,punch:clock()<guestSwingUntil?.3:0,duelContact(){}};
           const hit=Gully.duelImpact(r,opponent);
           if(hit){
             guestSwingUntil=0;
             link.send({type:'contact',round,n:++contactSeq,...hit})
           }
         }
         if(age>2)return 'Waiting for '+them+'…';
         const delta=Math.round(r.d-d);
         return (Math.abs(delta)<3?'Side by side':Math.abs(delta)+' m '+(delta>0?'ahead':'behind'))+(remote.penalty?' · Rival +'+remote.penalty+'s':'')
       },
       complete(time,fn){
         if(!closed)link.send({type:'done',round,cs:tick(time)});
         localTime=time;
         // A stranger leaving a tab idle must never strand the finish screen.
         if(quick&&!closed&&remoteFinish==null)deadlineJob=setTimeout(()=>{
           if(stage==='playing'&&!closed){cancel();finishWait(null)}
         },60000);
         finishWait=seconds=>{
           clearTimeout(deadlineJob);
           if(stage!=='playing')return;
           stage='results';
           if(seconds==null){fn(null);return}
           const delta=tick(localTime)-tick(seconds);
           if(delta<0)wins++;else if(delta>0)losses++;
           const champion=wins>=2||losses>=2;
           round++;ready=otherReady=false;
           const label=champion?(wins>=2?'Series won!':rival+' wins series'):delta===0?'Tied!':delta<0?'You win!':rival+' wins';
           const row=(s,n)=>'<div class="row"><b>'+s+'</b><span>'+format(n)+'</span></div>';
           dialog(label,title+'<div class="duelStanding">Best of three · '+wins+' – '+losses+'</div>'+
             row('Your time',localTime)+row(quick?'Rival':'Your friend',seconds)+
             '<p class="muted">'+(delta?'Margin '+(Math.abs(delta)/100).toFixed(2)+'s · ':'')+'Penalties included</p>'+
             '<p role="status" id="roomState">'+(closed?rival+' left.':'Both players can race again here.')+'</p>',
             [[champion?'New series':'Rematch',confirm],['Share best',share],['Garage',leave]],leave,'over');
           if(closed)document.querySelector('#choices button').disabled=true
         };
         if(remoteFinish!=null||closed)finishWait(remoteFinish)
       }
     };
     if(quick){
       deadlineJob=setTimeout(()=>{if(!matched&&!closed){cancel();fallback('The direct connection timed out.')}},20000);
       const back=()=>{cancel();pick()};
       dialog('Rival found',title+'<p>Shared ride · <em>'+me.name+'</em></p><p id="roomState" role="status">Opening a direct connection…</p>',
         [['Cancel',back]],back);
       return
     }
     const url=location.origin+'/#duel='+routeKey(route)+'.'+link.id;
     async function copy(){
       const field=document.getElementById('roomLink');if(!field)return;
       try{await navigator.clipboard.writeText(url);set('copyInfo','Invite copied. Send it to one friend.')}
       catch{field.select();set('copyInfo','Select and copy the invite link.')}
     }
     const actions=host?[['Copy invite',copy],['Cancel',leave]]:[['Cancel',leave]];
     if(host&&navigator.share)actions.splice(1,0,['Share',()=>navigator.share({title:'Gully Rush',text:'Race me on '+route.name+'! Shared ride · '+me.name+'.',url}).catch(()=>{})]);
     dialog('Online duel',title+(host?'<p>Both players · <em>'+me.name+'</em></p>':'')+'<p role="status" id="roomState">Starting…</p>'+
       (host?'<input readonly aria-label="Room invite" id="roomLink"><p class="muted" id="copyInfo">One friend can join within 2½ minutes.</p>':'<p class="muted">Keep this tab open until you’re connected.</p>'),actions,leave);
     if(host)document.getElementById('roomLink').value=url
   }
   if(hostId?.startsWith('p'))party(hostId.slice(1));else if(hostId)setupLive(hostId);else pick()
 }
 window.Duels={open,decode}
})();
