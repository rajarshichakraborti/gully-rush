/* Optional game counters. No identifiers, free text, URLs, error messages or stacks. */
(() => {
  'use strict';
  const pref = 'gully-stats-opt-in-v200', visit = 'gully-stats-played-day';
  const kinds = ['quick','minute','wrongway','delivery','elimination','escape','autos','boss',
    'daily','weekly','career','online','sprint','challenge','split','solo'];
  const day = () => Math.floor((Date.now() + 19800000) / 86400000);
  // Keep just the landing tag for this page, including retries. Never persist
  // it or send a query string, referral URL, room code or unrecognised value.
  const source = (() => {
    if(!location.search)return 'direct';
    const params=new URLSearchParams(location.search);
    const tags=params.getAll(params.has('src')?'src':'utm_source');
    if(!tags.length)return 'direct';
    if(tags.length!==1 || tags[0].length>16)return 'unknown';
    switch(tags[0].toLowerCase()){
      case 'x': case 'twitter': return 'x';
      case 'wa': case 'whatsapp': return 'wa';
      case 'ig': case 'instagram': return 'ig';
      case 'yt': case 'youtube': return 'yt';
      case 'reddit': return 'reddit';
      case 'vibegamer': return 'vibegamer';
      case 'openplayer': return 'openplayer';
      case 'loveaigame': return 'loveaigame';
      case 'promoteindex': return 'promoteindex';
      case 'indieradar': return 'indieradar';
      case 'citycup': return 'citycup';
      case 'arcadeindex': return 'arcadeindex';
      case 'just1more': return 'just1more';
      case 'yokily': return 'yokily';
      case 'gggames': return 'gggames';
      case 'krillionverse': return 'krillionverse';
      case 'playlin': return 'playlin';
      case 'ottersplay': return 'ottersplay';
      case 'pwastore': return 'pwastore';
      case 'pwadirectory': return 'pwadirectory';
      case 'avatarplay': return 'avatarplay';
      case 'pwalive': return 'pwalive';
      case 'copy': return 'copy';
      case 'share': return 'share';
      default: return 'unknown';
    }
  })();
  let active = null, reported = false;
  function supported(){
    try {
      return typeof fetch === 'function' && (/^https?:$/).test(location.protocol) &&
        navigator.globalPrivacyControl !== true && ![navigator.doNotTrack, window.doNotTrack,
          navigator.msDoNotTrack].some(x=>x==='1'||x==='yes') && !!window.localStorage;
    } catch {return false}
  }
  function enabled(){
    try {return supported() && localStorage.getItem(pref)==='yes'} catch {return false}
  }
  function set(allow){
    try {
      if(allow===true && supported())localStorage.setItem(pref,'yes');
      else {active=null;localStorage.removeItem(pref);localStorage.removeItem(visit)}
    } catch {active=null}
    return enabled()
  }
  function send(fields){
    if(!enabled() || location.hostname.endsWith('.chatgpt.site'))return;
    if(fields.kind==='start'||fields.kind==='finish')fields.source=source;
    try {
      fetch('/.netlify/functions/metrics',{
        method:'POST', headers:{'content-type':'application/json','x-gully-stats':'200'},
        credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',keepalive:true,
        redirect:'error',body:JSON.stringify(fields)
      }).catch(()=>{})
    } catch {}
  }
  function start(run,meta){
    if(active?.run===run)return;
    stop();
    if(!enabled() || !run?.route?.id)return;
    const today = day();
    let player='unknown';
    try {
      const prev=Number(localStorage.getItem(visit));
      player=prev===today?'replay':prev===today-1?'yesterday':prev>0&&prev<today?'returning':'first';
      localStorage.setItem(visit,String(today))
    } catch {}
    const mode=meta?.kind==='quick'?'quick':[meta?.mode,meta?.kind,run.mode].find(value=>kinds.includes(value)) ||
      (run.challengeTime?'challenge':'solo');
    const vehicle=run.ride==='bike'?'bike/'+(run.variant||'sport'):run.ride;
    const common={course:run.route.id,vehicle,mode,day:today};
    active={run,common,time:0,frames:0,slow:0};
    send({...common,kind:'start',player})
  }
  function tick(dt){
    if(!active || !(dt>0) || document.hidden)return;
    active.frames++;
    active.time+=Math.min(dt,1);
    if(dt>.05)active.slow++
  }
  function stop(kind='quit'){
    if(!active)return;
    const {run,common,time,frames,slow}=active;
    active=null;
    const count=n=>Math.min(999,Math.max(0,Math.floor(Number(n)||0)));
    const fps=time>=1?Math.min(240,Math.round(frames/time)):0;
    send({...common,kind,collisions:count(run.hits),pedestrians:count(run.pedHits),
      fps,stalls:fps?Math.round(100*slow/frames):0})
  }
  function finish(run){
    if(active && run===active.run)stop(run.over==='finish'?'finish':'out')
  }
  // One boolean error flag per page load, never any text or source metadata.
  function markError(){
    if(!reported && enabled()){reported=true;send({kind:'error'})}
  }
  window.addEventListener('error',markError);
  window.addEventListener('unhandledrejection',markError);
  window.addEventListener('pagehide',event=>{if(!event.persisted)stop()});
  window.addEventListener('storage',e=>{if((e.key===pref||e.key===null)&&!enabled())active=null});
  window.RushMetrics={start,tick,finish,stop:()=>stop(),enabled,set,supported}
})();
