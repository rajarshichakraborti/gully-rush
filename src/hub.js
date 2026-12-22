/* Gully Rush • driver careers, personal workshop and scheduled events. */
(() => {
  'use strict';
  const {rides,bikes}=Gully;
  const courses=RushRoutes.list;
  const track=id=>courses.find(r=>r.id===id);
  const clocks=()=>{
    const day=Math.floor((Date.now()+19800000)/86400000);
    return {day,week:Math.floor((day+3)/7)}
  };
  const time=t=>{
    const n=Math.round(t*100);
    return Math.floor(n/6000)+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0')
  };
  const km=r=>(r.length/1000).toFixed(1)+' km';
  const num=n=>n.toLocaleString('en-IN');
  const label=(ride,variant)=>ride==='bike'?bikes[variant].display:rides[ride].name;
  const fleet=[...Object.keys(bikes).map(id=>['bike',id]),...Object.keys(rides).filter(id=>id!=='bike').map(id=>[id,'sport'])];
  const chassis=(ride,variant)=>fleet.findIndex(([r,v])=>r===ride&&(r!=='bike'||v===variant));
  const skies=['Clear','Rain','Fog','Dusk'];
  const skyNames=['Clear','Monsoon','Fog','Dusk → night'];
  const skyNotes=['Dry roads','Wet roads and standing water','Shorter sight lines','Watch the city light up'];
  const liveries=[['Factory',null],['Chilli red','#ff4137'],['Mango','#ffb31a'],['Mint','#11dcaa'],['Lagoon','#33cfff'],['Violet','#ad82ff'],['Rose','#ff6eaf'],
    ['Nimbu lime','#bcfb35',1],['Indigo','#5464ff',3],['Champagne gold','#ffe3a0',10]];
  const targetPaint=finishes=>liveries.find(([, ,goal])=>goal>finishes);
  const parts=[['engine','Engine','Faster acceleration'],['tyres','Tyres','Better grip'],['exhaust','Exhaust','Stronger nitro']];
  const prices=[180,350,640];
  const bonus=[180,300,500];
  // Each skill gate depends only on recorded race events and official finish time.
  const under=t=>['Finish under '+time(t),r=>Math.round(r.official*100)<t*100,t];
  const cast=[
    {name:'Asha',job:'Delivery',ride:'bike',variant:'delivery',stages:[
      ['bridge','Breakfast rush','Clear','Collect 12 coins',r=>r.coins>=12],
      ['kol-north','The dinner run','Dusk','Make 2 perfect landings',r=>r.landings>=2],
      ['cooke','Last order','Rain',...under(136)]
    ]},
    {name:'Kabir',job:'Bike taxi',ride:'bike',variant:'rapido',stages:[
      ['sol55','First booking','Clear','Make 2 close passes',r=>r.cuts>=2],
      ['kol-vip','Airport dash','Dusk','Use nitro 3 times',r=>r.boosts>=3],
      ['gate','Five stars','Fog','Finish in the top 3 with no pedestrian hits',r=>r.rank<=3&&!r.pedHits]
    ]},
    {name:'Rani',job:'Auto',ride:'auto',variant:'sport',stages:[
      ['howrah','Meter down','Dusk','Collect 20 coins',r=>r.coins>=20],
      ['hebbal','Short cut','Clear','Land a 360° spin',r=>r.spins>=1],
      ['marine','Last local','Rain',...under(124)]
    ]},
    {name:'Vijay',job:'Bus',ride:'bus',variant:'sport',stages:[
      ['double','First service','Clear',...under(61)],
      ['bsf','Depot run','Fog','Hit 2 perfect landings with no pedestrian hits',r=>r.landings>=2&&!r.pedHits],
      ['outer-del','Last stop','Dusk','Finish in the top 2 with no penalties',r=>r.rank<=2&&!r.penalty]
    ]},
    {name:'Zara',job:'Racer',ride:'bike',variant:'sport',stages:[
      ['kol-saltlake','Sideways','Clear','Reach a drift angle of 20°',r=>r.peakDrift>=20],
      ['fly','Above the city','Dusk','Land 2 spins and make 2 close passes',r=>r.spins>=2&&r.cuts>=2],
      ['sea','Coastal crown','Rain','Win with at least 3 perfect landings',r=>r.rank===1&&r.landings>=3]
    ]}
  ];
  const scenes=[
    ['Asha is on the breakfast shift. Pick up tips on the way across KR Puram Bridge.', 'The biryani boxes are stacked high tonight. Keep them level on the flyovers.', 'A hostel in Koramangala placed one last order. Get there before the dosas go cold.'],
    ['Kabir has a pickup in Koramangala. Slip through two tight gaps on the way.', 'The boarding gate is closing. Hit the lightning pickups to refill nitro.', 'A passenger needs a clean ride through the Delhi fog. Watch the crossings.'],
    ['Rani starts her meter at Howrah Station. Collect the fare on the drive to Park Street.', 'A passenger wants a stunt on Hebbal Flyover. Jump again just after launch.', 'The last local leaves soon. Take the Marine Drive route through the rain.'],
    ['Vijay’s first bus is running late at Silk Board. Get back on schedule.', 'The school run takes the flyover. Aim for the green landing zones.', 'The depot closes at dusk. Bring the bus home without picking up a fine.'],
    ['Zara has a place to earn on the grid. Brake and steer together at speed.', 'The elevated road is open for qualifying. Jump a second time to spin.', 'The title comes down to a wet run across the Sea Link.']
  ];
  function career(driver,stage){
    const {name,job,ride,variant,stages}=cast[driver];
    const [id,title,weather,objective,,seconds]=stages[stage];
    return {kind:'career',driver,stage,mission:driver+'-'+stage,ride,variant,route:track(id),
      title,objective,weather,traffic:stage===2?'Heavy':'Normal',seconds:seconds||0,name,job}
  }
  // Shared with the race hub. Indexed by the number of days since epoch in IST.
  const minutes=[
    ['sol55','bike','splendor','Clear'],
    ['kol-north','auto','sport','Dusk'],
    ['double','bus','sport','Rain'],
    ['howrah','bike','delivery','Clear'],
    ['bridge','bike','electric','Fog'],
    ['kol-saltlake','scooter','sport','Rain'],
    ['bsf','bike','sport','Clear'],
    ['kol-vip','bike','rapido','Dusk']
  ];
  function minute(day=clocks().day){
    const [id,ride,variant,weather]=minutes[day%minutes.length];
    return {kind:'minute',mode:'minute',day,seed:day,route:track(id),ride,variant,weather,traffic:'Heavy',
      seconds:60,title:'Daily 60',objective:'Beat 1:00 · Hold W or Gas'}
  }
  function daily(day){
    const i=day%8;
    const route=track(['cooke','howrah','marine','gate','double','kol-north','sea','outer-del'][i]);
    const seconds=i===0?120:Math.ceil(route.length/102)+4;
    return {kind:'daily',day,route,seconds,ride:['bike','auto','car','bus','bike','scooter','erickshaw','bike'][i],
      variant:['delivery','sport','sport','sport','splendor','sport','sport','rapido'][i],
      weather:['Rain','Dusk','Rain','Fog','Clear','Dusk','Clear','Fog'][i],traffic:'Heavy',title:'Daily challenge',objective:under(seconds)[0]}
  }
  function weekly(week,leg){
    const ids=week%2?['bridge','howrah','gate']:['double','kol-vip','marine'];
    return {kind:'weekly',week,leg,route:track(ids[leg]),ride:'bike',variant:'sport',weather:'Clear',traffic:'Normal',
      title:'Weekly cup · Leg '+(leg+1),objective:'Set your fastest time on all 3 tracks',seconds:0}
  }

  const key='gully-rush-driver-100';
  const bounded=(n,cap,fallback=0)=>Number.isSafeInteger(n)&&n>=0&&n<=cap?n:fallback;
  const ticks=n=>Number.isFinite(n)&&n>0&&n<18000?Math.round(n*100)/100:0;
  let memory=null,volatile=false;
  function read(){
    let raw=memory;
    if(!volatile)try{
      const stored=localStorage.getItem(key);
      if(stored&&stored.length<=16000)raw=JSON.parse(stored)
    }catch{volatile=true}
    if(!raw||typeof raw!=='object')raw={};
    const {day,week}=clocks();
    // Previously completed career missions count toward the new paint collection.
    const levels=cast.map((_,i)=>bounded(raw.levels?.[i],3));
    const finishes=bounded(raw.finishes,999999,levels.reduce((total,n)=>total+n,0));
    return {day,week,finishes,credits:bounded(raw.credits,9999999,180),weather:skies.includes(raw.weather)?raw.weather:'Rain',
      levels,driver:bounded(raw.driver,cast.length-1),
      tunes:fleet.map((_,i)=>{
        const old=raw.tunes?.[i],tune={paint:bounded(old?.paint,liveries.length-1)};
        if(liveries[tune.paint][2]>finishes)tune.paint=0;
        for(const [id] of parts)tune[id]=bounded(old?.[id],3);
        return tune
      }),
      dayBest:raw.day===day?ticks(raw.dayBest):0,
      minuteBest:raw.day===day?ticks(raw.minuteBest):0,
      cup:[0,1,2].map(i=>raw.week===week?ticks(raw.cup?.[i]):0)
    }
  }
  function save(data){
    memory=data;
    try{localStorage.setItem(key,JSON.stringify(data));volatile=false}
    catch{volatile=true}
  }
  function settings(ride,variant='sport'){
    const data=read(),{engine,tyres,exhaust,paint}=data.tunes[chassis(ride,variant)]||data.tunes[0];
    return {upgrades:{engine,tyres,exhaust},paintColor:liveries[paint][1],weather:data.weather}
  }
  const wallet=()=>read().credits;
  function spend(n){
    const data=read();
    if(!Number.isSafeInteger(n)||n<0||n>data.credits)return false;
    data.credits-=n;save(data);return true
  }
  function award(n){
    const data=read();
    if(Number.isSafeInteger(n)&&n>0){data.credits=Math.min(9999999,data.credits+n);save(data)}
    return data.credits
  }
  // Callers guard each run with a WeakMap. Write currency and finish progress
  // together so restarts and repeat visits to the recap never award twice.
  function creditFinish(earned,data=read()){
    const old=data.credits;
    data.credits=Math.min(9999999,old+bounded(earned,9999999));
    earned=data.credits-old;
    data.finishes=Math.min(999999,data.finishes+1);
    const paint=liveries.find(([, ,goal])=>goal===data.finishes);
    const unlock=paint?paint[0]+' unlocked':'';
    const nextPaint=targetPaint(data.finishes);
    const remaining=nextPaint?nextPaint[2]-data.finishes:0;
    const progress=nextPaint?remaining+' more '+(remaining===1?'finish':'finishes')+' for '+nextPaint[0]:'';
    save(data);
    const message='+'+num(earned)+' credits'+(unlock?' · '+unlock:'')+(volatile?' · Session only':'');
    return {message,earned,unlock,progress,finishes:data.finishes}
  }
  const results=new WeakMap();
  function finish(run,meta){
    if(results.has(run))return results.get(run);
    if(!run?.route||run.over&&run.over!=='finish'||!ticks(run.official))return {message:'',earned:0,unlock:''};
    const data=read(),t=ticks(run.official);
    const matches=cfg=>cfg.route.id===run.route.id&&cfg.ride===run.ride&&(cfg.ride!=='bike'||cfg.variant===run.variant);
    let earned=80+Math.min(200,bounded(run.coins,100000)*2)+(run.rank===1?70:0)+Math.min(100,bounded(run.landings,1000)*10);
    let detail='',next,completed;
    if(meta?.kind==='quick'){
      earned+=bounded(meta.quickBonus,500)
    }else if(meta?.kind==='career'){
      const {driver,stage}=meta,job=cast[driver]?.stages?.[stage];
      if(job&&matches(career(driver,stage))){
        data.driver=driver;
        completed=!!job[4](run);
        if(completed){
          const first=data.levels[driver]===stage;
          if(first){data.levels[driver]++;earned+=bonus[stage]}
          detail=first&&stage===2?cast[driver].name+' completed all 3 missions!':job[1]+' complete!';
          if(stage<2&&stage<data.levels[driver])next=career(driver,stage+1)
        }else detail='Try again · '+job[3]
      }
    }else if(meta?.kind==='minute'&&meta.day===data.day&&matches(minute(data.day))){
      if(t<60&&(!data.minuteBest||data.minuteBest>=60)){earned+=400;detail='60-second challenge won!'}
      data.minuteBest=Math.min(data.minuteBest||t,t);
      if(!detail)detail='Today’s best '+time(data.minuteBest)
    }else if(meta?.kind==='daily'&&meta.day===data.day&&matches(daily(data.day))){
      const target=daily(data.day).seconds;
      if(t<target&&(!data.dayBest||data.dayBest>=target)){earned+=300;detail='Daily target beaten!'}
      data.dayBest=Math.min(data.dayBest||t,t);
      if(!detail)detail='Daily best '+time(data.dayBest)
    }else if(meta?.kind==='weekly'&&meta.week===data.week&&[0,1,2].includes(meta.leg)&&matches(weekly(data.week,meta.leg))){
      const wasComplete=data.cup.every(Boolean);
      data.cup[meta.leg]=Math.min(data.cup[meta.leg]||t,t);
      const missing=data.cup.indexOf(0);
      if(missing<0){
        if(!wasComplete)earned+=600;
        detail='Weekly cup complete · '+time(data.cup.reduce((a,b)=>a+b,0))
      }else{
        detail='Weekly cup · '+data.cup.filter(Boolean).length+' of 3 legs complete';
        next=weekly(data.week,missing)
      }
    }
    const reward=creditFinish(earned,data);
    const result={...reward,message:(detail?detail+' · ':'')+reward.message,next,completed};
    results.set(run,result);return result
  }
  function sprite(cv,ride,variant,paint){
    const base=ride==='bike'?bikeVariantSprite(variant):vehicleSprite(ride);
    const img=window.StreetArt?.paintSprite?.(base,paint)||base;
    cv.width=320;cv.height=320;
    const c=cv.getContext('2d'),scale=314/Math.max(img.width,img.height);
    const w=img.width*scale,h=img.height*scale;
    c.drawImage(img,(320-w)/2,317-h,w,h);
    if(paint&&img===base){
      c.globalCompositeOperation='source-atop';c.globalAlpha=.32;
      c.fillStyle=paint;c.fillRect(0,0,320,320)
    }
  }
  function open({tab='career',route,ride,variant='sport',play,close}){
    if(document.querySelector('dialog.rushHub'))return;
    const panel=document.createElement('dialog');
    panel.className='rushHub';panel.setAttribute('aria-label','Gully Rush race hub');
    const find=sel=>panel.querySelector(sel);
    panel.innerHTML='<header class="rh-head"><div class="rh-nav" role="group" aria-label="Race hub">'+
      [['career','Career'],['garage','Workshop'],['compete','Compete']].map(([id,text])=>'<button type="button" data-rh-tab="'+id+'">'+text+'</button>').join('')+
      '</div><button class="square rh-x" aria-label="Close">×</button></header>'+
      '<div class="rh-content"></div><footer class="rh-foot"><div><span class="rh-bank"></span><div class="rh-hint" role="status"></div></div><button class="primary rh-go"></button></footer>';
    const body=find('.rh-content'),go=find('.rh-go');
    let data=read(),driver=data.driver,stage=Math.min(2,data.levels[driver]),event='minute';
    let leg=Math.max(0,data.cup.indexOf(0)),index=Math.max(0,chassis(ride,variant)),boardTrack=track(route?.id)||courses[0];
    if(['minute','friends','daily'].includes(tab)){event=tab;tab='compete'}
    if(tab==='rankings'){tab='compete';event='track'}
    if(tab==='weekly'){
      tab='compete';event='weekly';
      const same=[0,1,2].find(i=>weekly(data.week,i).route.id===boardTrack.id);
      if(same!=null)leg=same
    }
    let active,clockTimer,bench='Tune';
    const exit=shouldRun=>{
      clearInterval(clockTimer);panel.close();panel.remove();
      if(shouldRun)play(active);else close()
    };
    find('.rh-x').onclick=()=>exit(false);
    panel.oncancel=e=>{e.preventDefault();exit(false)};
    panel.onclick=e=>{
      if(e.target!==panel)return;
      const p=panel.getBoundingClientRect();
      if(e.clientX<p.left||e.clientX>p.right||e.clientY<p.top||e.clientY>p.bottom)exit(false)
    };
    go.onclick=()=>{
      const now=clocks();
      if(active.day!=null&&active.day!==now.day||active.week!=null&&active.week!==now.week){
        data=read();leg=0;render('Event refreshed');return
      }
      if(tab==='compete'&&event==='friends'&&!active.group){
        if(!RushBoards.join()){updateBalance('Could not create an invite');return}
        render('Group ready');return
      }
      if(active.kind==='career'){data=read();data.driver=driver;save(data)}
      exit(true)
    };
    const click=(sel,fn)=>panel.querySelectorAll(sel).forEach((b,i)=>{b.onclick=()=>fn(i,b)});
    click('[data-rh-tab]',(_,b)=>{tab=b.dataset.rhTab;render()});
    const config=(id,weather,traffic='Normal')=>{
      const [kind,option]=fleet[index];
      return {kind:'track',route:id,ride:kind,variant:option,weather,traffic,seconds:0}
    };
    function updateBalance(text){
      find('.rh-bank').textContent=num(data.credits)+' credits';
      find('.rh-hint').textContent=text||(volatile?'Saved this session':'Saved on this device')
    }
    function banner(cfg,heading,caption,small=false){
      return '<div class="rh-hero'+(small?' rh-compact':'')+'"><canvas class="rh-landscape" aria-hidden="true"></canvas>'+
        '<div class="rh-hero-info"><small class="rh-kicker">'+cfg.route.city+' · '+km(cfg.route)+'</small>'+
        '<h2>'+heading+'</h2><div class="rh-sub">'+caption+'</div></div><canvas class="rh-ride" aria-hidden="true"></canvas></div>'
    }
    function illustrate(cfg){
      const cv=find('.rh-landscape');
      if(!cv)return;
      cv.width=1120;cv.height=300;
      const c=cv.getContext('2d');
      drawSkyline(c,1120,300,cfg.route.city);
      const tint={Rain:'#234b8f60',Fog:'#eeeef289',Dusk:'#fd714468'}[cfg.weather];
      if(tint){c.fillStyle=tint;c.fillRect(0,0,1120,300)}
      sprite(find('.rh-ride'),cfg.ride,cfg.variant,settings(cfg.ride,cfg.variant).paintColor)
    }
    function choices(labels,current,field,options={}){
      return '<div class="rh-switch" role="group" aria-label="'+field+'">'+labels.map((name,i)=>
        '<button data-rh-choice="'+i+'" aria-pressed="'+(i===current)+'" '+(options.locked?.(i)?'disabled':'')+'>'+name+'</button>'
      ).join('')+'</div>'
    }
    function careerPage(){
      const cfg=active=career(driver,stage),level=data.levels[driver],replay=stage<level;
      body.innerHTML='<div class="rh-people" role="group" aria-label="Choose a driver">'+cast.map(({name,job},i)=>
        '<button data-person="'+i+'" aria-pressed="'+(i===driver)+'"><canvas aria-hidden="true"></canvas><strong>'+job+'</strong><span>'+name+(data.levels[i]===3?' ✓':'')+'</span></button>'
      ).join('')+'</div>'+
      banner(cfg,cfg.title,cfg.route.name+' · '+cfg.weather)+
      choices([0,1,2].map(i=>(i<level?'✓ ':'')+'Stage '+(i+1)),stage,'Mission stage',{locked:i=>i>level})+
      '<div class="rh-tile"><div class="rh-strip"><span class="rh-kicker">'+cfg.name+' · '+cfg.job+'</span><span class="rh-reward">'+(replay?'Completed':'+'+bonus[stage]+' credits')+'</span></div>'+
      '<p class="rh-title">'+cfg.objective+'</p><div class="rh-copy">'+scenes[driver][stage]+'</div></div>';
      panel.querySelectorAll('[data-person] canvas').forEach((cv,i)=>sprite(cv,cast[i].ride,cast[i].variant));
      click('[data-person]',i=>{driver=i;stage=Math.min(2,data.levels[i]);render()});
      click('[data-rh-choice]',i=>{stage=i;render()});
      go.textContent=replay?'Replay':'Start mission';
      return data.levels.reduce((a,b)=>a+b,0)+' / 15 missions'
    }
    function workshop(){
      const [kind,option]=fleet[index],cfg=active=config(track(route?.id)||courses[0],data.weather);
      const tune=data.tunes[index],paint=liveries[tune.paint][0],goal=targetPaint(data.finishes);
      const count=parts.reduce((n,[id])=>n+tune[id],0);
      const info=bench==='Tune'?count+' / 9 upgrades':bench==='Paint'?paint:bench==='Plate'?'Private plate':skyNames[skies.indexOf(data.weather)];
      const tools=['Tune','Paint','Plate','Weather'];
      const paintProgress=goal?'<strong>'+goal[0]+' paint</strong><progress value="'+data.finishes+'" max="'+goal[2]+'" aria-label="Finishes toward next paint"></progress><span>'+data.finishes+' / '+goal[2]+' finishes</span>':
        '<strong>Paint collection complete</strong><span>'+num(data.finishes)+' finishes</span>';
      let content='',hint='';
      if(bench==='Tune'){
        content='<div class="rh-parts">'+parts.map(([id,title,hint])=>{
          const n=tune[id],price=prices[n],lack=price-data.credits;
          const action=n===3?'Maxed':'↑ '+price+' cr';
          const aria=n===3?title+' maxed':'Upgrade '+title+' for '+price+' credits'+(lack>0?', earn '+lack+' more':'');
          return '<div class="rh-part"><div><strong>'+title+'</strong><div class="rh-copy">'+hint+'</div></div>'+
            '<div class="rh-pips" role="img" aria-label="Level '+n+' of 3">'+[1,2,3].map(p=>'<i class="'+(p<=n?'lit':'')+'"></i>').join('')+'</div>'+
            '<button class="rh-secondary" aria-label="'+aria+'" '+(n===3||lack>0?'disabled':'')+'>'+action+(lack>0?'<small>Need '+lack+' more</small>':'')+'</button></div>'
        }).join('')+'</div>';
        hint=count===9?'Fully tuned':'Finish races to earn credits'
      }else if(bench==='Paint'){
        content='<div class="rh-paints" role="group" aria-label="Choose paint">'+liveries.map(([name,,required],i)=>{
          const locked=required>data.finishes;
          return '<button aria-label="'+name+(locked?', unlock after '+required+' finishes':'')+'" aria-pressed="'+(i===tune.paint)+'" '+(locked?'disabled':'')+'>'+
            '<i class="rh-colour-'+i+'" aria-hidden="true">'+(i===tune.paint?'✓':locked?'<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="3" d="M7 11V8a5 5 0 0 1 10 0v3"/><rect fill="currentColor" x="4" y="10" width="16" height="12" rx="3"/></svg>':'')+'</i>'+
            '<span>'+name+'</span>'+(locked?'<small>'+data.finishes+' / '+required+'</small>':'')+'</button>'
        }).join('')+'</div>';
        hint='Unlocked paint fits every ride'
      }else if(bench==='Plate'){
        content='<div class="rh-reg"><div class="rh-stamp"><b>IND</b><strong></strong></div>'+
          '<label for="rh-registration">Custom plate</label><p class="rh-copy" id="rh-reg-info">Up to 8 letters, numbers or hyphens. Private to this device and hidden in shared clips.</p>'+
          '<div><input id="rh-registration" aria-describedby="rh-reg-info" maxlength="8" placeholder="KA01RUSH" autocapitalize="characters" spellcheck="false" autocomplete="off">'+
          '<button class="rh-secondary rh-clear">Reset</button><button class="rh-secondary rh-save">Save plate</button></div></div>';
        hint='One plate for your fleet'
      }else{
        content='<div class="rh-skies" role="group" aria-label="Solo weather">'+skies.map((name,i)=>
          '<button class="rh-secondary" data-rh-sky="'+i+'" aria-pressed="'+(name===data.weather)+'"><strong>'+skyNames[i]+'</strong><span>'+skyNotes[i]+'</span></button>'
        ).join('')+'</div>';
        hint='Applies to solo races'
      }
      body.innerHTML='<div class="rh-workride">'+banner(cfg,label(kind,option),info+' · '+cfg.route.name,true)+
        '<button class="rh-prev" aria-label="Previous ride">‹</button><button class="rh-next" aria-label="Next ride">›</button></div>'+
        '<div class="rh-goal">'+paintProgress+'</div>'+
        '<div class="rh-switch" role="group" aria-label="Workshop tools">'+tools.map(name=>
          '<button data-rh-tool="'+name+'" aria-pressed="'+(name===bench)+'">'+name+'</button>').join('')+'</div>'+content;
      const cycle=by=>{index=(index+fleet.length+by)%fleet.length;render()};
      find('.rh-prev').onclick=()=>cycle(-1);find('.rh-next').onclick=()=>cycle(1);
      click('[data-rh-tool]',i=>{bench=tools[i];render()});
      click('.rh-paints button',i=>{
        data=read();
        if(liveries[i][2]>data.finishes)return;
        data.tunes[index].paint=i;save(data);render(liveries[i][0]+' equipped',true)
      });
      click('.rh-part button',i=>{
        data=read();
        const [id,title]=parts[i],tune=data.tunes[index],price=prices[tune[id]];
        if(!price||price>data.credits){render('Need more credits',true);return}
        data.credits-=price;tune[id]++;save(data);
        render(title+' level '+tune[id]+' · −'+price+' cr',true)
      });
      click('[data-rh-sky]',i=>{data=read();data.weather=skies[i];save(data);render(skyNames[i]+' selected',true)});
      if(bench==='Plate'){
        const input=find('#rh-registration'),stamp=find('.rh-stamp strong');
        const preview=()=>{
          input.value=RushStreets.cleanPlate(input.value);
          stamp.textContent=input.value||'GULLY';
          find('.rh-save').textContent=input.value?'Save plate':'Use factory'
        };
        input.value=RushStreets.plate();input.oninput=preview;preview();
        find('.rh-clear').onclick=()=>{input.value='';preview();input.focus()};
        find('.rh-save').onclick=()=>{
          const saved=RushStreets.setPlate(input.value);
          updateBalance(!saved?'Saved for this session':input.value?'Plate saved':'Factory plate restored')
        };
        input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();find('.rh-save').click()}}
      }
      go.textContent='Race now';
      return hint
    }

    function compete(){
      const modes=['minute','friends','daily','weekly','track'],isMinute=event==='minute'||event==='friends';
      const cfg=active=isMinute?minute(data.day):event==='daily'?daily(data.day):event==='weekly'?weekly(data.week,leg):config(boardTrack,data.weather);
      const friends=event==='friends',crew=friends?RushBoards.crew():{};
      if(friends&&crew.group&&!crew.invite)cfg.group=crew.group;
      const needsGroup=friends&&!cfg.group;
      let info='';
      if(isMinute){
        const best=data.minuteBest,won=best&&best<60;
        const goal='<div class="rh-strip rh-target rh-minute"><div><p class="rh-kicker">Beat the clock</p><strong>1:00.00</strong></div>'+
          '<div><p class="rh-kicker">'+(best?'Your best':'First win')+'</p><strong>'+(best?time(best):'+400 credits')+'</strong></div></div>';
        const actions='<div class="rh-actions"><button type="button" class="rh-secondary rh-copy-link">'+(friends?'Copy invite':'Copy link')+'</button>'+
          '<button type="button" class="rh-secondary rh-wa">WhatsApp ↗</button>'+(friends?'<button type="button" class="rh-secondary rh-leave">Leave</button>':'')+'</div>'+
          '<input class="rh-link" aria-label="Challenge link" readonly hidden>';
        if(needsGroup){
          const joining=!!crew.invite;
          info='<div class="rh-tile"><p class="rh-kicker">Friends · 60 seconds</p><p class="rh-title">'+(joining?'You’ve been invited':'Your own leaderboard')+'</p>'+
            '<div class="rh-copy">Anyone with the group link can see and post times. Challenge resets at midnight IST. Each score stays on your device until you choose to post it.</div>'+
            (joining&&crew.group?'<p class="rh-copy">Joining replaces this device’s current group link.</p>':'')+'</div>'+
            (joining?'<button class="rh-secondary rh-leave">Decline invite</button>':'');
          go.textContent=joining?'Join group':'Create group'
        }else{
          info=goal+'<div class="rh-minute-hint"><span>'+(friends?'Group only · Anyone with the link':won?'Challenge won · Beat your time':'Same ride, weather & traffic')+'</span><span class="rh-clock"></span></div>'+actions;
          go.textContent=won?'Race again':'Race 60s'
        }
      }else if(event==='weekly'){
        const total=data.cup.every(Boolean)?time(data.cup.reduce((a,b)=>a+b,0)):'Finish all 3 legs for 600 credits';
        info='<div class="rh-legs">'+data.cup.map((score,i)=>'<button aria-pressed="'+(i===leg)+'">'+weekly(data.week,i).route.city+'<span>'+(score?time(score):'Leg '+(i+1))+'</span></button>').join('')+'</div>'+
          '<div class="rh-copy">'+(data.cup.every(Boolean)?'Cup time · '+total:total)+' · New cup Monday IST</div>';
        go.textContent='Race leg '+(leg+1)
      }else if(event==='daily'){
        const won=data.dayBest&&data.dayBest<cfg.seconds;
        info='<div class="rh-strip rh-target"><div><p class="rh-kicker">Beat today’s time</p><strong>'+time(cfg.seconds)+'</strong></div>'+
          '<div><p class="rh-kicker">'+(data.dayBest?'Your best':'Reward')+'</p><strong>'+(data.dayBest?time(data.dayBest):'+300 credits')+'</strong></div></div>'+
          '<div class="rh-copy">Heavy traffic · '+(won?'Target beaten':data.dayBest?'Beat it for 300 credits':'Stock ride')+' · Resets at midnight IST</div>';
        go.textContent=won?'Play again':'Race daily'
      }else{
        info='<label class="rh-select"><span>Race track</span><select aria-label="Race track">'+courses.map((r,i)=>'<option value="'+i+'" '+(r.id===boardTrack.id?'selected':'')+'>'+r.city+' · '+r.name+'</option>').join('')+'</select></label>';
        go.textContent='Race now'
      }
      body.innerHTML=choices(['60 sec','Friends','Daily','Cup','Ranks'],modes.indexOf(event),'Competitions')+
        banner(cfg,cfg.route.name,label(cfg.ride,cfg.variant)+' · '+cfg.weather,true)+info+'<div class="rh-board rh-grid" aria-live="polite"></div>';
      click('[data-rh-choice]',i=>{event=modes[i];render()});
      const tabs=body.querySelectorAll('[data-rh-choice]');
      tabs[0].setAttribute('aria-label','Daily 60');
      tabs[3].setAttribute('aria-label','Weekly cup');
      tabs[4].setAttribute('aria-label','Rankings');
      click('.rh-legs button',i=>{leg=i;render()});
      const select=find('.rh-select select');
      if(select)select.onchange=()=>{boardTrack=courses[select.selectedIndex];render()};
      const target=find('.rh-board');
      if(friends){
        click('.rh-leave',()=>{RushBoards.leave();render(crew.invite?'Invite declined':'Group removed')});
        if(needsGroup){target.hidden=true;return 'Private group · Daily 60s'}
      }
      if(isMinute){
        const invite=source=>location.origin+'/' + (friends?'#crew='+cfg.group:'?src='+source+'#minute');
        const link=invite('copy');
        const notice=()=>find('.rh-hint');
        const updateClock=()=>{
          const seconds=86400-Math.floor((Date.now()+19800000)/1000)%86400;
          const pad=n=>String(n).padStart(2,'0');
          find('.rh-clock').textContent=clocks().day!==cfg.day?'New race ready':pad(Math.floor(seconds/3600))+':'+pad(Math.floor(seconds/60)%60)+':'+pad(seconds%60)+' left'
        };
        updateClock();clockTimer=setInterval(updateClock,1000);
        const copy=find('.rh-copy-link'),field=find('.rh-link');
        copy.onclick=async()=>{
          try{await navigator.clipboard.writeText(link);copy.textContent='Copied ✓'}
          catch{field.hidden=false;field.value=link;field.focus();field.select();notice().textContent='Select and copy the link'}
        };
        find('.rh-wa').onclick=()=>{
          const line=(friends?'Join my Gully Rush group. ':'Gully Rush · ')+cfg.route.name+' on the '+label(cfg.ride,cfg.variant)+'. '+(data.minuteBest?'I did it in '+time(data.minuteBest)+'. Beat me!':'Can you beat 60 seconds?')+' '+invite('wa');
          window.open('https://wa.me/?text='+encodeURIComponent(line),'_blank','noopener,noreferrer')
        }
      }
      const offline=()=>{target.textContent='Rankings unavailable. You can still race.'};
      if(window.RushBoards?.render){
        try{Promise.resolve(RushBoards.render(target,cfg.route,isMinute?'minute':event,cfg.group)).catch(offline)}catch{offline()}
      }else offline();
      return friends?'Private group · Stock ride':event==='minute'?'All India · Stock ride':event==='track'?'Track rankings':'Fixed ride · No upgrades'
    }
    function render(message,retain=false){
      clearInterval(clockTimer);
      const scroll=retain?body.scrollTop:0;
      const buttons=Array.from(body.querySelectorAll('button,select'));
      const current=buttons.indexOf(document.activeElement);
      panel.querySelectorAll('[data-rh-tab]').forEach(b=>b.setAttribute('aria-pressed',String(tab===b.dataset.rhTab)));
      const hint=tab==='garage'?workshop():tab==='compete'?compete():careerPage();
      updateBalance(message||hint);illustrate(active);
      if(current>=0){
        const b=body.querySelectorAll('button,select')[current];
        if(b&&!b.disabled)b.focus({preventScroll:true})
      }
      body.scrollTop=scroll
    }
    document.body.append(panel);render();panel.showModal();
    find('[data-rh-tab][aria-pressed=true]')?.focus({preventScroll:true})
  }
  window.RushHub={open,settings,finish,minute,wallet,spend,award,creditFinish,snapshot:read};
})();

