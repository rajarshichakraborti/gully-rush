(() => {
  'use strict';
  const el=selector=>document.querySelector(selector);
  const cities={blr:'Bengaluru',kol:'Kolkata',mum:'Mumbai',del:'Delhi'};
  const codes=Object.keys(cities);
  const src=new URLSearchParams(location.search).getAll('src');
  if(src.length===1&&'x wa ig yt reddit vibegamer openplayer loveaigame promoteindex indieradar arcadeindex just1more yokily gggames krillionverse playlin ottersplay pwastore pwadirectory avatarplay pwalive copy share'.split(' ').includes(src[0])){
    for(const code of codes)el('#'+code).href='/'+code+'/?src='+src[0];
  }
  const copy=el('#copy'),input=el('input');
  copy.onclick=async()=>{
    try{
      await navigator.clipboard.writeText(input.value);
      copy.textContent='Copied!';
      setTimeout(()=>{copy.textContent='Copy link'},1900);
    }catch{input.hidden=false;input.focus();input.select()}
  };
  const status=el('.status');
  function clock(cs){
    const pad=n=>String(n).padStart(2,'0');
    return cs===null?'–':Math.floor(cs/6000)+':'+pad(Math.floor(cs/100)%60)+'.'+pad(cs%100);
  }
  function progress(){
    const week=Math.floor((Math.floor((Date.now()+19800000)/86400000)+3)/7);
    let saved=null;
    try{saved=JSON.parse(localStorage.getItem('gully-cup-posts-1000'))}catch{}
    let points=0;
    for(const code of codes){
      const cs=saved?.week===week?saved.times?.[code]:null;
      const tag=el('#'+code+' .mine');
      tag.hidden=!(Number.isSafeInteger(cs)&&cs>0&&cs<6000);
      if(!tag.hidden){points++;tag.textContent='✓ You · '+clock(cs)}
    }
    const score=el('.progress');
    score.hidden=!points;
    if(points)score.textContent=points===codes.length?'All four cities scored this week. Can you beat your time?':
      'You scored for '+points+' of 4 cities this week';
  }
  async function refresh(){
    progress();
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),6500);
    try{
      const res=await fetch('/.netlify/functions/boards?kind=citycup',{cache:'no-store',signal:abort.signal});
      if(!res.ok)throw Error();
      const scores=await res.json();
      for(const code of codes){
        const s=scores[code];
        if(!Number.isSafeInteger(s.count)||s.count<0||!(s.best===null||Number.isSafeInteger(s.best)&&s.best>0))throw Error();
      }
      const order=codes.slice().sort((a,b)=>scores[b].count-scores[a].count);
      const top=scores[order[0]].count,gap=top-scores[order[1]].count;
      const leaders=order.filter(code=>scores[code].count===top);
      for(const code of codes){
        el('#'+code+' .pts').textContent=scores[code].count.toLocaleString('en-IN');
        el('#'+code+' .best').textContent=clock(scores[code].best);
        el('#'+code).className=top&&leaders.includes(code)?'team leading':'team';
      }
      if(!top)status.textContent='Who’ll score the first point this week?';
      else if(gap)status.textContent=cities[order[0]]+' leads by '+gap.toLocaleString('en-IN')+(gap===1?' point':' points');
      else status.textContent=(leaders.length===2?leaders.map(code=>cities[code]).join(' and '):leaders.length+' cities')+' are tied for first. Break the tie!';
    }catch{
      for(const code of codes){
        el('#'+code).className='team';
        for(const name of ['.pts','.best'])el('#'+code+' '+name).textContent='–';
      }
      status.textContent='Scores unavailable. All four races are open.';
    }finally{clearTimeout(timer)}
  }
  window.addEventListener('pageshow',refresh);
})();
