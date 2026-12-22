/* Two local players. Both simulations advance from the same clock and route seed. */
(() => {
  'use strict';
  const colors=['#40f5ff','#ffcd32'];
  const keys={
    KeyA:[0,'left'],KeyD:[0,'right'],KeyW:[0,'gas'],KeyE:[0,'jump'],KeyS:[0,'brake'],ShiftLeft:[0,'nitro'],KeyF:[0,'hit'],
    ArrowLeft:[1,'left'],ArrowRight:[1,'right'],ArrowUp:[1,'gas'],ShiftRight:[1,'jump'],ArrowDown:[1,'brake'],Space:[1,'nitro'],Enter:[1,'hit'],NumpadEnter:[1,'hit']
  };
  const hints=[['A','D','S','W','E','F','L Shift'],['←','→','↓','↑','R Shift','Enter','Space']];
  const pad=[['left','◀'],['right','▶'],['brake','Brake'],['gas','Gas'],['jump','Jump'],['hit','Hit'],['nitro','Nitro']];
  const put=(el,text)=>{if(el.textContent!==text)el.textContent=text};
  const time=t=>{
    const n=Math.round(t*100);
    return Math.floor(n/6000)+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0')
  };
  const distance=n=>n>=1000?(n/1000).toFixed(1)+' km':Math.max(0,Math.round(n))+' m';
  function screen(pane){
    const canvas=document.createElement('canvas'),gpu=document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true');gpu.setAttribute('aria-hidden','true');
    pane.prepend(canvas,gpu);
    return makeView(canvas,gpu)
  }
  let running=false;
  function start({route,p1,onExit,onEnd}){
    if(running)return;
    running=true;
    const root=document.createElement('section'),base=document.getElementById('game');
    const wasInert=base.inert, sound=window.rushAudio;
    const controller=new AbortController(),opts={signal:controller.signal};
    const listen=(node,event,fn)=>node.addEventListener(event,fn,opts);
    let raf=0,elapsed=-3,last=0,paused=false,ended=false,dirty=true,beat;
    root.className='couch';root.setAttribute('aria-label','Split-screen race');
    root.innerHTML='<button class="cr-stop square" aria-label="Pause split-screen race"><svg aria-hidden="true"><use href="#pause"/></svg></button>'+
      '<div class="cr-shade" hidden><section class="panel" role="dialog" aria-label="Race paused"><h2>Paused</h2><p></p><button class="primary">Resume</button><button class="secondary">Garage</button></section></div>';
    const pauseBtn=root.querySelector('.cr-stop'),shade=root.querySelector('.cr-shade');
    const resumeBtn=shade.querySelector('.primary');
    put(shade.querySelector('p'),route.name);
    base.inert=true;document.body.append(root);
    const {ride,variant}=p1;
    let stacked=window.innerHeight>=window.innerWidth;
    const players=[0,1].map(i=>{
      const number='P'+(i+1),pane=document.createElement('section');
      pane.className='cr-pane cr-'+number;pane.setAttribute('aria-label','Player '+(i+1));
      pane.innerHTML='<div class="cr-top panel"><b>'+number+'</b><div><strong></strong><span class="cr-speed"></span></div>'+
        '<div><span class="cr-gap"></span><span class="cr-dist"></span></div></div>'+
        '<div class="cr-alert"></div><div class="cr-prompt"><strong></strong><span></span></div>'+
        '<div class="cr-pad"></div>';
      root.insertBefore(pane,pauseBtn);
      const view=screen(pane);
      const find=q=>pane.querySelector(q);
      const refs={timer:find('.cr-top strong'),speed:find('.cr-speed'),gap:find('.cr-gap'),dist:find('.cr-dist'),
        message:find('.cr-alert'),prompt:find('.cr-prompt'),title:find('.cr-prompt strong'),tip:find('.cr-prompt span')};
      const notice={text:'',until:0,priority:0};
      function event(name,val){
        if(['coin','jump','land','nitro','spin','boost','smash'].includes(name))sound?.fx(name);
        if(['smash','land','coin','boost'].includes(name))view.fx(name,typeof val==='number'?val:run.x);
        let msg='',priority=1;
        if(name==='pedestrian'){msg='Pedestrian +5 s';priority=3;sound?.fx('penalty')}
        if(name==='swipe')sound?.fx('swipe');
        if(name==='shove'||name==='struck'){
          msg=name==='shove'?'Hit '+val+'!':'Hit by P'+(2-i)+'!';
          priority=2;sound?.fx('contact')
        }
        if(name==='touchdown'&&val.perfect){msg=val.spin?'360° · Perfect!':'Perfect landing!';sound?.fx('perfect')}
        if(name==='bump')sound?.fx('bodywork');
        if(name==='boost')msg='Rampage!';
        if(name==='cut')msg='Close pass!';
        if(name==='finish')sound?.fx('record');
        if(msg&&(elapsed>=notice.until||priority>=notice.priority)){
          notice.text=msg;notice.priority=priority;notice.until=elapsed+(priority===3?1.8:1.1)
        }
      }
      const run=new Gully.Race(ride,route,event,variant);
      run.x=run.cam=i===0?-.38:.38;
      run.rivals=[];run.items=run.items.filter(o=>!o.rival);
      // Replace AI horn pickups with Nitro in a duel.
      for(const group of [run.items,run.pending||[]])for(const o of group)if(o.kind==='pulse')o.kind='bolt';
      run.peer={kind:'',variant:'sport',name:'P'+(2-i),color:colors[1-i]};
      const buttons={};
      pad.forEach(([action,label],j)=>{
        const button=document.createElement('button');
        button.className='cr-'+action;button.setAttribute('aria-label',number+' '+action);
        button.innerHTML='<span>'+label+'</span><kbd>'+hints[i][j]+'</kbd>';
        buttons[action]=button;find('.cr-pad').append(button);
        listen(button,'pointerdown',e=>{
          e.preventDefault();
          button.setPointerCapture(e.pointerId);press(i,action,true);
        });
        for(const ev of ['pointerup','pointercancel','lostpointercapture'])listen(button,ev,()=>press(i,action,false));
        listen(button,'click',e=>{if(e.detail===0){press(i,action,true);press(i,action,false)}});
      });
      const frame={run,ride,variant:run.variant,city:route.city,weather:'Clear',t:0};
      return {run,view,refs,buttons,notice,frame,number}
    });
    RushMetrics.start(players[0].run,{kind:'split'});
    function press(i,action,down){
      const {run,buttons}=players[i];
      if(ended||paused||run.over&&down)return;
      buttons[action].classList.toggle('cr-down',down);
      if(action==='hit'){
        if(down&&run.t>=1.25&&!players[1-i].run.over)run.hit();
        return
      }
      if(action==='jump'||action==='nitro'){
        if(down&&elapsed>=0)action==='jump'?run.jump():run.fire();
        return
      }
      run.input[action]=down;
      if(down&&(action==='left'||action==='right'))run.move(action==='left'?-1:1)
    }
    function paint(p,other,dt){
      const {run:r,refs:h,view,frame,buttons,notice,number}=p;
      const diff=Math.round(r.d-other.d);
      Object.assign(r.peer,{kind:other.ride,variant:other.variant,d:other.d,lane:other.x,lift:other.height,
        lean:other.lean,driftAngle:other.driftAngle||0,spinAngle:other.spinAngle||0,v:other.v,punch:other.punch,impact:other.impact});
      frame.t=r.t;view.render(frame,dt);
      put(h.timer,time(r.official));
      put(h.speed,r.over?'Finished':(elapsed<0?0:Math.round(r.v*3.6))+' km/h'+(r.penalty?' · +'+r.penalty+'s':''));
      put(h.gap,!diff?'Level':distance(Math.abs(diff))+(diff<0?' behind':' ahead'));
      const angle=Math.abs(r.driftAngle||0),drifting=!r.over&&angle>=7;
      put(h.dist,drifting?'Drift '+Math.round(angle)+'°':distance(r.length-r.d)+' left');
      h.dist.classList.toggle('cr-drifting',drifting);
      const active=elapsed<notice.until;
      put(h.message,r.over?'':active&&notice.priority>1?notice.text:r.warn||(active?notice.text:''));
      h.message.classList.toggle('cr-penalty',active&&notice.priority===3);
      const hit=buttons.hit,delay=Math.max(r.cooldown,r.protect,1.25-r.t);
      const blocked=r.over||other.over||delay>0||r.air>0||!!r.flight||elapsed<0;
      const ready=!blocked&&r.inRange();
      put(hit.firstChild,r.over||other.over?'—':delay>0&&elapsed>=0?(Math.ceil(delay*10)/10).toFixed(1)+'s':ready?'Hit!':'Hit');
      hit.classList.toggle('cr-ready',ready);
      hit.setAttribute('aria-disabled',String(blocked));
      const nitro=buttons.nitro;
      put(nitro.firstChild,r.nitro>0?Math.ceil(r.nitro)+'s':r.fuel===12?'Nitro':Math.round(r.fuel*100/12)+'%');
      nitro.classList.toggle('cr-ready',r.nitro>0||r.fuel===12);
      nitro.setAttribute('aria-disabled',String(r.fuel<12||r.nitro>0));
      h.prompt.hidden=elapsed>.5&&!r.over;
      if(!h.prompt.hidden){
        put(h.title,r.over?time(r.official):elapsed<0?String(Math.ceil(-elapsed)):'GO!');
        put(h.tip,r.over?number+' finished':route.name)
      }
    }
    function render(dt){
      players.forEach((p,i)=>paint(p,players[1-i].run,dt));
      dirty=false
    }
    function close(finished){
      if(ended)return;
      running=false;ended=true;cancelAnimationFrame(raf);controller.abort();
      sound?.pause();
      for(const {view} of players)view.dispose();
      root.remove();base.inert=wasInert;
      if(!finished){RushMetrics.stop();onExit();return}
      const [a,b]=players.map(p=>p.run);
      const delta=Math.round(a.official*100)-Math.round(b.official*100);
      a.rank=delta>0?2:1;b.rank=delta<0?2:1;
      RushMetrics.finish(a);onEnd(a,b)
    }
    function tick(now){
      if(ended)return;
      if(paused){if(dirty)render(0);return}
      if(pageSuspended||document.hidden){last=0;raf=requestAnimationFrame(tick);return}
      const dt=last?Math.min(.25,Math.max(0,(now-last)/1000)):0;
      last=now;elapsed+=dt;
      const count=Math.max(0,Math.ceil(-elapsed));
      if(count!==beat){beat=count;sound?.fx(count?'select':'start')}
      if(elapsed>0){
        RushMetrics.tick(dt);
        const span=Math.min(dt,elapsed),n=Math.ceil(span*120);
        for(let i=0;i<n;i++){
          for(const {run} of players)if(!run.over)run.step(span/n);
          Gully.duelImpact(players[0].run,players[1].run)
        }
        const a=players[0].run,b=players[1].run;
        const motor=a.over||(!b.over&&Math.abs(b.driftAngle)>Math.abs(a.driftAngle))?b:a;
        sound?.drive?.(motor.v,motor.ride,!!motor.nitro,motor.air>0,motor.driftAngle,motor.pursuit);
        if(players.every(p=>p.run.over)){close(true);return}
      }
      if(dirty||elapsed>=0||dt===0)render(dt);
      else for(const p of players)put(p.refs.title,String(count));
      raf=requestAnimationFrame(tick)
    }
    function clearInput(){
      for(const {run,buttons} of players){
        run.input.left=run.input.right=run.input.brake=run.input.gas=false;
        run.input.analog=run.steerTime=run.delta=0;
        for(const b of Object.values(buttons))b.classList.remove('cr-down')
      }
    }
    function pause(value){
      if(ended||paused===value)return;
      paused=value;shade.hidden=!paused;pauseBtn.hidden=paused;
      if(paused){
        cancelAnimationFrame(raf);sound?.pause();
        clearInput();
        resumeBtn.focus({preventScroll:true})
      }else{
        last=0;sound?.play();raf=requestAnimationFrame(tick)
      }
    }
    function key(e){
      if(e.type==='keydown'&&(e.metaKey||e.altKey||e.ctrlKey))return;
      const down=e.type==='keydown',k=e.code;
      if(k==='Escape'||k==='KeyP'){
        e.preventDefault();e.stopPropagation();
        if(down&&!e.repeat)pause(!paused);
        return
      }
      if(paused||!Object.hasOwn(keys,k))return;
      e.preventDefault();e.stopPropagation();
      const [i,action]=keys[k];
      if(!e.repeat)press(i,action,down);
      else if(['left','right','gas','brake'].includes(action)&&!players[i].run.input[action])press(i,action,true)
    }
    listen(window,'keydown',key);listen(window,'keyup',key);
    // Preserve the explicit pause state of both players across tab switches.
    let pageSuspended=false;
    function suspendPage(){pageSuspended=true;clearInput();last=0}
    function restorePage(){
      if(!pageSuspended||document.hidden)return;
      pageSuspended=false;last=0;
      if(!paused)sound?.unlock?.()
    }
    listen(window,'blur',clearInput);
    listen(window,'pagehide',suspendPage);
    listen(window,'pageshow',restorePage);
    listen(document,'visibilitychange',()=>document.hidden?suspendPage():restorePage());
    listen(window,'resize',()=>{
      const next=window.innerHeight>=window.innerWidth;
      if(next!==stacked){stacked=next;clearInput()}
      for(const p of players)p.view.resize();
      dirty=true;if(paused)render(0)
    });
    listen(pauseBtn,'click',()=>pause(true));listen(resumeBtn,'click',()=>pause(false));
    listen(shade.querySelector('.secondary'),'click',()=>close(false));
    sound?.play(route.city,variant);raf=requestAnimationFrame(tick)
  }
  window.CouchRace={start};
})();
