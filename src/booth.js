/* Short driver callouts. Only the selection and trigger preferences go into
   localStorage. The audio stays on the device, outside saves and replays. */
(()=>{
 'use strict';
 const slots=['nitro','jump','pass','police','win','horn'];
 const names=['Nitro','Jump','Close pass','Police','Victory','Horn'];
 const drawings=[
  'M13 2 4 14h7l-1 8 10-13h-8z',
  'M3 19h18M7 8l5-5 5 5m-5-5v12',
  'M3 7h16m-4-4 4 4-4 4M21 17H5l4-4m-4 4 4 4',
  'M3 18h18v3H3zM5 18v-5a7 7 0 1 1 14 0v5M12 1v2M3 4l2 2m16-2-2 2M9 13a3 3 0 0 1 3-3',
  'M5 3h14l-1 6c-.5 4-3 6-6 6s-5.5-2-6-6zM6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 3v6m-5 0h10',
  'M3 9h4l7-5v16l-7-5H3zM18 9q3 3 0 6m2-9q6 6 0 12'
 ];
 const mic='M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-4 0h8';
 const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
 const cities={
   Bengaluru:{lang:'kn',label:'Kannada',lines:[
    ['Full speed, maga!','ಫುಲ್ ಸ್ಪೀಡ್ ಮಗಾ!','Full speed, mate!'],
    ['Ayyo, haarbitte!','ಅಯ್ಯೋ, ಹಾರ್ಬಿಟ್ಟೆ!','Whoa, I flew!'],
    ['Swalpa adjust maadi!','ಸ್ವಲ್ಪ ಅಡ್ಜಸ್ಟ್ ಮಾಡಿ!','Make a little room!'],
    ['Guru, helmet ide!','ಗುರು, ಹೆಲ್ಮೆಟ್ ಇದೆ!','Boss, I’ve got a helmet!'],
    ['Cup namde, maga!','ಕಪ್ ನಮ್ದೇ ಮಗಾ!','The cup is ours!'],
    ['Side kodi, boss!','ಸೈಡ್ ಕೊಡಿ ಬಾಸ್!','Give me some space, boss!']
   ]},
   Kolkata:{lang:'bn',label:'Bengali',lines:[
    ['Chol, jhor tule di!','চল, ঝড় তুলে দিই!','Let’s kick up a storm!'],
    ['Ore baba, ure gelam!','ওরে বাবা, উড়ে গেলাম!','Oh wow, I took off!'],
    ['Ektu side, dada!','একটু সাইড, দাদা!','A little room, brother!'],
    ['Dada, kagoj achhe!','দাদা, কাগজ আছে!','I’ve got my papers, boss!'],
    ['Mishti amar torof theke!','মিষ্টি আমার তরফ থেকে!','Sweets are on me!'],
    ['Dada, ektu chapun, ektu chapun!','দাদা, একটু চাপুন, একটু চাপুন!','Squeeze over a bit!']
   ]},
   Mumbai:{lang:'mr',label:'Marathi',lines:[
    ['Chal re, susaat!','चल रे, सुसाट!','Go flat out!'],
    ['Arey, udalo ki!','अरे, उडलो की!','Hey, I flew!'],
    ['Baajula ho, bhau!','बाजूला हो, भाऊ!','Scoot over, brother!'],
    ['Saheb, meter chalu aahe!','साहेब, मीटर चालू आहे!','Sir, the meter is running!'],
    ['Aaj vada pav majhyakadun!','आज वडा पाव माझ्याकडून!','Vada pav is on me!'],
    ['Chala, local sutel!','चला, लोकल सुटेल!','Hurry, we’ll miss the train!']
   ]},
   Delhi:{lang:'hi',label:'Hindi',lines:[
    ['Bhai, ab dekh!','भाई, अब देख!','Watch this, mate!'],
    ['Arre, pankh lag gaye!','अरे, पंख लग गए!','Whoa, I’ve got wings!'],
    ['Oye, baal baal!','ओए, बाल बाल!','That was close!'],
    ['Sir, pehli baar hai!','सर, पहली बार है!','Sir, it’s my first time!'],
    ['Bhai, party meri!','भाई, पार्टी मेरी!','The party’s on me!'],
    ['Hatt yaar, green hai!','हट यार, ग्रीन है!','Move it, the light’s green!']
   ]}
 };
 const pref='gully-voice-booth-500';
 const announcer=window.RushAnnouncer,host=!!announcer?.slots.length;
 let source=host?'host':'city',automatic=host,pack='',index=host?slots.indexOf(announcer.slots[0]):0,last=-Infinity,turn=0;
 try{
   const p=JSON.parse(localStorage.getItem(pref));
   if(['city','personal','off'].includes(p?.source)||(p?.source==='host'&&host)){
     source=p.source;automatic=p.automatic===true
   }
   if(Object.hasOwn(cities,p?.pack))pack=p.pack;
   if(slots.includes(p?.slot))index=slots.indexOf(p.slot)
 }catch{}
 const save=()=>{try{localStorage.setItem(pref,JSON.stringify({source,automatic,pack,slot:slots[index]}))}catch{}};
 const local=city=>cities[pack]||cities[city]||cities.Bengaluru;
 const saved=()=>slots.filter(s=>RushVoice.has(s));
 const active=()=>source!=='off'&&automatic&&(source==='city'||source==='host'||saved().length>0);
 function stop(){last=-Infinity;announcer?.stop();RushVoice.stop();rushAudio.stopSpeech()}
 function say(slot,city,manual=false){
   if(!slots.includes(slot)||document.hidden)return '';
   if(source==='off')return manual?'Voice Booth is off':'';
   if(!manual&&!automatic)return '';
   const now=performance.now();
   if(slot!=='win'&&now-last<(manual?900:8100))return '';
   if(manual){
     const choices=source==='host'?announcer.slots:source==='personal'?saved():slots;
     if(!choices.length)return 'Record a line in Voice Booth';
     slot=choices[turn++%choices.length]
   }
   const i=slots.indexOf(slot);
   if(source==='personal'&&!RushVoice.has(slot)||source==='host'&&!announcer.has(slot))return '';
   last=now;
   rushAudio.stopSpeech();
   if(source==='host'){announcer.play(slot);return announcer.caption(slot)}
   if(source==='personal'){
     RushVoice.fire(slot);
     return 'My voice · '+names[i]
   }
   const c=local(city),[caption,line]=c.lines[i];
   rushAudio.sayLocal(line,c.lang);
   return caption
 }
 function open({city,close}){
   if(document.querySelector('dialog.voiceBooth'))return;
   const dlg=document.createElement('dialog');
   dlg.className='voiceBooth';
   dlg.setAttribute('aria-label','Voice Booth');
   const q=s=>dlg.querySelector(s),all=s=>[...dlg.querySelectorAll(s)];
   const wave=Array.from({length:51},(_,i)=>{
     const h=2+Math.round(Math.abs(Math.sin(i*.8)*Math.cos(i*.24))*23);
     return '<path d="M'+(i*7+3)+' '+(25-h)+'v'+(2*h)+'"/>'
   }).join('');
   dlg.innerHTML=
   '<header><h2>'+icon(mic)+'Voice Booth</h2><button class="square vb-close" aria-label="Close">×</button></header>'+
   '<div role="group" class="vb-tabs" aria-label="Voice source">'+[...(host?[['host','Announcer']]:[]),['city','City slang'],['personal','My voice'],['off','Off']].map(([id,name])=>'<button data-source="'+id+'">'+name+'</button>').join('')+'</div>'+
   '<div class="vb-body"><div class="vb-on">'+
   '<div class="vb-top"><label>Slang<select aria-label="Slang language"><option value="">Match track</option>'+Object.entries(cities).map(([c,b])=>'<option value="'+c+'">'+c+' · '+b.label+'</option>').join('')+'</select></label>'+
   '<label class="vb-auto"><input type="checkbox">Auto play</label></div>'+
   '<div role="group" aria-label="Race moment" class="vb-slots">'+slots.map((s,i)=>'<button data-slot="'+s+'" aria-label="'+names[i]+'">'+icon(drawings[i])+'<span>'+names[i]+'</span><b hidden>✓</b></button>').join('')+'</div>'+
   '<section class="vb-hero"><div class="vb-message"><small></small><h3></h3><p></p></div><button class="vb-preview" aria-label="Play preview">'+icon('M7 4v16l13-8Z')+'</button>'+
   '<svg viewBox="0 0 356 50" preserveAspectRatio="none" class="vb-wave" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true">'+wave+'</svg></section>'+
   '<div class="vb-actions"><button class="vb-record">'+icon(mic)+'<span>Record</span></button>'+
   '<button class="vb-import">'+icon('M12 16V3M6 9l6-6 6 6M4 15v5h16v-5')+'Import</button>'+
   '<input hidden type="file" accept="audio/*,.m4a,.mp3,.wav,.ogg,.webm" aria-label="Import voice clip">'+
   '<button class="vb-delete">Delete</button><button class="vb-cancel" hidden>Cancel</button></div>'+
   '<p class="vb-note" role="status"></p><p class="vb-privacy"></p></div>'+
   '<p class="vb-off" hidden>Voice Booth is off. Your clips stay on this device. Select My voice to play or delete them.</p>'+
   '<details><summary>Race controls</summary><p>Other racers can’t hear what you play. Press V or tap the mic to cycle through the lines. Auto play triggers the matching line as you race. In a solo race, pause and select Shout boost. A loud sound triggers nitro when ready.</p></details></div>'+
   '<footer><span></span><button class="primary vb-done">Done</button></footer>';
   const language=q('select'),auto=q('.vb-auto input'),play=q('.vb-preview'),file=q('input[type=file]'),record=q('.vb-record'),remove=q('.vb-delete'),cancel=q('.vb-cancel');
   let closed=false,job=0,timer=null,busy='',confirm=false,loaded=false;
   const notice=(text,error=false)=>{
     q('.vb-note').textContent=text;q('.vb-note').classList.toggle('vb-error',error)
   };
   const current=n=>!closed&&job===n;
   const silent=()=>{const v=rushAudio.levels();return v.muted||!v.sfx};
   function exit(){
     if(closed)return;
     closed=true;job++;clearInterval(timer);stop();dlg.close();dlg.remove();close()
   }
   function render(msg='',error=false){
     const personal=source==='personal',off=source==='off',slot=slots[index],has=loaded&&RushVoice.has(slot);
     const c=local(city),[line,,meaning]=c.lines[index];
     const locked=!!busy||confirm;
     language.parentElement.hidden=source==='host';
     for(const b of all('[data-source]')){
       b.setAttribute('aria-pressed',String(source===b.dataset.source));b.disabled=locked
     }
     q('.vb-on').hidden=off;q('.vb-off').hidden=!off;
     q('footer span').textContent=off?'Voice off':personal?saved().length+' / 6 clips · This device':automatic?'Auto play + V / mic':'V or mic to play';
     if(off)return;
     for(const [i,b] of all('[data-slot]').entries()){
       b.setAttribute('aria-pressed',String(index===i));b.disabled=locked||source==='host'&&!announcer.has(slots[i]);
       b.querySelector('b').hidden=!personal||!RushVoice.has(slots[i])
     }
     language.value=pack;language.disabled=locked;auto.checked=automatic;auto.disabled=locked;
     const showClip=personal&&has;
     q('small').textContent=showClip?'My voice · '+names[index]:(personal?'Try saying · ':((pack||city)+' · '))+c.label;
     q('h3').textContent=showClip?names[index]+' saved':'“'+line+'”';
     q('.vb-hero p').textContent=showClip?'Play your clip or replace it below.':meaning;
     q('.vb-hero').classList.toggle('vb-live',busy==='record');
     play.disabled=locked||personal&&!loaded;
     q('.vb-actions').hidden=!personal;
     record.hidden=confirm;
     record.disabled=(busy!==''&&busy!=='record')||!loaded||!RushVoice.available();
     record.querySelector('span').textContent=busy==='record'?'Stop & save':busy==='request'?'Waiting…':has?'Re-record':'Record';
     q('.vb-import').hidden=locked;
     q('.vb-import').disabled=!loaded;
     cancel.hidden=!confirm&&!['record','request'].includes(busy);
     remove.hidden=!has||!!busy;
     remove.textContent=confirm?'Yes, delete':'Delete';
     let note=personal?(has?'One clip per moment. New recordings replace this one.':'Use the prompt or say your own line.'):'Press play to hear the line in '+c.label+'.';
     if(personal&&!RushVoice.available())note='Recording unavailable here. Import a clip instead.';
     if(personal&&!loaded)note='Loading clips…';
     if(source==='host'){
       note='Press play to hear the game announcer.';
       q('small').textContent='Gully Rush · '+names[index];q('h3').textContent='“'+announcer.caption(slot)+'”';
       q('.vb-hero p').textContent='Gully Rush announcer';
     }
     if(silent()&&!msg)note='Unmute effects in Audio to hear previews.';
     notice(msg||note,error);
     q('.vb-privacy').textContent=source==='host'?'These recorded lines are available to every player. Your own clips stay on this device.':personal?'4 seconds max · Import up to 20 MB. '+(loaded&&!RushVoice.persistent()?'Session only. ':'Saved on this device only. ')+'Clips are never sent to other players or included in cloud saves or videos.':'Only you hear these lines. If this device has no matching voice, you’ll see captions.'
   }
   function clear(){
     job++;clearInterval(timer);timer=null;
     stop();busy='';confirm=false
   }
   function result(id,err){
     if(!current(id))return;
     job++;busy='';clearInterval(timer);timer=null;
     if(err){render(err.message||String(err),true);return}
     automatic=true;save();
     render(names[index]+' saved. Auto play is on. Tap play to preview.')
   }
   for(const b of all('[data-source]'))b.onclick=()=>{
     clear();source=b.dataset.source;turn=0;
     if(source==='host'&&!announcer.has(slots[index]))index=slots.indexOf(announcer.slots[0]);
     save();render()
   };
   for(const [i,b] of all('[data-slot]').entries())b.onclick=()=>{clear();index=i;save();render()};
   language.onchange=()=>{clear();pack=language.value;save();render()};
   auto.onchange=()=>{automatic=auto.checked;save();render(automatic?'Lines play on race events instead of local commentary.':'Press V or tap the mic to play a line.')};
   play.onclick=async()=>{
     clear();const id=job;
     if(silent()){notice('Unmute effects in Audio to hear previews.',true);return}
     if(source==='host'){
       const ok=await announcer.play(slots[index]);
       if(current(id))notice(ok?'Announcer · '+names[index]:'Could not play the audio. Try again.',!ok);
       return
     }
     if(source==='personal'&&RushVoice.has(slots[index])){
       try{notice('Playing '+names[index]+'…');await RushVoice.preview(slots[index]);if(current(id))notice('Preview · '+names[index])}
       catch(e){if(current(id))notice(e.message||'Could not play this clip.',true)}
     }else{
       const c=local(city);
       const played=rushAudio.sayLocal(c.lines[index][1],c.lang);
       notice(played?'Preview · '+c.label:'Caption only. No '+c.label+' voice is available on this device.')
     }
   };
   record.onclick=async()=>{
     if(busy==='record'){
       busy='saving';clearInterval(timer);render('Saving clip…');RushVoice.stopRecording();return
     }
     clear();const id=job;busy='request';render('Allow microphone access to start. Tap Cancel to stop.');
     try{
       const started=await RushVoice.record(slots[index],err=>result(id,err));
       if(!current(id))return;
       if(!started){result(id,'Recording did not start.');return}
       busy='record';render('Recording… 4.0s');
       const t=performance.now();
       timer=setInterval(()=>{if(current(id)&&busy==='record')notice('Recording… '+Math.max(0,4-(performance.now()-t)/1000).toFixed(1)+'s')},100)
     }catch(e){result(id,e)}
   };
   cancel.onclick=()=>{clear();render('Cancelled. Existing clips are unchanged.')};
   q('.vb-import').onclick=()=>{clear();file.value='';file.click()};
   file.onchange=async()=>{
     if(!file.files?.length||closed)return;
     const id=++job;busy='import';render('Importing the first 4 seconds…');
     try{await RushVoice.importClip(slots[index],file.files[0]);result(id,null)}
     catch(e){result(id,e)}
   };
   remove.onclick=async()=>{
     if(!confirm){clear();confirm=true;render('Delete the '+names[index]+' clip from this device?');return}
     confirm=false;busy='remove';const id=++job;render('Removing clip…');
     try{await RushVoice.remove(slots[index]);if(current(id)){busy='';render(names[index]+' removed.')}}
     catch(e){if(current(id)){busy='';render(e.message||'Could not remove this clip.',true)}}
   };
   q('.vb-close').onclick=exit;q('.vb-done').onclick=exit;
   dlg.oncancel=e=>{e.preventDefault();if(busy==='record'||busy==='request'||confirm)cancel.click();else exit()};
   dlg.onclick=e=>{
     if(e.target!==dlg)return;
     const b=dlg.getBoundingClientRect();
     if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)exit()
   };
   if(source==='host'&&!announcer.has(slots[index]))index=slots.indexOf(announcer.slots[0]);
   document.body.append(dlg);render();dlg.showModal();q('[data-source="'+source+'"]').focus({preventScroll:true});
   RushVoice.ready().then(()=>{if(!closed&&!busy){loaded=true;render()}}).catch(()=>{if(!closed)notice('Unable to load clips from this device.',true)});
 }
 window.RushBooth={open,say,active,stop}
})();
