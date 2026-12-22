/* Only persist plain game settings and bounded, local results. */
(() => {
 'use strict';
 const {bikes,rides,cities}=Gully;
 function read(raw){
   if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
   const out={laps:{},lengths:{},mute:raw.mute===true};
   if(typeof raw.ride==="string"&&Object.hasOwn(rides,raw.ride))out.ride=raw.ride;
   if(typeof raw.variant==='string'&&Object.hasOwn(bikes,raw.variant))out.variant=raw.variant;
   if(cities.includes(raw.city))out.city=raw.city;
   for(const route of [...RushRoutes.list,...(RushRoutes.sprints||[])]){
     if(!route.cup&&raw.route===route.id)out.route=route.id;
     const time=raw.laps?.[route.id];
     if(raw.lengths?.[route.id]===route.length&&Number.isFinite(time)&&time>=route.length/140&&time<18000){
       out.laps[route.id]=time;out.lengths[route.id]=route.length
     }
   }
   return out
 }
 function pick(active,select,cancel){
   const panel=document.createElement('dialog');
   panel.className='bikePicker';panel.setAttribute('aria-labelledby','b-title');
   panel.innerHTML='<header><h2 id="b-title">Choose a bike</h2><button class="square" aria-label="Close">×</button></header><div class="bikeOptions" role="group" aria-label="Bikes"></div>';
   const close=id=>{panel.close();panel.remove();if(id)select(id);else cancel()};
   panel.querySelector('button').onclick=()=>close();
   const list=panel.querySelector('.bikeOptions');
   for(const [id,bike] of Object.entries(bikes)){
     const b=document.createElement('button'),cv=document.createElement('canvas'),img=bikeVariantSprite(id);
     b.className='bikeOption';b.dataset.model=id;
     b.setAttribute('aria-pressed',String(active===id));
     b.setAttribute('aria-label',bike.display);
     cv.height=350;cv.width=Math.round(350*img.width/img.height);
     cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
     cv.setAttribute('aria-hidden','true');
     const name=document.createElement('strong'),hint=document.createElement('span');
     name.textContent=bike.display;hint.textContent=bike.perk;
     b.append(cv,name,hint);b.onclick=()=>close(id);list.append(b)
   }
   panel.addEventListener('cancel',e=>{e.preventDefault();close()});
   panel.onclick=e=>{if(e.target===panel&&e.clientX!==0){
     const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
   }};
   list.onkeydown=e=>{
     if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;
     e.preventDefault();const opts=[...list.children],i=opts.indexOf(document.activeElement);
     opts[(i+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+opts.length)%opts.length].focus()
   };
   document.body.append(panel);panel.showModal();list.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 }
 window.Garage={read,pick};
})();
