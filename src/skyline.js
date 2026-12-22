/* Painted once into the sky layer. All distances are in 400-unit sky heights. */
(() => {
  "use strict";
  window.drawSkyline = function drawSkyline(c, w, h, city, weather) {
    if (!(w > 0 && h > 0)) return;
    const W = 400 * w / h, bombay = city === "Mumbai", delhi = city === "Delhi", calcutta = city === "Kolkata";
    let seed = bombay ? 11 : delhi ? 52 : calcutta ? 36 : 19;
    const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
    function rect(x,y,a,b,col) {
      c.fillStyle = col; c.fillRect(x,y,a,b);
    }
    function oval(x,y,a,b,col) {
      c.beginPath(); c.ellipse(x,y,a,b,0,0,Math.PI*2);
      c.fillStyle = col; c.fill();
    }
    function art(path, fill, line, lw = 1) {
      const p = new Path2D(path);
      if (fill) {c.fillStyle = fill; c.fill(p);}
      if (line) {c.strokeStyle = line; c.lineWidth = lw; c.stroke(p);}
    }
    function group(x,y,sx,sy,paint) {
      c.save(); c.translate(x,y); c.scale(sx,sy); paint(); c.restore();
    }
    function grad(a,b,stops) {
      const g = c.createLinearGradient(0,a,0,b);
      for (const [at,color] of stops) g.addColorStop(at,color);
      return g;
    }
    c.save();
    c.scale(h/400,h/400); c.lineJoin = c.lineCap = "round";
    c.beginPath(); c.rect(0,0,W,400); c.clip();
    const dusk=weather==='Dusk',fog=weather==='Fog',rain=weather==='Rain';
    const sky=dusk?['#151640','#823877','#f88d68','#ffdb86','#ffe0a0']:
      rain?['#324f86','#597cac','#85a7c7','#b7d1df','#d7dfd8']:
      fog?['#a8bccb','#cbd7dd','#eee3d5','#f8ead3','#ffefde']:
      [bombay?'#138ddf':calcutta?'#357dd3':'#1a94e7','#62d4fa','#bdeeff',delhi?'#ffe1aa':'#fff0c7','#ffe4ae'];
    rect(0,0,W,400,grad(0,400,[0,.42,.69,.89,1].map((f,i)=>[f,sky[i]])));
    if(dusk){
      for(let i=0;i<40;i++)oval((i*.618%1)*W,17+i*37%124,1.7,1.7,'#fff2b89f');
      oval(.54*W,229,46,46,'#ffcf66');oval(.54*W,229,42,42,'#fff4ae')
    }
    const sun = c.createRadialGradient(.22*W,218,0,.22*W,218,272);
    sun.addColorStop(0,"#fff9bd99"); sun.addColorStop(.49,"#fff3b93c"); sun.addColorStop(1,"#fff4d000");
    rect(0,0,W,400,sun);

    // Two banks of windblown clouds, with scalloped shadows and thin cirrus edges.
    function cloud(x,y,s,mirror=false,alpha=1) {
      group(x,y,mirror?-s:s,s,()=>{
        c.globalAlpha = alpha*(dusk?.32:rain?.52:1);
        art("M-7 -2 Q-7 -13 16 -13 Q18 -30 45 -30 Q43 -56 64 -66 Q77 -73 91 -69 C103 -126 182 -124 191 -69 Q214 -81 230 -59 Q236 -51 236 -43 Q265 -40 264 -21 Q290 -26 296 -11 Q332 -10 345 -3 Q260 4 190 2 Q90 7 -7 -2Z","#fffced");
        art("M-8 -2 Q6 -9 41 -9 Q49 -23 77 -21 Q87 -44 108 -37 Q126 -29 128 -16 Q135 -22 150 -19 Q143 -38 163 -44 Q175 -49 186 -40 Q191 -60 212 -56 Q228 -53 230 -34 Q255 -34 248 -13 Q262 -19 278 -14 L271 -8 Q287 -3 324 -3 Q205 5 165 3 Q90 7 -8 -2Z","#dff4fc");
        art("M55 -4 Q97 -7 104 -12 Q99 -3 151 -7 Q164 -8 179 -17 Q183 -10 200 -14 Q204 -22 223 -21 L219 -14 Q221 -9 256 -7 Q217 -2 176 -4 Q123 2 55 -4Z","#c2e6fa");
        art("M-27 6 Q-6 1 53 6 Q16 11 -27 6 M248 9 Q265 5 321 8 Q303 12 248 9 M287 -25 Q295 -35 308 -29 Q315 -24 330 -23 Q304 -19 287 -25","#fffdf4");
      });
    }
    for (let x=-185;x<W+40;x+=155+rand()*39) cloud(x,324+rand()*21,.65+rand()*.31,false,.58);
    const side = Math.min(1.15,W/885);
    cloud(W*.36,247,side,true);
    cloud(W*.63,217,side*1.12);
    cloud(W*.075,137,side*.39,false,.89);
    cloud(W*.965,92,side*.43,true,.78);
    cloud(W*.49,301,side*.5,true,.82);
    // Birds above the skyline.
    for(const [u,y,s] of [[.271,167,1],[.247,178,.61],[.303,191,.76],[.749,132,.75]]) {
      const k=s*Math.min(1.12, W/710);
      group(W*u,y,k,k,()=>art("M-10 -3 Q-3 -4 0 0 Q2 -6 11 -7 Q4 -4 1 3 L-1 3 Q-2 0 -10 -3","#345474"));
    }

    // Narrow terrace roofs, tanks, window strips and one sunlit side per block.
    const palettes = [
      [["#bcdce9","#a5c8e0","#aecfe2"],["#d1dae7","#b9c9dc","#c1cfe1"],["#cce7e8","#b8d6e2","#b9d7e6"]],
      [["#91b9de","#799bc7","#7ea7cf"],["#c9bed2","#a79dbb","#b2aac5"],["#9acfdc","#7bb0cd","#88b5d7"],["#ffd4b3","#d8b4ac","#e4b8a8"]],
      [["#85b6d4","#658eb6","#699abe"],["#ddab95","#bb8c8c","#bc8e8b"],["#fbcc9a","#d9a28d","#daa688"],["#9ea7c4","#7d89af","#8592b7"]]
    ];
    function block(x,y,a,layer,variant) {
      const pal=palettes[layer], [face,shade,glass]=dusk?
        [['#966081','#74486f','#ffbc78'],['#684771','#49385d','#f69c68'],['#4e365e','#362e56','#fbb678']][layer]:
        pal[variant % pal.length];
      const right = a*.27;
      rect(x,y,a,406-y,face);
      rect(x+a-right,y,right,406-y,shade);
      rect(x-1,y-2,a+2,2.5,layer===0?"#ddecf3":"#fbe1bf");
      if (variant%2===0) {
        rect(x+.21*a,y-9,a*.44,7,shade);
        rect(x+.21*a,y-9,a*.30,7,face);
      }
      if (variant%3===1) {
        rect(x+a*.7,y-16,1.3,16,shade);
        rect(x+a*.66,y-12,a*.15,1.5,shade);
      }
      for(let b=y+4;b<400;b+=layer===0?6:8){
        if(variant%3===0) rect(x+2,b,a-right-4,3.9,glass);
        else for(let z=x+2;z<x+a-right-4;z+=6) rect(z,b,3.4,4,dusk&&Math.floor(z+b)%5<2?'#443961':glass);
        if(layer>0) rect(x+a-right+2,b,right-3,3.8,"#4b6caa43");
      }
    }
    function blocks(layer) {
      for(let x=-25; x<W;) {
        const a= 16+layer*7+rand()*23, variant=Math.floor(rand()*12);
        const flank = Math.max(0,Math.min(1,(Math.abs((x+a/2)/W-.5)-.065)*6));
        const ht = [68,44,24][layer]+rand()*(28+flank*[54,56,22][layer]);
        block(x,400-ht,a,layer,variant);
        x+=a-1;
      }
    }
    blocks(0);
    blocks(1);
    const scale = Math.min(1.1,Math.max(.67,W/950));
    const sand="#ffe8b1", light="#fff3cb", warm="#e5a779", dark="#976e70", umber="#bc8067", glass="#675d76";
    function flag(x,y) {
      rect(x-1,y,2,23,dark);
      group(x,y,1,1,()=>{
        art("M0 0 C7 -5 13 4 24 -1 L24 12 C13 17 7 8 0 13Z","#fff8e5");
        art("M0 0 C7 -5 13 4 24 -1 L24 3 C13 8 7 -1 0 4Z","#ff802f");
        art("M0 9 C7 4 13 13 24 8 L24 12 C13 17 7 8 0 13Z","#349e66");
        oval(12,6.6,1.8,1.8,"#4a67a5");
      });
    }

    function bengaluru() {
      // UB City's stepped crown and spire.
      group((weather?.433:.294)*W,400,scale,weather?1.27:scale,()=>{
        rect(-21,-118,42,118,"#6f91b9"); rect(-19,-118,25,118,"#a6d4e4");
        rect(-18,-132,34,16,"#7399bd"); rect(-17,-132,20,16,"#aae0e7");
        for(let i=-15;i<=15;i+=6) rect(i,-131,2,116,"#d2ebec");
        for(let i=-112;i<-22;i+=9) rect(-20,i,40,2,"#5a81ac");
        for(let j=0;j<4;j++) rect(-18+4*j,-138-5*j,35-8*j,5,j%2?"#6c8fb5":"#d7e9e7");
        rect(-1,-182,2,34,"#6083ae");
        oval(0,-171,2,2,"#f7c381");
        rect(-27,-95,9,95,"#86b0cb"); rect(19,-95,6,95,"#5c80ab");
        rect(-25,-93,2,84,"#b9e2eb");
      });
      // Sandstone colonnades and ribbed domes.
      group((weather?.555:.697)*W,400,weather?Math.min(scale,W/1550):scale,weather?1.28:scale,()=>{
        const dome=(x,y,k)=>group(x,y,k,k,()=>{
          rect(-22,-19,44,20,umber);
          rect(-22,-19,30,20,warm);
          for(let j=-18;j<22;j+=8){
            rect(j,-14,4,9,glass); oval(j+2,-14,2,2,glass);
            rect(j-2,-16,1.7,16,light);
          }
          art("M-23 -21 C-22 -43 -11 -42 0 -52 C11 -42 22 -43 23 -21Z",sand,umber,1.5);
          art("M0 -51 Q10 -42 17 -40 Q25 -31 23 -21 H8 Q12 -38 0 -51",warm);
          art("M0 -51 Q-17 -40 -15 -21 M0 -51 Q-7 -43 -5 -21 M0 -51 Q8 -42 6 -21 M0 -51 Q17 -42 16 -21",null,umber,1);
          rect(-27,-23,54,5,light);rect(-24,-18,48,2,umber);
          rect(-4,-55,8,5,umber);rect(-2,-61,4,6,warm);
          oval(0,-62,3,3,"#e99438"); rect(-.8,-68,1.6,6,umber);
        });
        rect(-143,-67,286,70,warm);
        rect(-143,-65,286,6,umber);
        rect(-145,-70,290,5,light);
        for(let x=-140;x<140;x+=10) {
          rect(x,-55,5,16,dark); rect(x+6,-59,3,26,sand);
          rect(x,-31,6,15,dark);
        }
        rect(-143,-38,286,5,sand);
        for(const x of [-104,-44,44,104]) {
          dome(x,-73,.59);
          rect(x-16,-77,32,5,light);
          rect(x-13,-72,26,40,umber);
          for(let j=-11;j<12;j+=6) rect(x+j,-70,3,34,sand);
        }
        dome(0,-95,1.07);
        flag(0,-186);
        rect(-34,-97,68,14,warm);
        for(let j=-32;j<34;j+=8) rect(j,-96,4,11,light);
        rect(-39,-88,78,6,light);rect(-36,-82,72,3,umber);
        rect(-40,-79,80,56,sand);
        rect(-39,-74,78,40,dark);
        for(let x=-38;x<=37;x+=10) {
          rect(x,-73,5,39,light); rect(x+4,-73,2,39,warm);
          rect(x-1,-74,8,4,sand); rect(x-1,-38,8,4,sand);
        }
        rect(-44,-34,88,5,light);rect(-41,-29,82,3,umber);
        rect(-45,-26,90,26,warm);
      });
    }
    function mumbai() {
      // Two slim white cable-stayed pylons and a continuous deck.
      const x1=(weather?.422:.286)*W, x2=(weather?.58:.708)*W, deck=342;
      for (const x of [x1, x2]) {
        const lift=(x===x1?145:120)*(weather?1.12:scale);
        const span=Math.min(W*.20,lift*1.65);
        for(const side of [-1,1])for(let j=1;j<=12;j++){
          const bottom=x+side*(9+(span-9)*j/12);
          const top=deck-lift*(.59+.39*j/12);
          art("M"+x+" "+top+"L"+bottom+" "+deck,null,"#5d86ad",2.1);
          art("M"+x+" "+(top-1)+"L"+bottom+" "+(deck-1),null,"#ffffed",1.4);
        }
        group(x,deck,lift/144,lift/144,()=>{
          art("M-21 65 L-5 -93 L-5 -146 L5 -146 L5 -93 L21 65 L10 65 L0 -54 L-10 65Z","#fffcde","#698cb0",1.5);
          art("M2 -146 L5 -146 L5 -93 L21 65 L16 65 L2 -88Z","#88acc8");
          art("M-17 65 L-4 -72 L-6 15 L-10 65Z","#b4c5cd");
          rect(-5,-146,10,4,"#f28350");
        });
      }
      for(let x=0;x<W;x+=66){
        rect(x,deck+9,8,60,"#86a6bc");rect(x,deck+9,3,60,"#ffebc7");
        rect(x-4,deck+8,16,6,"#6a8db1");
      }
      rect(0,deck,W,5,"#fff5d8");rect(0,deck+5,W,5,"#7697b5");
      rect(0,deck+9,W,2,"#4e6e9a");
      for(let x=7;x<W;x+=16) rect(x,deck-4,1.6,4,"#fdfce4");
      rect(0,deck-4,W,1.6,"#fffce7");
    }
    function kolkata() {
      // Howrah Bridge's two balanced cantilevers and suspended central span.
      const deck = 346, rise = 120*(weather?1.18:scale), left = (weather?.407:.284)*W, right = W-left, arm = W*(weather?.062:.146);
      const base = deck-26*scale, top = deck-rise;
      function beam(x1,y1,x2,y2,size=3) {
        const d = "M"+x1+" "+y1+" L"+x2+" "+y2;
        art(d,null,"#3b648d",size*scale);
        art("M"+x1+" "+(y1-0.8*scale)+" L"+x2+" "+(y2-0.8*scale),null,"#c1dfe0",size*.48*scale);
      }
      function truss(x0,x1,y0,y1,count) {
        for(let i=0;i<count;i++) {
          const x=x0+(x1-x0)*i/count, xx=x+(x1-x0)/count;
          const y=y0+(y1-y0)*i/count, yy=y+(y1-y0)/count;
          beam(x,y,x,deck,2.8);
          beam(x,y,xx,deck,3.4);
          if(Math.abs(y-deck)>50*scale) {
            beam(x,deck,xx,yy,2.1);
            beam(x,(y+deck)/2,xx,(yy+deck)/2,1.9);
          }
          beam(x,y,xx,yy,5.8);
        }
        beam(x1,y1,x1,deck,3);
      }
      truss(left+arm,right-arm,base,base,7);
      for(const [x,sign] of [[left,1],[right,-1]]) {
        const edge=x+arm*sign, outer=x-arm*1.2*sign;
        truss(x,edge,top,base,7);
        truss(x,outer,top,base,8);
        truss(outer,x-2*arm*sign,base,base,5);
        // Pier and tapered lattice tower with a second truss receding behind it.
        const a=Math.min(arm*.12,20*scale);
        rect(x-a*.62,deck+8,a*1.24,58,"#b5aba0");
        rect(x-a*.62,deck+8,a*.74,58,"#ffdbad");
        rect(x-a*.82,deck+14,a*1.64,8,"#7891a3");
        beam(x-a,deck,x-a*.47,top-4,7);
        beam(x+a,deck,x+a*.47,top-4,7);
        beam(x-a*.47,top-4,x+a*.47,top-4,7);
        beam(x-a,deck,x-a*.46,deck+19,7);beam(x+a,deck,x+a*.46,deck+19,7);
        for(let i=0;i<5;i++) {
          const y=top+i*rise/5, b=a*(.47+.53*i/5);
          beam(x-b,y,x+b,y,3);
          beam(x-b,y,x+b+a*.106,y+rise/5,2.6);
          beam(x+b,y,x-b-a*.106,y+rise/5,2.6);
        }
        rect(x-2,top-10,4,4,"#ff7954");
      }
      rect(0,deck,W,11,"#476b90");rect(0,deck+3,W,4,"#91b1c1");
      rect(0,deck-2,W,3,"#ffebbf");
      for(let x=5;x<W;x+=10)rect(x,deck+3,2,4,"#41698c");
    }
    function delhiCity() {
      group((weather?.429:.291)*W,400,scale,weather?1.25:scale,()=>{
        // Tapered red sandstone tower.
        art("M-23 4 L-6 -164 H6 L23 4Z","#d77e55","#935d62",2);
        art("M-22 2 L-6 -164 H0 L-6 2Z","#ffc17e");
        art("M8 2 L3 -164 H6 L22 2Z","#a65c53");
        for(let j=-3;j<4;j++) art("M"+(j*1.5)+" -159L"+(j*6)+" 0",null,"#a86155",1.6);
        for(let j=0;j<5;j++) {
          const y=[-165,-143,-119,-90,-49][j], a=9+2.9*j;
          rect(-a+1,y,a*2-2,7,j<2?sand:umber);rect(-a,y-1,a*2,3,light);
          rect(-a+1,y+6,a*2-2,2,"#8d4855");
        }
      });
      group((weather?.535:.692)*W,400,scale,weather?1.14:scale,()=>{
        art("M-60 1 L-60 -108 L60 -108 L60 1 H26 V-63 A26 26 0 0 0 -26 -63 V1Z",warm,umber,2);
        art("M-60 0 V-108 H56 V0 H38 V-63 A38 38 0 0 0 -38 -63 V0Z",sand);
        art("M-22 -78 A26 26 0 0 1 26 -63 V0 H19 V-63 Q15 -87 -22 -78Z",dark);
        art("M-33 -61 A33 33 0 0 1 33 -61",null,light,4);
        for (const x of [-50,50]) {
          rect(x-12,-93,22,92,"#efba85"); rect(x-12,-93,14,92,"#ffd899");
          rect(x-14,-98,27,6,light);rect(x-13,-92,25,3,umber);
          rect(x-13,-53,24,4,light);rect(x-14,-49,26,4,umber);
          rect(x-15,-45,28,45,"#cb8664");rect(x-14,-43,19,43,"#e6a270");
        }
        rect(42,-114,17,15,warm);rect(-62,-109,124,7,umber);rect(-65,-114,130,6,light);
        rect(-59,-133,118,19,sand);rect(42,-133,17,19,warm);
        rect(-63,-138,126,6,umber);rect(-66,-142,132,5,light);
        rect(-46,-153,92,12,warm);rect(-46,-153,77,12,sand);
        rect(-48,-155,96,4,light);rect(-18,-160,36,5,umber);rect(-21,-164,42,5,sand);
        c.font="bold 13px Georgia, serif";c.textAlign="center";c.fillStyle=dark;c.fillText("INDIA",0,-119);
      });
    }
    if(calcutta) kolkata(); else if(bombay) mumbai(); else if(delhi) delhiCity(); else bengaluru();

    // Low buildings at either side leave the middle sightline open.
    for(let x=-36;x<W;){
      const a=28+rand()*30;
      const y=400-(13+rand()*15+Math.max(0,Math.abs((x+a/2)/W-.5)-.25)*260);
      block(x,y,a,2,Math.floor(rand()*12)); x+=a-1;
    }
    for(let x=-12;x<W+18;x+=11+rand()*10) {
      const y=398-rand()*9, r=6+rand()*12;
      oval(x,y,r*1.5,r,"#538d96");
      oval(x-6,y-4,r,r*.75,"#7eaba0");
      oval(x-9,y-7,r*.65,r*.45,"#a3be8b");
    }
    rect(0,331,W,69,grad(331,400,[[0,"#ffedd000"],[1,"#ffebc963"]]));
    if(weather&&delhi){
      // Diffuse sunset through winter haze. Keep the nearest stonework warm
      // and let the very top of the arches break through the denser layer.
      rect(0,66,W,334,grad(66,400,[[0,"#ffc77300"],[.58,"#ffc17f30"],[1,fog?"#ffe9baad":"#ffdfaa61"]]));
      if(!dusk){
        oval(.518*W,197,29,"#ffb26d61");oval(.518*W,197,21,"#fff5c9");
      }
      for(let i=0;i<7;i++){
        const x=rand()*W,y=275+i*15;
        oval(x,y,W*(.24+.09*rand()),3+rand()*5,"#fff4cd43")
      }
    }
    if(weather&&bombay){
      // The local passes in the foreground of the skyline on its own tracks.
      rect(0,361,W,7,"#344966");rect(0,361,W,2,"#e3d6cb");
      for(let x=29;x<W;x+=137){
        rect(x,368,8,34,"#465874");rect(x+1,368,3,34,"#abaaa5");
        rect(x-3,368,14,5,"#64728c");
        rect(x,336,2,25,"#38566e")
      }
      rect(0,336,W,1.15,"#728ca0")
    }
    c.restore();
  };
})();
