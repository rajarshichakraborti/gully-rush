// WebRTC data-only link. The six signalling fields live solely in memory.
(() => {
  'use strict';
  const endpoint='/.netlify/functions/room';
  const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const text=new TextEncoder();
  const errors={
    403:'This invite is unavailable. Ask the host for a new link.',
    404:'Live rooms are unavailable on this site. Try a time challenge.',
    409:'This room already has two racers. Start a new room.',
    410:'The room closed or expired. Ask for a new invite.',
    429:'Too many room requests. Try again in a minute.'
  };
  const network='Could not reach the lobby. Check your connection and try again.';
  const blocked='Direct connection failed. Try a different network or a time challenge.';
  class LobbyError extends Error {}
  function link(host,id,hooks={},party=false,quick=false,release=null){
    const secret=host?token():null;
    let peer,channel,closed=false,ready=false,published=false,expires,disconnected,pending;
    const update=msg=>{if(!closed)hooks.onState?.(msg)};
    function remove(){
      if(!published)return;
      published=false;
      fetch(endpoint,{method:'POST',credentials:'omit',keepalive:true,
        headers:{'Content-Type':'application/json'},body:JSON.stringify({id,secret,action:'close'})}).catch(()=>{});
    }
    function close(reason){
      if(closed)return;
      closed=true;
      if(!ready)release?.();
      release=null;
      clearTimeout(expires);clearTimeout(disconnected);
      window.removeEventListener('pagehide',leave);
      pending?.abort();
      remove();
      channel?.close();peer?.close();
      if(reason)hooks.onClose?.(reason);
    }
    const leave=()=>close('You left the race.');
    function send(data){
      if(!ready||closed||channel.readyState!=='open'||!data||typeof data!=='object')return false;
      // Preserve capacity for the final result and rematch votes, even when
      // snapshots are backing up behind a temporary connection stall.
      const snapshot=data.type==='frame'||data.t==='field'||data.t==='car';
      if(channel.bufferedAmount>(snapshot?8192:16384))return false;
      try{
        const message=JSON.stringify(data);
        if(message.length>1024||text.encode(message).length>1024)return false;
        channel.send(message);return true;
      }catch{return false}
    }
    let windowStart=0,messageCount=0;
    function attach(next){
      if(channel||next.label!=='gully-rush'||closed){next.close();return}
      channel=next;
      channel.onclose=()=>close('The other racer left.');
      channel.onerror=()=>close(blocked);
      channel.onmessage=event=>{
        if(quick){
          // Quick Match peers are strangers. Cap inbound work well above the
          // normal 17 snapshots per second and end a flooded connection.
          const now=performance.now();
          if(now-windowStart>=1000){windowStart=now;messageCount=0}
          if(++messageCount>90){close('Rival disconnected.');return}
        }
        const msg=event.data;
        if(closed||typeof msg!=='string'||msg.length>1024||text.encode(msg).length>1024)return;
        let value;
        try{value=JSON.parse(msg)}catch{return}
        if(value&&typeof value==='object')hooks.onData?.(value);
      };
      channel.onopen=()=>{
        if(ready||closed)return;
        ready=true;clearTimeout(expires);remove();
        if(host)release?.();
        release=null;
        update('Connected');hooks.onReady?.();
      };
      if(channel.readyState==='open')channel.onopen();
    }
    async function post(action,sdp){
      const data={action,id};
      if(host)data.secret=secret;
      if(sdp)data.sdp=sdp;
      const body=JSON.stringify(data);
      for(let n=0;n<3&&!closed;n++){
        const ctl=pending=new AbortController(),limit=setTimeout(()=>ctl.abort(),15000);
        try{
          const res=await fetch(endpoint,{method:'POST',credentials:'omit',redirect:'error',
            headers:{'Content-Type':'application/json'},body,signal:ctl.signal,cache:'no-store'});
          if(res.status===202)return null;
          if(res.ok){
            const value=await res.json();
            return value.sdp||true;
          }
          if(res.status<500)throw new LobbyError(errors[res.status]||blocked);
        }catch(err){if(err instanceof LobbyError)throw err}
        finally{clearTimeout(limit);if(ctl===pending)pending=null}
        if(!closed)await sleep((n+1)*700);
      }
      throw new LobbyError(network);
    }
    async function poll(action){
      let wait=party?6800:550;
      while(!closed){
        const sdp=await post(action);
        if(typeof sdp==='string')return sdp;
        // One offer for each party seat. Distribute the host's polling budget
        // across seats and let a guest immediately try another occupied one.
        if(party&&!host)throw new LobbyError(errors[409]);
        await sleep(wait);if(!party)wait=Math.min(2350,wait*1.35);
      }
      throw new LobbyError(network);
    }
    // Signalling sends a single SDP in each direction, after ICE gathering.
    // If STUN is blocked, same-network players can still use local candidates.
    async function local(desc){
      await peer.setLocalDescription(desc);
      if(peer.iceGatheringState!=='complete'){
        await new Promise(resolve=>{
          function done(){clearTimeout(timeout);peer.onicegatheringstatechange=null;resolve()}
          const timeout=setTimeout(done,5200);
          peer.onicegatheringstatechange=()=>{if(peer.iceGatheringState==='complete')done()};
        });
      }
      const sdp=peer.localDescription?.sdp;
      if(!sdp?.includes('a=candidate:'))throw new LobbyError(blocked);
      return sdp;
    }
    async function start(){
      if(closed)return;
      if(!/^[0-9a-f]{32}$/.test(id))throw new LobbyError('Invalid room link.');
      if(!window.RTCPeerConnection)throw new LobbyError('Open this link in Safari or Chrome to play live.');
      window.addEventListener('pagehide',leave);
      expires=setTimeout(()=>close('Invite timed out. Create a fresh room.'),156000);
      peer=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
      peer.onconnectionstatechange=()=>{
        clearTimeout(disconnected);
        if(peer.connectionState==='failed')close(blocked);
        if(peer.connectionState==='disconnected')disconnected=setTimeout(()=>close('The other racer disconnected.'),9500);
      };
      if(host){
        update('Opening room…');
        attach(peer.createDataChannel('gully-rush',{ordered:true}));
        const offer=await local(await peer.createOffer());
        if(closed)return;
        published=true;
        await post('create',offer);
        if(closed){published=true;remove();return}
        hooks.onOffered?.();
        update('Waiting for another racer…');
        const sdp=await poll('poll');
        if(closed)return;
        update('Connecting racers…');
        await peer.setRemoteDescription({type:'answer',sdp});
        remove();
      }else{
        update('Looking for the host…');
        peer.ondatachannel=e=>attach(e.channel);
        const sdp=await poll('offer');
        if(closed)return;
        update('Connecting to host…');
        await peer.setRemoteDescription({type:'offer',sdp});
        const answer=await local(await peer.createAnswer());
        if(closed)return;
        await post('answer',answer);
      }
      clearTimeout(expires);
      if(!ready&&!closed)expires=setTimeout(()=>close(blocked),23000);
    }
    // Return the invite immediately, before WebRTC negotiation starts.
    queueMicrotask(()=>start().catch(err=>{if(!ready)close(err instanceof LobbyError?err.message:blocked)}));
    return {id,send,close:()=>close()};
  }
  // A match ticket and private key live only during this search. The queue
  // passes ephemeral public keys between the two peers, never the room ID.
  const bytesHex=buffer=>Array.from(new Uint8Array(buffer),n=>n.toString(16).padStart(2,'0')).join('');
  function search({found,failed,progress}){
    const url='/.netlify/functions/match',headers={'Content-Type':'application/json','X-Gully-Match':'1000'};
    const options={method:'POST',headers,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'};
    const ticket=token(),started=performance.now(),timeout=25000;
    let ended=false,pending,job,joined=false,requested=false,keys,pub,failures=0;
    function release(){
      if(!requested)return;
      requested=false;
      fetch(url,{...options,keepalive:true,body:JSON.stringify({ticket,action:'cancel'})}).catch(()=>{});
    }
    function stop(cancel=true){
      if(ended)return;
      ended=true;clearTimeout(job);clearTimeout(limit);clearInterval(ticker);
      pending?.abort();window.removeEventListener('pagehide',leave);
      document.removeEventListener('visibilitychange',visibility);
      if(cancel)release();
      keys=null
    }
    function end(msg){
      if(ended)return;
      stop();failed(msg)
    }
    const leave=()=>end('Search stopped when you left the game.');
    const visibility=()=>{if(document.hidden)leave()};
    const elapsed=()=>performance.now()-started;
    const ticker=setInterval(()=>progress(Math.max(0,Math.ceil((timeout-elapsed())/1000))),500);
    const limit=setTimeout(()=>end('No rival joined this time.'),timeout);
    window.addEventListener('pagehide',leave);
    document.addEventListener('visibilitychange',visibility);
    async function ready(pair){
      if(ended)return;
      if(typeof pair?.host!=='boolean'||!Number.isInteger(pair.course)||pair.course<0||pair.course>7||
          typeof pair.peer!=='string'||!/^04[a-f0-9]{128}$/.test(pair.peer)||pair.peer===pub)throw Error();
      const raw=Uint8Array.from(pair.peer.match(/../g),h=>parseInt(h,16));
      const peer=await crypto.subtle.importKey('raw',raw,{name:'ECDH',namedCurve:'P-256'},false,[]);
      if(ended)return;
      const value=await crypto.subtle.deriveBits({name:'ECDH',public:peer},keys.privateKey,256);
      const room=bytesHex(await crypto.subtle.digest('SHA-256',value)).slice(0,32);
      if(ended)return;
      stop(false);found({host:pair.host,course:pair.course,room,release})
    }
    async function check(){
      if(ended)return;
      const controller=pending=new AbortController();
      const abort=setTimeout(()=>controller.abort(),5000);
      try{
        requested=true;
        const res=await fetch(url,{...options,signal:controller.signal,
          body:JSON.stringify(joined?{ticket,action:'poll'}:{ticket,action:'find',pub})});
        if(ended)return;
        if(res.status===200){
          try{await ready(await res.json())}catch{end('Could not open this matchup.')}
          return
        }
        if(res.status===429)return end('The queue is busy. Try again in a minute.');
        if(res.status===410)return end('The other racer left the queue.');
        if(res.status!==202)throw Error();
        joined=true;failures=0
      }catch{
        if(++failures>=2)return end('The live queue is unavailable. Check your connection.')
      }finally{clearTimeout(abort);pending=null}
      if(!ended)job=setTimeout(check,1800)
    }
    async function start(){
      if(!window.RTCPeerConnection||!crypto.subtle)return end('Live races need a browser with WebRTC and secure connections.');
      if(navigator.onLine===false)return end('You’re offline. You can still race solo.');
      const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);
      if(ended)return;
      keys=pair;pub=bytesHex(await crypto.subtle.exportKey('raw',pair.publicKey));
      await check()
    }
    queueMicrotask(()=>start().catch(()=>end('Could not start matchmaking.')));
    return {cancel:()=>stop()}
  }
  window.GullyLink={search,match:(pair,hooks)=>{
    const channel=link(pair.host,pair.room,hooks,false,true,pair.release);
    delete pair.room;delete pair.release;
    return {send:channel.send,close:channel.close}
  },host:(hooks,party)=>link(true,token(),hooks,party),join:(id,hooks,party)=>link(false,id,hooks,party)};
})();
