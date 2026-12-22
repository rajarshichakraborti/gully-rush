// Personal calls: only short, downmixed PCM clips are saved to local
// IndexedDB. The live volume meter never starts a recorder or stores audio.
(() => {
  'use strict';
  const slots=['nitro','jump','pass','police','win','horn'];
  const supported=s=>slots.includes(s);
  const store='clips',rate=24000,limit=4;
  const clips=new Map(),buffers=new Map();
  const Context=window.AudioContext||window.webkitAudioContext;
  const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const available=()=>!!(Context&&navigator.mediaDevices?.getUserMedia);
  const error=text=>new Error(text);
  const valid=s=>{if(!supported(s))throw error('Choose a valid voice cue.')};
  let db=null,active=null,output=null,editing=null;
  const readyPromise=new Promise(done=>{
    let pending=true,request;
    const finish=()=>{clearTimeout(timer);pending=false;done()};
    const timer=setTimeout(finish,3500);
    try{
      request=indexedDB.open('gully-voice-local-v1',1);
      request.onupgradeneeded=()=>request.result.createObjectStore(store);
      request.onblocked=request.onerror=finish;
      request.onsuccess=()=>{
        const connection=request.result;
        if(!pending){connection.close();return}
        try{
          const tx=connection.transaction(store,'readonly');
          const load=tx.objectStore(store);
          const found=new Map();
          for(const slot of slots){
            const q=load.get(slot);
            q.onsuccess=()=>{
              const pcm=q.result;
              if(pcm instanceof Int16Array&&pcm.length<=limit*rate&&pcm.length>1000)found.set(slot,pcm)
            }
          }
          tx.oncomplete=()=>{
            if(!pending){connection.close();return}
            for(const [slot,pcm] of found)clips.set(slot,pcm);
            db=connection;
            db.onversionchange=db.onclose=()=>{connection.close();if(db===connection)db=null};
            finish()
          };
          tx.onabort=()=>{connection.close();finish()}
        }catch{connection.close();finish()}
      }
    }catch{finish()}
  });
  const ready=()=>readyPromise;
  const has=slot=>clips.has(slot);
  const persistent=()=>!!db;
  const existing=new Set();
  async function save(slot,pcm,token){
    await ready();
    if(editing!==token)return false;
    if(db){
      await new Promise((resolve,reject)=>{
        const fail=()=>reject(error('Device storage failed. Check available space and retry.'));
        try{
          const tx=db.transaction(store,'readwrite');
          token.tx=tx;
          const obj=tx.objectStore(store);
          if(pcm)obj.put(pcm,slot);else obj.delete(slot);
          tx.oncomplete=()=>{token.tx=null;resolve()};
          tx.onabort=()=>{token.tx=null;fail()}
        }catch{fail()}
      })
    }else if(existing.has(slot))throw error('Reopen the game to reconnect to device storage.');
    if(db){if(pcm)existing.add(slot);else existing.delete(slot)}
    if(!pcm)clips.delete(slot);else clips.set(slot,pcm);
    buffers.delete(slot);
    return true
  }
  ready().then(()=>{for(const slot of clips.keys())existing.add(slot)});
  function cancelEdit(){
    const token=editing;editing=null;
    if(token?.tx)try{token.tx.abort()}catch{}
    token?.cancel?.()
  }
  async function remove(slot){
    valid(slot);stop();
    const token=editing={};
    try{await save(slot,null,token)}
    finally{if(editing===token)editing=null}
  }

  // Decode the browser's native recorder type or a user-chosen file. A new
  // clip replaces its predecessor only once decoding and storage succeed.
  async function extract(file,token){
    if(!file?.size||typeof file.arrayBuffer!=='function')throw error('This audio file is empty.');
    if(file.size>20*1024*1024)throw error('Choose a file under 20 MB.');
    if(!Offline&&!Context)throw error('Audio decoding is unavailable in this browser.');
    if(file.size>1024*1024){
      // Guard against decoding a highly compressed long recording on a phone.
      await new Promise((resolve,reject)=>{
        const audio=document.createElement('audio'),url=URL.createObjectURL(file);
        let finished=false;
        const clear=message=>{
          if(finished)return;finished=true;
          token.cancel=null;clearTimeout(timer);
          audio.onerror=audio.onloadedmetadata=null;
          audio.removeAttribute('src');URL.revokeObjectURL(url);
          if(message)reject(error(message));else resolve()
        };
        const timer=setTimeout(()=>clear('Try a shorter MP3 or WAV clip.'),6000);
        token.cancel=()=>clear('Import cancelled.');
        audio.preload='metadata';
        audio.onloadedmetadata=()=>clear(!Number.isFinite(audio.duration)||audio.duration>120?'Choose audio under two minutes.':'');
        audio.onerror=()=>clear('This format cannot play here. Try an MP3 or WAV clip.');
        audio.src=url
      })
    }
    if(token!==editing)return null;
    let decoder,decoded;
    try{
      decoder=Offline?new Offline(1,1,rate):new Context();
      const bytes=await file.arrayBuffer();
      if(token!==editing)return null;
      decoded=await decoder.decodeAudioData(bytes)
    }catch{throw error('This browser could not decode the audio. Try MP3 or WAV.')}
    finally{if(!Offline)try{await decoder?.close()}catch{}}
    if(token!==editing)return null;
    const count=Math.floor(Math.min(limit,decoded.duration)*rate);
    if(!Number.isFinite(count)||count<rate*.12)throw error('Record at least a short word.');
    const mono=new Float32Array(count),channels=Math.min(decoded.numberOfChannels,2);
    const ratio=decoded.sampleRate/rate;
    let peak=0;
    for(let c=0;c<channels;c++){
      const src=decoded.getChannelData(c);
      for(let i=0;i<count;i++)mono[i]+=(src[Math.floor(i*ratio)]||0)/channels
    }
    for(let i=0;i<count;i++)peak=Math.max(peak,Math.abs(mono[i]));
    if(peak<.002||!Number.isFinite(peak))throw error('No voice heard. Move closer to the mic and try again.');
    const threshold=Math.max(.002,peak*.018);
    let start=0,end=count;
    while(start<end&&Math.abs(mono[start])<threshold)start++;
    while(end>start&&Math.abs(mono[end-1])<threshold)end--;
    start=Math.max(0,start-1200);end=Math.min(count,end+2400);
    const pcm=new Int16Array(end-start),factor=32767*Math.min(9,.82/peak);
    for(let i=start;i<end;i++)pcm[i-start]=Math.round(mono[i]*factor*Math.min(1,(i-start)/120,(end-1-i)/250));
    return pcm
  }
  async function importClip(slot,file){
    valid(slot);stop();
    const token=editing={};
    try{
      const pcm=await extract(file,token);
      if(!pcm||!await save(slot,pcm,token))throw error('Import cancelled.');
      return true
    }finally{if(editing===token)editing=null}
  }

  // Reuse the game's user-activated effects bus and gain controls.
  function stopPlayback(){
    const old=output;output=null;
    if(old)try{old.stop();old.disconnect()}catch{}
  }
  function play(slot,bus){
    const pcm=clips.get(slot);
    if(!pcm||!bus||active?.kind==='record')return false;
    const {ctx,main}=bus;
    try{
      let buffer=buffers.get(slot);
      if(!buffer){
        buffer=ctx.createBuffer(1,pcm.length,rate);
        const samples=buffer.getChannelData(0);
        for(let i=0;i<pcm.length;i++)samples[i]=pcm[i]/32768;
        buffers.set(slot,buffer)
      }
      const cue=ctx.createBufferSource();
      cue.buffer=buffer;cue.connect(main);
      stopPlayback();window.rushAudio.stopSpeech();
      cue.onended=()=>{if(output===cue)output=null;cue.disconnect()};
      cue.start();output=cue;return true
    }catch{return false}
  }
  function fire(slot){
    if(!has(slot)||document.hidden)return false;
    return play(slot,window.rushAudio?.voiceBus())
  }
  async function preview(slot){
    valid(slot);
    const bus=window.rushAudio?.voiceBus();
    if(!bus)throw error('Turn on game sounds and raise effects volume to listen.');
    await ready();
    if(!has(slot))throw error('No saved clip for this cue.');
    if(!play(slot,bus))throw error('The preview could not play. Try again.')
  }

  // A single cancellable permission request owns the microphone. A late
  // permission grant must close immediately after cancellation or navigation.
  const release=stream=>{for(const t of stream?.getTracks()||[])try{t.stop()}catch{}};
  function releaseInput(state){
    clearTimeout(state.timeout);clearInterval(state.pulse);
    if(state.track)state.track.onended=null;
    release(state.stream);state.stream=null;
    try{state.input?.disconnect();state.analyser?.disconnect()}catch{}
    try{state.ctx?.close().catch(()=>{})}catch{}
    state.ctx=null
  }
  function clearActive(state){
    if(!state||active!==state)return;
    active=null;
    state.interrupt?.();
    if(state.recorder?.state==='recording')try{state.recorder.stop()}catch{}
    releaseInput(state)
  }
  function interrupt(state,message){
    if(active!==state)return;
    clearActive(state);
    if(editing===state)cancelEdit();
    state.callback?.(message)
  }
  function micError(e){
    if(e?.name==='NotAllowedError'||e?.name==='SecurityError')return 'Microphone access is off. Allow it in site settings or import a clip.';
    if(e?.name==='NotFoundError')return 'No microphone found on this device.';
    if(e?.name==='NotReadableError')return 'The microphone is busy. Close other audio apps and retry.';
    return e?.name==='Error'&&e.message?e.message:'Microphone unavailable. Try again or import audio.'
  }
  async function acquire(state){
    if(!available()||document.hidden)throw error('Open this page on a browser with microphone support.');
    const pending=new Promise(resolve=>{state.interrupt=()=>resolve(null)});
    const request=navigator.mediaDevices.getUserMedia({
      audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:state.kind!=='live'},
      video:false
    }).then(stream=>{
      if(active!==state){release(stream);return null}
      return stream
    });
    const timeout=new Promise((_,reject)=>{
      state.timeout=setTimeout(()=>reject(error('Microphone permission timed out. Tap again to retry.')),30000)
    });
    const stream=await Promise.race([pending,request,timeout]);
    clearTimeout(state.timeout);
    if(!stream||active!==state){release(stream);return false}
    state.stream=stream;
    const track=state.track=stream.getAudioTracks()[0];
    if(!track||track.readyState==='ended')throw error('The microphone disconnected.');
    track.onended=()=>interrupt(state,'The microphone disconnected.');
    if(document.hidden)throw error('Microphone stopped when the game was hidden.');
    return true
  }
  function cancelRecording(){
    if(active?.kind!=='record')return;
    if(editing===active)cancelEdit();
    clearActive(active)
  }
  function recording(){return active?.kind==='record'&&active.recorder?.state==='recording'}
  function stopRecording(){
    const state=active;
    if(state?.kind!=='record')return;
    if(!state.recorder){interrupt(state,'Recording cancelled.');return}
    if(!recording())return;
    clearTimeout(state.timeout);
    try{
      state.recorder.stop();
      releaseInput(state);
      state.timeout=setTimeout(()=>interrupt(state,'Could not finish recording. Please try again.'),9000)
    }catch{interrupt(state,'Could not finish recording. Please try again.')}
  }
  async function record(slot,callback){
    stop();
    const state=active={kind:'record',callback};
    try{
      valid(slot);
      if(!window.MediaRecorder)throw error('Recording unavailable here. Import an audio file instead.');
      if(!await acquire(state)||active!==state)return false;
      const types=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus','audio/webm'];
      const type=types.find(m=>MediaRecorder.isTypeSupported?.(m));
      const recorder=state.recorder=new MediaRecorder(state.stream,type?{mimeType:type}:{});
      const chunks=[];
      recorder.ondataavailable=e=>{if(active===state&&e.data.size)chunks.push(e.data)};
      recorder.onerror=()=>interrupt(state,'Could not record audio. Please retry or import a clip.');
      recorder.onstop=async()=>{
        if(active!==state)return;
        releaseInput(state);
        editing=state;
        try{
          const clip=new Blob(chunks,{type:recorder.mimeType||chunks[0]?.type||''});
          const pcm=await extract(clip,state);
          if(!pcm||!await save(slot,pcm,state)||active!==state)return;
          editing=null;clearActive(state);callback?.(null)
        }catch(e){interrupt(state,e.message||'Could not save the clip.')}
      };
      recorder.start();
      state.timeout=setTimeout(stopRecording,limit*1000);
      return true
    }catch(e){
      interrupt(state,micError(e));
      return false
    }
  }
  function armed(){return active?.kind==='live'&&!!active.pulse}
  function disarm(){if(active?.kind==='live')clearActive(active)}
  async function arm(onShout,onEnded){
    stop();
    const state=active={kind:'live',callback:onEnded};
    try{
      if(!available()||typeof onShout!=='function')throw error('This browser has no microphone input.');
      const ctx=state.ctx=new Context();
      const resumed=ctx.resume().then(()=>true,()=>false);
      if(!await acquire(state)||active!==state)return false;
      const running=await Promise.race([resumed,new Promise(r=>{state.timeout=setTimeout(()=>r(false),2200)})]);
      clearTimeout(state.timeout);
      if(active!==state)return false;
      if(!running||ctx.state!=='running')throw error('Microphone audio is suspended. Tap again to enable.');
      const input=state.input=ctx.createMediaStreamSource(state.stream);
      const analyser=state.analyser=ctx.createAnalyser();
      analyser.fftSize=2048;input.connect(analyser);
      // No destination or recorder is connected. Calibrate for 800 ms,
      // trigger on sustained volume, then require a quiet gap before rearming.
      const data=new Float32Array(analyser.fftSize);
      const started=performance.now();
      let ambient=0,count=0,hits=0,quiet=0,last=-Infinity,latched=false;
      state.pulse=setInterval(()=>{
        if(active!==state)return;
        if(document.hidden||ctx.state!=='running'){interrupt(state,'Microphone paused. Enable it again to continue.');return}
        analyser.getFloatTimeDomainData(data);
        let sum=0;
        for(let i=0;i<data.length;i++)sum+=data[i]*data[i];
        const rms=Math.sqrt(sum/data.length),now=performance.now();
        if(now-started<800||count<6){ambient+=(Math.min(rms,.085)-ambient)/++count;return}
        const threshold=Math.max(.065,Math.min(.29,ambient*3.6+.015));
        if(rms<threshold*.67){
          ambient=ambient*.976+Math.min(rms,.085)*.024;
          if(++quiet>=5)latched=false
        }else quiet=0;
        hits=rms>threshold?hits+1:0;
        if(hits>=2&&!latched&&now-last>=1600){
          latched=true;last=now;hits=0;onShout()
        }
      },35);
      return true
    }catch(e){
      if(active!==state)return false;
      clearActive(state);throw error(micError(e))
    }
  }
  function stop(){
    cancelEdit();clearActive(active);stopPlayback();window.rushAudio?.stopSpeech?.()
  }
  function hidden(){
    if(active)interrupt(active,'Microphone stopped when the game was hidden.');
    stop()
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hidden()});
  window.addEventListener('pagehide',hidden);
  window.RushVoice={ready,available,persistent,has,record,recording,stopRecording,cancelRecording,importClip,
    remove,preview,stop,stopPlayback,playing:()=>!!output,fire,arm,armed,disarm}
})();

