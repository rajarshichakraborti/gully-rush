/* Gully Rush V1000 · Street League. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)];
 const {cities,rides}=Gully, engine=window.rushAudio,view=makeView($('world'));
 const key='gully-rush-60';
 let save={};
 try{
   const text=localStorage.getItem(key);
   if(text&&text.length<16000)save=Garage.read(JSON.parse(text))
 }catch{}
 const cooke=RushRoutes.list.find(r=>r.id==='cooke');
 const featured=()=>({route:cooke,ride:'bike',variant:'delivery',seconds:120,kind:'sprint',title:'Bengaluru sprint',weather:'Clear'});
 let runMeta=null,challenge=null,garageStyle={},localUntil=0;
 const leagueMode=()=>runMeta?.kind==='arcade'||runMeta?.kind==='boss';
 const isMinute=()=>runMeta?.kind==='minute';
 const isQuick=()=>runMeta?.kind==='quick';
 const styleRace=()=>!online&&!challenge&&(!runMeta||runMeta.kind==='track');
 function refreshGarage(){
   const settings=RushHub.settings(ride,variant);
   garageStyle={paintColor:settings.paintColor,plate:RushStreets.plate()};
   const cue=$('raceClimate');
   if(cue)cue.textContent=({Rain:'Monsoon',Clear:'Daylight',Dusk:'Dusk',Fog:'Fog'})[settings.weather]||'Daylight'
 }
 let variant=save.variant||(!save.ride?'delivery':'sport');
 const rideName=()=>ride==='bike'?Gully.bikes[variant].display:rides[ride].name;
 const perk=()=>ride==='bike'?Gully.bikes[variant].perk:rides[ride].perk;
 let ride=Object.keys(rides).includes(save.ride)?save.ride:'bike',city=cities.includes(save.city)?save.city:cities[0];
 let route=RushRoutes.list.find(r=>r.id===save.route)||(!save.city&&cooke)||RushRoutes.list.find(r=>r.city===city);
 city=route.city;
 const laps=save.laps||{},lengths=save.lengths||{};
 let online=null,challengeTime=0,baseChallenge=0,lastSplit=null;
 const ticks=t=>Math.round(t*100);
 const stash=(course,seconds)=>{
   const isBest=!laps[course.id]||ticks(seconds)<ticks(laps[course.id]);
   if(isBest){laps[course.id]=ticks(seconds)/100;lengths[course.id]=course.length;persist()}
   return isBest&&ticks(seconds)===ticks(laps[course.id])
 };
 let dots=[],lastMap=-1,tilt=false,tiltCentre=null;
 const stamp=seconds=>{
   const x=Math.round(seconds*100);
   return Math.floor(x/6000)+':'+String(Math.floor(x/100)%60).padStart(2,'0')+'.'+String(x%100).padStart(2,'0')
 };
 const ordinal=n=>n+(['','st','nd','rd'][n]||'th');
 let muted=!!save.mute,mode='menu',run=null,t=0,previous=0,noticeUntil=0,bonusUntil=0,penaltyUntil=0;
 let startOverAt=0,actionClose=null;
 const numbers=new Intl.NumberFormat('en-IN');
 const fmt=n=>numbers.format(Math.floor(n||0));
 const persist=()=>{try{
   const raw=localStorage.getItem(key),old=raw&&raw.length<16000?Garage.read(JSON.parse(raw)):{};
   for(const [id,v] of Object.entries(old.laps||{}))if(!laps[id]||ticks(v)<ticks(laps[id])){
     laps[id]=v;lengths[id]=old.lengths[id]
   }
   localStorage.setItem(key,JSON.stringify({laps,lengths,variant,route:route.id,city,ride,mute:muted}))
 }catch{}};
 const show=(id,b)=>{const el=$(id);if(el.hidden===!!b)el.hidden=!b};
 const put=(id,str)=>{if($(id).textContent!==String(str))$(id).textContent=String(str)};
 const audio=name=>{engine.unlock();engine.fx(name)};
 function sound(){
   engine.mute(muted);$('sound').querySelector('use').setAttribute('href',muted?'#mute':'#audio');
   const label=mode==='menu'?'Audio settings':muted?'Unmute sound':'Mute sound';
   $('sound').setAttribute('aria-label',label);$('sound').title=label+' · M to '+(muted?'unmute':'mute');
 }
 function toggle(){muted=!muted;sound();if(!muted)audio('select');else RushAnnouncer.stop();persist();$('sound').blur()}
 function mixer(back){
   const levels=engine.levels();
   const slider=(label,key)=>'<label>'+label+'<output id="out-'+key+'"></output><input aria-label="'+label+'" id="mix-'+key+'" type="range" min="0" max="100" value="'+Math.round(levels[key]*100)+'"></label>';
   function done(){engine.preview(false);back()}
   dialog('Audio', '<div class="mixRack"><label>Station<select aria-label="Music station" id="station"><option value="rush">Rush FM · Trailer mix</option><option value="city">City radio · '+city+'</option><option value="off">Music off</option></select></label>'+
     slider('Music','bg')+slider('Engines & effects','sfx')+
     '<label class="meterSwitch"><input id="commentate" type="checkbox" '+(levels.commentary?'checked':'')+'>Local commentary</label>'+
     '<small>City captions with speech where a local voice is available. M mutes all audio. Engine, drift and boost effects by elevenlabs.io.</small></div>',
     [['Done',done],[muted?'Unmute all':'Mute all',()=>{toggle();mixer(back)}]],done,'audio');
   $('station').value=levels.station;
   $('commentate').onchange=()=>engine.mix({commentary:$('commentate').checked});
   const wake=()=>{if(muted){muted=false;sound();persist();$('choices').lastChild.textContent='Mute all'}engine.preview(true,city)};
   $('station').onchange=()=>{engine.mix({station:$('station').value});wake()};
   for(const key of ['bg','sfx']){
     const input=$('mix-'+key);
     put('out-'+key,input.value+'%');
     input.oninput=()=>{put('out-'+key,input.value+'%');engine.mix({[key]:Number(input.value)/100});wake()};
     if(key==='sfx')input.onchange=()=>audio('horn')
   }
   engine.preview(true,city)
 }
 sound();$('sound').onclick=()=>mode==='menu'?mixer(menu):toggle();
 function resetTarget(){challengeTime=0;challenge=null;runMeta=null}
 function launch(config){
   resetTarget();
   if(run||online){menu()}
   runMeta=config;
   route=config.route;city=route.city;variant=config.variant||'sport';
   choose(config.ride,true);challengeTime=Number(config.seconds)||0;
   challenge=config.ghost?config:null;
   routeInfo();start()
 }
 function tour(tab){
   resetTarget();state('hub');audio('select');
   RushHub.open({tab,route,ride,variant,play:launch,close:menu})
 }
 function street(tab='arcade',initialMode,initialVehicle){
   resetTarget();state('hub');audio('select');
   RushStreets.open({tab,initialMode,initialVehicle,route,ride,variant,play:launch,close:menu})
 }
 $('streets').onclick=()=>street();
 $('deliveryRush').onclick=()=>street('arcade','delivery');
 $('career').onclick=()=>tour('career');
 $('workshop').onclick=()=>tour('garage');
 $('compete').onclick=()=>tour('compete');
 function selectBike(){
   state('bikes');audio('select');
   Garage.pick(variant,id=>{variant=id;choose('bike');menu()},menu)
 }
 function choose(kind,init=false){
   ride=kind;
   for(const b of all('[data-ride]')){
     const name=b.dataset.ride;b.setAttribute('aria-pressed',name===ride?'true':'false');
     if(init||name==="bike"){
       b.title=rides[name].name+' · '+rides[name].perk;
       const cv=b.querySelector('canvas'),img=name==='bike'?bikeVariantSprite(variant):vehicleSprite(name);
       if(name==='bike'){
         b.title='Choose a bike · '+Gully.bikes[variant].display;
         put('bikeName',Gully.bikes[variant].name)
       }
       cv.height=160;cv.width=160*img.width/img.height;
       cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
       b.onclick=name==='bike'?selectBike:()=>{choose(name);b.blur()};
     }
   }
   refreshGarage();if(!init){audio('select');persist()}
 }
 function change(n){
   resetTarget();
   city=cities[(cities.indexOf(city)+n+cities.length)%cities.length];
   route=RushRoutes.list.find(r=>r.city===city);
   routeInfo();persist();audio('select');document.activeElement?.blur()
 }
 function routeInfo(){
   $('driver').title='Driver profile · '+(laps[route.id]?'Best '+stamp(laps[route.id])+' · ':'')+'Cloud saves and privacy';
   put('city',city);put('track',route.name);$('cityName').title=route.name+' · '+(route.length/1000).toFixed(1)+' km · Choose a track';
   put('best','Beat 1:00');
 }
 function selectRoute(next=null){
   audio('select');state('routes');
   RushRoutes.choose(route,r=>{resetTarget();route=r;city=r.city;persist();audio('select');menu();if(typeof next==='function')next()},menu);
 }
 function state(s){
   if(finishScene&&s!=='crash')endFinish(false);
   if(grid&&s!=='play')releaseGrid(false);
   mode=s;$('game').dataset.mode=s;const home=!run;
   show('driver',home);
   const mic=$('booth');mic.title=home?'Voice Booth · Record your own lines':'Play slang · V';
   mic.setAttribute('aria-label',home?'Voice Booth':'Play slang');show('menu',home);show('hud',!home);show('help',home);show('stop',!home);
   $('menu').inert=s!=='menu';$('actions').inert=s!=='menu'&&s!=='play';$('hud').inert=s!=='play';
   show('shade',!['routes','bikes','hub','menu','play','crash','couch'].includes(s));
   $('game').dataset.race=String(!!run?.race);
   $('game').dataset.delivery=String(!!run?.delivery);
   show('circuitBar',!!run?.race);
   if(s==='menu'||s==='play'){sound();$('shade').hidden=true;if(document.activeElement instanceof HTMLElement)document.activeElement.blur()}
 }
 let lastCulture=null;
 function menu(){
   RushQuick.paint();
   if(route.cup)route=RushRoutes.byId(route.parentId);
   silence();
   if(run){RushMetrics.stop();resetTarget()}
   refreshGarage();show('localCall',false);show('deliveryHUD',false);
   Highlights100.clear();online?.exit();online=null;engine.pause();run=null;view.reset();routeInfo();
   show('duelDelta',false);put('duelDelta','');$('stop').querySelector('use').setAttribute('href','#pause');$('stop').setAttribute('aria-label','Pause');$('stop').title='Pause · P';
   if(mode!=='menu'&&location.hash.startsWith('#duel='))history.replaceState(null,'',location.pathname);
   state('menu');previous=0;draw(0);$('notice').textContent='';$('bonus').textContent=''
 }
 function dialog(title,html,options,close,type='dialog'){
   state(type);actionClose=close;
   if(type==='over'&&online&&Highlights100.available()&&!options.some(([name])=>name==='Highlights')){
     options.splice(1,0,['Highlights',()=>Highlights100.open()])
   }
   put('heading',title);$('info').innerHTML=html;$('choices').replaceChildren();
   options.forEach(([label,act],i)=>{
     let b=document.createElement('button');b.className=i?'secondary':'primary';b.textContent=label;
     b.onclick=()=>{audio('select');if(label==='Share card')act(b);else act()};$('choices').append(b)
   });
   $('modal').scrollTop=0;$('choices').firstChild?.focus({preventScroll:true})
 }
 $('shade').querySelector('.close').onclick=()=>actionClose?.();
 $('shade').addEventListener('click',e=>{if(e.target===$('shade'))actionClose?.()});
 function cultureMenu(back=menu){
   audio('select');
   dialog('Street Feed','<p class="cultureNote">Fictional city chatter · not live social posts.</p>',[['Back',back]],back);
   const host=$('info'),heading=document.createElement('h3');
   heading.className='cultureTitle';heading.textContent=city;
   const featured=RushCulture.trackPost(city,route),posts=RushCulture.posts(city);
   host.append(heading);
   if(featured)host.append(RushCulture.list([featured]));
   host.append(RushCulture.list(posts.slice(0,6)),RushCulture.archive(posts.slice(6)));
   if(lastCulture?.city===city)RushCulture.recap(host,lastCulture)
 }
 $('cultureFeed').onclick=()=>cultureMenu();
 const row=(a,b)=>'<div class="row"><b>'+a+'</b><span>'+b+'</span></div>';
 function profile(){
   audio('select');const allowed=RushMetrics.supported(),enabled=RushMetrics.enabled();
   const best=laps[route.id];
   dialog('Driver profile',
     '<div class="driverCard"><svg><use href="#trophy"/></svg><div><small>'+route.name+'</small><strong>'+(best?stamp(best):'Set a time')+'</strong><small>Personal best · ₹ '+fmt(RushHub.wallet())+' credits</small></div></div>'+
     '<label class="meterSwitch"><input id="statsToggle" type="checkbox" '+(enabled?'checked ':'')+(allowed?'':'disabled ')+'>Share anonymous race stats</label>'+
     '<p class="featureNote">'+(allowed?'Optional. Counts races, return visits, tracks, vehicles, link sources, collisions, performance and errors. No names, player IDs or referral URLs. Turn it off anytime.':'Stats sharing is disabled by your browser’s privacy settings.')+'</p>',
     [['Best times',scores],['Street Feed',()=>cultureMenu(profile)],['Cloud saves',()=>RushCloud.open(dialog,profile)],['BLR sprint',()=>launch(featured())],['City Cup',()=>location.assign('/race/')],['Back',menu]],menu,'profile');
   $('statsToggle').onchange=e=>{RushMetrics.set(e.target.checked);e.target.checked=RushMetrics.enabled()}
 }
 $('driver').onclick=profile;
 let shoutRequest=0;
 function silence(){
   shoutRequest++;RushBooth.stop();RushVoice.disarm();$('booth').classList.remove('live');
   show('localCall',false);localUntil=0
 }
 function voiceMenu(){
   resetTarget();state('hub');audio('select');RushBooth.open({city,close:menu})
 }
 function caption(line){
   if(!line)return;
   put('localCall',line);localUntil=t+2.45
 }
 function slang(){if(mode==='play'&&!document.hidden)caption(RushBooth.say('horn',run.city,true))}
 $('booth').onclick=()=>{if(mode==='menu')voiceMenu();else slang()};
 const cues={nitro:'nitro',overdrive:'nitro',jump:'jump',spin:'jump',nearMiss:'pass',pursuit:'police',blast:'horn'};
 function shout(){
   if(mode!=='pause'||online)return;
   const prompt='Enable the microphone for this race. Say any line out loud to trigger a full nitro bar. Loud sounds can trigger it too. Headphones work best.';
   const explain='<p>'+prompt+'</p><p class="muted">Sound level only. Nothing is recorded or sent. Pausing or leaving turns the mic off.</p>';
   const back=()=>{silence();state('play');pause()};
   const enable=async()=>{
     const request=++shoutRequest;
     $('choices').firstChild.disabled=true;
     try{
       const ready=await RushVoice.arm(()=>{
         if(mode!=='play'||document.hidden||request!==shoutRequest||!run||run.over)return;
         if(run.fire())caption('Shout boost!');
         else if(!run.nitro)bonus('Fill your nitro first')
       },reason=>{
         if(request!==shoutRequest)return;
         $('booth').classList.remove('live');
         if(mode==='play')caption('Shout boost off')
       });
       if(request!==shoutRequest||!ready||mode!=='micAsk'||document.hidden){
         if(request===shoutRequest)back();
         return
       }
       $('booth').classList.add('live');state('pause');resume();caption('Mic on · Shout for nitro')
     }catch{
       if(request!==shoutRequest)return;
       dialog('Mic unavailable','<p>Check microphone access for this site or use the Nitro button. You can still play your recorded lines with V.</p>',[['Back',back]],back,'micAsk')
     }
   };
   dialog('Shout boost',explain,[['Enable mic',enable],['Cancel',back]],back,'micAsk');
   // A second tap on the pause menu must never opt into the microphone.
   const consent=$('choices').firstElementChild;
   consent.disabled=true;
   $('choices').lastElementChild.focus({preventScroll:true});
   setTimeout(()=>{if(mode==='micAsk'&&consent.isConnected)consent.disabled=false},750)
 }
 function help(){
   audio('select');
   dialog('How to play',
    '<p>In a standard race, beat five rivals driving the same vehicle as you. You accelerate automatically. Steer into the bends and jump traffic.</p>'+
    row('Steer','Hold ← / → or A / D')+row('Full throttle','Hold W or Gas')+row('Brake','S or ↓')+row('Drift','Brake while steering at speed')+
    row('Nitro','Space, N or Shift')+row('Jump','↑, J or tap the road')+row('Hit a rival','F or tap Hit')+row('Horn / pause','H / P or Esc')+
    '<p>Flyover ramps launch you automatically. Press Jump again before the apex for a <em>360°</em>. Steer onto the green strip to refill Nitro and chain perfect landings.</p>'+
    '<p><em>Style 100</em> · In a solo Race, make a close pass, straighten out after a clean drift, spin 360° and land on green. Each move scores 25 once. Your time and credits stay separate.</p>'+
    '<p><em>500 km/h overdrive</em> · Draft behind another vehicle, make two close passes, straighten out after a clean drift or land on green. Fire Nitro when it turns gold.</p>'+
    '<p>At Wanted 3/3, follow the escape arrows for points and Nitro. Getting caught costs three seconds. In rain, jump or steer around standing water to keep your speed.</p>'+
    '<p><em>Quick Play</em> gives you three short races each day. Finish all three for bonus credits and come back after midnight IST to keep your streak. Try <em>Quick Match</em> in Multiplayer to race another player online.</p>'+
    '<p>Press C or use Pause to change the camera. Try Dusk for night markets or Rain for a monsoon race. Earn new paint colours by finishing races.</p>'+
    '<p><em>Daily 60</em> gives everyone the same ride, traffic and route until midnight IST. Find a friends-only leaderboard in Compete. Street League includes five arcade modes and four city bosses.</p>'+
    '<p><em>Voice Booth</em> lets you record your own local slang. Tap the mic during a race or press V to play a line. For hands-free nitro, pause a solo race and choose Shout boost.</p>'+
    '<p>Tap the helmet for best times, the Bengaluru sprint, private cloud saves and optional stats. Enable local commentary in Audio.</p>'+
    '<p>Your fastest solo run for each ride becomes a ghost. Share it after the race so a friend can chase you. Career rewards pay for upgrades in the Workshop.</p>'+
    '<p>Contact sends rivals flying automatically. Tap <em>Hit</em> or press <em>F</em> for extra reach alongside a rival. The button turns gold when they’re in reach. Ramming traffic sends it spinning and costs speed unless Nitro or Rampage is on. Avoid pedestrians at zebra crossings. Each pedestrian hit adds <em>5 seconds</em> to your time, even with Nitro.</p>'+
    '<p>Grab a purple horn, then honk to slow rivals within 145 metres. Collect coins to activate Rampage.</p>'+
    '<p>Three close passes in a row give you a speed boost. In a duel, knock your friend off pace with a hit. Private rooms are non-contact. Fastest time after penalties wins.</p>'+
    '<p><em>'+rideName()+'</em> · '+perk()+'.</p><small>GULLY RUSH · V1000</small>',[['Got it',menu],['Controls',()=>window.RushGuide?.preferences()],['Install',()=>window.RushInstall?.open()]],menu)
 }
 function share(r=route){if(laps[r.id])RushShare.open(r,laps[r.id],()=>{})}
 function scores(){
   audio('select');
   const list=RushRoutes.list.filter(r=>laps[r.id]>0).sort((a,b)=>Number(b===route)-Number(a===route));
   dialog('Best times',list.length?'<p>Choose a time to share it or challenge a friend.</p><div id="recordsList"></div><p class="muted">Saved in this browser · Penalties included</p>':
     '<p>Finish a race to set your first time. Share it on X or send a friend a challenge link.</p>',
     list.length?[['Back',menu]]:[['Race now',()=>start()],['Back',menu]],menu);
   for(const r of list){
     const b=document.createElement('button');b.className='timeShare';
     b.innerHTML='<span>'+r.name+'<small>'+r.city+' · '+(r.length/1000).toFixed(1)+' km</small></span><strong>'+stamp(laps[r.id])+' ↗</strong>';
     b.onclick=()=>share(r);$('recordsList').append(b)
   }
 }
 function split(p1,p2){
   state('couch');lastSplit=[p1,p2];engine.unlock();
   CouchRace.start({route,p1,p2,onExit:menu,onEnd:(a,b)=>{
     const winner=ticks(a.official)===ticks(b.official)?'Photo finish · Tie':a.rank===1?'Player 1 wins!':'Player 2 wins!';
     const best=Math.min(a.official,b.official);stash(route,best);
     dialog(winner,'<p>'+route.name+' · '+(route.length/1000).toFixed(1)+' km</p>'+
       [a,b].map((r,i)=>row('Player '+(i+1)+' · '+(r.ride==='bike'?Gully.bikes[r.variant].display:rides[r.ride].name),stamp(r.official)+(r.penalty?' (+'+r.penalty+'s)':''))).join('')+
       (a.bumps||b.bumps?row('Hits landed','P1 '+a.bumps+' · P2 '+b.bumps):'')+
       row('Device best',stamp(laps[route.id]))+'<p class="muted">Penalties included</p>',
       [['Rematch',()=>split(...lastSplit)],['Share best',()=>share()],['Multiplayer',()=>multiplayer()],['Garage',menu]],menu,'over')
   }})
 }
 function multiplayer(hostId=null,ready=false){
   if(!ready&&window.RushGuide)return RushGuide.before(()=>multiplayer(hostId,true),'Continue');
   resetTarget();audio('select');
   Duels.open({route,setup:{ride,variant},hostId,dialog,menu,split,scores,best:laps[route.id],
     share:()=>share(),tracks:()=>selectRoute(()=>multiplayer()),
     solo:()=>start(),play:session=>{
       online=session;
       if(session.course){route=session.course;city=route.city;routeInfo()}
       start()
     }})
 }
 function invitation(){
   if(mode!=='menu')return;
   if(location.hash==='#monsoon'){
     history.replaceState(null,'',location.pathname+location.search);
     resetTarget();
     runMeta={kind:'track',route,ride,variant,weather:'Rain',traffic:'Normal',objective:city+'  /  Monsoon'};
     return start()
   }
   if(location.hash==='#quick'){
     history.replaceState(null,'',location.pathname+location.search);
     return quickPlay()
   }
   const delivery=RushDelivery.invite(location.hash,RushRoutes.list);
   if(delivery){
     history.replaceState(null,'',location.pathname+location.search);
     if(delivery.route){route=delivery.route;city=route.city;routeInfo()}
     return street('arcade','delivery',delivery.ride)
   }
   const tab={'#minute':'minute','#friends':'friends','#league':'arcade','#boss':'boss','#profile':'profile','#voice':'voice'}[location.hash]||(RushBoards.acceptInvite(location.hash)?'friends':null);
   if(tab){
     history.replaceState(null,'',location.pathname+location.search);
     if(tab==='arcade'||tab==='boss')street(tab);else if(tab==='profile')profile();else if(tab==='voice')voiceMenu();else tour(tab);
     return
   }
   // A shared time takes priority over the city's permanent one-minute target.
   const code=document.documentElement.dataset.challenge;
   const cup=code&&Object.hasOwn(CityShare.courses,code)&&CityShare.courses[code];
   const seed=cup?'#beat='+[cup.id,cup.metres,6000,cup.variant].join('.'):'';
   const standard=seed&&Ghost100.decode(seed);
   const match=location.hash==='#sprint'?featured():Ghost100.decode(location.hash||seed)||Duels.decode(location.hash);if(!match)return;
   if(standard&&match.route?.id===standard.route.id&&match.ride===standard.ride&&match.variant===standard.variant&&!match.ghost)match.cityCode=code;
   resetTarget();
   route=match.route;city=route.city;routeInfo();
   if(match.id){history.replaceState(null,'',location.pathname);multiplayer(match.id);return}
   challengeTime=match.seconds;challenge=match;
   if(match.ride){variant=match.variant;choose(match.ride,true)}
   routeInfo();
   const clear=()=>{history.replaceState(null,'',location.pathname+location.search)};
   if(match.cityCode){
     const leave=()=>{history.replaceState(null,'','/'+location.search);resetTarget();menu()};
     const controls=coarse()?'Hold Gas · Tap arrows to steer · Tap Jump':'Hold W · Steer with A/D · ↑ to jump';
     const target=location.hash?'Beat '+stamp(match.seconds):'Beat 60 seconds';
     const details=route.name+' · '+(route.length/1000).toFixed(2)+' km';
     dialog(target,
       '<div class="raceIntro"><div class="raceScene"><img class="streetShot" alt="" src="/race-'+code+'.jpg"><img class="raceBrand" alt="Gully Rush" src="'+$('logo').src+'"></div>'+
       '<strong>'+city+' <span>/</span> '+cup.ride+'</strong><div>'+details+'</div>'+
       '<p>'+controls+'</p></div>',
       [['Start race',start],['All tracks',()=>{leave();selectRoute()}]],leave);
     return
   }
   const options=[['Race challenge',()=>{clear();start()}]];
   if(!match.ride)options.push(['Choose ride',()=>{clear();menu()}]);
   dialog(match.ghost?'Chase a friend':match.kind==='sprint'?'Bengaluru sprint':'Beat this time','<div class="result">'+stamp(match.seconds)+'</div><p>'+route.city+' · '+route.name+'<br>'+rideName()+' · '+(route.length/1000).toFixed(1)+' km</p>'+
     '<p class="muted">'+(match.ghost?'The cyan ghost follows your friend’s run.':'Hold W or Gas. Earn overdrive for 500 km/h.')+' Every penalty counts.</p>',options,()=>{clear();resetTarget();menu()})
 }
 function notify(s,len=1.4){if(t<penaltyUntil)return;put('bonus','');put('notice',s);noticeUntil=t+len}
 function bonus(s){if(t>=noticeUntil){put('bonus',s);bonusUntil=t+.68}}
 function events(event,v){
   if(event!=='finish')RushCulture.record(run?.culture,event,v);
   if(event==='nearMiss')engine.nearMiss(v);
   if(event==='knockout')notify(v+' out · '+run.remaining+' left',1.35);
   if(run&&event!=='finish'){
     if(RushBooth.active()&&cues[event]){
       caption(RushBooth.say(cues[event],run.city))
     }else caption(engine.comment(event,run.city,event==='checkpoint'?v:null))
   }
   if(event==='deliveryPickup'){engine.fx('select');notify('Picked up · '+v,2.1);caption(RushDelivery.call(run.city,'pick'))}
   if(event==='deliveryDrop'){engine.fx('perfect');notify('Delivered · '+v,2.1);caption(RushDelivery.call(run.city,'drop'))}
   if(event==='deliveryMiss'){engine.fx('penalty');notify('Missed bay · '+v,2.1)}
   if(event==='pedestrian'||event==='fine')localUntil=0;
   if(['coin','jump','land','smash','crash','boost'].includes(event))engine.fx(event);
   if(['land','crash','coin','smash','boost'].includes(event))view.fx(event,typeof v==='number'?v:run.x);
   if(event==='nitro'&&!run.overdrive){engine.fx('nitro');notify('Nitro!',.85)}
   if(event==='draft')bonus('Slipstream · Boost ready');
   if(event==='perfectDrift'){engine.fx('perfect');bonus('Clean drift!')}
   if(event==='overdrive'){engine.fx('overdrive');notify('Overdrive!',1.12)}
   if(event==='pursuit')notify('Police chase · Follow the arrows',1.65);
   if(event==='slipPolice'){engine.fx('perfect');bonus('Escape lane +'+v)}
   if(event==='escaped'){engine.fx('perfect');notify('Escaped!',1.25)}
   if(event==='fine'){engine.fx('penalty');penaltyUntil=0;notify('Police fine · +3 seconds',1.55);penaltyUntil=noticeUntil}
   if(event==='revenge')bonus(v+' is closing in!');
   if(event==='retaliation'){engine.fx('contact');notify('Rival hit back!',.9)}
   if(event==='boost')notify('Rampage!',1.3);
   if(event==='combo'){engine.fx('nitro');notify('Close pass ×'+v+' · Boost!',.92)}
   if(event==='smash')bonus('Smash +'+(run.nitro?200:100));
   if(event==='clear')bonus('Air +'+v);
   if(event==='bridge')bonus('Flyover +'+v);
   if(event==='spin')engine.fx('spin');
   if(event==='touchdown'){
     const tag=v.spin?'360° · ':'';
     if(v.perfect){engine.fx('perfect');view.fx('boost',run.x)}
     notify(tag+(v.perfect?'Perfect'+(v.streak>1?' ×'+v.streak:'')+' · Nitro':v.spin?'Spin landed':'Flyover cleared')+(v.points?' +'+v.points:''),1.48)
   }
   if(event==='blast'){engine.fx('boost');notify(v?'Horn blast · '+v+' stunned':'Horn blast',.9)}
   if(event==='pulse'){engine.fx('select');notify('Sonic horn · '+(coarse()?'Tap horn':'Press H'),1.45)}
   if(event==='cut'){engine.fx('coin');bonus('Close pass!')}
   if(event==='charged'){engine.fx('select');bonus('Nitro ready')}
   if(event==='pad'){engine.fx('nitro');bonus('Speed pad')}
   if(event==='checkpoint'&&t>=noticeUntil)notify(v,1.05);
   if(event==='bump'||event==='rub'){view.fx(event==='bump'?'smash':'land',v);engine.fx(event==='bump'?'bodywork':'land')}
   if(event==='swipe')engine.fx('swipe');
   if(event==='shove'||event==='struck'){
     view.fx('smash',run.x);engine.fx('contact');
     notify(event==='shove'?'Hit '+v+'!':'Rival hit you!',1.05)
   }
   if(event==='pedestrian'){
     view.fx('land',run.x);engine.fx('penalty');
     penaltyUntil=0;notify('Pedestrian · +5 seconds',1.65);penaltyUntil=noticeUntil
   }
   if(['pedestrian','shove','struck','bump'].includes(event)&&navigator.vibrate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)navigator.vibrate(event==='pedestrian'?[45,45,55]:36);
   if(event==='finish')finishRace();
 }
 const coarseQuery=matchMedia('(any-pointer:coarse),(pointer:coarse),(max-width:750px),(max-width:960px) and (max-height:510px)');
 const coarse=()=>coarseQuery.matches;
 // A first look at each new course. Rematches stay instant and network
 // races keep their own synchronized starts. Cinematics have no simulation ticks.
 let grid=null,lastGrid='';
 const film=$('gridFilm'),bill=$('gridBill'),lights=$('gridLights');
 const reducedGrid=matchMedia('(prefers-reduced-motion: reduce)');
 let finishScene=null;
 const finishLayer=$('finishFilm');
 function finishFilm(r,done){
   if(!finishLayer||reducedGrid.matches||!Highlights100.lineFrame?.(0)){done();return}
   finishScene={r,done,at:performance.now()};
   put('finishCity',r.city+'  /  Finish replay');
   put('finishClock',stamp(r.official));
   put('finishStreet',ordinal(r.rank)+'  ·  '+r.route.name);
   show('finishFilm',true);
   engine.fx('finishCam')
 }
 function endFinish(complete=true){
   const scene=finishScene;
   if(!scene)return;
   finishScene=null;show('finishFilm',false);
   if(complete&&mode==='crash'&&scene.r===run){
     startOverAt=performance.now()+180;
     scene.done()
   }
 }
 if(finishLayer)finishLayer.onclick=()=>endFinish();
 function showFinish(now){
   const p=Math.max(0,(now-finishScene.at)/1380);
   previous=now;
   if(p>=1||reducedGrid.matches){endFinish();return}
   try{
     const s=Highlights100.lineFrame(p);
     if(!s){endFinish();return}
     view.render({...garageStyle,t:s.t,city:s.city,ride:s.ride,variant:s.variant,run:s,weather:s.weather||'Clear'},0)
   }catch{endFinish()}
 }
 function openGrid(){
   lastGrid=route.id;
   grid={age:0,beat:0};
   run.gridShot=1;
   put('gridEvent',challenge?.cityCode?'City Cup':isMinute()?'Daily 60':leagueMode()?'Street League':route.loop?'Circuit race':'Street race');
   put('gridCity',run.city);
   put('gridRoute',route.name.replace(' to ',' → '));
   put('gridSpec',rideName()+'  /  '+(route.length/1000).toFixed(2)+' km');
   put('gridMeme',RushCulture.trackLine(run.city,run.route));
   lights.className='';
   for(const lamp of lights.children)lamp.className='';
   film.style.opacity='1';bill.style.opacity='1';bill.style.translate='0';
   show('gridFilm',true)
 }
 function releaseGrid(cue=true){
   if(!grid)return;
   grid=null;run.gridShot=0;show('gridFilm',false);
   if(cue)engine.fx('lightsOut');
   if(!runMeta?.objective)notify('Go!',.55);
   RushMetrics.start(run,runMeta);
   spare=0;interval=1/60;previous=performance.now()
 }
 film.onclick=()=>releaseGrid();
 function showGrid(now){
   grid.age+=Math.max(0,now-previous)/1000;
   previous=Math.max(previous,now);
   const age=grid.age;
   if(age>=2.4||reducedGrid.matches){releaseGrid();return}
   const beat=age<.44?0:age<1?1:age<1.56?2:age<2.12?3:4;
   if(beat!==grid.beat){
     grid.beat=beat;
     if(beat===4)lights.className='go';
     else {
       for(let i=0;i<beat;i++)lights.children[i].className='on';
       engine.fx('signal')
     }
   }
   const p=Math.min(1,(age+.22)/2.55);
   run.gridShot=1-p*p*(3-2*p);
   const fade=Gully.clamp((age-1.70)/.42,0,1);
   if(fade){bill.style.opacity=1-fade;bill.style.translate=(-4*fade)+'vw 0'}
   if(beat===4)film.style.opacity=Gully.clamp((2.4-age)/.22,0,1);
   draw(0)
 }
 function quickPlay(slot){
   resetTarget();
   runMeta=RushQuick.pick(slot);
   challengeTime=runMeta.seconds;
   start()
 }
 function start(ready=false){
   if(ready!==true&&!online&&window.RushGuide)return RushGuide.before(()=>start(true));
   const quick=isQuick()?runMeta:null;
   const reveal=!quick&&!online&&!reducedGrid.matches&&lastGrid!==route.id;
   silence();view.reset();engine.unlock();engine.fx(reveal?'roll':'start');engine.play((quick?.route||route).city,online?.vehicle.variant||quick?.variant||variant);RushAnnouncer.warm();
   run=new Gully.Race(online?.vehicle.ride||quick?.ride||ride,quick?.route||route,events,online?.vehicle.variant||quick?.variant||variant);
   run.culture=RushCulture.session(run.city,run.route);
   baseChallenge=online?0:challengeTime;
   run.challengeTime=baseChallenge;
   const settings=RushHub.settings(run.ride,run.variant);
   const standard=quick||online||challenge||runMeta?.kind==='sprint'||['daily','weekly','minute'].includes(runMeta?.kind);
   run.configure({weather:runMeta?.weather||(standard?'Clear':settings.weather),traffic:runMeta?.traffic||'Normal',upgrades:standard?{}:runMeta?.upgrades||settings.upgrades,
     mode:quick?'minute':runMeta?.mode||'',seed:runMeta?.seed,boss:runMeta?.boss});
   run.plate=RushStreets.plate();run.paintColor=runMeta?.paintColor||settings.paintColor;
   if(!quick&&!online&&!leagueMode()&&!isMinute())Ghost100.start(run,challenge);
   Highlights100.start(run);
   touch=null;
   if(online){
     online.prepare(run);
     online.onDrop=()=>notify('Rival left · Finish solo',2);
     $('stop').querySelector('use').setAttribute('href','#exit');$('stop').setAttribute('aria-label','Leave race');$('stop').title='Leave race';
   }
   {
     $('mini').innerHTML=RushRoutes.map(run.route);lastMap=-1;
     const svg=$('mini').firstElementChild;
     run.navigation=RushNavigation.make(run.route,run.track);
     show('routeNav',true);
     // Draw the next detected bend on the same north-up map as the racers.
     const ns='http://www.w3.org/2000/svg';
     const north=document.createElementNS(ns,'text');north.setAttribute('x','158');north.setAttribute('y','13');north.setAttribute('fill','#d2e8f2');north.setAttribute('font-size','9');north.setAttribute('font-weight','800');north.textContent='N ↑';svg.append(north);
     if(run.route.mapped){run.navDot=document.createElementNS(ns,'circle');run.navDot.setAttribute('r','5');run.navDot.setAttribute('fill','#65e6ff');run.navDot.setAttribute('stroke','#102335');run.navDot.setAttribute('stroke-width','1.5');svg.append(run.navDot);}
     dots=[...run.rivals,...(run.peer?[run.peer]:[]),...(run.pack||[]),run].map(a=>{
       const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
       dot.setAttribute('r',a===run?'8':'5');dot.setAttribute('fill',a===run?'#ffdc00':a.color);
       dot.setAttribute('stroke','#0b1535');dot.setAttribute('stroke-width','2');svg.append(dot);
       return {a,dot}
     });
     if(run.delivery)for(const s of run.delivery.stations){
       const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
       const [x,y]=run.track.point(s.d);dot.setAttribute('cx',x);dot.setAttribute('cy',y);dot.setAttribute('r','7');dot.setAttribute('fill',s.kind==='pick'?'#5bffb8':'#ff9e55');dot.setAttribute('stroke','#12243d');dot.setAttribute('stroke-width','2');svg.append(dot);s.dot=dot;
     }
   }
   if(!reveal)RushMetrics.start(run,online?{kind:'online'}:runMeta);
   show('styleRun',styleRace());
   show('deliveryHUD',!!run.delivery);
   show('strike',!run.delivery&&(!online||!run.pack));
   $('nitro').querySelector('kbd').textContent='Space';
   $('nitro').title='Nitro · Space, N or Shift';
   $('honk').classList.remove('armed');penaltyUntil=0;
   state('play');put('bonus','');notify(online?'Go!':runMeta?.objective|| (coarse()?'Hold Gas for top speed':'←  →  Steer  ·  Hold W  ·  F  Hit  ·  Space  Nitro'),online?.68:2.55);
   show('duelDelta',!!(online||baseChallenge||run.ghostTime||(leagueMode()&&run.mode!=='autos'&&!run.delivery)));
   spare=0;interval=1/60;previous=performance.now();update();
   // Paint the grid before starting the solo clock, including on a cold launch.
   if(!online){
     view.warm({run,t,city:run.city,ride:run.ride,variant:run.variant,weather:'Clear'});
     if(reveal)openGrid();
     draw(0);previous=performance.now()
   }
 }
 function again(){
   if(isQuick())return quickPlay(runMeta.day===RushQuick.today()?runMeta.slot:undefined);
   if(isMinute()){
     const today=RushHub.minute();
     if(today.day!==runMeta.day){const tab=runMeta.group?'friends':'minute';menu();tour(tab);return}
   }
   start()
 }
 function quickResult(r){
   const meta=runMeta,score=RushQuick.finish(r,meta);
   startOverAt=performance.now()+640;
   finishFilm(r,()=>{
     if(run!==r)return;
     const title=score.rollover?'Sprint complete':score.record&&score.prior?'New best!':score.count===3?'Daily trio complete!':'Sprint complete!';
     const detail=score.rollover?'Today’s sprints are ready':score.days+'-day streak · '+score.count+'/3 finished';
     const opts=[[score.rollover?'Today’s races':'Next · '+score.city,()=>quickPlay(meta.day===RushQuick.today()?score.next:undefined)]];
     if(!score.rollover)opts.push(['Retry',again]);
     if(Highlights100.available())opts.push(['Highlights',()=>Highlights100.open()]);
     opts.push(['Garage',menu]);
     engine.fx(score.record?'record':'select');
     dialog(title,'<div class="result">'+stamp(r.official)+'</div>'+
       '<small>QUICK PLAY · '+r.city+' · '+(r.length/1000).toFixed(1)+' km · '+ordinal(r.rank)+'</small>'+
       '<p class="raceDetail">'+r.route.name+' · '+meta.label+' · '+meta.weather+'</p>'+
       row('Sprint best',stamp(score.best))+row('Daily run',detail)+
       '<p><em>'+score.reward.message+'</em></p>'+
       '<p class="raceDetail">Tomorrow · '+score.tomorrow+' · Midnight IST'+(score.sessionOnly?' · Session only':'')+'</p>',
       opts,menu,'over');
     RushCulture.recap($('info'),r.culture)
   })
 }
 function finishRace(){
   silence();engine.pause();state('crash');const r=run,head=!!online;
   if(r.over==='finish')RushCulture.record(r.culture,'finish');
   lastCulture=r.culture;
   RushMetrics.finish(r);show('localCall',false);
   Highlights100.finish(r);
   if(r.over!=='finish'){
     const out=r.over==='eliminated';
     const btns=[['Retry',again],['Street League',()=>{menu();street()}],['Garage',menu]];
     if(Highlights100.available())btns.splice(1,0,['Highlights',()=>Highlights100.open()]);
     startOverAt=performance.now()+640;
     dialog(out?'Knocked out':'Time’s up','<div class="result">'+stamp(r.official)+'</div><p>'+r.route.name+' · '+fmt(Math.max(0,r.length-r.d))+' m left</p><p>'+(out?
       'You survived '+r.knockouts+' cuts. Stay out of last place every 20 seconds.':'Get to the finish before '+stamp(r.deadline||600)+', including penalties.')+'</p>',btns,menu,'over');
     RushCulture.recap($('info'),r.culture);
     return
   }
   if(isQuick())return quickResult(r);
   const special=leagueMode(),minute=isMinute();
   const record=!special&&!minute&&stash(route,r.official);
   if(!head&&!special){
     if(!minute)Ghost100.finish(r);
     RushBoards.record(r,runMeta)
   }
   const reward=head?null:special?RushStreets.finish(r,runMeta):RushHub.finish(r,runMeta);
   startOverAt=performance.now()+640;
   function result(other){
     if(r!==run)return;
     const target=other??baseChallenge;
     const diff=target?ticks(r.official)-ticks(target):0;
     const win=target?diff<0:r.rank===1;
     const title=head?'Solo finish':special?(reward.completed?(runMeta.kind==='boss'?'Boss beaten!':'Goal complete!'):'Try again'):minute?(win?'Under a minute!':'Try again'):reward?.completed!=null?(reward.completed?'Mission complete!':'Mission missed'):target?(diff===0?'Photo finish':win?'Time beaten!':'Try again'):(win?'Victory!':ordinal(r.rank)+' place');
     engine.fx(win||record?'record':'select');
     const victory=!head&&(reward?.completed??win);
     const winLine=victory&&RushBooth.active()?RushBooth.say('win',r.city):'';
     const margin=target?'<div class="'+(diff>0?'timeLoss':'timeWin')+'">'+(diff===0?'Matched the target':(Math.abs(diff)/100).toFixed(2)+'s '+(diff<0?'ahead of':'behind')+' '+stamp(target))+'</div>':'';
     const rideLabel=runMeta?.rideLabel||(r.ride==='bike'?Gully.bikes[r.variant].display:rides[r.ride].name);
     const best=r.ghostBest||laps[route.id];
     const cityRace=!head&&!!challenge?.cityCode;
     const btns=[];
     if(reward?.next)btns.push([special?'Next boss':runMeta.kind==='career'?'Next mission':'Next leg',()=>launch(reward.next)]);
     btns.push(head?['Multiplayer',()=>{menu();multiplayer()}]:['Race again',again]);
     if(!cityRace&&Highlights100.available())btns.push(['Highlights',()=>Highlights100.open()]);
     if(minute||cityRace){
       const line=minute?'I clocked '+stamp(r.official)+' on '+route.name+' in Gully Rush. Can you beat my time in today’s Daily 60?':
         route.name+' · '+CityShare.courses[challenge.cityCode].ride+' in '+stamp(r.official)+' on Gully Rush. Same ride, same route. Can you beat me?';
       const base='https://gully-rush-india.netlify.app/'+(minute?'':challenge.cityCode+'/');
       const hash=minute?'#minute':'#beat='+[route.id,route.length,ticks(r.official),r.ride,r.variant].join('.');
       const link=source=>base+'?src='+source+hash;
       const share=(url)=>window.open(url,'_blank','noopener,noreferrer');
       btns.push(['Share on X',()=>share('https://twitter.com/intent/tweet?text='+encodeURIComponent(line)+'&url='+encodeURIComponent(link('x')))],
         ['WhatsApp',()=>share('https://wa.me/?text='+encodeURIComponent(line+' '+link('wa')))]);
       if(cityRace){
         const code=challenge.cityCode;
         CityShare.prepare(code,r.official);
         btns.push(['Share card',button=>CityShare.share(code,r.official,button)],['City Cup',()=>location.assign('/race/')])
       }
     }else if(special){
       const section=runMeta.kind==='boss'?'boss':'arcade';
       btns.push(['Street League',()=>{menu();street(section)}])
     }else btns.push(['Share best',()=>RushShare.open(route,best,()=>{},r)]);
     if(!head&&!special&&!cityRace){
       const podium=runMeta?.group?'friends':minute?'minute':runMeta?.kind==='daily'?'daily':runMeta?.kind==='weekly'?'weekly':'rankings';
       btns.push(['Standings',()=>{menu();tour(podium)}])
     }
     if(!cityRace)btns.push(['Garage',menu]);
     dialog(title,'<div class="result">'+stamp(r.official)+'</div>'+margin+
       '<small>'+(minute?'DAILY 60 · ':record?'NEW BEST · ':r.ghostPB?'RIDE BEST · ':'')+route.name.toUpperCase()+'</small>'+
       '<p class="raceDetail">'+r.city+' · '+(r.length/1000).toFixed(1)+' km · '+rideLabel+' · '+Math.round(r.peak*3.6)+' km/h</p>'+
       (head?'<p class="muted">Your rival left before finishing.</p>':'<p id="creditsWon" class="gain"></p>')+
       (r.penalty?'<p class="raceDetail">Includes '+r.penalty+'s in penalties</p>':'')+
       (styleRace()?'<p class="raceDetail">'+StyleRun.summary(r)+'</p>':'')+
       (r.delivery?'<p class="raceDetail">'+r.delivery.done+'/2 deliveries · Cargo '+r.delivery.integrity+'% · '+r.delivery.missed+' missed bays</p><p class="raceDetail">Shift rating '+RushDelivery.rating(r).grade+' · '+RushDelivery.rating(r).score+'/100 · +'+RushDelivery.rating(r).bonus+' quality credits</p>':'')+
       '<details class="recap"><summary>Race stats and splits</summary>'+
       row('At the line',ordinal(r.lineRank||r.rank)+' · '+stamp(r.t))+
       (r.pedHits?row('Pedestrian penalties','+'+r.pedHits*5+' s'):'')+(r.fines?row('Police fines','+'+r.fines*3+' s'):'')+
       (!special&&!minute&&laps[route.id]?row('Track best',stamp(laps[route.id])):'')+(r.ghostBest?row('Ride best',stamp(r.ghostBest)):'')+
       (r.sectorDeltas||[]).map((d,i)=>row((i+1)*25+'% vs '+r.ghostName,(d<0?'−':'+')+Math.abs(d).toFixed(2)+' s')).join('')+
       row('Rivals hit',r.bumps)+row('Perfect landings',r.landings+' / '+r.gaps.length)+row('360° spins',r.spins)+
       row('Biggest drift',Math.round(r.peakDrift)+'°')+row('Clean drifts',r.perfectDrifts)+row('Police escapes',r.escapes)+
       (r.knockouts?row('Cuts survived',r.knockouts):'')+(r.blocksCleared?row('Roadblocks cleared',r.blocksCleared):'')+row('Close passes',r.cuts)+row('Nitro boosts',r.boosts)+row('Overdrives',r.overdrives)+row('Points',fmt(r.score))+'</details>'+
       (!head&&RushBoards.eligible(r)?'<div class="boardForm"><button id="postTime">Post guest time</button><small id="publicName" role="status"></small></div>':''),btns,menu,'over');
     if(cityRace){
       const recap=$('info').querySelector('.recap'),board=$('info').querySelector('.boardForm');
       const posted=RushBoards.cupTimes();
       recap.querySelector('summary').textContent='Race stats, best time & next city';
       recap.classList.add('cityRecap');
       if(board){
         board.classList.add('cityPost');
         const note=document.createElement('small');
         note.textContent=posted[challenge.cityCode]?'Already scored for '+r.city+' this week':ticks(r.official)<6000?'Post to score for '+r.city+' · One point per guest each week':'Beat 60 seconds to score for '+r.city;
         board.prepend(note)
       }
       const extra=document.createElement('div');extra.className='boardForm';
       let other=CityShare.courses[challenge.cityCode].next;
       for(let i=0;i<2&&posted[other];i++)other=CityShare.courses[other].next;
       const actions=[['Share best',()=>RushShare.open(route,best,()=>{},r)],
         ['Try '+CityShare.courses[other].city,()=>location.assign('/'+other+'/')]];
       if(Highlights100.available())actions.push(['Highlights',()=>Highlights100.open()]);
       for(const [text,action] of actions){
         const btn=document.createElement('button');btn.textContent=text;btn.onclick=action;extra.append(btn)
       }
       recap.append(extra)
     }
     RushCulture.recap($('info'),r.culture);
     if(!head)put('creditsWon',reward.message);
     if(winLine){
       const tag=document.createElement('p');tag.className='minuteBest';tag.textContent=winLine;$('info').prepend(tag)
     }
     const post=$('postTime'),status=$('publicName');
     if(post){
       status.textContent=(runMeta?.group?'Group only as ':'Public as ')+RushBoards.name()+' · Unverified time';
       post.onclick=async()=>{
         post.disabled=true;status.textContent='Posting…';
         try{
           const res=await RushBoards.post(r);
           if(res.ok&&cityRace&&ticks(r.official)<6000){
             const note=post.parentElement?.querySelector('small');
             if(note)note.textContent='Scored for '+r.city+' · One point per guest this week'
           }
           post.disabled=!!res.ok;post.textContent=res.ok?'Time posted':'Retry';status.textContent=res.message
         }catch{post.disabled=false;status.textContent='Offline. Your time is still on this device.'}
       }
     }
   }
   if(online){
     dialog('Finished!','<div class="result">'+stamp(r.official)+'</div><p>Waiting for your rival to finish…</p>',[['Share best',()=>share()],['Leave',menu]],menu);
     online.complete(r.official,result);
   }else finishFilm(r,()=>{if(mode==='crash')result(null)})
 }
 function clearInput(){
   touch=null;
   if(run?.race){
     run.input={left:false,right:false,gas:false,brake:false,analog:0};
     run.steerTime=run.delta=0
   }
   all('#controls .down').forEach(el=>el.classList.remove('down'));
 }
 async function switchTilt(){
   if(tilt){tilt=false;tiltCentre=null;return resume()}
   try{
     if(typeof DeviceOrientationEvent.requestPermission==='function'&&(await DeviceOrientationEvent.requestPermission())!=='granted')throw Error();
     tilt=true;tiltCentre=null;resume()
   }catch{dialog('Tilt unavailable','<p>Use the arrows to steer on this device.</p>',[['Resume',resume]],resume,'pause')}
 }
 function recenterTilt(){tiltCentre=null;if(tilt&&run?.race)run.input.analog=0}
 window.addEventListener('orientationchange',recenterTilt);
 window.screen?.orientation?.addEventListener?.('change',recenterTilt);
 window.addEventListener('deviceorientation',e=>{
   if(!tilt||!run?.race||mode!=='play'||e.gamma==null)return;
   const angle=screen.orientation?.angle??window.orientation??0;
   const r=angle===90?e.beta:angle===-90||angle===270?-e.beta:e.gamma;
   if(tiltCentre===null)tiltCentre=r;
   const val=r-tiltCentre;
   run.input.analog=Gully.clamp(Math.sign(val)*Math.max(0,Math.abs(val)-3)/21,-1,1)
 });
 function switchCamera(){
   const driver=RushCockpit.toggle();
   if(mode==='pause')resume();
   notify(driver?'Cockpit · C to switch':'Chase cam · C to switch',1)
 }
 function pause(){
   if(mode!=='play')return;
   clearInput();
   if(online){
     if(document.hidden)return;
     online.leave();return
   }
   silence();engine.pause();
   if(run.race){
     const opts=[['Resume',resume],['Restart',again],['Audio',()=>mixer(()=>{state('play');pause()})],['Garage',menu]];
     if(RushVoice.available())opts.splice(2,0,['Shout boost',shout]);
     opts.splice(1,0,[RushCockpit.enabled()?'Chase cam':'Cockpit',switchCamera]);
     if(coarse()&&window.DeviceOrientationEvent)opts.push([tilt?'Tilt off':'Tilt on',switchTilt]);
     dialog('Paused',(runMeta?.objective?'<p><em>'+runMeta.objective+'</em></p>':'')+row(run.route.name,ordinal(run.rank)+' · '+stamp(run.official))+row(run.locality,fmt(run.length-run.d)+' m left')+
       (styleRace()?'<p>'+StyleRun.summary(run)+'</p>':'')+
       '<p>Steer with the arrows or A / D. Hold W or Gas for top speed. Press S or Brake while turning for a bigger drift. Tap the road or press ↑ to jump. Jump again on a flyover launch for a 360° and aim for green.</p><p>C switches camera. Space boosts. Grab the purple horn and press H to stun rivals.</p><small>'+view.gpu()+(run.route.loop?' · CIRCUIT':' · STAGE')+'</small>',opts,resume,'pause');
     return
   }
 }
 function resume(){if(mode!=='pause')return;state('play');previous=performance.now();engine.play()}
 let lastHud=-1,lastFuel=-1;
 function update(){
   // Keep the network heartbeat and interactive buttons independent of text paint.
   const paintHud=run.t===0||run.t<lastHud||run.t-lastHud>=.032||run.over;
   if(paintHud)lastHud=run.t;
   if(leagueMode()){
     const mode=runMeta.mode;
     const text=mode==='elimination'?(run.remaining>2?'Next cut · '+Math.max(1,Math.ceil(run.nextCut-run.t))+'s':'Final duel'):
       mode==='delivery'?(run.official<run.deadline?'Time left · '+stamp(run.deadline-run.official):'Time up'):
       mode==='escape'?'Roadblocks cleared · '+run.blocksCleared:mode==='wrongway'?'Close passes · '+run.cuts:
       mode==='boss'?'Vs '+(runMeta.boss?.name||runMeta.boss):'Auto Wars · '+ordinal(run.rank);
     $('duelDelta').classList.toggle('behind',mode==='elimination'&&run.rank===run.remaining||mode==='delivery'&&run.official>run.deadline-15);
     put('duelDelta',text)
   }else if(online||baseChallenge||run.ghostTime){
     const pace=baseChallenge&&run.ghostName!=='FRIEND';
     const delta=pace?run.official-run.d/run.length*baseChallenge:(run.ghostDelta||0);
     const msg=online?online.frame():isMinute()?(run.official<60?'Daily 60 · '+(60-run.official).toFixed(1)+'s left':'Over by '+(run.official-60).toFixed(1)+'s'):(pace?(isQuick()&&runMeta.personal?'Best ':'Target ')+stamp(baseChallenge):run.ghostName+' ghost')+' · '+(delta<=0?'−':'+')+Math.abs(delta).toFixed(1)+'s';
     $('duelDelta').classList.toggle('behind',delta>0||msg.includes('behind'));
     put('duelDelta',msg)
   }
   if(run.race){
     if(run.t-lastMap>.05||run.over){
       lastMap=run.t;
       for(const {a,dot} of dots){
         if(a.active===false||a.eliminated||(online?.disconnected&&a!==run)){
           dot.setAttribute('visibility','hidden');continue
         }
         const [x,y]=run.track.point(a.d);
         dot.setAttribute('cx',x.toFixed(1));dot.setAttribute('cy',y.toFixed(1))
       }
     }
     if(paintHud){
       if(run.delivery){
         const delivery=RushDelivery.status(run);
         put('deliveryTask',delivery.text);
         put('deliveryPlace',delivery.detail);
         for(const s of run.delivery.stations)if(s.dot)s.dot.setAttribute('opacity',s.state==='waiting'?'1':'.28');
         put('deliveryStats',run.delivery.done+'/2 delivered · '+(delivery.loaded?'Loaded · ':'')+'Cargo '+run.delivery.integrity+'% · '+stamp(Math.max(0,run.deadline-run.official))+' left');
         $('deliveryFill').style.width=run.delivery.integrity+'%';
         $('deliveryHUD').classList.toggle('near',delivery.near);
       }
       if(!$('styleRun').hidden)StyleRun.paint($('styleRun'),run);
       put('timer',stamp(run.official));put('remaining',fmt(Math.max(0,run.length-run.d))+' m left');
       if(run.navigation){
         const n=run.navigation.at(run.d),mapped=run.route.mapped;
         const direction=n.ended?'FINISH':n.turn?(n.turn.side==='left'?'↰ ':'↱ ')+n.turn.kind+' '+n.turn.side+' · '+RushNavigation.distanceLabel(n.turnDistance):'↑ Continue';
         put('navManeuver',direction+(mapped&&!n.ended?' · '+n.heading:''));
         put('navCheckpoint',n.ended?'Course complete':n.name+' · '+RushNavigation.distanceLabel(n.stop));
         const local=window.LocalStreets?.nativeName(n.name)||'';
         put('navNative',mapped?(local||'Mapped course'):'Arcade layout');
         if(run.navDot){
            run.navDot.setAttribute('visibility',n.turn?'visible':'hidden');
            if(n.turn){const [x,y]=run.track.point(n.turn.d);run.navDot.setAttribute('cx',x);run.navDot.setAttribute('cy',y)}
         }
       }
     }
     $('circuitBar').classList.toggle('hasPenalty',run.penalty>0);
     show('penalty',run.penalty>0);put('penalty','+'+run.penalty+'s penalty');
     const hit=$('strike');
     const locked=!!(run.cooldown||run.protect||run.air||run.flight||(online&&(!run.peer||run.t<1.25)));
     if(hit.disabled!==locked)hit.disabled=locked;
     hit.classList.toggle('ready',!hit.disabled&&run.inRange());
     hit.classList.toggle('swing',run.punch>0);
     $('honk').classList.toggle('armed',!!run.pulses);
     const title=run.pulses?'Sonic horn · H':'Honk · H';
     if($('honk').title!==title)$('honk').title=title;
   }
   put('score',run.delivery?run.delivery.done+'/2':online?(online.rank?.()||(run.peer&&run.peer.d>run.d?'2nd / 2':'1st / 2')):ordinal(run.rank)+' / '+(run.remaining||run.gridSize||6));if(paintHud)put('meters',Math.round(run.v*3.6)+' km/h');put('count',run.coins);
   $('meters').classList.toggle('flatOut',run.v>=119.85);
   $('gas').classList.toggle('down',!!run.input.gas&&!run.input.brake);
   const angle=Math.round(Math.abs(run.driftAngle));
   const status=run.pursuit>0?'Police · Level '+(run.chaseLevel||1):angle>=7&&!run.air?'Drift '+angle+'°':run.draft>.2?'Draft '+Math.round(run.draft*100)+'%':run.heat?'Wanted '+run.heat+'/3':'';
   show('driftReadout',!!status);if(status)put('driftReadout',status);
   $('driftReadout').classList.toggle('chase',run.pursuit>0);
   $('meters').classList.toggle('rocket',run.overdrive>0);
   $('nitro').classList.toggle('charged',!!run.overdriveReady);
   $('nitro').classList.toggle('burning',run.overdrive>0);
   const boosting=run.nitro>0;
   show('nitro',boosting||run.fuel===12||!!run.race);
   const empty=boosting||run.fuel<12;
   if($('nitro').disabled!==empty)$('nitro').disabled=empty;
   put('nitroText',run.overdrive?'500 · '+Math.ceil(run.overdrive)+'s':boosting?'Nitro '+Math.ceil(run.nitro)+'s':run.overdriveReady?'Overdrive':run.fuel===12?'Nitro':'Nitro '+Math.round(100*run.fuel/12)+'%');
   const remaining=boosting?run.nitro/4:run.fuel/12;
   if((!boosting||paintHud)&&remaining!==lastFuel){
     lastFuel=remaining;
     $('nitro').style.setProperty('--left',remaining)
   }
   const power=run.power>0;
   $('ability').classList.toggle('active',power);
   put('powerNum',power?Math.ceil(run.power)+'s':run.charge+'/'+run.spec.charge);
   $('ability').querySelector('.meter div').style.transform='scaleX('+(power?run.power/run.spec.duration:run.charge/run.spec.charge)+')';
   const penaltyVisible=t<penaltyUntil;
   show('localCall',t<localUntil&&!penaltyVisible&&!run.warn&&(!coarse()||t>=noticeUntil));
   $('notice').classList.toggle('foul',penaltyVisible);
   $('jumpWarn').style.display=run.warn&&!penaltyVisible?'block':'none';put('jumpWarn',run.warn);
   $('jumpWarn').classList.toggle('airtime',!!run.flight);
   $('jumpWarn').classList.toggle('onTarget',!!run.flight&&Math.abs(run.x-run.flight.target)<=.48);
   if(t>=noticeUntil||run.warn&&!penaltyVisible)put('notice','');if(t>=bonusUntil||run.warn)put('bonus','')
 }
 $('help').onclick=help;$('records').onclick=()=>tour('minute');
 $('quickPlay').onclick=()=>quickPlay();
 $('play').onclick=()=>start();$('multi').onclick=()=>multiplayer();$('stop').onclick=pause;
 $('nitro').onclick=()=>{if(mode==='play')run.fire()};
 function honk(){audio('horn');if(run?.race&&mode==='play')run.horn()}
 $('honk').onclick=honk;
 function strike(){if(mode==='play'&&!$('strike').disabled)run.hit()}
 $('strike').onpointerdown=e=>{e.preventDefault();strike()};
 $('strike').onclick=e=>{if(!e.detail)strike()};
 $('cityName').onclick=selectRoute;all('[data-city]').forEach(b=>b.onclick=()=>change(+b.dataset.city));
 function act(s){if(mode==='play'){if(s==='jump')run.jump();else if(s==='1'||s==='-1')run.move(+s)}}
 all('[data-act]').forEach(b=>{
   const s=b.dataset.act,field=s==='-1'?'left':s==='1'?'right':s;
   b.addEventListener('pointerdown',e=>{
     e.preventDefault();b.setPointerCapture(e.pointerId);act(s);
     if(run?.race&&s!=='jump'){run.input[field]=true;b.classList.add('down')}
   });
   const release=()=>{b.classList.remove('down');if(run?.race)run.input[field]=false};
   for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,release);
   b.addEventListener('click',e=>{if(e.detail===0)act(b.dataset.act)})
 });
 let touch=null;
 const road=$('world');
 road.addEventListener('pointerdown',e=>{
   if(mode!=='play'||touch)return;
   touch={x:e.clientX,y:e.clientY,id:e.pointerId};road.setPointerCapture(e.pointerId)
 });
 function swipe(e,last){
   if(!touch||e.pointerId!==touch.id)return;
   let dx=e.clientX-touch.x,dy=e.clientY-touch.y;
   const threshold=Math.min(32,innerWidth*.055);
   if(run.race){
     if(!touch.moved&&dy<-threshold&&-dy>Math.abs(dx)){run.jump();touch.moved=true}
     if(Math.abs(dx)>threshold*.4||touch.moved){
       touch.moved=true;run.input.analog=Gully.clamp(dx/Math.min(100,innerWidth*.16),-1,1)
     }
     if(last){if(!touch.moved)run.jump();run.input.analog=0;touch=null}return
   }
   if(Math.max(Math.abs(dx),Math.abs(dy))>threshold){
     if(Math.abs(dx)>Math.abs(dy))act(dx>0?1:-1);
     else if(dy<0)act('jump');
     touch=null
   }else if(last){act('jump');touch=null}
 }
 road.addEventListener('pointermove',e=>swipe(e,false));
 road.addEventListener('pointerup',e=>swipe(e,true));
 road.addEventListener('pointercancel',()=>{touch=null;if(run?.race)run.input.analog=0});
 const drivingKeys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',KeyW:'gas',KeyS:'brake',ArrowDown:'brake'};
 document.addEventListener('keyup',e=>{if(run?.race&&drivingKeys[e.code])run.input[drivingKeys[e.code]]=false});
 document.addEventListener('keydown',e=>{
   if(finishScene&&['Space','Enter','Escape'].includes(e.code)){e.preventDefault();if(!e.repeat)endFinish();return}
   if(mode==='hub'||document.querySelector('dialog[open]'))return;
   if((mode==='audio'||mode==='profile'||mode==='cloud'||mode==='micAsk')&&e.code==='Escape'){e.preventDefault();actionClose?.();return}
   if(e.target.tagName==='SELECT'||e.target.tagName==='INPUT')return;
   if(mode==='routes'||mode==='bikes'||mode==='couch'||e.metaKey||e.ctrlKey||e.altKey)return;
   if(mode==='menu'&&['KeyB','KeyT'].includes(e.code)){e.preventDefault();if(!e.repeat)(e.code==='KeyB'?selectBike:selectRoute)();return}
   const k=e.code;
   if(!['Space','Enter','KeyP','Escape','KeyH','KeyF','KeyV','KeyM','KeyC','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyD','KeyS','KeyJ','KeyR','KeyN','ShiftLeft','ShiftRight'].includes(k))return;
   if((k==='Space'||k==='Enter')&&e.target.tagName==='BUTTON'&&mode!=='play'&&!(mode==='over'&&performance.now()<startOverAt))return;
   e.preventDefault();
   if(e.repeat){
     // A held key can resume with repeat events after a short loss of focus.
     if(mode==='play'&&drivingKeys[k])run.input[drivingKeys[k]]=true;
     return
   }
   if(k==='KeyM'){toggle();if(mode==='audio')$('choices').lastChild.textContent=muted?'Unmute all':'Mute all';return}
   if(grid){
     releaseGrid(k!=='Escape'&&k!=='KeyP');
     if(k==='Enter'||k==='Space')return
   }
   if(k==='KeyC'&&(mode==='play'||mode==='pause')){switchCamera();return}
   if(k==='Escape'||k==='KeyP'){
     if(mode==='play')pause();else if(mode==='pause')resume();else if(mode==='dialog'||mode==='over')actionClose?.();
     return
   }
   let side=k==='ArrowLeft'||k==='KeyA'?-1:k==='ArrowRight'||k==='KeyD'?1:0;
   if(mode==='menu'){
     if(k==='Enter'||k==='Space')start();
     else if(side){let ids=Object.keys(rides);choose(ids[(ids.indexOf(ride)+side+ids.length)%ids.length])}
     else if(k==='ArrowUp'||k==='ArrowDown')change(k==='ArrowUp'?1:-1);
   }else if(mode==='play'){
     if(drivingKeys[k]){run.input[drivingKeys[k]]=true;if(side)act(side)}
     else if(k==='ArrowUp'||k==='KeyJ')run.jump();
     else if(k==='KeyH')honk();
     else if(k==='KeyV')slang();
     else if(k==='KeyF')strike();
     else if(['KeyN','Space','ShiftLeft','ShiftRight'].includes(k))run.fire();
   }else if(mode==='over'&&performance.now()>startOverAt&&['Enter','Space','KeyR'].includes(k))$('choices').firstElementChild?.click();
   else if(mode==='pause'&&(k==='Space'||k==='Enter'))resume()
 });
 // A visible window can lose focus to browser chrome or a permission prompt.
 // Release stuck inputs without opening the pause menu. Only a hidden document
 // suspends the simulation, independently of an intentional player pause.
 let pageSuspended=false;
 window.addEventListener('blur',()=>{
   clearInput();
   if(mode==='play'&&RushVoice.armed())silence()
 });
 function suspendPage(){
   if(pageSuspended)return;
   pageSuspended=true;clearInput();
   if(mode==='micAsk')actionClose?.();
   if(mode!=='hub')silence()
 }
 function restorePage(){
   if(!pageSuspended||document.hidden)return;
   pageSuspended=false;previous=performance.now();recenterTilt();
   if(resizeJob===-1){resizeJob=0;view.resize()}
   if(mode==='play')engine.unlock()
 }
 window.addEventListener('pagehide',suspendPage);
 window.addEventListener('pageshow',restorePage);
 document.addEventListener('visibilitychange',()=>document.hidden?suspendPage():restorePage());
 // A mobile toolbar transition can fire many resize events in a row.
 // Stretch the existing canvas until the viewport settles, then allocate once.
 let resizeJob=0;
 window.addEventListener('resize',()=>{
   clearTimeout(resizeJob);
   resizeJob=setTimeout(()=>{
     if(!document.hidden){view.resize();draw(0)}
     else resizeJob=-1
   },mode==='play'?125:50)
 });
 function draw(dt){view.render({t,route,...garageStyle,city:run?.city||city,ride:run?.ride||ride,variant:run?.variant||variant,run,weather:'Clear'},dt)}
 // Spread an isolated missed frame across the next few paints. Carry the
 // balance forward, keeping race distance, controls and time on one clock.
 let interval=1/60,spare=0;
 function paceFrame(raw){
   if(!raw)return 0;
   const total=raw+spare,ceiling=Math.max(1/45,interval*1.65);
   // A missed paint must not turn into a large jump on the next frame.
   // Recover the remaining time in small steps, adapting to sustained load.
   const dt=Math.min(total,Math.max(ceiling,raw*.25),raw+Math.max(.003,interval*.25));
   interval+=(Math.min(raw,interval*2)-interval)*.12;
   spare=total-dt;
   return dt
 }
 function frame(now){
   if(pageSuspended||document.hidden){requestAnimationFrame(frame);return}
   if(finishScene){showFinish(now);requestAnimationFrame(frame);return}
   if(grid){showGrid(now);requestAnimationFrame(frame);return}
   if(mode!=='play'&&mode!=='crash'&&(mode!=='menu'||now-previous<32)){requestAnimationFrame(frame);return}
   const raw=Math.max(0,Math.min(online?1.5:.30,(now-previous)/1000));
   const dt=mode==='play'&&!online?paceFrame(raw):raw;
   previous=Math.max(previous,now);t+=dt;
   if(mode==='play'){
     RushMetrics.tick(raw);
     let steps=Math.max(1,Math.ceil(dt*120));
     for(let i=0;i<steps;i++)run.step(dt/steps);
     if(mode==='play'){
       engine.drive(run.v,run.ride,!!run.nitro,run.air>0,run.driftAngle,run.pursuit);
       if(!online&&!isQuick()&&!isMinute()&&!leagueMode())Ghost100.step(run);
       update()
     }
   }
   draw(dt);
   if(mode==='play'){
     try{Highlights100.frame(run)}catch(err){
       // Highlight capture is optional. The race must continue without it.
       Highlights100.clear();console.warn('Highlight unavailable',err)
     }
   }
   requestAnimationFrame(frame)
 }
 choose(ride,true);menu();invitation();
 $('boot')?.remove();
 setTimeout(()=>{if(!document.hidden)engine.preload()},250);
 // Compile the racing scene behind the garage, without flashing the WebGL layer.
 function warmGarage(){
   if(mode!=='menu'||run||document.hidden||!window.makeThreeRace)return;
   try{
     const preview=new Gully.Race(ride,route,()=>{},variant);
     preview.configure({weather:RushHub.settings(ride,variant).weather,traffic:'Normal'});
     view.warm({run:preview,t,city,ride,variant,weather:preview.weather})
   }catch{/* The normal start path can still initialise either renderer. */}
 }
 if(window.requestIdleCallback)window.requestIdleCallback(warmGarage,{timeout:1200});
 else setTimeout(warmGarage,400);
 requestAnimationFrame(frame);
 window.addEventListener('hashchange',invitation);
})();

