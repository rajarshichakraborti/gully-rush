/* Personal bests are shared by choice. Room IDs and account details never
   travel in a challenge link. Rendering the card uses local game artwork. */
(() => {
  'use strict';
  function card(cv,route,time,km,spec,subtitle) {
    cv.width=1200; cv.height=720;
    const g=cv.getContext('2d'),white='#fbfdff',gold='#ffdc3e';
    const label=(text,x,y,px,color,w,slant=false)=>{
      g.font=(slant?'italic ':'')+'900 '+px+'px "Avenir Next", system-ui, sans-serif';
      g.fillStyle=color;g.fillText(text,x,y,w);
    };
    const strip=(y,color)=>{
      g.fillStyle=color;g.beginPath();g.moveTo(0,y);
      g.lineTo(1200,y-71);g.lineTo(1200,720);g.lineTo(0,720);g.fill();
    };
    drawSkyline(g,1200,350,route.city);
    strip(337,'#0b1b38');strip(345,gold);
    const bg=g.createLinearGradient(0,280,1200,700);
    bg.addColorStop(0,'#233f6e');bg.addColorStop(1,'#0d1933');
    strip(357,bg);
    const logo=document.getElementById('logo');
    if(logo?.complete&&logo.naturalWidth)g.drawImage(logo,40,51,680,152);
    else label('GULLY RUSH',50,178,112,gold,650,true);
    const vehicle=!spec?stuntCarSprite(0):spec.ride==='bike'?bikeVariantSprite(spec.variant):vehicleSprite(spec.ride);
    const width=Math.min(330,279*vehicle.width/vehicle.height),height=width*vehicle.height/vehicle.width;
    g.drawImage(vehicle,961-width/2,308-height,width,height);
    label(route.city.toUpperCase()+'  /  '+km.toUpperCase(),55,420,39,'#83efff',660);
    label(route.name,52,493,62,white,665,true);
    label(time,42,636,158,gold,669,true);
    label(subtitle.toUpperCase(),56,685,27,white,655);
    // Use the very same path and markers as the in-race map.
    const tmp=document.createElement('template');
    tmp.innerHTML=RushRoutes.map(route);
    g.save();g.translate(741,359);g.scale(2.37,2.37);
    g.lineJoin=g.lineCap='round';
    for(const el of tmp.content.querySelectorAll('path,circle')){
      const attr=key=>el.getAttribute(key);
      const shape=new Path2D(attr('d')||'');
      if(el.localName==='circle'){
        shape.arc(+attr('cx'),+attr('cy'),+attr('r'),0,Math.PI*2);
        g.fillStyle=attr('fill');g.fill(shape);
      }
      g.strokeStyle=attr('stroke');g.lineWidth=+attr('stroke-width');g.stroke(shape);
    }
    g.restore();
    g.textAlign='right';label('CAN YOU BEAT IT?',1145,647,36,gold,404,true);
    if(route.mapped)label('© OpenStreetMap contributors · openstreetmap.org/copyright',1145,690,18,'#b4cce3',575);
  }

  function open(route,seconds,onClose,run=null){
    const ticks=Math.round(seconds*100);
    if(!Number.isSafeInteger(ticks)||ticks<=0||document.querySelector('dialog.rushShare'))return;
    const pad=n=>String(n).padStart(2,'0');
    const time=Math.floor(ticks/6000)+':'+pad(Math.floor(ticks/100)%60)+'.'+pad(ticks%100);
    const km=(route.length/1000).toFixed(2).replace(/0$/,'')+' km';
    const spec=window.Ghost100?.forShare(route,seconds,run);
    const ride=spec?(spec.ride==='bike'?Gully.bikes[spec.variant].display:Gully.rides[spec.ride].name):'';
    const margin=run?.route?.id===route.id&&Math.round(run.official*100)===ticks&&run.challengeTime
      ?Math.round(run.challengeTime*100)-ticks:0;
    const subtitle=['Personal best',ride,margin>0?'Beat target by '+(margin/100).toFixed(2)+'s':''].filter(Boolean).join(' · ');
    const tagged=src=>location.origin+'/?src='+src+'#beat='+route.id+'.'+route.length+'.'+ticks+
      (spec?'.'+spec.ride+'.'+spec.variant:'')+(spec?.encoded?'.'+spec.encoded:'');
    const url=tagged('copy');
    const text='I clocked '+time+' on '+route.name+' in Gully Rush ('+route.city+', '+km+(ride?', '+ride:'')+'). '+
      (margin>0?'I beat the target by '+(margin/100).toFixed(2)+'s. ':'')+(spec?.encoded?'Race my ghost!':'Can you beat my time?');
    const isMinute=run?.mode==='minute'&&Math.round(run.official*100)===ticks&&run.route.id===route.id;
    // A crew invite is only shared explicitly inside Compete. Never copy
    // the current address into a public race result or native share sheet.
    const chat=new URL('https://wa.me/');
    const msg=isMinute?'I clocked '+time+' on '+route.name+' in today’s 60-second Gully Rush. Same ride, same traffic. Beat my time! '+location.origin+'/?src=wa#minute':text+' '+tagged('wa');
    chat.searchParams.set('text',msg);
    const intent=new URL('https://twitter.com/intent/tweet');
    intent.searchParams.set('text',text);intent.searchParams.set('url',tagged('x'));
    const panel=document.createElement('dialog');
    panel.className='rushShare';
    panel.setAttribute('aria-labelledby','shareTitle');
    panel.innerHTML='<header><h2 id="shareTitle">Share best time</h2><button class="square" aria-label="Close share panel" autofocus>×</button></header>'+
      '<canvas role="img"></canvas><p class="rs-summary"></p>'+
      '<div class="rs-actions"><a class="primary" role="button" target="_blank" rel="noopener noreferrer">Post on X</a>'+
      '<a class="secondary rs-chat" role="button" target="_blank" rel="noopener noreferrer">WhatsApp</a>'+
      '<button class="secondary rs-copy">Copy link</button>'+
      '<button class="secondary rs-save">Save card</button>'+
      '<button class="secondary rs-native" hidden>Share…</button></div>'+
      '<p class="rs-status" role="status"></p><input aria-label="Challenge link" type="text" readonly hidden>';
    const find=q=>panel.querySelector(q),close=()=>panel.close();
    const cv=find('canvas'),status=find('.rs-status'),input=find('input');
    find('.rs-summary').textContent=route.name+' · '+km+' · '+time+(ride?' · '+ride:'');
    cv.setAttribute('aria-label',route.city+' · '+route.name+' · '+km+' · Personal best '+time);
    card(cv,route,time,km,spec,subtitle);
    status.textContent=spec?.encoded?'Includes a compact ghost replay. Friends race your line on the same ride.':'Challenge a friend on this track. You review the post on X before it goes live.';
    find('a').href=intent.href;
    find('.rs-chat').href=chat.href;
    if(isMinute)status.textContent='WhatsApp opens today’s 60-second challenge. Copy link shares your recorded run.';
    find('.square').onclick=close;
    find('.rs-copy').onclick=async()=>{
      try{
        await navigator.clipboard.writeText(url);
        status.textContent='Challenge link copied.';input.hidden=true;
      }catch{
        status.textContent='Select and copy this challenge link.';
        input.value=url;input.hidden=false;input.focus();input.select();
      }
    };
    find('.rs-save').onclick=()=>{
      const a=document.createElement('a');
      a.download='gully-rush-'+route.id+'-'+time.replace(':','-')+'.png';
      a.href=cv.toDataURL('image/png');panel.append(a);a.click();a.remove();
    };
    if(typeof navigator.share==='function'){
      const native=find('.rs-native');native.hidden=false;
      native.onclick=async()=>{
        try{await navigator.share({title:'Gully Rush',text,url:tagged('share')})}
        catch(error){if(error.name!=='AbortError')status.textContent='Use Copy link to share this challenge.'}
      };
    }
    panel.addEventListener('keydown',event=>event.stopPropagation());
    panel.addEventListener('close',()=>{panel.remove();onClose?.()},{once:true});
    panel.onclick=e=>{if(e.target===panel){
      const r=panel.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
    }};
    document.body.append(panel);panel.showModal();
  }
  window.RushShare={open};
})();
