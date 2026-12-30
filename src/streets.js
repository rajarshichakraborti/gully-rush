/* Street League. The route always points at the existing atlas geometry. */
(() => {
  'use strict';
  const key='gully-streets-200',tagKey='gully-plate-200';
  const track=id=>RushRoutes.list.find(r=>r.id===id);
  const rideName=(kind,v)=>kind==='bike'?Gully.bikes[v].display:Gully.rides[kind].name;
  const distance=r=>(r.length/1000).toFixed(1)+' km';
  const races=[
    {mode:'wrongway',name:'Wrong Side Hero',short:'Wrong way',route:'bridge',weather:'Clear',
      icon:'M8 21V3L3 8m5-5 5 5m3-5v18l5-5m-5 5-5-5',
      goal:'Make 3 close passes',tip:'Traffic is coming straight at you. Slip past three vehicles without touching them.',
      eligible:r=>r.length>=4000,won:r=>r.cuts>=3,stat:r=>r.cuts+' close passes',prize:250},
    {mode:'delivery',name:'Delivery Rush',short:'Delivery',route:'sol55',weather:'Clear',
      icon:'M9 2h6m-3 1v2m6 2 2-2M12 6a8 8 0 1 0 0 16 8 8 0 0 0 0-16m0 4v4l3 2',
      goal:'Complete both deliveries',tip:'Two local orders. Follow the green pickup and amber drop signs. Brake in the marked bay; protect cargo and finish for quality credits. Keep cargo at 50% or more.',
      eligible:route=>RushDelivery.eligible(route),won:r=>RushDelivery.won(r),stat:r=>(r.delivery?.done||0)+'/2 jobs · '+(r.delivery?.integrity??100)+'% cargo',prize:900},
    {mode:'elimination',name:'Last Man Standing',short:'Knockout',route:'sea',weather:'Dusk',
      icon:'M3 20h18M5 17v-6h4v6m0 0V5h6v12m0 0v-4h4v4',
      goal:'Win the final sprint',tip:'Last place drops out every 20 seconds until two remain. Then it’s a dash for the line.',
      eligible:r=>['sea','east','ring-del'].includes(r.id),won:r=>r.rank===1,stat:r=>'Place '+r.rank,prize:450},
    {mode:'escape',name:'Police Escape',short:'Escape',route:'gate',weather:'Fog',
      icon:'M3 20h18M5 17l1-7a6 6 0 0 1 12 0l1 7ZM12 1v1M2 5l2 2m18-2-2 2M9 14l1-4',
      goal:'Dodge 2 roadblocks',tip:'The police are on your tail. Jump or steer through a gap in two roadblocks before the finish.',
      eligible:r=>r.length>=6000,won:r=>r.blocksCleared>=2,stat:r=>(r.blocksCleared||0)+' blocks cleared',prize:300},
    {mode:'autos',name:'Auto Wars',short:'Auto Wars',route:'howrah',weather:'Rain',
      icon:'M5 6q0-3 3-3h8q3 0 3 3l2 8v4H3v-4Zm0 5h14M6 15h1m10 0h1M5 18v3h3v-3m8 0v3h3v-3',
      goal:'Beat all 7 autos',tip:'Eight autos, one winner. Strike a rival alongside you and save your nitro for the last stretch.',
      eligible:r=>true,won:r=>r.rank===1,stat:r=>'Place '+r.rank+' of 8',prize:350}
  ];
  // League liveries have their own tuning. They never replace standard garage choices.
  const builds=[
    ['Old Splendor','bike','splendor','#ce7857',0,0,0,'Quick recovery'],
    ['Metro Auto','auto','sport','#17dcc8',1,2,0,'Level 2 grip'],
    ['Redline Bus','bus','sport','#ff414b',2,1,2,'Level 2 engine and nitro'],
    ['Viper Superbike','bike','sport','#bc83ff',3,2,3,'Level 3 engine and nitro'],
    ['Gold Viper','bike','sport','#ffbf24',3,3,3,'All upgrades maxed']
  ];
  const bosses=[
    ['Guru','bridge','Clear','Guru knows every turn at KR Puram. Take the old Splendor and draft behind him until you can pass.',300],
    ['Mili','howrah','Dusk','Mili races the last ferry out of Howrah. Let the Metro Auto grip the road as the light fades.',450],
    ['Sultan','gate','Fog','Sultan owns the morning shift at India Gate. Watch the fog and take your Redline Bus past him.',600],
    ['Zeenat','sea','Rain','Zeenat has never lost on the wet Sea Link. Keep your Viper straight through the final boost.',900]
  ];
  const build=i=>{
    const [rideLabel,ride,variant,paintColor,engine,tyres,exhaust]=builds[i];
    return {rideLabel,ride,variant,paintColor,upgrades:{engine,tyres,exhaust}}
  };
  function boss(stage){
    const [name,id,weather]=bosses[stage];
    return {kind:'boss',stage,mode:'boss',boss:name,title:'Beat '+name,objective:'Beat '+name+' to the finish',
      route:track(id),...build(stage),weather,traffic:stage>1?'Heavy':'Normal'}
  }
  const clean=s=>typeof s==='string'?s.toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,8):'';
  const bound=n=>Number.isInteger(n)&&n>=0&&n<=4?n:0;
  let memory={},volatile=false,localTag='',sessionTag=false;
  function read(){
    let raw=memory;
    try{
      const s=!volatile&&localStorage.getItem(key);
      if(s&&s.length<2048)raw=JSON.parse(s)||{}
    }catch{volatile=true}
    return {level:bound(raw.level),preferred:bound(raw.preferred),
      arcade:races.map((_,i)=>raw.arcade?.[i]===true),badges:bosses.map((_,i)=>raw.badges?.[i]===true)}
  }
  function save(data){
    memory=data;
    try{localStorage.setItem(key,JSON.stringify(data));volatile=false}catch{volatile=true}
  }
  // Kept separate from game progress to exclude plate text from cloud sync.
  function plate(){
    if(!sessionTag)try{localTag=clean(localStorage.getItem(tagKey))}catch{sessionTag=true}
    return localTag
  }
  function setTag(value){
    localTag=clean(value);
    try{
      if(localTag)localStorage.setItem(tagKey,localTag);
      else localStorage.removeItem(tagKey);
      sessionTag=false
    }catch{sessionTag=true}
    return !sessionTag
  }
  const claims=new WeakMap();
  function finish(run,meta){
    if(claims.has(run))return claims.get(run);
    const invalid={completed:false,message:'Race incomplete'};
    if(!run||run.over!=='finish'||!meta||run.mode!==meta.mode||run.route!==meta.route||
       run.ride!==meta.ride||run.ride==='bike'&&run.variant!==meta.variant)return invalid;
    const data=read();
    let bonus=0,next,completed=false,message;
    if(meta.kind==='boss'){
      const i=meta.stage;
      if(!Number.isInteger(i)||!bosses[i]||i>data.level||run.route!==boss(i).route)return invalid;
      const [name,,,,prize]=bosses[i];
      completed=run.rank===1;
      if(completed){
        message='Beat '+name;
        if(data.level===i){
          data.level++;bonus=prize;
          message=(data.level===4?'Champion! ':'')+builds[i+1][0]+' unlocked for Arcade'
        }
        if(!run.penalty&&!data.badges[i]){
          data.badges[i]=true;bonus+=100;message+=' · Clean win ★'
        }
        if(i<3)next=boss(i+1)
      }else message=name+' won · Retry for the title'
    }else if(meta.kind==='arcade'){
      const index=races.findIndex(r=>r.mode===run.mode),event=races[index];
      if(!event||!event.eligible(run.route))return invalid;
      completed=event.won(run);
      if(completed&&!data.arcade[index]){bonus=event.prize;data.arcade[index]=true}
      message=completed?event.name+' cleared':event.goal;
      const stat=event.stat(run);if(stat)message+=' · '+stat
    }else return invalid;
    const quality=run.mode==='delivery'?RushDelivery.rating(run).bonus:0;
    const earned=80+Math.min(200,Math.max(0,run.coins||0)*2)+(completed?50:0)+bonus+quality;
    save(data);const reward=RushHub.creditFinish(earned);
    const result={...reward,completed,next,message:message+' · '+reward.message+(volatile?' · Session only':'')};
    claims.set(run,result);
    return result
  }
  function art(card,cfg){
    const scene=card.querySelector('.sl-sky'),ride=card.querySelector('.sl-ride');
    scene.width=896;scene.height=328;ride.width=340;ride.height=340;
    const g=scene.getContext('2d'),c=ride.getContext('2d');
    drawSkyline(g,896,328,cfg.route.city,cfg.weather);
    const base=cfg.ride==='bike'?bikeVariantSprite(cfg.variant):vehicleSprite(cfg.ride);
    const sprite=window.StreetArt?.paintSprite?.(base,cfg.paintColor)||base;
    const scale=318/Math.max(sprite.width,sprite.height),w=sprite.width*scale,h=sprite.height*scale;
    c.drawImage(sprite,(340-w)/2,331-h,w,h);
  }
  const icon=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="'+d+'"/></svg>';
  const tick='M4 12l5 5L20 6',lock='M5 10h14v11H5Zm3-1V7a4 4 0 0 1 8 0v2m-4 5v3';
  function open({route,ride,variant='sport',tab='arcade',initialMode,initialVehicle,play,close}){
    if(document.querySelector('dialog.streetLeague'))return;
    if(!['arcade','boss','plate'].includes(tab))tab='arcade';
    const data=read();
    let mode=initialMode==='delivery'?1:data.preferred,stage=Math.min(data.level,3),active,choice=initialVehicle==='auto'?'Auto courier':initialVehicle==='bike'?'Food courier':null;
    const courses=races.map(r=>r.eligible(route)?route:track(r.route));
    const garage={ride,variant,rideLabel:rideName(ride,variant)};
    const dialog=document.createElement('dialog');
    dialog.className='streetLeague';dialog.setAttribute('aria-label','Street League');
    const find=s=>dialog.querySelector(s);
    dialog.innerHTML='<header><h2><svg aria-hidden="true"><use href="#trophy"/></svg> Street League</h2>'+
      '<button class="square sl-close" aria-label="Close">×</button></header>'+
      '<div class="sl-tabs" role="group" aria-label="Street League">'+
      [['arcade','Arcade'],['boss','City bosses'],['plate','My plate']].map(([t,name])=>'<button data-page="'+t+'">'+name+'</button>').join('')+
      '</div><div class="sl-body"></div><footer><div><strong class="sl-bank"></strong><p role="status"></p></div><button class="primary sl-go"></button></footer>';
    const body=find('.sl-body'),go=find('.sl-go'),note=find('footer p');
    function exit(cfg){
      dialog.close();dialog.remove();if(cfg)play(cfg);else close()
    }
    find('.sl-close').onclick=()=>exit();
    dialog.oncancel=e=>{e.preventDefault();exit()};
    dialog.onclick=e=>{
      if(e.target!==dialog)return;
      const b=dialog.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)exit()
    };
    const bind=(s,fn)=>dialog.querySelectorAll(s).forEach((b,i)=>{b.onclick=()=>fn(i,b)});
    bind('[data-page]',(_,b)=>{tab=b.dataset.page;render()});
    function hero(cfg,title,subtitle){
      return '<div class="sl-hero"><canvas class="sl-sky" aria-hidden="true"></canvas><div><small>'+cfg.route.city+
        ' · '+distance(cfg.route)+'</small><h3>'+title+'</h3><p>'+subtitle+'</p></div><canvas class="sl-ride" aria-hidden="true"></canvas></div>'
    }
    function arcade(){
      const event=races[mode],course=courses[mode];
      const standard=event.mode==='autos'?{ride:'auto',variant:'sport',rideLabel:'Auto'}:
        event.mode==='delivery'?{ride:'bike',variant:'delivery',rideLabel:'Food courier'}:garage;
      const available=RushRoutes.list.filter(event.eligible);
      const unlocked=builds.map((_,i)=>build(i)).slice(1,data.level+1)
        .filter(b=>event.mode!=='delivery'&&(event.mode!=='autos'||b.ride==='auto'));
      const deliveryRides=event.mode==='delivery'?[standard,{ride:'auto',variant:'sport',rideLabel:'Auto courier'}]:null;
      const spec=(deliveryRides||unlocked).find(b=>b.rideLabel===choice)||standard;
      active={kind:'arcade',mode:event.mode,title:event.name,objective:event.goal,route:course,
        weather:event.weather,traffic:['autos','wrongway'].includes(event.mode)?'Heavy':'Normal',...spec};
      const prize=data.arcade[mode]?'Cleared':'+'+event.prize+' first clear';
      const fixed=available.length===1,rides=deliveryRides||[standard,...unlocked];
      body.innerHTML='<div class="sl-grid"><div class="sl-row" role="group" aria-label="Arcade modes">'+races.map((e,i)=>
        '<button data-mode="'+e.mode+'" aria-pressed="'+(i===mode)+'" aria-label="'+e.name+'">'+icon(e.icon)+
        '<span>'+e.short+'</span>'+(data.arcade[i]?'<b>✓</b>':'')+'</button>').join('')+
        '</div><div class="sl-details">'+hero(active,event.name,spec.rideLabel+' · '+event.weather)+
        '<section><small>'+prize+'</small><h4>'+event.goal+'</h4><p>'+event.tip+'</p>'+(event.mode==='delivery'?'<p><strong>Two orders</strong> · '+RushDelivery.jobs(course.city,spec.ride).join(' · ')+'</p>':'')+'</section>'+
        '<label>Track'+(fixed?'<strong>'+course.name+'</strong>':'<select aria-label="Arcade track">'+available.map(r=>
          '<option '+(r===course?'selected':'')+'>'+r.name+' · '+distance(r)+'</option>').join('')+'</select>')+'</label>'+
        (rides.length>1?'<label>Ride<select aria-label="League ride">'+rides.map(b=>'<option '+(spec===b?'selected':'')+'>'+b.rideLabel+'</option>').join('')+'</select></label>':'')+
        '</div></div>';
      bind('[data-mode]',i=>{mode=i;render('button[data-mode="'+races[i].mode+'"]')});
      const select=find('[aria-label="Arcade track"]'),vehicle=find('[aria-label="League ride"]');
      if(select)select.onchange=()=>{courses[mode]=available[select.selectedIndex];render('[aria-label="Arcade track"]')};
      if(vehicle)vehicle.onchange=()=>{choice=rides[vehicle.selectedIndex].rideLabel;render('[aria-label="League ride"]')};
      go.textContent=event.mode==='delivery'?'Start shift':'Race now';note.textContent=data.arcade.filter(Boolean).length+' / 5 modes cleared'
    }
    function battle(){
      active=boss(stage);
      const [name,,,tip,prize]=bosses[stage],locked=data.level<stage,won=data.level>stage;
      const reward=won?'Unlocked · ':locked?'Reward · ':'Win +'+prize+' · ';
      body.innerHTML='<div class="sl-grid"><div class="sl-row" role="group" aria-label="Choose a boss">'+bosses.map(([n],i)=>
        '<button data-stage="'+i+'" aria-pressed="'+(i===stage)+'" aria-label="'+n+(i>data.level?' locked':'')+'">'+
        (i>data.level?icon(lock):i<data.level?icon(tick):'<em>0'+(i+1)+'</em>')+'<span>'+n+'</span>'+
        (data.badges[i]?'<b>★</b>':'')+'</button>').join('')+'</div>'+
        '<div class="sl-details">'+hero(active,'Beat '+name,active.route.name+' · '+active.weather)+
        '<section><small>'+active.rideLabel+' · '+builds[stage][6]+'</small><p>'+tip+'</p></section>'+
        '<div class="sl-unlock"><strong>'+reward+builds[stage+1][0]+'</strong><p>'+
        (locked?'Beat '+bosses[stage-1][0]+' first.':data.badges[stage]?'★ Clean win earned':'First win without penalties earns 100 more credits.')+'</p></div></div></div>';
      bind('[data-stage]',i=>{stage=i;render('[data-stage="'+i+'"]')});
      go.disabled=locked;go.textContent=locked?'Locked':won?'Rematch':'Challenge';
      note.textContent=data.level+' / 4 bosses beaten'
    }
    function platePage(){
      body.innerHTML='<div class="sl-plate"><div class="sl-tag" aria-hidden="true"><b>IND</b><strong></strong></div>'+
        '<h3>Choose a plate</h3><p>Up to 8 letters, numbers or hyphens. Your plate stays on this device. Shared highlights and cloud saves leave it out.</p>'+
        '<div><input aria-label="Plate text" type="text" inputmode="text" maxlength="8" placeholder="KA01RUSH" autocapitalize="characters" spellcheck="false" autocomplete="off">'+
        '<button class="sl-clear">Reset</button></div></div>';
      const input=find('input');
      input.value=plate();
      const update=()=>{
        input.value=clean(input.value);
        find('.sl-tag strong').textContent=input.value||'GULLY';
        go.textContent=input.value?'Save plate':'Use factory';
        note.textContent=input.value.length+' / 8 characters'
      };
      input.oninput=update;
      input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go.click()}};
      find('.sl-clear').onclick=()=>{input.value='';update();input.focus()};
      update()
    }
    function render(focus){
      dialog.querySelectorAll('[data-page]').forEach(b=>b.setAttribute('aria-pressed',String(tab===b.dataset.page)));
      find('.sl-bank').textContent=RushHub.wallet().toLocaleString('en-IN')+' credits';
      go.disabled=false;
      if(tab==='plate')platePage();
      else{if(tab==='boss')battle();else arcade();art(body,active)}
      if(focus)find(focus)?.focus({preventScroll:true});
      else body.scrollTop=0
    }
    go.onclick=()=>{
      if(tab==='plate'){
        setTag(find('input').value);
        note.textContent=sessionTag?'Saved for this session':localTag?'Plate saved':'Factory plate restored';
        return
      }
      if(tab==='arcade'){const current=read();current.preferred=mode;save(current)}
      exit(active)
    };
    document.body.append(dialog);render();dialog.showModal();find('[data-page="'+tab+'"]').focus({preventScroll:true})
  }
  window.RushStreets={open,finish,plate,setPlate:setTag,cleanPlate:clean}
})();

