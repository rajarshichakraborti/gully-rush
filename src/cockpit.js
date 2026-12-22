/* Driver camera. Cached dashboard, steering and glass textures sit in front
   of the live world. Local races, online and solo share exactly the same physics. */
(() => {
  'use strict';
  const {min,max,sin,cos,PI}=Math,T=PI*2;
  const pane=document.getElementById('windshield');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const key='gully-camera-1000';
  let enabled=false,ctx,art,leather;
  try{enabled=localStorage.getItem(key)==='driver'}catch{}
  function toggle(){
    enabled=!enabled;
    try{localStorage.setItem(key,enabled?'driver':'chase')}catch{}
    return enabled
  }
  const bike=r=>r==='bike'||r==='scooter';
  const bars=r=>bike(r)||r==='auto'||r==='erickshaw';
  const active=run=>enabled&&!!run?.race&&!run.over&&!run.gridShot;
  // F is in road metres. L is a lane at the axle. Setting B proportional
  // to L sets driver eye height, and moving both projections by run.x
  // puts the driver in the centre of their lane on WebGL and Canvas alike.
  function camera(run,W,H,Y,bank){
    const tall=W<H*.93,seat=run.ride==='bus'?2.38:bike(run.ride)?1.67:1.55;
    const speed=Gully.clamp((run.v-65)/70,0,1);
    const L=min(W*.58,H*(run.ride==='bus'?.79:.97));
    const lift=reduce.matches?0:run.height||0;
    const B=max(H*(tall?.245:.33),L*seat/3.65)+H*.24*lift;
    const F=(tall?8.8:6.7)*(reduce.matches?1:1-.115*speed);
    return {L,B,F,V:(H-Y)/B,follow:run.x,bank:bank*(bike(run.ride)?1.6:.82)}
  }
  function surface(w,h,draw){
    const cv=document.createElement('canvas');
    cv.width=Math.ceil(w);cv.height=Math.ceil(h);
    draw(cv.getContext('2d'));return cv
  }
  function gradient(c,x,y,w,h,...col){
    const g=c.createLinearGradient(x,y,x+w,y+h);
    col.forEach((v,i)=>g.addColorStop(i/(col.length-1),v));
    return g
  }
  function polygon(c,color,...p){
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath();c.fillStyle=color;c.fill()
  }
  function line(c,color,w,...p){
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  function ring(c,x,y,r,w,color,a=0,b=T){
    c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=w;c.strokeStyle=color;c.stroke()
  }
  function box(c,color,x,y,w,h,r=0){
    c.fillStyle=color;
    if(r&&c.roundRect){c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
    else c.fillRect(x,y,w,h)
  }
  function label(c,text,x,y,size,color){
    c.textAlign='center';c.textBaseline='middle';
    c.font='900 '+size+'px system-ui, sans-serif';
    c.fillStyle=color;c.fillText(text,x,y)
  }
  const metal=['#090909','#4e4e4c','#999c99','#313333','#161616'];
  // The grain, bezels, vents, raked seams and engraved dial are rasterised
  // once at the backing resolution. No per-frame material generation.
  function finish(c,x,y,w,h){
    if(!leather)leather=surface(83,83,g=>{
      let seed=9147;
      const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      for(let n=0;n<490;n++){
        const a=next()*83,b=next()*83;
        box(g,'#00000070',a,b,1+next()*1.8,1.1);
        box(g,'#e4ded241',a,b-.94,2,.75)
      }
    });
    const pattern=c.createPattern(leather,'repeat');
    if(pattern){
      c.save();c.globalAlpha=.46;box(c,pattern,x,y,w,h);c.restore()
    }
  }
  function disc(c,x,y,r,fill){
    c.beginPath();c.arc(x,y,r,0,T);c.fillStyle=fill;c.fill()
  }
  function bolt(c,x,y,r){
    disc(c,x,y,r+1.7,'#040505');
    disc(c,x,y,r,gradient(c,x-r,y-r,r*2,r*2,'#e9e4d9','#646867','#252727','#9b9f9d'));
    line(c,'#161717',r*.42,x-r*.56,y+r*.3,x+r*.56,y-r*.3)
  }
  function bezel(c,x,y,r,depth){
    const steel=gradient(c,x-r,y-r,2*r,2*r,'#232622','#c1bcad','#545451','#111212','#6b6d69','#292c2a');
    disc(c,x,y,r+5,'#030404');disc(c,x,y,r+2.5,steel);
    const face=c.createRadialGradient(x,y,r*.32,x,y,r);
    face.addColorStop(0,'#232725');face.addColorStop(.71,'#0f1111');face.addColorStop(1,'#030505');
    disc(c,x,y,r,face);ring(c,x,y,r-depth,1,'#7d807b88');
    ring(c,x,y,r+3,1.3,'#d2d4c953',1.18*PI,1.81*PI)
  }
  function vent(c){
    const y=-88;
    box(c,'#0c0e0f',352,y,205,100,18);
    box(c,gradient(c,0,y,0,96,...metal),357,y+4,196,92,16);
    box(c,'#050606',364,y+10,183,80,11);
    const edge=gradient(c,376,0,156,0,'#303030','#8a8c84','#393c3e');
    for(let j=0;j<6;j++){
      box(c,'#1c1e1d',371,y+15+12*j,169,7,2);
      box(c,edge,373,y+16+12*j,165,1.7,1)
    }
    for(const x of [376,453,531])box(c,'#121313',x,y+11,4,76,1);
    box(c,gradient(c,0,y+38,0,15,...metal),432,y+37,47,16,3);
    for(let j=0;j<8;j++)box(c,'#272829',439+j*4,y+40,1.4,10)
  }
  function frame(c,W,H,u,ride,accent,offset){
    const b=bike(ride),rick=bars(ride)&&!b;
    const h=H-offset-145*u;
    box(c,gradient(c,0,0,0,H*.28,'#080b0ce8','#10161568','#27323700'),0,0,W,H*.28);
    for(const side of [1,-1]){
      c.save();c.translate(side===1?0:W,0);c.scale(side,1);
      const w=min(W*.19,H*.31);
      if(!b){
        // Creased A-pillar with a brushed steel inner edge and rubber seal.
        const a=rick?.56:1;
        polygon(c,'#05080f',0,0,w*a,0,0,h*.99);
        polygon(c,gradient(c,0,0,w*a,0,'#101112','#393b39','#18191a','#50504e'),0,0,.92*w*a,0,0,h*.91);
        c.save();c.clip();finish(c,0,0,w*a,h);c.restore();
        line(c,'#060808',7*u,w*a*.9,0,0,h*.9);
        line(c,'#bfc5ba44',u,w*a*.86,0,0,h*.86);
        line(c,'#90958c',1.7*u,w*a*.94,0,0,h*.93);
        line(c,'#080909',4*u,w*a*.72,0,0,h*.73);
        line(c,rick?'#a9976c':'#525552',1.6*u,w*a*.73,0,0,h*.74);
        polygon(c,'#dce4de0d',w*a,0,w*a+W*.036,0,0,h,0,h*.86)
      }else{
        polygon(c,'#152236',0,0,w,0,w*.35,H*.044,0,H*.148);
        polygon(c,'#080f1f',0,H,w*1.05,H,w*.23,H*.95,0,H*.81);
        line(c,'#edf7ff60',3*u,0,H*.81,w*.23,H*.95,w*1.05,H)
      }
      c.restore()
    }
    box(c,gradient(c,0,0,0,H*.017,'#040505','#1d1f1e','#0b0b0b'),0,0,W,max(4,H*.017));
    box(c,'#7892a655',0,H*.017,W,2*u);
    // In portrait, the thumb controls sit on the lower dash, below the gauges.
    if(offset){
      box(c,gradient(c,0,H-offset,0,offset,'#131413','#212220','#080808'),0,H-offset-1,W,offset+1);
      line(c,'#495a71',1,0,H-offset+4,W,H-offset+4)
    }
    c.translate(W/2,H-offset);c.scale(u,u);
    const x=W/(2*u)+2;
    if(!b){
      // Curved fascia with a recessed shelf, double stitching and vent flap.
      polygon(c,'#0d0f0f',-x,-190,-264,-155,264,-155,x,-190,x,1,-x,1);
      polygon(c,gradient(c,0,-190,0,126,'#868982','#424440','#242524','#191b1a','#050505'),-x,-186,-260,-151,260,-151,x,-186,x,-81,-x,-81);
      c.save();c.clip();finish(c,-x,-187,x*2,115);c.restore();
      line(c,'#b2b9b3',1,-x,-186,-260,-151,260,-151,x,-186);
      for(const s of [-1,1]){
        c.save();c.scale(s,1);
        const slope=35/max(1,x-260);
        c.translate(275,-151-15*slope);c.transform(1,-slope,0,1,0,0);
        const length=max(50,x-303);
        box(c,'#7a7c7388',0,7,length,15,4);
        box(c,'#0b0c0d',0,8,length,11,4);
        for(let n=8;n<length-7;n+=14)box(c,'#343532',n,9,4,9);
        box(c,'#080808',-46,62,x,21);
        box(c,gradient(c,0,68,0,12,...metal),-46,68,x,12);
        box(c,accent,-46,80,x,1.6);
        c.setLineDash([5,4]);
        for(let j=0;j<2;j++)line(c,j?'#aaa594':'#090a0b',1.7,-20,55-j*1.4,x,55-j*1.4);
        c.restore();
        c.save();c.scale(s,1);vent(c);c.restore()
      }
    }
    // A deeply hooded gauge pack. Brushed outer lips catch daylight, while
    // the recessed black seals isolate the instrument glass from the fascia.
    polygon(c,'#060707',-275,1,-247,-131,-184,-177,184,-177,247,-131,275,1);
    polygon(c,gradient(c,0,-187,0,180,'#6c6c68','#303232','#0b0c0d','#1f201f'),-266,1,-239,-127,-180,-170,180,-170,239,-127,266,1);
    c.save();c.clip();finish(c,-270,-178,540,180);c.restore();
    polygon(c,'#050606',-230,1,-217,-117,-166,-151,166,-151,217,-117,230,1);
    line(c,'#93928b',1.5,-245,-128,-182,-174,182,-174,245,-128);
    line(c,'#090a0b',5,-203,-128,-162,-156,162,-156,203,-128);
    line(c,'#696961',1.6,-205,-128,-163,-155,163,-155,205,-128);
    for(const side of [-1,1]){
      bolt(c,side*219,-43,5);
      bolt(c,side*209,-123,4)
    }
    bezel(c,-124,-76,62,4);
    ring(c,-124,-76,53,1.3,'#b7b6aa',.79*PI,2.01*PI);
    ring(c,-124,-76,53,4.7,'#b44c31',2.01*PI,2.25*PI);
    for(let i=0;i<=32;i++){
      const a=PI*(.79+1.46*i/32),r=i%4?46:40;
      line(c,i>26?'#f59d78':'#dde0d5',i%4?1.4:3,-124+cos(a)*r,-76+sin(a)*r,-124+cos(a)*51,-76+sin(a)*51);
      if(!(i%4))label(c,i/4,-124+cos(a)*32,-76+sin(a)*32,10,'#e1e1d8')
    }
    label(c,'RPM × 1K',-124,-51,9,'#acb2ae');
    box(c,gradient(c,0,-141,0,130,...metal),-54,-141,133,130,8);
    box(c,gradient(c,0,-137,0,123,'#070909','#1a2120','#070c0a'),-51,-137,127,123,6);
    label(c,'km/h',14,-29,14,'#b6beb8');
    bezel(c,144,-76,52,5);
    label(c,'GEAR',144,-49,10,'#b8beb8');
    for(let i=0;i<12;i++)box(c,'#28302d',-44+i*9.6,-127,7,7,1);
    // A faint reflection with the same angle on all three glass covers.
    for(const [x,r] of [[-124,58],[144,48],[14,55]]){
      c.save();c.beginPath();c.arc(x,-76,r,0,T);c.clip();
      polygon(c,'#f5f0e411',x-r,-137,x+r,-137,x+r,-119,x-r,-66);
      polygon(c,'#f5f0e409',x-r,-63,x+r,-116,x+r,-106,x-r,-53);
      c.restore()
    }
  }
  function steering(c,handles,accent,fullRim){
    if(handles){
      for(const s of [-1,1]){
        c.save();c.scale(s,1);c.lineCap='round';c.lineJoin='round';
        line(c,'#0a101c',36,130,60,244,-29,336,-37,421,-42);
        line(c,'#8396ad',17,130,59,244,-31,336,-39,421,-44);
        line(c,'#deedf8',4,130,50,244,-38,336,-46,421,-51);
        line(c,'#171f2c',41,296,-37,420,-44);
        line(c,'#10151f',8,270,-66,315,-94,421,-85);
        line(c,'#92a8bc',3,270,-68,315,-96,421,-87);
        for(let i=0;i<12;i++)line(c,'#39424c',3,325+8*i,-55,326+8*i,-26);
        box(c,'#080d16',249,-68,51,69,11);
        box(c,s===1?'#983f34':accent,257,-59,31,19,4);
        line(c,'#dadbd75c',2,259,-57,283,-57);
        bolt(c,274,-23,5);bolt(c,339,-94,4);
        line(c,'#161817',6,247,-15,216,-18,195,12);
        c.restore()
      }
      return
    }
    if(fullRim){
      polygon(c,'#111313',-106,-54,-75,-88,75,-88,106,-54,76,71,0,107,-76,71);
      bezel(c,0,0,54,5);label(c,'GR',0,0,40,'#b7b4a7');
      for(let i=0;i<6;i++)bolt(c,cos(i*PI/3)*72,sin(i*PI/3)*72,5)
    }
    // A rounded leather cross-section with a grazing highlight along its
    // outer edge. Model the side perforations in rim coordinates so the grip,
    // seam and twelve-o'clock stripe all travel with the steering.
    const a=fullRim?0:PI*.97,b=fullRim?T:PI*2.03;
    const leatherEdge=c.createRadialGradient(0,0,302,0,0,355);
    for(const [f,col] of [[0,'#050505'],[.11,'#141414'],[.33,'#202221'],[.69,'#383936'],[.83,'#53544d'],[.93,'#242522'],[1,'#070808']])leatherEdge.addColorStop(f,col);
    ring(c,0,0,329,55,'#010202',a,b);
    ring(c,0,0,329,51,leatherEdge,a,b);
    c.save();c.beginPath();c.arc(0,0,354,a,b);c.arc(0,0,305,b,a,true);c.closePath();c.clip();
    finish(c,-356,-356,712,712);c.restore();
    ring(c,0,0,348,1.8,'#bab8ac63',a,b);
    ring(c,0,0,312,4,'#050505',a,b);
    c.setLineDash([5,4]);ring(c,0,0,313,2.1,accent,a,b);c.setLineDash([]);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      for(let row=0;row<4;row++){
        const radius=319+row*7;
        for(let i=0;i<39;i++){
          const phi=-.14-i*.021+(row%2)*.01;
          disc(c,cos(phi)*radius,sin(phi)*radius,1.7,'#0a0908bb')
        }
      }
      polygon(c,gradient(c,250,-125,0,100,'#393c3c','#111213','#020404'),82,-32,310,-118,326,-31,127,21);
      line(c,'#080808',15,130,-37,296,-95);
      line(c,'#868882',6,129,-36,298,-96);
      line(c,'#dedecf',1.5,129,-38,298,-98);
      polygon(c,'#1c1f1d',206,-67,273,-90,280,-50,212,-28);
      bolt(c,267,-56,5);bolt(c,219,-43,4);
      c.restore()
    }
    ring(c,0,0,329,53,'#0b0d0d',1.479*PI,1.521*PI);
    ring(c,0,0,329,51,gradient(c,0,-354,0,52,'#75522e','#ddc698','#b5965f','#6c5834','#211b18'),1.483*PI,1.517*PI)
  }
  function build(W,H,D,ride){
    const u=min(W/820,H/1050),scale=u*D;
    const offset=W<H*.93?min(H*.19,164,max(123,W*.34)):0;
    const accent=ride==='bus'?'#ab7c55':ride==='auto'?'#c0a87a':'#998c73';
    const trim=surface(W*D,H*D,c=>{c.scale(D,D);frame(c,W,H,u,ride,accent,offset)});
    const wheelH=offset?752:480;
    const wheel=surface(900*scale,wheelH*scale,c=>{
      c.scale(scale,scale);c.translate(450,375);steering(c,bars(ride),accent,!!offset)
    });
    const drop=surface(24,26,c=>{
      const lens=gradient(c,10,2,3,22,'#fffefec5','#8199a636','#d9e4e60a','#12222fc2','#c5dbe6bd');
      c.fillStyle=lens;c.beginPath();c.ellipse(12,13,9,10,0,0,T);c.fill();
      ring(c,12,13,8,1.25,'#dffaffb0',.15,2.2);
      ring(c,12,13,6,2.4,'#fffefee0',3.85,4.65)
    });
    // Beaded trails beyond the swept glass. Both side panes reuse this
    // texture, with angle and fall speed determined by the car's travel.
    const stream=surface(36,128,c=>{
      c.lineCap='round';
      const lip=gradient(c,12,0,12,111,'#9cb9cf00','#d6edf948','#cedeeaa2','#132636a6');
      c.strokeStyle=lip;c.lineWidth=4.2;c.beginPath();c.moveTo(5,0);
      c.bezierCurveTo(28,49,8,74,22,113);c.stroke();
      c.drawImage(drop,10,101,24,26);c.drawImage(drop,14,65,8,11)
    });
    const light=surface(256,96,g=>{
      const beam=g.createRadialGradient(128,28,2,128,28,125);
      beam.addColorStop(0,'#ffecc8');beam.addColorStop(.35,'#efe8d378');beam.addColorStop(1,'#ededd600');
      box(g,beam,0,0,256,96)
    });
    return {trim,wheel,wheelH,offset,drop,stream,light,ride,W,H,D,u}
  }
  function rain(c,run,{W,H,u,drop,stream,offset}){
    const moving=!reduce.matches,blades=!bike(run.ride);
    const wet=run.rain??.8,phase=(run.t*3.96+run.d*.018)%T;
    const sweep=.5-.5*cos(phase);
    const length=offset?min(1.21*W,.59*H):min(.444*W,.73*H),base=H-offset-128*u;
    c.save();
    if(moving){
      const motion=min(1,(run.v||0)/105);
      for(let i=0;i<26;i++){
        const age=(i*.7589+run.t*(.28+.053*(i%7)))%1,side=i%2?-1:1;
        const q=(i*.3824)%1;
        const x=W*(.5+side*(.274+.206*q+age*age*.064*motion));
        const y=H*(.028+(i*.2187)%1*.63)+age*age*(24-motion*47)*u;
        const size=(13+(i%5)*4)*u;
        c.globalAlpha=min(1,age*5,(1-age)*6)*(.28+.48*wet);
        c.drawImage(stream,x,y,size,size*(2.45+motion*1.8))
      }
    }
    for(const side of offset?[.925]:[.468,.944]){
      c.save();c.translate(W*side,base);
      // One rain bead is a cached sprite. Each bead only regrows after its
      // part of the glass has been swept by the last pass in either direction.
      for(let j=0;j<56;j++){
        const p=(j*.618+side)%1,angle=PI+.148+p*1.47;
        const r=(.24+.745*((j*.4231+side)%1))*length;
        const at=Math.acos(1-2*p);
        const elapsed=min((phase+T-at)%T,(phase+at)%T);
        const opacity=blades&&moving?min(1,elapsed*.91):.76;
        if(opacity<.12)continue;
        const size=(5+((j*.69)%1)*11)*u;
        c.globalAlpha=(.36+.61*wet)*opacity;
        c.drawImage(drop,r*cos(angle)-size/2,r*sin(angle)-size/2,size,size)
      }
      if(blades&&moving){
        const angle=PI+.148+sweep*1.47,back=phase<PI;
        const tail=back?max(PI+.148,angle-.38):min(PI+1.618,angle+.38);
        c.globalAlpha=.12+.21*wet;c.beginPath();
        for(let k=0;k<6;k++){
          const r=length*(.31+.136*k);
          c.moveTo(r*cos(angle),r*sin(angle));c.arc(0,0,r,angle,tail,back)
        }
        c.strokeStyle='#d0ebfa99';c.lineWidth=max(.72,u*1.4);c.stroke();
        c.globalAlpha=1;c.rotate(angle);
        const lip=back?1:-1;
        line(c,'#cedcec62',max(1.6,5*u),length*.24,lip*5*u,length*.79,lip*7*u,length,lip*6*u);
        c.lineCap='round';c.lineJoin='round';
        line(c,'#121b28',max(2,10*u),0,0,length*.46,14*u,length*.59,0);
        line(c,'#718093',max(.8,2*u),0,-3*u,length*.46,11*u,length*.59,-3*u);
        line(c,'#0a101b',max(2,8*u),length*.235,0,length,0);
        line(c,'#848683',max(.8,2*u),length*.25,-3*u,length*.99,-3*u);
        line(c,'#101212',max(1.3,4*u),length*.37,0,length*.44,7*u,length*.73,7*u,length*.82,0);
        disc(c,length*.59,1,max(2,6*u),'#303231')
      }
      c.restore()
    }
    c.restore()
  }
  function instruments(c,run){
    const speed=Math.round(run.v*3.6);
    const gear=min(7,Math.floor(speed/73)+1);
    const rpm=Gully.clamp(.23+.66*(speed-(gear-1)*73)/73+run.throttle*.09,0,1);
    const a=PI*(.79+1.46*rpm);
    const active=run.nitro||run.overdrive;
    // Preserve legibility at high speed without allowing wide fonts to
    // collide with the neighbouring dials.
    const night=run.weather==='Dusk'?(run.night??.45):0;
    c.textAlign='center';c.textBaseline='middle';
    c.font='650 61px system-ui, sans-serif';c.fillStyle=active?'#c1ece3':night>.68?'#ffd6a4':'#e6efe8';
    c.fillText(speed,12,-77,111);
    label(c,gear,144,-84,42,'#d8c1a0');
    const throttle=Gully.clamp(run.throttle||0,0,1);
    ring(c,144,-76,42,2.7,'#373a35',.79*PI,2.21*PI);
    if(throttle>.01)ring(c,144,-76,42,3,active?'#cee6df':'#a19a84',.79*PI,(.79+1.42*throttle)*PI);
    line(c,'#e47243',3.2,-124-cos(a)*10,-76-sin(a)*10,-124+cos(a)*51,-76+sin(a)*51);
    disc(c,-124,-76,7,'#070808');ring(c,-124,-76,5,2,'#979b95');
    const fill=active?12:Math.floor(run.fuel);
    for(let i=0;i<fill;i++)box(c,active?'#eae2c9':i>9?'#ddaf76':'#94bfb7',-44+i*9.6,-127,7,7)
  }
  function prepare(ride,W,H,D){
    // Keep only the selected vehicle at the same capped resolution as the live pane.
    D=min(D,1.5,Math.sqrt(1050000/max(1,W*H)));
    if(!art||art.ride!==ride||W!==art.W||H!==art.H||D!==art.D){
      art=build(W,H,D,ride);
      ctx=null
    }
    return D
  }
  function prime(ride,W,H,D){
    // Skip speculative allocations on phones and memory-constrained devices.
    // Leave the preference, visible canvas and HUD untouched until draw().
    if(!pane?.hidden||!ride||!W||!H)return;
    if(!enabled&&(W<900||!matchMedia('(pointer: fine)').matches||(window.navigator?.deviceMemory??8)<=4))return;
    prepare(ride,W,H,D)
  }
  function draw(run,W,H,D){
    if(!run){
      if(!pane.hidden)pane.hidden=true;
      return
    }
    D=prepare(run.ride,W,H,D);
    if(!ctx){
      const clearance=art.offset+Math.ceil((bars(run.ride)?187:241)*art.u);
      pane.parentElement?.style.setProperty('--driver-clearance',clearance+'px');
      pane.width=art.trim.width;pane.height=art.trim.height;
      ctx=pane.getContext('2d')
    }
    if(pane.hidden)pane.hidden=false;
    const c=ctx,{u,trim,wheel,wheelH,offset}=art;
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,pane.width,pane.height);
    if(run.weather==='Rain'||run.weather==='Monsoon'){
      c.setTransform(D,0,0,D,0,0);rain(c,run,art);c.setTransform(1,0,0,1,0,0)
    }
    c.drawImage(trim,0,0);
    c.setTransform(u*D,0,0,u*D,W*D*.5,(H-offset)*D);
    instruments(c,run);
    const handles=bars(run.ride);
    const steer=Gully.clamp(run.lean+.18*run.bend,-1,1);
    c.translate(0,handles?0:116);
    c.rotate(steer*(reduce.matches?.06:handles?.107:.58));
    c.drawImage(wheel,-450,-375,900,wheelH);
    // Light rolls over the interior as the road bends. Source-atop masks
    // illumination to cabin materials, keeping the road visible through glass.
    c.setTransform(D,0,0,D,0,0);c.globalCompositeOperation='source-atop';
    const shade=run.weather==='Dusk'?(run.night??.45):run.weather==='Rain'?(run.rain??.65):0;
    const depth=offset+250*u;
    if(shade>.02){
      c.globalAlpha=.19*shade;
      box(c,run.weather==='Rain'?'#101a23':'#281e15',0,H-depth,W,depth)
    }
    const travel=reduce.matches?0:.10*sin(run.d*.016)+.13*run.bend;
    c.globalAlpha=(1-.6*shade)*.128;
    c.drawImage(art.light,W*(.12+travel),H-depth,W*.83,depth);
    c.globalCompositeOperation='source-over';c.globalAlpha=1
  }
  window.RushCockpit={active,camera,draw,prime,toggle,enabled:()=>enabled};
})();
