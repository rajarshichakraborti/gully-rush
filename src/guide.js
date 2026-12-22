/* Pause before the first grid of a visit. Never block a live multiplayer start. */
(() => {
  'use strict';
  const guide=document.getElementById('driveGuide');
  if(!guide || typeof guide.showModal!=='function')return;
  const key='gully-controls-hidden-v1';
  let skipped=false,shown=false,proceed=null;
  try{skipped=localStorage.getItem(key)==='yes'}catch{}
  const byId=id=>document.getElementById(id);
  const hide=byId('guideHide'),close=byId('guideClose'),go=byId('guideGo');
  const mobile=[
    ['Steer','Drag or tap ← →'],['Full speed','Hold Gas'],['Jump','Swipe up or tap Jump'],
    ['Boost','Tap Nitro'],['Drift','Brake while turning'],['Bump a rival','Tap Hit']
  ];
  const keys=[
    ['Steer',['A','D'],'or',['←','→']],['Full speed',['W']],['Jump',['↑'],'or',['J']],
    ['Nitro',['Space']],['Drift',['S'],'+ turn'],['Bump a rival',['F']]
  ];
  const touch=matchMedia('(any-pointer:coarse),(pointer:coarse),(max-width:750px),(max-width:960px) and (max-height:510px)');
  function draw(){
    const list=byId('guideRows');
    list.replaceChildren();
    for(const [title,...items] of (touch.matches?mobile:keys)){
      const row=document.createElement('div'),name=document.createElement('dt'),value=document.createElement('dd');
      name.textContent=title;
      for(const item of items){
        if(Array.isArray(item)){
          for(const key of item){const k=document.createElement('kbd');k.textContent=key;value.append(k)}
        }else value.append(item)
      }
      row.append(name,value);list.append(row)
    }
  }
  function remember(value){
    skipped=value;
    try{if(value)localStorage.setItem(key,'yes');else localStorage.removeItem(key)}catch{}
  }
  function done(cross=false){
    if(!guide.open)return;
    const action=proceed;proceed=null;
    if(action){remember(cross||hide.checked);shown=true}
    else if(!cross){remember(hide.checked);shown=hide.checked}
    guide.close();
    if(action)action()
  }
  go.onclick=()=>done();
  close.onclick=()=>done(true);
  guide.addEventListener('cancel',e=>{e.preventDefault();done(true)});
  touch.addEventListener?.('change',()=>{if(guide.open)draw()});
  function show(next,label){
    if(guide.open)return;
    if(next&&(skipped||shown))return next();
    proceed=next;
    hide.checked=skipped;
    close.title=next?'Hide future guides and continue':'Close controls';
    close.setAttribute('aria-label',close.title);
    go.textContent=label;
    byId('guideHint').textContent=next?'× hides this guide on this device. Reopen it from ? → Controls.':'Clear the checkbox and save to see the guide before racing again.';
    draw();guide.showModal();go.focus({preventScroll:true});
  }
  window.RushGuide={
    before:(action,label='Let’s race')=>show(action,label),
    preferences:()=>show(null,'Save preference')
  }
})();
