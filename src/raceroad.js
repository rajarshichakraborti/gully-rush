/* Race scenery. All lane lines, walls and roadside props share the car camera. */
(() => {
  'use strict';
  const {surface}=arcadeArt;
  const {min,max,abs,floor,ceil}=Math;
  const cache=new Map();
  function asset(id,paint){
    if(!cache.has(id))cache.set(id,paint());
    return cache.get(id);
  }
  function mark(c,d,paint){
    c.fillStyle=paint;c.fill(new Path2D(d));
  }
  function lamp(s){
    return asset('lamp'+s,()=>surface(204,540,c=>{
      if(s<0){c.translate(204,0);c.scale(-1,1)}
      mark(c,'M165 540L168 100Q168 55 136 51L43 36L46 24L139 39Q180 44 180 93L186 540Z','#262d4b');
      mark(c,'M170 540L171 100Q171 56 148 49Q177 55 176 104L178 540Z','#edc17b');
      mark(c,'M8 10L96 19L100 37L4 28Z','#393855');
      mark(c,'M8 25L97 34L88 41L13 34Z','#fff4ae');
      mark(c,'M159 540V453H189V540Z','#302f49');
      for(let j=0;j<3;j++){
        c.fillStyle='#ffac16';c.fillRect(160,458+j*28,28,12);
      }
      mark(c,'M189 150L201 152L201 287L188 267Z','#e34543');
    }));
  }
  function board(dir,place){
    return asset(dir+'|'+place,()=>surface(392,208,c=>{
      const arrow=dir!==0;
      c.fillStyle='#27314e';c.fillRect(186,70,20,138);
      c.fillStyle='#ffe0a1';c.fillRect(188,70,5,138);
      c.fillStyle='#262644';c.fillRect(1,5,390,120);
      c.fillStyle=arrow?'#ffbc18':'#fff5d5';c.fillRect(4,0,384,118);
      c.fillStyle=arrow?'#332942':'#087464';c.fillRect(10,6,372,106);
      if(arrow){
        if(dir<0){c.translate(392,0);c.scale(-1,1)}
        for(let i=0;i<4;i++){
          c.save();c.translate(26+i*90,14);
          mark(c,'M0 0H39L78 45L39 90H0L39 45Z','#ffd323');c.restore();
        }
      }else{
        mark(c,'M22 58L50 24L78 58H61L61 94H39V58Z','#fff9e5');
        c.fillStyle='#fff9e5';c.font='900 42px Arial,sans-serif';
        c.textAlign='center';c.textBaseline='middle';c.fillText(place.toUpperCase(),226,61,281);
      }
    }));
  }
  function reduced(name){
    return asset(name,()=>{
      const img=roadSprite(name);
      return surface(360,Math.round(360*img.height/img.width),ctx=>ctx.drawImage(img,0,0,360,360*img.height/img.width));
    });
  }
  // Both cameras plant the same trees. A specimen is indexed by its world
  // position, never by the camera or current checkpoint, so branches don't
  // change species or jump when a sign comes into view.
  const planting=new Map();
  const gardens=/Cubbon|Hebbal Lake|Garden|Manyata|KIA|Agara|Park|IIT|JNU|Kartavya|India Gate|Maidan|Salt Lake|Lakes?|Eco Park|Victoria|Malleshwaram|Jayanagar|Gokulam/;
  const waterfront=/Marine|Sea Link|Worli|Point|Chowpatty|Bandra|Colaba/;
  function sample(city,index,side,name){
    const coastal=city==='Mumbai',bay=coastal&&waterfront.test(name||'');
    const belt=(index+96)%24,garden=gardens.test(name||'')||belt>=3&&belt<(city==='Bengaluru'?11:7);
    const district=(bay?4:city==='Delhi'?1:city==='Kolkata'?2:coastal?3:0)+(garden?5:0);
    const key=district*256+((index*2+(side>0?1:0))&255);
    if(planting.has(key))return planting.get(key);
    let seed=Math.imul(key+137,0x7f4a7c15)>>>0;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const mix=random();
    const kind=coastal?(mix<(bay?.87:.53)?'palm':mix<.91?'broad':'rain'):
      city==='Delhi'?(mix<.65?'broad':'rain'):
      city==='Kolkata'?(mix<.17?'palm':mix<.64?'rain':'broad'):
      mix<.06?'palm':mix<.68?'rain':'broad';
    const palm=kind==='palm',shade=kind==='rain';
    const height=(palm?9.4:shade?7.35:6.8)+random()*(garden?4.8:3.2);
    const width=Math.min(garden?13.4:11.8,height*(palm?.55:shade?1.32:.98));
    const plant={
      kind,height,width,garden,visible:garden||bay||random()>.38,paired:garden&&random()<.38,
      offset:1.85+random()*5.6,setback:7.81+random()*.65,flip:random()>.5?-1:1,
      lean:(random()-.5)*(palm?.19:.103),angle:(random()-.5)*.65,
      wired:!garden&&!bay&&(city==='Kolkata'||city==='Bengaluru'||(index&7)<3)
    };
    planting.set(key,plant);return plant
  }
  function photo(kind){
    const cv=window.RushCinema?.tree?.(kind);
    return cv?.width&&cv.height?cv:null
  }
  window.RushVerge={sample,photo};
  function block(id,city,evening){
    return asset((evening?"lit:":"")+city+id,()=>{
      const img=window.StreetArt?.shop(id,city,evening)||shopSprite(id,city);
      return surface(288,Math.round(img.height*.6),ctx=>ctx.drawImage(img,0,0,288,img.height*.6));
    });
  }
  function vertical(c,y,h,colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    for(let j=0;j<colors.length;j++)g.addColorStop(j/(colors.length-1),colors[j]);
    return g;
  }
  window.drawRaceRoad=function({c,W,H,Y,B,L,F,V,city,t,travel,run,sky,scale,px,py}){
    const blr=city==='Bengaluru',coast=city==='Mumbai',evening=run.weather==='Dusk';
    const roadTurn=d=>run.track?.bend(d)??run.bend;
    const viewMax=V+.025,wallMax=(H-Y)/(B-.058*H)+.035;
    // The city skyline is painted once by the main renderer.
    const drift=(px(0,0)-W/2)*.135;
    c.drawImage(sky,-W*.055+drift,0,W*1.11,Y+1);
    if(blr)blrMetro(c,W,H,Y,t);
    const art=window.StreetArt;
    if(coast&&art?.localTrain)art.localTrain(W,H,Y,matchMedia('(prefers-reduced-motion: reduce)').matches?0:t,
      (img,x,y,w,h)=>c.drawImage(img,x,y,w,h));
    c.fillStyle=vertical(c,Y,H-Y,coast||city==='Kolkata'?['#64cfea','#298daa','#3c3250']:['#abbeae','#758080','#3c3250']);c.fillRect(0,Y,W,H-Y+1);
    function quad(color,x1,y1,x2,y2,x3,y3,x4,y4){
      c.fillStyle=color;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);
      c.lineTo(x3,y3);c.lineTo(x4,y4);c.closePath();c.fill();
    }
    function stamp(img,x,y,w){
      if(x+w*.5<=0||x-w*.5>=W||w<2)return;
      const h=w*img.height/img.width;
      if(y-h<H)c.drawImage(img,x-w*.5,y-h,w,h);
    }
    // Receding shop walls are simple painted quads. Keep detailed signs on
    // street-facing façades without resampling each column of the texture.
    const step=23, first=floor(travel/step),rows=window.LocalStreets?.course(run,evening);
    for(let i=first+9;i>=first-1;i--){
      for(let s=-1;s<2;s+=2){
        const z=i*step-travel+(s>0?13:3);
        if(z<=-F*.65)continue;
        const k=scale(z),r=scale(z+step),j=i+23+(s>0?3:0);
        const id=(j+(coast?2:0))%6;
        const lane=2.19+(j%3)*.13;
        const x=px(lane*s,k),xf=px(lane*s,r);
        if(s>0?min(x,xf)>W:max(x,xf)<0)continue;
        // Give major sights a small paved forecourt. Otherwise the near,
        // solid side wall hides the entire facade from the Canvas camera.
        if(s<0&&(rows?.[i+1]?.special||rows?.[i+2]?.special)){
          const y=py(k)+.09*H*k,fy=py(r)+.09*H*r;
          quad(evening?'#563153':'#e6b485',0,fy,xf,fy,x,y,0,y);
          const grove=photo(coast?'palm':'broad')||reduced(coast?'palm':blr?'blossom':'tree');
          const garden=px(-4.28,r),size=min(1.68,2.8*grove.width/grove.height)*L*r;
          stamp(grove,garden,fy,.78*size);
          stamp(grove,garden-L*r,fy,size);
          quad('#176055',x,y,xf,fy,xf,fy-r*H*.09,x,y-k*H*.09);
          quad(evening?'#508747':'#98d64b',x,y-k*H*.09,xf,fy-r*H*.09,xf,fy-r*H*.12,x,y-k*H*.12);
          continue
        }
        const address=rows?.[i],landmark=s<0&&address?.special;
        const local=landmark||(j%4===1||j%7===3?address?.front:null);
        const w=min(.47*H,1.66*L)*(landmark?1.52:local?1.2:j%3===0?1.15:1);
        const img=local||block(id,city,evening),ht=w*(img.height-68)/img.width;
        const y=py(k)+.09*H*k,fy=py(r)+.09*H*r;
        const roof=y-k*ht,fr=fy-r*ht;
        const tone=['#c95f4d','#40888e','#d6894e','#c15267','#537ab2','#cb7761'][id];
        if(x>-W*2&&x<W*3){
          quad(evening?'#373054':tone,x,roof,xf,fr,xf,fy,x,y);
          quad('#ffe3a9',x,roof,xf,fr,xf,fr+r*ht*.025,x,roof+k*ht*.025);
          if(i<first+4){
            for(let a=.18;a<.7;a+=.235){
              const y0=roof+k*ht*a,y1=fr+r*ht*a;
              quad('#29244885',x,y0,xf,y1,xf,y1+r*ht*.112,x,y0+k*ht*.112);
            }
          }
        }
        stamp(img,x+s*w*k*.5,y,k*w);
      }
    }
    // A continuous green verge interleaved with tabebuias, palms and lamps.
    const lampStep=23,base=floor(travel/lampStep);
    for(let i=base+7;i>=base-1;i--){
      for(let s=-1;s<=1;s+=2){
        const z=i*lampStep-travel+(s>0?11:1),j=i+28+(s>0?3:0);
        if(run.gaps?.some(g=>z+travel>g-64&&z+travel<g+104))continue;
        if(z>-F*.53){
          const k=scale(z),x=px(1.78*s,k),y=py(k);
          const entry=rows?.[i],plant=sample(city,i,s,entry?.name);
          const sight=s<0&&(entry?.special||rows?.[i+1]?.special||rows?.[i+2]?.special);
          if(evening&&art?.cart&&j%2===0&&!sight)stamp(art.cart(city,j%4===0?1:0),px(s*2.23,k),y,1.07*L*k);
          else if(!sight&&plant.visible){
            const {kind,width,height,flip,lean}=plant;
            const img=photo(kind),u=scale(z+plant.offset);
            const fallback=kind==='palm'?'palm':blr&&j%3===0?'blossom':'tree';
            const w=(img?min(width,height*img.width/img.height):4.85)*u*L/3.65;
            const tx=px(s*plant.setback/3.65,u),ty=py(u)-.044*L*u;
            if(img){
              c.save();c.translate(tx,ty);c.rotate(-lean);c.scale(flip,1);
              c.drawImage(img,-w*.5,-w*img.height/img.width,w,w*img.height/img.width);
              c.restore()
            }else stamp(reduced(fallback),tx,ty,w)
          }
          if(evening&&s<0&&j%4===0&&!(city==='Kolkata'&&j%9===4)&&art?.lanterns)stamp(art.lanterns(city),px(0,k),y-1.64*L*k,4.44*L*k);
          if(art?.feature){
            const key=blr&&j%9===0?'works':city==='Kolkata'&&s<0&&j%12===0?'tram':
              city==='Delhi'&&j%12===0?'chhatri':'';
            if(key)stamp(art.feature(key),px(s*(key==='tram'?2.17:2.41),k),y,k*L*(key==='tram'?.82:key==='works'?1.34:1.15));
            if(city==='Kolkata'&&s<0&&j%9===4)stamp(art.feature('toran'),px(0,k),y-1.72*L*k,4.29*L*k)
          }
          const lw=min(.164*H,.56*L)*k;
          stamp(lamp(s),x-s*lw*.35,y,lw);
        }
        const zz=z+10;
        if(zz<-F*.4)continue;
        const bend=roadTurn(i*lampStep+18),turn=abs(bend)>.20?Math.sign(bend):0;
        const isArrow=turn&&s===-turn;
        if(isArrow||j%5===0){
          const k=scale(zz),width=(isArrow?.60:1.08)*L*k;
          const native=!isArrow&&window.LocalStreets?.sign(rows?.[floor((i*lampStep+18)/step)]?.name||run.locality||city);
          const bx=px(1.69*s,k)+s*width*.36,by=py(k)-H*.038*k;
          if(native){
            c.fillStyle='#27314e';c.fillRect(bx-width*.018,by-width*.25,width*.036,width*.25);
            stamp(native,bx,by-width*.2,width)
          }else stamp(board(isArrow?turn:0,isArrow?'':(run.locality||city)),bx,by,width);
        }
      }
    }
    // Sample at equal intervals in screen space, so turns stay continuous
    // for both the distant vanishing point and the near shoulder.
    const N=26;
    function strip(color,a,b,top=0,bottom=0,end=viewMax){
      c.fillStyle=color;c.beginPath();
      for(let i=0;i<=N;i++){
        const k=end*i/N;c.lineTo(px(a,k),py(k)-top*k);
      }
      for(let i=N;i>=0;i--){
        const k=end*i/N;c.lineTo(px(b,k),py(k)-bottom*k);
      }
      c.closePath();c.fill();
    }
    function patch(col,a,b,k,r){
      quad(col,px(a,k),py(k),px(b,k),py(k),px(b,r),py(r),px(a,r),py(r));
    }
    const pavement=evening?['#956175','#403654','#292744','#25243e']:
      run.weather==='Rain'?['#99afbc','#556c83','#3b5368','#26354e']:['#af8e84','#615c6b','#43475d','#363a50'];
    strip(vertical(c,Y,H-Y,pavement),-1.64,1.64);
    if(evening)for(const s of [-1,1]){
      strip('#cf576b59',s*1.28,s*1.41);
      strip('#44aede4d',s*1.16,s*1.28)
    }
    for(let s=-1;s<=1;s+=2){
      strip('#58404723',s*.51,s*1.52);
      strip('#36304644',s*1.48,s*1.62);
      for(let lane=.26;lane<1.42;lane+=.52)strip('#1f23411c',s*lane,s*(lane+.105));
      strip('#ffedac',s*1.445,s*1.47);
    }
    if(run.weather==='Rain')for(let s=-1;s<=1;s+=2){
      const step=49.5;
      for(let n=floor(travel/step);n<=floor(travel/step)+5;n++){
        const d=n*step+(s===1?37:14)-travel,a=min(viewMax,scale(d)),b=min(viewMax,scale(d+5.7));
        if(a===b)continue;
        patch('#7297b75e',s*.99,s*1.35,a,b);patch('#b6d3e85e',s*1.07,s*1.16,a,b)
      }
    }
    const stride=11,limit=travel+230;
    c.beginPath();
    for(let d=floor((travel-F)/stride)*stride;d<limit;d+=stride){
      const k=min(viewMax,scale(d-travel)),r=min(viewMax,scale(d-travel+stride*.53));
      if(k===r)continue;
      for(let s=-1;s<=1;s+=2){
        const a=s*.478,b=s*.522;
        c.moveTo(px(a,k),py(k));c.lineTo(px(b,k),py(k));c.lineTo(px(b,r),py(r));c.lineTo(px(a,r),py(r));c.closePath();
      }
    }
    c.fillStyle='#fff8e2';c.fill();
    if(run.floods?.length||run.roadblocks?.length)art?.laneMarks?.(run,(ink,h,l,a,r,b,m,u,n,d)=>{
      const ka=min(viewMax,scale(a)),kb=min(viewMax,scale(b)),ku=min(viewMax,scale(u)),kd=min(viewMax,scale(d));
      if(ka===viewMax&&kb===viewMax&&ku===viewMax&&kd===viewMax)return;
      quad('#'+ink.toString(16).padStart(6,'0'),px(l,ka),py(ka),px(r,kb),py(kb),px(n,kd),py(kd),px(m,ku),py(ku));
    });
    // Short shadows stay near the shoulder.
    for(let i=first;i<first+4;i++){
      const z=i*step-travel+6,k=min(viewMax,scale(z)),r=min(viewMax,scale(z+.32));
      if(k<=r)continue;
      const s=i%2?1:-1;
      quad('#3023482b',px(s*1.58,k),py(k),px(s*.67,r),py(r),px(s*.97,scale(z+1.8)),py(scale(z+1.8)),px(s*1.58,scale(z+4.2)),py(scale(z+4.2)));
    }
    const ht=.055*H,edge=1.58;
    for(let s=-1;s<=1;s+=2){
      const a=s*edge,b=s*1.72;
      strip('#2d2a3d',a,a,0,ht,wallMax);
      strip('#ffd569',a,b,ht,ht,wallMax);
      const pitch=9;
      for(let d=floor((travel-F)/(pitch*2))*pitch*2;d<limit;d+=pitch*2){
        const k=min(wallMax,scale(d-travel)),r=min(wallMax,scale(d-travel+pitch));
        if(k<=r)continue;
        const x=px(a,k),xf=px(a,r),y=py(k),fy=py(r);
        if((x<0&&xf<0)||(x>W&&xf>W))continue;
        quad('#414156',x,y,x,y-ht*k,xf,fy-ht*r,xf,fy);
        quad('#e9b247',x,y-ht*k,px(b,k),y-ht*k,px(b,r),fy-ht*r,xf,fy-ht*r);
      }
      strip('#29263e',a,a,0,ht*.075,wallMax);
      strip('#ffdf80',a,a,ht*.94,ht,wallMax);
    }
    c.fillStyle=vertical(c,Y-.05*H,H*.18,['#ffdfad00','#ffda9e66','#ffdcb000']);
    c.fillRect(0,Y-.05*H,W,.18*H);
  };
})();
