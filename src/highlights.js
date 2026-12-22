/* Record just the visible racers around a notable moment. Keep recording and
   video encoding entirely off the race path, including on slower phones. */
(() => {
  'use strict';
  const fps=24,pre=48,post=56;
  let active=null,dialog=null;
  function clear(){
    if(dialog)dialog.close();
    active=null
  }
  function start(run){
    clear();
    active={run,history:[],best:null,rank:-1,next:0,clips:new Map()};
  }
  function freeze(run){
    // Immutable track geometry and vehicle specs are shared by reference.
    // All dynamic data needed by makeView is copied, never the input stream.
    const shot=Object.create(run);
    for(const k of Object.keys(run))if(typeof run[k]!=='object'&&typeof run[k]!=='function')shot[k]=run[k];
    shot.plate=''; // Custom plates stay on the player's device.
    shot.items=[];
    shot.roadblocks=run.roadblocks;shot.floods=run.floods;
    for(const o of run.items){
      if(o.done||!o.rival&&(o.d-run.d>330||o.d-run.d< -48))continue;
      shot.items.push({...o});
    }
    shot.rivals=shot.items.filter(o=>o.rival);
    if(run.pack)shot.pack=run.pack.map(other=>({...other}));
    shot.reactions=run.reactions.map(o=>({...o,actor:o.actor&&{...o.actor}}));
    for(const k of ['flight','peer','ghost','impact'])shot[k]=run[k]&&{...run[k]};
    return shot
  }
  function frame(run){
    const a=active;
    if(!a||a.run!==run||run.t<a.next||a.done)return;
    const rank=run.flight?.spinAt!=null?10:run.flight?8:run.overdrive?7:run.nearMiss>.86?6.5:
      run.impact?.type==='hit'?6:Math.abs(run.driftAngle)>25?5:run.nitro?4:run.air?3:run.v>110?2:1;
    if(a.tail===0&&a.rank===10&&run.d<run.length-190)return;
    a.next=Math.max(a.next+1/fps,run.t+.5/fps);
    const s=freeze(run);
    a.history.push(s);
    if(a.history.length>pre)a.history.shift();
    if(rank>a.rank||rank===a.rank&&a.lastSize<pre&&a.history.length===pre){
      a.rank=rank;a.best=a.history.slice();a.lastSize=a.history.length;a.tail=post;
      a.title=rank===10?'360° spin':rank===8?'Flyover jump':rank===7?'Overdrive':rank===6.5?'Close call':rank===6?'Rival takedown':
        rank===5?'Drift':rank===4?'Nitro rush':rank===3?'Airtime':'Race highlight';
    }else if(a.tail>0){a.best.push(s);a.tail--}
  }
  function finish(run){
    const a=active;
    if(!a||a.run!==run)return;
    // Store a short, timestamped finish once. Replays never advance the simulation.
    if(run.over==='finish'){
      const line=a.history.filter(s=>s.t>=run.t-.58&&s.t<run.t);
      if(line.length>2&&line[0].t<=run.t-.21){
        line.push(freeze(run));a.line=line;
        const ticks=Math.round(run.official*100);
        a.stamp=Math.floor(ticks/6000)+':'+String(Math.floor(ticks/100)%60).padStart(2,'0')+'.'+String(ticks%100).padStart(2,'0')
      }
    }
    a.done=true;a.history.length=0;
  }
  function lineFrame(p){
    const line=active?.line;
    if(!line)return null;
    const first=line[0],last=line[line.length-1],at=first.t+(last.t-first.t)*Math.min(1,Math.max(0,p));
    let j=1;
    while(j<line.length-1&&line[j].t<at)j++;
    const l=line[j-1],r=line[j],f=Math.max(0,Math.min(1,(at-l.t)/(r.t-l.t||1)));
    const blend=(a,b,keys)=>{
      const s=Object.create(a);
      for(const k of keys)if(Number.isFinite(a[k])&&Number.isFinite(b[k]))s[k]=a[k]+(b[k]-a[k])*f;
      return s
    };
    const shot=blend(l,r,['t','d','x','v','height','lean','cam','delta','bend','driftAngle','air','kick','steer','bank','lift']);
    shot.gridShot=.025+.32*p*p*(3-2*p);
    shot.finishShot=active.stamp;
    shot.items=l.items.map(o=>{
      if(!o.rival)return o;
      const next=r.rivals.find(n=>n.name===o.name);
      return next?blend(o,next,['d','x','height','lean','v']):o
    });
    shot.rivals=shot.items.filter(o=>o.rival);
    return shot
  }
  function available(){return !!(active?.done&&active.best?.length>10)}
  const audioContext=window.AudioContext||window.webkitAudioContext;
  function musicTrack(){
    const levels=window.rushAudio?.levels?.();
    if(!audioContext||levels?.muted||levels?.station==='off'||levels?.bg===0)return null;
    let ctx;
    try{
      ctx=new audioContext();
      ctx.resume().catch(()=>{});
      const out=ctx.createMediaStreamDestination(),gain=ctx.createGain(),src=ctx.createBufferSource();
      gain.gain.value=.74;
      src.connect(gain);gain.connect(out);
      const abort=new AbortController();
      const audio=fetch('/drive-v100.mp3',{signal:abort.signal}).then(r=>{
        if(!r.ok)throw Error();return r.arrayBuffer()
      }).then(bytes=>ctx.decodeAudioData(bytes)).catch(()=>null);
      return {
        start:async(stream,seconds)=>{
          const decoded=await Promise.race([audio,new Promise(done=>setTimeout(()=>done(null),2000))]);
          if(!decoded||ctx.state!=='running')return;
          stream.addTrack(out.stream.getAudioTracks()[0]);
          src.buffer=decoded;
          gain.gain.setValueAtTime(.74,ctx.currentTime+Math.max(.1,seconds-.4));
          gain.gain.linearRampToValueAtTime(0,ctx.currentTime+seconds);
          src.start()
        },
        close(){abort.abort();ctx.close().catch(()=>{})}
      }
    }catch{ctx?.close().catch(()=>{});return null}
  }
  function renderCaption(g,s,title,portrait){
    const logo=document.getElementById('logo'),h=portrait?1280:720;
    const gradient=g.createLinearGradient(0,0,0,h);
    gradient.addColorStop(0,'#071339bf');gradient.addColorStop(.28,'#07133900');
    gradient.addColorStop(.75,'#07133900');gradient.addColorStop(1,'#071339cf');
    g.fillStyle=gradient;g.fillRect(0,0,720,h);
    g.fillStyle='#fff';g.textAlign='right';g.lineJoin='round';
    const label=(txt,x,y,size,width)=>{
      g.font='italic 900 '+size+'px "Avenir Next", "Arial Black",sans-serif';
      g.lineWidth=7;g.strokeStyle='#132348';g.strokeText(txt,x,y,width);g.fillText(txt,x,y,width)
    };
    if(portrait){
      // Keep the action clear, reserving the upper and lower edges for
      // mobile player controls. The full portrait scene is rendered natively.
      g.textAlign='center';
      if(logo?.complete&&logo.naturalWidth)g.drawImage(logo,141,108,438,98);
      else label('GULLY RUSH',360,170,62,490);
      label(s.city.toUpperCase()+'  /  '+s.route.name,360,241,32,605);
      g.fillStyle='#ffdc24';label(title.toUpperCase(),360,296,48,569);
      g.textAlign='left';label(s.finishShot||Math.round(3.6*s.v)+' KM/H',40,1095,46,230);
      g.fillStyle='#fff';g.textAlign='right';label('gully-rush-india.netlify.app',633,1095,25,341)
    }else{
      if(logo?.complete&&logo.naturalWidth)g.drawImage(logo,24,20,277,62);
      label(s.city.toUpperCase(),687,56,31,350);
      g.fillStyle='#ffdc24';label(s.route.name,687,88,22,364);
      g.textAlign='left';label(s.finishShot||Math.round(3.6*s.v)+' KM/H',35,677,42,250);
      g.fillStyle='#fff';g.textAlign='right';label('gully-rush-india.netlify.app',687,674,23,386)
    }
  }
  function open(aspect='reel'){
    if(!available()||dialog)return;
    const a=active,frames=a.best.slice(),portrait=aspect!=='square';
    if(a.line)for(let i=0;i<32;i++)frames.push(lineFrame(i/31));
    const height=portrait?1280:720;
    let changeTo=null;
    const panel=document.createElement('dialog');dialog=panel;
    panel.className='rushShare rushHighlight'+(portrait?' rs-vertical':'');
    panel.setAttribute('aria-label','Race highlight');
    panel.innerHTML='<header><h2></h2><button class="square" aria-label="Close highlight" autofocus>×</button></header>'+
      '<div class="rs-aspect" role="group" aria-label="Video format">'+
      '<button data-format="reel" aria-pressed="'+portrait+'">Reel · 9:16</button>'+
      '<button data-format="square" aria-pressed="'+!portrait+'">Square · 1:1</button></div>'+
      '<canvas width="720" height="'+height+'" aria-label="Replay"></canvas><video hidden playsinline loop controls muted></video>'+
      '<p role="status" class="rs-status"></p><div class="rs-actions">'+
      '<button class="primary saveClip" disabled>Save video</button>'+
      '<button class="secondary playClip" hidden>Replay</button>'+
      '<button class="secondary shareClip" hidden>Share video</button></div>';
    const el=q=>panel.querySelector(q),cv=el('canvas'),video=el('video'),status=el('p');
    const save=el('.saveClip'),replay=el('.playClip'),share=el('.shareClip');
    const ctx=cv.getContext('2d',{alpha:false});
    let objectURL=null,player,job,recorder,stream,track,closed=false;
    const scene=document.createElement('div');
    scene.className='clipStage';scene.setAttribute('aria-hidden','true');
    const cpu=document.createElement('canvas'),gpu=document.createElement('canvas');
    gpu.hidden=true;scene.append(cpu,gpu);panel.append(scene);
    el('h2').textContent=a.title;
    el('.square').onclick=()=>panel.close();
    for(const button of panel.querySelectorAll('[data-format]')){
      button.onclick=()=>{
        if(button.getAttribute('aria-pressed')==='true')return;
        changeTo=button.dataset.format;panel.close()
      }
    }
    panel.addEventListener('keydown',e=>e.stopPropagation());
    panel.addEventListener('close',()=>{
      closed=true;cancelAnimationFrame(job);
      if(recorder?.state==='recording')recorder.stop();
      cleanup();video.pause();video.removeAttribute('src');
      if(objectURL)URL.revokeObjectURL(objectURL);
      panel.remove();if(dialog===panel)dialog=null;
      if(a===active&&changeTo)open(changeTo)
    },{once:true});
    panel.onclick=e=>{
      if(e.target!==panel)return;
      const box=panel.getBoundingClientRect();
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)panel.close()
    };
    document.body.append(panel);panel.showModal();
    function cleanup(){
      track?.close();track=null;
      stream?.getTracks().forEach(t=>t.stop());stream=null;
      player?.dispose();player=null;
    }
    function showClip(){
      if(closed)return;
      cleanup();
      const {blob,hasAudio}=a.clips.get(height),ext=blob.type.includes('mp4')?'mp4':'webm';
      const name='Gully-Rush-'+a.run.route.id+(portrait?'-reel.':'-square.')+ext;
      objectURL=URL.createObjectURL(blob);
      video.muted=true;video.src=objectURL;video.hidden=false;cv.hidden=true;
      video.play().catch(()=>{});
      video.onerror=()=>{status.textContent='Use Save video to watch this clip on your device.'};
      save.disabled=false;
      status.textContent='720 × '+height+' · '+ext.toUpperCase()+(hasAudio?' · Unmute for music':' · Silent clip');
      save.onclick=()=>{
        const link=document.createElement('a');link.download=name;link.href=objectURL;
        panel.append(link);link.click();link.remove()
      };
      if(typeof File==='function'&&navigator.canShare&&navigator.share){
        const files=[new File([blob],name,{type:blob.type})];
        if(navigator.canShare({files})){
          share.hidden=false;
          share.onclick=async()=>{
            try{await navigator.share({files,title:'Gully Rush',text:'Race me on '+a.run.route.name+'! '+location.origin+'/'})}
            catch(err){if(err.name!=='AbortError')status.textContent='Use Save video and attach the clip to your post.'}
          }
        }
      }
    }
    function fallback(){
      cleanup();save.hidden=true;replay.hidden=false;
      status.textContent='Replay available. Video capture isn’t supported in this browser.';
    }
    async function play(){
      replay.hidden=true;status.textContent='Preparing your highlight…';
      try{
        player=makeView(cpu,gpu);
        const draw=i=>{
          const s=frames[i];
          player.render({replay:true,t:s.t,run:s,city:s.city,ride:s.ride,variant:s.variant,weather:s.weather||'Clear'},1/60);
          ctx.drawImage(gpu.hidden?cpu:gpu,0,0,720,height);renderCaption(ctx,s,s.finishShot?'Finish replay':a.title,portrait)
        };
        draw(0);
        const chunks=[];
        recorder=null;
        try{
          if(window.MediaRecorder&&cv.captureStream){
            stream=cv.captureStream(fps);
            track=musicTrack();
            await track?.start(stream,frames.length/fps);
            if(closed)return;
            const hasAudio=!!stream.getAudioTracks().length;
            const mimeType=['video/mp4','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
            recorder=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),videoBitsPerSecond:portrait?5500000:4200000});
            recorder.ondataavailable=ev=>{if(ev.data.size)chunks.push(ev.data)};
            recorder.onstop=()=>{
              if(closed)return;
              if(!chunks.length)return fallback();
              const blob=new Blob(chunks,{type:chunks[0].type||recorder.mimeType});
              a.clips.set(height,{blob,hasAudio});showClip()
            };
            recorder.start()
          }
        }catch{recorder=null}
        if(closed)return;
        status.textContent=recorder?'Making your video…':'Playing your highlight…';
        let began,previous=-1;
        function show(now){
          if(closed)return;
          began??=now;
          const i=Math.floor((now-began)*fps/1000);
          if(i>=frames.length){
            if(recorder?.state==='recording')recorder.stop();else fallback();
            return
          }
          if(i!==previous){
            try{draw(i)}catch{cleanup();status.textContent='Replay unavailable on this device.';return}
            previous=i;
          }
          job=requestAnimationFrame(show)
        }
        job=requestAnimationFrame(show)
      }catch{cleanup();status.textContent='Replay unavailable on this device.'}
    }
    replay.onclick=play;
    if(a.clips.has(height))showClip();else play()
  }
  window.Highlights100={start,frame,finish,lineFrame,available,open,clear}
})();
