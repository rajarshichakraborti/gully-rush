/* Gully Rush city art. The exported canvas textures are immutable and shared
   across the chase camera, split screen and the raster fallback. */
(() => {
  'use strict';
  const {surface}=arcadeArt;
  const cache=new Map();
  const ink='#182340',paper='#fff9d9',gold='#ffcb30';
  function asset(id,w,h,paint){
    if(!cache.has(id))cache.set(id,surface(w,h,paint));
    return cache.get(id)
  }
  const names={
    Bengaluru:[['ಫಿಲ್ಟರ್ ಕಾಫಿ','FILTER COFFEE'],['ದರ್ಶಿನಿ','DARSHINI'],['ಇಡ್ಲಿ','IDLI'],['ಬೇಕರಿ','BAKERY'],['ದೋಸೆ','DOSE'],['ಹೂವು','FLOWERS']],
    Mumbai:[['वडा पाव','VADA PAV'],['इराणी कॅफे','IRANI CAFE'],['चहा','CUTTING CHAI'],['बेकरी','BAKERY'],['मिसळ','MISAL'],['भेळपुरी','BHEL PURI']],
    Kolkata:[['চা','CHA'],['মিষ্টি','MISHTI'],['কাঠি রোল','KATHI ROLLS'],['বই','BOOK HOUSE'],['ফুচকা','PHUCHKA'],['সিঙাড়া','SINGARA']],
    Delhi:[['पराठे','PARATHA'],['चाट','CHAAT'],['मोटर्स','MOTORS'],['कुल्फी','KULFI'],['छोले भटूरे','CHOLE BHATURE'],['ढाबा','DHABA']]
  };
  const hues={Bengaluru:['#035f57','#b92544'],Mumbai:['#1362b5','#b23130'],Kolkata:['#9c2548','#00695e'],Delhi:['#92382a','#244484']};
  function shop(id,city,evening=false){
    const base=shopSprite(id,city);
    if(!names[city])return base;
    return asset((evening?'lit':'shop')+city+id,base.width,base.height,g=>{
      const w=base.width,h=base.height,y=h-281,colors=hues[city];
      g.drawImage(base,0,0);
      if(evening){
        // Work only inside the existing silhouette. The rooftop water tanks
        // and aerials keep their transparent edges against the changing sky.
        g.globalCompositeOperation='source-atop';
        g.fillStyle='#171542b9';g.fillRect(0,0,w,h);
        g.globalCompositeOperation='source-over';
        for(let level=0;level<(h>850?3:2);level++){
          const n=id+level,yy=157+level*185;
          const panes=n%3===0?[[49,32,88,100],[196,32,88,100],[343,32,88,100]]:
            n%2?[[238,30,100,120],[349,30,87,120],[48,37,90,91]]:
            [[50,30,100,120],[161,30,87,120],[340,37,90,91]];
          for(const [i,[x,y0,a,b]] of panes.entries()){
            if((n+i)%3===1)continue;
            const y1=yy+y0,tone=(n+i)%3?'#84e9ff':'#ffb046';
            const light=g.createLinearGradient(0,y1,0,y1+b);
            light.addColorStop(0,'#fff5bd');light.addColorStop(.6,tone);
            light.addColorStop(1,'#fc716c26');
            g.fillStyle=light;g.fillRect(x+2,y1+1,a-4,b-12);
            g.fillStyle='#3b275b';g.fillRect(x+a/2-2,y1,5,b-10);g.fillRect(x,y1+22,a,5);
            g.fillRect(x+4,y1+b-31,a-10,4);
            for(let k=0;k<5;k++)g.fillRect(x+5+k*(a-13)/5,y1+b-30,3,30)
          }
          g.fillStyle=n%2?'#fa7769':'#26d2dc';g.fillRect(9,yy+173,w-18,3)
        }
        g.fillStyle='#ff9a2b65';g.fillRect(16,y+97,w-32,171);
        for(let x=18;x<w-10;x+=30)bulb(g,x,y+128,5,'#ff9817')
      }
      const [local,english]=names[city][id];
      g.fillStyle=colors[id%2];g.fillRect(6,y,w-12,80);
      g.fillStyle=paper;g.fillRect(10,y+3,w-20,3);g.fillRect(10,y+74,w-20,3);
      g.fillStyle=gold;g.fillRect(227,y+14,3,52);
      g.textAlign='center';g.textBaseline='middle';g.fillStyle=paper;
      g.font='900 46px system-ui, sans-serif';g.fillText(local,118,y+43,199);
      g.font='900 39px "Arial Black",system-ui,sans-serif';g.fillText(english,353,y+43,216);
       // Original city-culture banner on the existing shop facade, cached
       // with the texture in both the Three.js and raster renderers.
       const poster=window.RushCulture?.poster(city,id,evening);
       if(poster){
         g.fillStyle='#15213b';g.fillRect(20,y+83,w-40,34);
         g.fillStyle=gold;g.fillRect(24,y+86,w-48,2);
         g.fillStyle=paper;g.font='900 23px system-ui,sans-serif';
         g.fillText(poster,w/2,y+101,w-58)
       }
      // Painted, city-specific balcony textiles.
      const offset=h>850?2:1;
      for(let j=0;j<offset;j++){
        const x=62+((j+id)%2)*240;
        const yy=307+185*j;
        g.fillStyle='#20163442';g.fillRect(x+4,yy+5,74,42);
        g.fillStyle=colors[(id+j)%2];g.fillRect(x,yy,74,42);
        g.fillStyle=gold;g.fillRect(x,yy+33,74,3);g.fillRect(x+7,yy,3,42);
        for(let k=0;k<4;k++)g.fillRect(x+17+k*14,yy+14,5,5)
      }
    })
  }
  const marketTones={
    Bengaluru:['#19e0cd','#ff6582',0,4],Kolkata:['#ff4169','#ffc831',4,2],
    Delhi:['#ff8739','#e04087',1,0],Mumbai:['#42bfff','#ff7e29',0,5]
  };
  function bulb(g,x,y,r,col){
    const halo=g.createRadialGradient(x,y,0,x,y,r*4);
    halo.addColorStop(0,'#fffade');halo.addColorStop(.22,col);
    halo.addColorStop(.46,col+'80');halo.addColorStop(1,col+'00');
    g.fillStyle=halo;g.fillRect(x-4*r,y-4*r,8*r,8*r);
    g.beginPath();g.arc(x,y,r*.72,0,Math.PI*2);g.fillStyle='#fffed9';g.fill()
  }
  // A strand of paper lamps strung between storefronts. The bulbs, tassels
  // and their light are all baked into a single reusable billboard per city.
  function lanterns(city){
    return asset('festoon'+city,768,160,g=>{
      const tones=marketTones[city]||marketTones.Bengaluru;
      g.lineWidth=4;g.strokeStyle='#1d183e';g.beginPath();
      for(let i=0;i<=48;i++)g.lineTo(16*i,6+70*Math.sin(i*Math.PI/48));
      g.stroke();
      for(let j=1;j<32;j++){
        const x=j*24,y=6+70*Math.sin(j*Math.PI/32),col=tones[(j/4)%2|0];
        if(j%4){bulb(g,x,y+5,4,'#ffb93a');continue}
        g.fillStyle='#30152d';g.fillRect(x-2,y,4,15);
        g.fillStyle=gold;g.fillRect(x-2,y+43,4,16);
        bulb(g,x,y+27,13,col);
        g.fillStyle=col;g.beginPath();g.moveTo(x,y+8);g.lineTo(x+16,y+27);g.lineTo(x,y+48);g.lineTo(x-16,y+27);g.closePath();g.fill();
        g.fillStyle='#ffed95';g.fillRect(x-3,y+17,6,20);
        g.fillStyle='#fff';g.fillRect(x-10,y+25,20,4)
      }
    })
  }
  function cart(city,variant){
    return asset('cart'+city+variant,352,326,g=>{
      const tones=marketTones[city]||marketTones.Bengaluru;
      const [local,english]=(names[city]||names.Bengaluru)[tones[2+variant]];
      const accent=tones[variant],box=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
      const disc=(color,x,y,r)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
      for(const x of [80,272]){
        disc('#101632',x,289,36);disc('#8d9cba',x,289,26);disc('#242142',x,289,21);
        disc('#ffcf60',x,289,7);box(ink,x-4,61,8,154)
      }
      box('#381d36',32,200,288,79);box(accent,36,211,280,61);
      box('#251941',39,218,274,49);
      g.textBaseline='middle';g.textAlign='center';
      g.font='900 31px system-ui,sans-serif';g.fillStyle=paper;g.fillText(english,176,242,250);
      // Glass cabinet, a stack of kulhads and a vendor behind the counter.
      box('#4a3562',39,137,110,63);box('#9be6e8',45,144,98,51);
      for(let i=0;i<5;i++)for(let j=0;j<2;j++)disc(j?'#e65919':'#ff9728',54+20*i,187-j*19,10);
      box('#f08c2b',180,143,73,50);disc('#804029',216,124,26);
      disc('#181638',215,111,25);box('#f2a784',196,121,41,16);
      box('#40223c',201,125,5,5);box('#40223c',224,125,5,5);
      box('#fce8b9',197,157,39,39);box('#292752',168,173,85,28);
      box('#ef9149',173,173,75,9);
      for(let i=0;i<4;i++)box(i%2?'#d16848':'#ffce8b',269,185-12*i,22,13);
      box(ink,24,190,304,18);box('#fff0bf',29,190,294,6);
      // Fabric awning with scalloped lower edge and hanging incandescent lamps.
      for(let j=0;j<9;j++){
        const x=16+j*35;
        box(j%2?accent:paper,x,55,35,28);disc(j%2?accent:paper,x+17,81,17)
      }
      box(ink,38,3,276,58);box(accent,44,8,264,46);box('#291932',48,12,256,38);
      g.fillStyle=paper;g.font='900 28px system-ui,sans-serif';g.fillText(local,176,32,230);
      for(const x of [50,116,307])bulb(g,x,104,11,'#ff9d28')
    })
  }
  function obstacle(kind){
    const cow=kind==='cow',gate=kind==='barrier',police=kind==='police';
    if(!cow&&!gate&&!police&&kind!=='wrongway')return null;
    return asset(kind,360,gate?197:265,g=>{
      g.lineJoin='round';g.lineCap='round';
      const path=(d,color,stroke,l=5)=>{
        const p=new Path2D(d);if(color){g.fillStyle=color;g.fill(p)}
        if(stroke){g.lineWidth=l;g.strokeStyle=stroke;g.stroke(p)}
      };
      const box=(x,y,w,h,r,color,stroke,l=5)=>{
        g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill();
        if(stroke){g.strokeStyle=stroke;g.lineWidth=l;g.stroke()}
      };
      if(cow){
        // Grey zebu, ochre saddle marking, curved horns and a brass bell.
        path('M299 97 Q339 94 332 165 Q329 192 341 205',null,ink,8);
        path('M341 182Q333 200 348 210Q356 187 341 182','#674336',ink,3);
        for(const x of [130,166,257,288]){
          path('M'+x+' 143l24 -1 -9 99 6 12 -25 0 4 -22Z',x===130||x===288?'#ffedcb':'#c08d6f',ink);
          box(x-5,242,26,15,4,ink)
        }
        path('M64 99 C91 82 103 34 136 43 Q155 45 169 71 Q221 74 272 69 C326 61 336 120 310 158 Q291 182 262 164 Q223 203 152 176 Q134 201 104 183 L72 151Z','#ffefce',ink,6);
        path('M195 78 Q190 127 222 111 Q246 90 261 128 Q275 149 298 133 Q314 119 310 91 Q299 68 271 72Z','#b36133');
        path('M151 158Q203 184 256 149L253 164Q223 196 153 171Z','#d59562');
        path('M129 78L110 159',null,'#d82d2d',11);box(96,154,29,29,9,gold,ink,4);
        path('M42 68Q18 49 31 12Q38 43 63 46L97 42Q118 44 127 7Q147 41 113 65Z','#91634b',ink);
        path('M50 71Q16 44 6 75Q13 100 45 89 M102 61 Q137 40 149 75Q124 90 99 83','#f2ae76',ink);
        path('M42 126 L31 78Q31 37 75 41Q123 44 108 94L88 143Z',paper,ink);
        path('M74 42L68 84L91 100Q134 50 74 42','#bd642a');
        box(38,111,60,39,16,'#e19a78',ink);
        for(const x of [45,88]){box(x,74,9,13,5,ink);box(x===45?50:77,123,9,8,4,ink)}
        box(58,48,12,22,5,'#e54224');
        return
      }
      if(gate){
        for(const x of [22,298]){
          box(x,3,31,177,6,gold,ink);box(x-14,168,62,23,5,'#454f6d',ink);
          box(x-5,3,41,27,8,'#f44120',ink);box(x+2,8,16,7,3,paper)
        }
        box(4,33,352,99,4,'#ffb21d',ink,7);
        for(let j=0;j<5;j++)path('M'+(11+68*j)+' 42h29l34 81h-31Z',ink);
        box(67,47,226,69,4,'#c91929',paper,4);
        g.textAlign='center';g.font='900 57px system-ui';g.fillStyle=paper;g.fillText('STOP',180,101);return
      }
      const color=police?'#f6f2d9':'#fb5147',shade=police?'#91adc3':'#ab2733';
      for(const x of [23,280])box(x,177,57,82,10,'#262940',ink);
      for(const x of [5,305])box(x,80,50,30,9,color,ink);
      path('M22 123L52 49Q57 28 87 28H273Q303 28 308 49L338 123L346 214H14Z',color,ink,7);
      path('M47 112L70 49H288L311 112Z','#25486b',ink);
      path('M52 106L74 53H265L183 103Z','#427da1');
      path('M88 97L153 54H187L119 97Z','#76b7cf');
      box(13,122,334,110,16,shade,ink,6);box(19,118,322,68,12,color);
      box(81,135,198,60,11,ink);
      for(const y of [146,159,172])box(87,y,186,5,2,'#597696');
      box(12,200,336,33,8,'#344663',ink,5);box(126,201,108,29,3,gold,ink,4);
      for(const x of [28,269]){box(x,134,63,44,10,'#fffdeb',ink);box(x+6,141,51,14,5,'#fff9a8');box(x+10,207,41,11,4,'#ff9e2e')}
      if(police){
        box(103,6,154,25,4,'#163571',ink);box(106,7,60,22,4,'#ff2638');box(166,7,28,22,2,paper);box(194,7,60,22,4,'#1ea5ff');
        box(97,98,166,40,5,'#06357b',paper,3);g.font='900 32px system-ui';g.fillStyle=paper;g.textAlign='center';g.fillText('POLICE',180,129)
      }else{box(112,1,136,15,5,ink);box(120,5,120,8,3,'#ffb402');box(162,146,36,25,7,'#d0e5ee')}
    })
  }
  const obstacleW=kind=>kind==='barrier'?3.02:kind==='cow'?2.38:2.5;
  function wash(mode){
    return asset('wash'+mode,448,320,g=>{
      const fog=mode==='Fog',dusk=mode==='Dusk';
      if(mode==='boost'||mode==='close'||mode==='chase'){
        const rgb=mode==='boost'?'78,228,255':mode==='chase'?'244,46,80':'255,187,44';
        const a=g.createLinearGradient(0,0,448,0);
        for(const [f,v] of [[0,.5],[.065,.19],[.24,0],[.76,0],[.935,.19],[1,.5]]){
          a.addColorStop(f,mode==='chase'&&f>.5?'rgba(20,135,255,'+v+')':'rgba('+rgb+','+v+')')
        }
        g.fillStyle=a;g.fillRect(0,0,448,320);return
      }
      const a=g.createLinearGradient(0,0,0,320);
      const stops=mode==='Night'?['#040929db','#120e4138','#230e3026','#090e2144']:fog?['#a9bfd072','#f1f3ed89','#c5dafa27','#e1e3ef0b']:dusk?['#450e586a','#ff6a2b22','#a9214924','#3612414a']:['#0923567f','#21579447','#25397136','#12224835'];
      stops.forEach((s,i)=>a.addColorStop([0,.31,.64,1][i],s));g.fillStyle=a;g.fillRect(0,0,448,320)
    })
  }
  // Keep rain density independent of frame rate. Use one repeating texture,
  // never a fresh canvas or per-droplet GPU submission on the race thread.
  function rain(){
    return asset('rain',512,512,g=>{
      let seed=823;const r=()=>((seed=seed*16807%2147483647)/2147483647);
      for(let i=0;i<86;i++){
        const x=8+r()*500,y=4+r()*467,len=11+28*r();
        const haze=g.createLinearGradient(x,y,x-6,y+len);
        haze.addColorStop(0,'#d1f4ff00');haze.addColorStop(1,'#e2f8ffae');
        g.strokeStyle=haze;g.lineWidth=.82+r();g.beginPath();g.moveTo(x,y);g.lineTo(x-len*.17,y+len);g.stroke()
      }
    })
  }
  // Make a fresh hero colour buffer once per paint selection. Material and
  // bodywork templates belong to all racers, so leave their colours alone.
  const pigments={
    sport:[0xf23019,0xff3020],delivery:[0xff5514,0xff4216,0xff490d,0xe9320c,0xff6516,0xff6a14],electric:[0x00dce9,0x094775,0x051f42],rapido:[0xffc300,0xffcb0a,0xffd00d],splendor:[0x151d30,0x243047,0x161e35],scooter:[0x00c6b5,0x1758e7,0x009f9a],
    car:[0xffba05,0xed7607,0xffed67],auto:[0x04b962,0x006b51,0xffb800],erickshaw:[0x00bff7,0xff3340,0x116ec8],bus:[0x116ec8,0x07539d,0x0ae4ea]
  };
  function livery(model,kind,variant,color){
    if(!color&&!model.userData.tint)return;
    if(color===model.userData.tint)return;
    const T=THREE,k=kind==='bike'?variant:kind;
    const palette=(pigments[k]||[]).map(v=>new T.Color(v)),paint=new T.Color();
    if(color)paint.set(color);
    model.traverse(m=>{
      if(!m.isMesh||!m.geometry.attributes.color)return;
      if(!m.userData.stock){
        m.userData.stock=m.geometry.attributes.color;
        m.geometry=m.geometry.clone()
      }
      const base=m.userData.stock,ink=m.geometry.attributes.color;ink.array.set(base.array);
      if(color)for(let i=0;i<base.count;i++){
        const r=base.getX(i),g=base.getY(i),b=base.getZ(i);
        if(palette.some(c=>Math.abs(r-c.r)+Math.abs(g-c.g)+Math.abs(b-c.b)<.00001)){
          const lum=.33+.67*Math.max(r,g,b);
          ink.setXYZ(i,paint.r*lum,paint.g*lum,paint.b*lum)
        }
      }
      ink.needsUpdate=true
    });
    model.userData.tint=color
  }
  // Repaint just the saturated bodywork and jersey on the Canvas fallback.
  // Preserve the sign lettering, chrome and outlines. Cache the current
  // selection per sprite, and never sample the screen during gameplay.
  const tinted=new WeakMap();
  function paintSprite(img,color){
    if(!/^#[0-9a-f]{6}$/i.test(color))return img;
    const last=tinted.get(img);if(last?.color===color)return last.canvas;
    const w=320,h=Math.round(img.height*w/img.width);
    const canvas=surface(w,h,g=>{
      g.drawImage(img,0,0,w,h);
      const pixels=g.getImageData(0,0,w,h);
      if(!pixels)return;
      const d=pixels.data,rgb=parseInt(color.slice(1),16);
      const red=rgb>>16,green=(rgb>>8)&255,blue=rgb&255;
      for(let i=0;i<d.length;i+=4){
        if(!d[i+3])continue;
        const hi=Math.max(d[i],d[i+1],d[i+2]),lo=Math.min(d[i],d[i+1],d[i+2]);
        if(hi<96||hi-lo<64)continue;
        const lum=(hi-lo)/255;
        d[i]=lo+red*lum;d[i+1]=lo+green*lum;d[i+2]=lo+blue*lum
      }
      g.putImageData(pixels,0,0)
    });
    tinted.set(img,{color,canvas});
    return canvas
  }
  // The plate is private to the local rider. Keep a single last-used canvas
  // so testing new registrations cannot accumulate textures across races.
  const defaultPlate=city=>({Bengaluru:'KA',Kolkata:'WB',Mumbai:'MH',Delhi:'DL'}[city]||'KA')+'-RUSH';
  let registration,plateImage;
  function plate(text){
    if(typeof text!=='string'||!/^[A-Z0-9-]{1,8}$/.test(text))return null;
    if(text!==registration){
      registration=text;
      plateImage=surface(300,78,g=>{
        g.fillStyle='#101933';g.fillRect(0,0,300,78);
        g.fillStyle='#ffda39';g.fillRect(5,5,290,68);
        g.fillStyle='#265cc9';g.fillRect(6,6,14,66);
        g.textAlign='center';g.textBaseline='middle';
        g.fillStyle='#131835';g.font='900 62px Arial, sans-serif';
        g.fillText(text,155,43,258)
      })
    }
    return plateImage
  }
  // Each signature is a static cutout made once per session. Traffic and
  // architecture share depth testing and pass the camera at their own speed.
  function feature(key){
    const wide=key==='toran'||key==='local';
    const dims=key==='taxi'?[350,248]:wide?[1024,180]:[340,600];
    return asset('scene-'+key,dims[0],dims[1],g=>{
      g.lineCap='round';g.lineJoin='round';
      const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
      const path=(fill,stroke,l,d)=>{
        const p=new Path2D(d);
        if(fill){g.fillStyle=fill;g.fill(p)}
        if(stroke){g.lineWidth=l;g.strokeStyle=stroke;g.stroke(p)}
      };
      const circle=(col,x,y,r)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=col;g.fill()};
      const lettering=(str,x,y,sz,width,color=paper)=>{
        g.fillStyle=color;g.font='900 '+sz+'px system-ui,sans-serif';g.textAlign='center';g.fillText(str,x,y,width)
      };
      if(key==='taxi'){
        // An old yellow cab with a hand-painted blue waist stripe.
        g.drawImage(roadSprite('taxi'),0,0);
        path('#ffbf00',ink,5,'M24 156Q23 111 53 109H297Q329 111 326 156L323 196H27Z');
        rect('#1a4da3',28,131,294,12);rect('#4184df',28,131,294,3);
        for(const x of [49,300]){
          circle(ink,x,164,23);circle('#de3326',x,164,18);circle('#ff7850',x-4,160,10);
          rect(paper,x-11,176,22,6)
        }
        rect(ink,105,148,140,40);rect('#ffdb34',109,152,132,32);
        lettering('WB 04 5581',175,176,21,121,ink);
        path('#ffe359',ink,3,'M122 133L147 118H203L228 133Z');
        return
      }
      if(key==='local'){
        // Mumbai suburban local. The train moves on a lower, separate
        // commuter line, keeping the cable-stayed bridge in the distance.
        for(let i=0;i<2;i++){
          const x=i*512;
          rect(ink,x+1,58,510,107);rect('#c5cee4',x+6,62,500,96);
          rect('#fff7db',x+6,68,500,70);rect('#b63671',x+6,114,500,31);
          rect('#f285af',x+6,115,500,5);
          for(let j=0;j<12;j++){
            const lx=x+13+j*40;
            if(j%4===0){
              rect('#36445e',lx,75,33,80);
              rect('#162f46',lx+3,79,27,74);
              rect('#ffdb8a',lx+4,80,25,12)
            }else{
              rect('#15284c',lx,78,35,33);rect('#ffca75',lx+3,81,29,23);
              rect('#744254',lx+9,91,6,14);rect('#593d57',lx+21,93,8,11)
            }
          }
          for(const u of [65,417]){
            rect(ink,x+u-25,161,61,14);circle(ink,x+u-17,169,10);circle(ink,x+u+20,169,10)
          }
          path(null,'#263967',5,'M'+(x+218)+' 58l-40 -24 52 -25h-35');
          rect('#516079',x+111,50,88,9)
        }
        path('#ffc936',ink,5,'M11 59H76L66 158H6L3 97Z');
        rect(ink,13,72,43,38);rect('#68bcd6',16,75,35,17);circle(paper,22,133,9);
        return
      }
      if(key==='tram'){
        path(null,ink,5,'M172 173L223 104L133 54H224M11 55H330');
        rect('#182f42',57,489,226,102);rect('#49727d',105,544,130,25);
        path('#fac767',ink,9,'M37 221Q39 160 171 163Q307 162 307 221V537Q185 578 37 537Z');
        path('#19735f',ink,5,'M38 379Q168 397 307 379V532Q191 569 38 532Z');
        path('#be5124',ink,6,'M26 217Q62 149 172 156Q293 154 319 217Z');
        rect(ink,68,187,202,49);lettering('কলকাতা',169,222,33,181);
        for(const x of [49,135,222]){
          rect(ink,x,245,74,116);rect('#4387a5',x+5,250,64,105);rect('#8bd0db',x+5,250,64,24);
          rect('#293b55',x+5,283,64,4);rect('#2e4555',x+5,337,64,18);
          circle('#484252',x+39,326,13)
        }
        rect('#ffcc69',39,405,265,8);rect('#1a2630',25,516,295,22);
        circle(ink,170,462,34);circle('#ffedb9',170,462,27);circle('#fffdee',170,462,17);
        lettering('22',79,477,34,57);
        return
      }
      if(key==='toran'){
        // Scalloped strings of marigolds, asymmetric hanging lanterns.
        for(let i=0;i<4;i++){
          const x=i*256;
          path(null,'#921e49',6,'M'+(x+1)+' 6q128 144 254 0');
          for(let j=0;j<17;j++){
            const u=j/16,y=8+u*(1-u)*288;
            circle(j%5===0?'#ef3c27':j%2?'#ff9420':'#ffdb37',x+u*256,y,9);
            if(j%2)circle(paper,x+u*256,y+12,4)
          }
          const cx=x+128;
          path('#e72a55','#952146',5,'M'+cx+' 77l21 20 -6 32 -15 10 -15 -10 -6 -32Z');
          rect('#ffc021',cx-14,103,28,21);rect('#ffec9c',cx-7,104,14,19);
          rect('#df5034',cx-3,138,6,25)
        }
        return
      }
      if(key==='works'){
        // Precast segmented viaduct pier with exposed starter bars.
        rect('#575570',103,174,135,426);rect('#c88856',110,175,90,425);
        rect('#ffd483',111,180,15,420);
        for(let x=39;x<328;x+=25)rect('#552842',x,19+x%17,5,100);
        path('#efbd88','#564c6b',8,'M8 79H332V183H310L220 268H116L30 183H8Z');
        path('#967265',null,0,'M28 178H312L218 265H118Z');
        rect('#feeea5',13,85,313,13);rect('#773b54',18,111,304,55);
        for(let j=0;j<7;j++)path('#ffb620',null,0,'M'+(23+j*41)+' 161l18 -45h22l-18 45Z');
        rect(ink,29,316,282,135);rect('#ad3021',35,322,270,123);
        lettering('METRO',170,376,48,238);lettering('WORKS',170,424,48,238,'#ffec87');
        rect('#fb8731',50,535,240,65);rect(paper,50,547,240,16);
        return
      }
      if(key==='chhatri'){
        // Warm sandstone domes and cusped arches along the avenue.
        rect('#653443',117,157,106,443);rect('#d87953',124,201,60,399);
        path('#bb503d','#7e3440',5,'M42 176Q46 100 122 73L172 27 219 73Q302 113 300 176Z');
        path('#ef9a5e',null,0,'M51 166Q55 102 149 73L172 32Q108 129 123 166Z');
        circle(gold,171,32,17);
        for(let j=0;j<4;j++){
          const x=42+j*70;
          rect('#e58b5c',x,190,45,213);
          path('#813243',null,0,'M'+(x+1)+' 372v-102q22 -72 44 0v102Z')
        }
        for(const y of [169,377,427]){
          rect('#873443',17,y,305,35);rect('#ffcb86',17,y+1,305,10);
          rect('#d36448',29,y+13,281,10)
        }
      }
    })
  }
  function localTrain(W,H,Y,t,draw){
    if(!(W&&H))return;
    const h=Math.min(H*.047,W*.081),w=h*1024/180,span=w*3;
    const dx=(.49*W+t*.122*W)%(W+span);
    for(let i=0;i<3;i++){
      const x=W-dx+i*w;
      if(x<W&&x+w>0)draw(feature('local'),x,Y-H*.03-h,w+.2,h)
    }
  }
  function nearBrush(side){
    return asset(side>0?'right':'left',384,448,g=>{
      if(side<0){g.translate(384,0);g.scale(-1,1)}
      const rim=g.createLinearGradient(233,0,384,0);
      rim.addColorStop(0,'#ffcb2400');rim.addColorStop(.69,'#ffb70025');rim.addColorStop(1,'#ffc42f99');
      rect(rim,233,0,151,448);
      function rect(color,x,y,w,h){g.fillStyle=color;g.fillRect(x,y,w,h)}
      for(let i=0;i<13;i++){
        const x=303+i*37%69,y=13+i*73%412;
        g.fillStyle=i%2?'#ffed87c9':'#fff6dbaf';g.beginPath();
        g.moveTo(x,y);g.lineTo(x+66,y+(y-139)*.36);g.lineTo(x+78,y+(y-139)*.31);g.fill()
      }
    })
  }
  // Both renderers consume the exact same marks. X is a lane coordinate
  // and z is the signed distance in race metres from the player's rear axle.
  function laneMarks(run,paint){
    // Keep the trailing edge visible just behind the wheels after leaving it.
    for(let i=Math.max(0,(run.floodIndex||0)-1);i<(run.floods?.length||0);i++){
      const hazard=run.floods[i];
      const z=hazard.d-run.d,x=hazard.lane;
      if(z>249)break;
      if(z+hazard.len< -19)continue;
      const step=hazard.len/10;
      for(let j=0;j<10;j++){
        const a=z+step*j,b=a+step;
        if(b< -19)continue;
        const w=.405+.02*Math.sin(j*4),v=.405+.02*Math.sin((j+1)*4);
        paint(0x1275a6,.027,x-w,a,x+w,a,x-v,b,x+v,b);
        const u=.055*Math.sin(j*.89);
        paint(0x4ba8ca,.031,x-.27+u,a,x+.31,a,x-.25+u,b,x+.33,b);
        for(let side=-1;side<=1;side+=2){
          const off=x+side*w,end=x+side*v;
          paint(0xa4f4ff,.035,off-.032,a,off+.032,a,end-.032,b,end+.032,b);
          if(j%2===0)paint(0xffb332,.039,off-.03,a,off+.03,a,off-.03,a+2,off+.03,a+2)
        }
        // Broken reflections and the white crests of shallow ripples.
        const k=x+u+(j%2?.08:-.16);
        paint(0xb8f3ff,.041,k-.12,a+.9,k+.16,a+1.6,k-.12,a+1.54,k+.16,a+2.24)
      }
      paint(0xffdb38,.045,x-.44,z-.72,x+.44,z-.72,x-.44,z+.48,x+.44,z+.48);
      for(let j=0;j<3;j++){
        const a=z-5-j*2.65;
        for(let i=0;i<6;i++){
          const u=x-.36+i*.12,off=i%2?0:.73;
          paint(0x61f6ff,.046,u,a+off,u+.12,a+.73-off,u,a+off+1,u+.12,a+1.73-off)
        }
      }
    }
    for(const gate of run.roadblocks||[]){
      const z=gate.d-run.d,x=gate.lane;
      if(z>263||z< -13)continue;
      for(let j=0;j<5;j++){
        const a=z-10-j*10;
        if(a< -20)continue;
        for(let side=-1;side<=1;side+=2){
          const u=x+side*.36;
          paint(0x076f65,.046,u,a,x,a+3.5,u,a+3,x,a+6.5);
          paint(0x65ffab,.053,u,a+.9,x,a+4.4,u,a+2.5,x,a+6)
        }
      }
    }
  }
  window.StreetArt={laneMarks,shop,cart,lanterns,obstacle,obstacleW,wash,rain,livery,paintSprite,plate,defaultPlate,feature,localTrain,nearBrush};
})();

