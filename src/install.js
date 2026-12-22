/* Install is optional and must never hold up the first race. */
(() => {
  'use strict';
  if (!document.getElementById || !window.matchMedia) return;
  const el=id=>document.getElementById(id);
  const shell=el('installSheet');
  if (!shell) return;
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
  const android=/Android/i.test(navigator.userAgent);
  const launched=matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)');
  let installed=launched.matches || navigator.standalone===true;
  const promptButton=el('installConfirm'), state=el('installStatus');
  const openButtons=()=>document.querySelectorAll('[data-game-install]');
  let deferred=null, registration=null, pending=false, status='waiting';
  const message={
    waiting:'Saving tracks for offline play…',
    ready:'Ready for offline racing',
    failed:'Offline save incomplete. Reconnect and try again.',
    unsupported:'Offline storage is unavailable in this browser.'
  };
  function showState(value) {
    status=value;
    state.textContent=message[value];
    const cup=document.querySelector('.cupOffline');
    if(cup)cup.textContent=value==='ready'?message[value]:'';
    shell.dataset.cache=value;
    el('offlineRetry').hidden=value!=='failed';
    document.documentElement.dataset.offline=value;
  }
  function paint(){
    const native=!!deferred && !installed;
    el('installTitle').textContent=installed?'Gully Rush':'Install Gully Rush';
    el('installInstructions').hidden=installed || native;
    el('installIntro').textContent=installed?'Launch from your home screen to race.':
      'Launch straight into the garage from your home screen.';
    promptButton.hidden=!native;
    promptButton.disabled=pending;
    for(const b of openButtons()){
      b.title=installed?'Offline racing status':'Install Gully Rush';
      b.setAttribute('aria-label',b.title);
      const label=b.querySelector('span');
      if(label)label.textContent=installed?'Offline':'Install';
    }
    document.documentElement.classList.toggle('isApp',installed);
  }
  const guide=el('installInstructions');
  const steps=ios
    ? ['Open the game in Safari.','Tap Share, then Add to Home Screen.','Turn on Open as Web App if shown and tap Add.']
    : android
    ? ['Open the game in Chrome.','Tap ⋮ and choose Install app or Add to Home screen.','If shown, choose Install and create shortcut, then Install.']
    : ['On iPhone, open in Safari and tap Share → Add to Home Screen.','On Android, open in Chrome and choose Install app from the ⋮ menu.','On a computer, use the install icon in the address bar if available.'];
  for(const text of steps){
    const item=document.createElement('li');item.textContent=text;guide.append(item)
  }
  window.RushInstall={open:show};
  function show(){
    paint();
    if(!shell.open) shell.showModal();
    if(status==='ready')check();
  }
  el('installClose').onclick=()=>shell.close();
  shell.addEventListener('click',e=>{if(e.target===shell)shell.close()});
  document.addEventListener('click',e=>{
    const btn=e.target.closest?.('[data-game-install]');
    if(btn){e.preventDefault();show()}
  });
  window.addEventListener('beforeinstallprompt',e=>{
    e.preventDefault(); deferred=e;paint();
  });
  window.addEventListener('appinstalled',()=>{
    installed=true;deferred=null;paint();
    el('installIntro').textContent='Installed. Look for Gully Rush on your home screen.';
  });
  promptButton.onclick=async()=>{
    if(!deferred || pending)return;
    const request=deferred;pending=true;promptButton.disabled=true;let accepted=false;
    try{
      await request.prompt();
      const result=await request.userChoice;
      accepted=result.outcome==='accepted';
    }catch{/* Manual instructions remain available. */}
    finally{
      if(deferred===request)deferred=null;
      pending=false;paint();
      if(accepted&&!installed)el('installIntro').textContent='Installation requested. Check your home screen.';
    }
  };
  let lastCheck=0;
  async function check(){
    if(!registration?.active)return;
    const seq=++lastCheck;
    try{
      const worker=registration.active;
      const channel=new MessageChannel();
      const verified=await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{channel.port1.close();reject()},8000);
        channel.port1.onmessage=event=>{
          clearTimeout(timer);channel.port1.close();resolve(event.data===true)
        };
        worker.postMessage('offline-check',[channel.port2]);
      });
      if(seq===lastCheck)showState(verified?'ready':'failed')
    }catch{if(seq===lastCheck)showState('failed')}
  }
  async function setup(retry=false){
    if(!window.isSecureContext||!('serviceWorker' in navigator)){showState('unsupported');return}
    showState('waiting');
    try{
      const sw=navigator.serviceWorker;
      registration=await sw.register('/sw.js',{scope:'/',updateViaCache:'none'});
      const watch=()=>{
        const w=registration.installing;
        if(!w)return;
        w.addEventListener('statechange',()=>{
          if(w.state==='activated')check();
          if(w.state==='redundant'&&!registration.active)showState('failed');
        });
      };
      registration.onupdatefound=watch;
      watch();
      if(registration.active){
        if(retry && !registration.installing) {
          // A user-requested retry restores evicted entries in the active cache.
          const channel=new MessageChannel();
          const timer=setTimeout(()=>{channel.port1.close();check()},90000);
          channel.port1.onmessage=()=>{clearTimeout(timer);channel.port1.close();check()};
          registration.active.postMessage('offline-repair',[channel.port2]);
        }else await check()
      }else{
        sw.ready.then(()=>check()).catch(()=>showState('failed'));
        setTimeout(()=>{ if(status==='waiting'&&!registration?.active)showState('failed') },90000)
      }
    }catch{showState('failed')}
  }
  if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('controllerchange',check);
  el('offlineRetry').onclick=()=>setup(true);
  window.addEventListener('online',()=>{if(status==='failed')setup(true)});
  window.addEventListener('load',()=>setup(),{once:true});
  window.addEventListener('pageshow',e=>{if(e.persisted)check()});
  paint();
  if(location.hash==='#install')window.addEventListener('load',()=>{
    history.replaceState(null,'',location.pathname+location.search);
    show()
  },{once:true});
})();
