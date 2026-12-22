// Only the public city courses and the official time enter this share.
// Never use the current page URL, player profile, number plate or racing canvas.
(() => {
  'use strict';
  const courses = {
    blr: {next:'kol', city:'Bengaluru', route:'Indiranagar to Koramangala', ride:'Splendor',
      id:'sol55', metres:5603, variant:'bike.splendor', accent:'#57f3ff',
      markers:[[356,142,40],[375,194,49],[456,158,43]]},
    kol: {next:'mum', city:'Kolkata', route:'North Kolkata Food Run', ride:'Auto',
      id:'kol-north', metres:5322, variant:'auto.sport', accent:'#ff93cf',
      markers:[[386,137,40],[377,171,47],[463,150,46],[447,218,54]]},
    mum: {next:'del', city:'Mumbai', route:'Bandra to Worli', ride:'Stunt taxi',
      id:'cup-sea', metres:5428, variant:'car.sport', accent:'#ffd565',markers:[]},
    del: {next:'blr', city:'Delhi', route:'Munirka to Chirag Dilli', ride:'E-bike',
      id:'cup-delhi', metres:5474, variant:'bike.electric', accent:'#7ff8bd',markers:[]}
  };
  const domain = 'gully-rush-india.netlify.app';
  const pad = n => String(n).padStart(2,'0');
  function challenge(code,seconds) {
    if (typeof code!=='string' || !Object.hasOwn(courses,code) || !Number.isFinite(seconds)) return null;
    const course = courses[code], ticks = Math.round(seconds*100);
    if (ticks/100 < course.metres/140 || ticks>=1800000) return null;
    const time = Math.floor(ticks/6000)+':'+pad(Math.floor(ticks/100)%60)+'.'+pad(ticks%100);
    const url = 'https://'+domain+'/'+code+'/?src=share#beat='+
      [course.id,course.metres,ticks,course.variant].join('.');
    return {course,code,time,url,filename:'gully-rush-'+code+'-'+ticks+'.png'};
  }

  function draw({course,time},photo) {
    const cv = document.createElement('canvas');
    cv.width = 1080;
    cv.height = 1440;
    const g = cv.getContext('2d'), ink = '#081535', gold = '#ffdb44', white = '#fffef7';
    const gradient = (y0,y1,a,b) => {
      const fill = g.createLinearGradient(0,y0,0,y1);
      fill.addColorStop(0,a); fill.addColorStop(1,b);
      return fill;
    };
    function shape(color,...points) {
      g.fillStyle=color; g.beginPath();
      for (let i=0;i<points.length;i+=2) g.lineTo(points[i],points[i+1]);
      g.closePath(); g.fill();
    }
    function label(text,y,size,color,max=952,italic=false) {
      g.font=(italic?'italic ':'')+'900 '+size+'px "Avenir Next", "Arial Black", system-ui, sans-serif';
      g.textAlign='center'; g.fillStyle=color;
      g.fillText(text,540,y,max);
    }
    function checkers(x,y,cols,rows,size,color) {
      g.fillStyle=color;
      for (let row=0;row<rows;row++) {
        for (let col=row%2;col<cols;col+=2) g.fillRect(x+col*size,y+row*size,size,size);
      }
    }
    g.fillStyle=gradient(0,1440,'#153468',ink); g.fillRect(0,0,1080,1440);
    checkers(0,0,6,8,38,'#ffffff0a');
    checkers(852,0,6,8,38,'#ffffff0a');
    // Scene and anonymous chevrons use the fixed coordinates of the local race art.
    if (photo) {
      g.save();
      g.translate(-55,166); g.scale(1.4,1.4);
      g.drawImage(photo,0,0,850,370);
      if (course===courses.kol) {
        g.fillStyle='#f9bc25';
        g.fillRect(354,315,31,7);
        g.fillRect(434,301,28,6);
        g.fillRect(460,189,17,4);
      }
      for (const [x,y,w] of course.markers) {
        g.fillStyle=ink; g.fillRect(x-w/2,y-9,w,18);
        for (const offset of [-10,0,10]) {
          const left = x+offset-4;
          shape(course.accent,left,y-5,left+4,y-5,left+9,y,left+4,y+5,left,y+5,left+5,y);
        }
      }
      g.restore();
    } else {
      checkers(0,166,15,8,72,'#ffffff0b');
      label(course.city.toUpperCase(),450,128,white,948,true);
    }
    shape(gold,0,157,1080,157,1080,181,0,222);
    shape(ink,0,150,1080,150,1080,171,0,211);
    const logo = document.getElementById('logo');
    if (logo?.complete && logo.naturalWidth) g.drawImage(logo,130,19,820,183);
    else label('GULLY RUSH',148,118,gold,842,true);
    shape(gold,0,667,1080,607,1080,702,0,702);
    shape(gradient(625,1360,'#1f3d76',ink),0,680,1080,620,1080,1440,0,1440);
    shape('#ffffff07',0,1045,1080,738,1080,850,0,1115);

    shape(ink,250,609,842,609,812,700,220,700);
    shape(gold,250,600,842,600,812,691,220,691);
    label('BEAT MY TIME',666,59,ink,516,true);
    label(time,915,226,ink,958,true);
    label(time,905,226,'#dc6517',958,true);
    label(time,896,226,gradient(718,896,'#fff8b6','#ffc420'),958,true);
    label(course.city.toUpperCase(),1027,94,white,918,true);
    label(course.route,1101,51,white,950);
    label(course.ride.toUpperCase()+'   /   '+(course.metres/1000).toFixed(2)+' KM',1171,43,course.accent);
    checkers(0,1236,54,2,20,'#ffffff2c');
    label('RACE FREE IN YOUR BROWSER',1337,37,gold);
    label(domain+'/race',1399,48,white,970);
    return cv;
  }

  async function makeCard(race) {
    const photo = new Image();
    const loaded = await new Promise(resolve => {
      const timer=setTimeout(()=>resolve(null),4500);
      photo.onload=()=>{ clearTimeout(timer); resolve(photo); };
      photo.onerror=()=>{ clearTimeout(timer); resolve(null); };
      photo.src='/race-'+race.code+'.jpg';
    });
    const cv = draw(race,loaded);
    return new Promise(resolve=>cv.toBlob(resolve,'image/png'));
  }

  // Pre-render before the tap so the native share sheet retains user activation.
  let latest;
  function prepare(code,seconds) {
    const race = challenge(code,seconds);
    if (!race) return null;
    if (latest?.url!==race.url) {
      latest = race;
      race.ready = makeCard(race).then(blob => race.blob=blob).catch(()=>null);
    }
    return latest.ready;
  }
  function download(blob,filename) {
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob); a.download=filename;
    document.body.appendChild(a);
    try { a.click(); }
    finally { a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),30000); }
  }
  async function share(code,seconds,button) {
    if (button?.disabled) return;
    const ready=prepare(code,seconds);
    if (!ready) return;
    const race=latest, original=button?.textContent;
    let status='';
    if (button) { button.disabled=true; button.textContent='Preparing…'; }
    try {
      const blob=race.blob || await ready;
      const data={title:'Gully Rush · '+race.course.city,
        text:'I clocked '+race.time+' on '+race.course.route+' in Gully Rush. Can you beat me?',
        url:race.url};
      if (navigator.share) {
        if (blob && typeof File!=='undefined') {
          data.files=[new File([blob],race.filename,{type:blob.type})];
        }
        try {
          if (!blob || (data.files && (!navigator.canShare || navigator.canShare(data)))) {
            await navigator.share(data); return;
          }
        } catch (error) { if (error.name==='AbortError') return; }
      }
      if (blob) { download(blob,race.filename); status='Downloading…'; }
      else { await navigator.clipboard.writeText(race.url); status='Link copied'; }
    } catch { status='Try again'; }
    finally {
      if (button) {
        const reset=()=>{ button.textContent=original; button.disabled=false; };
        if (status) { button.textContent=status; setTimeout(reset,1800); }
        else reset();
      }
    }
  }
  window.CityShare={prepare,share,courses};
})();
