/* Only approved release assets in the build manifest can act as the public
   announcer. Personal recordings never go through this code path. */
(() => {
  'use strict';
  const clips=/*compiled-announcer*/{};
  const slots=Object.keys(clips);
  const has=slot=>Object.hasOwn(clips,slot);
  let generation=0,source=null;
  const buffers=new Map();
  async function load(slot,ctx){
    if(buffers.has(slot))return buffers.get(slot);
    const task=fetch(clips[slot].url,{credentials:'omit',redirect:'error',cache:'force-cache'})
      .then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
      .then(bytes=>ctx.decodeAudioData(bytes))
      .then(b=>{if(!b||b.duration>8)throw Error();return b})
      .catch(()=>{buffers.delete(slot);return null});
    buffers.set(slot,task);return task
  }
  function stop(){
    generation++;const node=source;source=null;
    if(node)try{node.stop();node.disconnect()}catch{}
  }
  function warm(){
    if(!slots.length||document.hidden)return;
    const bus=rushAudio.voiceBus();
    if(bus)for(const slot of slots)load(slot,bus.ctx)
  }
  async function play(slot){
    if(!has(slot)||document.hidden)return false;
    stop();
    const at=generation,bus=rushAudio.voiceBus();
    if(!bus)return false;
    const start=performance.now(),buffer=await load(slot,bus.ctx);
    if(!buffer||document.hidden||at!==generation||performance.now()-start>2500||!rushAudio.voiceBus())return false;
    try{
      RushVoice.stopPlayback();rushAudio.stopSpeech();
      const node=bus.ctx.createBufferSource();source=node;node.buffer=buffer;node.connect(bus.main);
      node.onended=()=>{if(source===node)source=null;node.disconnect()};
      rushAudio.duckLine?.(buffer.duration);
      node.start();return true
    }catch{stop();return false}
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  window.RushAnnouncer={slots,has,warm,play,stop,caption:slot=>clips[slot]?.caption||''}
})();
