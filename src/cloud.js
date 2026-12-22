/* Explicit backups. Credentials never go in a URL or persistent browser storage. */
(()=>{
 'use strict';
 const garage='gully-rush-60',driver='gully-rush-driver-100',street='gully-streets-200';
 const backup='gully-pre-restore-200',fields={game:garage,driver,street};
 let key='',remote=null,active=0;
 const local=name=>JSON.parse(localStorage.getItem(name)||'{}')||{};
 const now=()=>({version:1,game:Garage.read(local(garage)),driver:RushHub.snapshot(),street:local(street)});
 const $=id=>document.getElementById(id);
 const fmt=slot=>slot.driver.credits.toLocaleString('en-IN')+' credits · '+slot.driver.levels.reduce((a,b)=>a+b,0)+'/15 missions · '+(slot.street.level||0)+'/4 bosses';
 const valid=k=>/^[\w-]{32}$/.test(k);
 function restore(slot){
   const earlier=now(),old=earlier.game,from=Garage.read(slot.game);
   if(!slot||slot.version!==1||!slot.street||!Array.isArray(slot.driver?.tunes))throw Error();
   for(const [id,time] of Object.entries(from.laps||{})){
     if(!old.laps[id]||old.laps[id]>time){old.laps[id]=time;old.lengths[id]=from.lengths[id]}
   }
   const raw=Object.fromEntries(Object.values(fields).map(id=>[id,localStorage.getItem(id)]));
   try{
     localStorage.setItem(backup,JSON.stringify(raw));
     localStorage.setItem(garage,JSON.stringify(old));
     localStorage.setItem(driver,JSON.stringify(slot.driver));
     localStorage.setItem(street,JSON.stringify(slot.street))
   }catch(err){recover(raw);throw err}
   location.reload()
 }
 function recover(raw){
   for(const id of Object.values(fields)){
     if(raw[id]===null)localStorage.removeItem(id);
     else if(typeof raw[id]==='string')localStorage.setItem(id,raw[id])
   }
 }
 function open(dialog,back){
   function close(){active++;back()}
   const panel=(title,html,buttons,exit=close)=>{
     active++;
     dialog(title,html+'<p id="saveMsg" role="status" class="saveNote"></p>',buttons,()=>{active++;exit()},'cloud')
   }
   function message(msg,bad=false){
     const el=$('saveMsg');if(!el)return;
     el.textContent=msg;el.classList.toggle('error',bad)
   }
   function displayKey(){
     panel('Save code','<p>This code is your sign-in. Anyone who has it can read or replace your progress. Keep a private copy. Lost codes cannot be recovered.</p>'+
       '<input aria-label="Private save code" class="cloudKey" id="saveKey" readonly autocomplete="off" spellcheck="false">',
       [['Copy code',async()=>{
         try{await navigator.clipboard.writeText(key);message('Copied. Store it somewhere private.')}
         catch{$('saveKey')?.select();message('Select the code and copy it.')}
       }],['Done',home]],home);
     $('saveKey').value=key
   }
   async function request(action,secret){
     const turn=++active,signal=new AbortController(),timer=setTimeout(()=>signal.abort(),12000);
     try{
       const slot=action==='read'?undefined:now();
       if(slot){slot.game={laps:slot.game.laps,lengths:slot.game.lengths}}
       const buttons=[...$('choices').querySelectorAll('button')];
       buttons.forEach(b=>b.disabled=true);message(action==='read'?'Opening save…':'Saving progress…');
       const r=await fetch('/.netlify/functions/progress',{method:'POST',headers:{'content-type':'application/json','x-gully-save':'200'},
         credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:signal.signal,
         body:JSON.stringify({action,key:secret,slot,revision:remote?.revision})});
       if(turn!==active)return;
       if(!r.ok){
         message(({404:'That code did not match a save.',409:'The cloud copy changed. Reopen it before saving.',429:'Please try again in a minute.'})[r.status]||'Could not reach cloud saves. Local progress is unchanged.',true);return
       }
       const result=await r.json();
       if(turn!==active)return;
       if(result.slot?.version!==1||!result.revision||!result.when)throw Error();
       key=secret;remote=result;
       if(action==='create')displayKey();
       else{home();message(action==='read'?'Signed in. Choose Restore to load your progress.':'Saved to the cloud.')}
     }catch{if(turn===active)message('Could not reach cloud saves. Local progress is unchanged.',true)}
     finally{clearTimeout(timer);if(turn===active)$('choices').querySelectorAll('button').forEach(b=>b.disabled=false)}
   }
   function create(){
     const token=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replaceAll('+','-').replaceAll('/','_');
     request('create',token)
   }
   function signIn(){
     panel('Sign in','<p>Enter the 32-character code from your other device. You can review the save before restoring.</p><input type="password" class="cloudKey" id="saveKey" aria-label="Save code" placeholder="Private save code" autocomplete="off" maxlength="34" autocapitalize="none" spellcheck="false">',
      [['Sign in',()=>{const k=$('saveKey').value.trim();if(!valid(k)){message('Use the complete code, including any dashes.',true);return}request('read',k)}],['Back',home]],home);
     $('saveKey').focus();
     $('saveKey').onkeydown=e=>{if(e.key==='Enter')$('choices').firstElementChild.click()}
   }
   function check(write){
     panel(write?'Replace cloud save?':'Restore progress?',
       '<p>On device<br><b>'+fmt(now())+'</b></p><p>In cloud<br><b>'+fmt(remote.slot)+'</b></p>'+
       '<p class="featureNote">'+(write?'This replaces the cloud copy with your current progress.':'Your credits, tuning and missions will be replaced. Faster track records are kept. You can undo the restore on this device.')+'</p>',
       [[write?'Replace in cloud':'Restore & reload',()=>{
         if(write)request('update',key);else try{restore(remote.slot)}catch{message('Unable to restore. Check device storage.',true)}
       }],['Cancel',home]],home)
   }
   function undo(){
     panel('Undo restore?','<p>Return this device to the progress saved immediately before your last restore. Later local changes will be lost.</p>',
       [['Undo & reload',()=>{try{recover(local(backup));localStorage.removeItem(backup);location.reload()}catch{message('Unable to undo restore.',true)}}],['Cancel',home]],home)
   }
   function home(){
     let snap,canUndo;
     try{snap=now();canUndo=!!localStorage.getItem(backup)}
     catch{return panel('Cloud saves','<p>Allow storage for this site to back up your game.</p>',[['Back',close]])}
     const extra=canUndo?[['Undo restore',undo]]:[];
     if(!key){
       panel('Cloud saves','<p>'+fmt(snap)+'</p><p>Create a private save code or sign in with an existing code. Guest progress stays on this device until you choose to back it up.</p><p class="featureNote">Manual backup includes best times, credits, missions and upgrades. Your plate, ghosts, private groups and privacy settings stay here.</p>',
        [['Create save',create],['Sign in',signIn],...extra,['Back',close]])
     }else{
       panel('Cloud saves','<p>Cloud · '+new Date(remote.when).toLocaleString()+'</p><p><b>'+fmt(remote.slot)+'</b></p><p class="featureNote">Save manually after playing. Keep your code somewhere private. Reloading signs you out.</p>',
        [['Save now',()=>check(true)],['Restore',()=>check(false)],['Show code',displayKey],['Refresh',()=>request('read',key)],['Sign out',()=>{key='';remote=null;home()}],...extra,['Back',close]])
     }
   }
   home()
 }
 window.RushCloud={open}
})();
