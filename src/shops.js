// Original streetscape sprites. Units are canvas pixels, with the pavement at y = height.
(() => {
  const cache = [];
  // wall, deep wall, light trim, fascia, sign text, stripe, storeys
  const blocks = [
    ['CHAI',   '#ffac61','#d4624c','#ffeda8','#cc3327','#fff2a1','#ef5233',2],
    ['UDUPI',  '#77dbcc','#308a9e','#d5f5dd','#146653','#fff4b3','#ff962f',3],
    ['TYRES',  '#ffcf63','#e28445','#ffedb2','#21427e','#ffdd54','#2297bb',2],
    ['BAKERY', '#ff9883','#cb5162','#ffe4b7','#8b2547','#fff3c3','#e63452',3],
    ['HOTEL',  '#a4c4fe','#647bc4','#fff5d4','#e43727','#fff8db','#267cba',3],
    ['DHABA',  '#f8ca79','#ce7666','#fff3d3','#087368','#ffe854','#ee5145',2]
  ];
  window.shopSprite = (n = 0, city='') => {
    const i = ((Math.floor(n) % blocks.length) + blocks.length) % blocks.length;
    const key=city==='Bengaluru'?i+6:i;
    if (cache[key]) return cache[key];
    const [original, wall, deep, trim, sign, type, stripe, levels] = blocks[i];
    const name=key>=6?['FILTER COFFEE','DARSHINI','IDLI','BAKERY','DOSÉ','FLOWERS'][i]:original;
    const front = document.createElement('canvas');
    const roof = 113, step = 185, shop = roof + 44 + levels * step;
    front.width = 480;
    front.height = shop + 286;
    const c = front.getContext('2d');
    const dark = '#352c52', glass = '#294568', sun = '#fffbcc';
    const shade = 'rgba(55,39,90,0.27)';
    const r = (color,x,y,w,h) => {c.fillStyle = color; c.fillRect(x,y,w,h);};
    const circle = (color,x,y,rx,ry=rx) => {
      c.fillStyle = color;
      c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2); c.fill();
    };
    const shape = (color,...pts) => {
      c.fillStyle = color; c.beginPath();
      c.moveTo(pts[0],pts[1]);
      for(let j=2;j<pts.length;j+=2) c.lineTo(pts[j],pts[j+1]);
      c.closePath(); c.fill();
    };
    const paint = (a,b,y,h) => {
      const grad = c.createLinearGradient(0,y,0,y+h);
      grad.addColorStop(0,a); grad.addColorStop(1,b); return grad;
    };
    const beam = (x,y,w,h,t=trim) => {
      r(shade,x+5,y+5,w,h+7); r(deep,x,y,w,h); r(t,x,y,w,h*.63); r(sun,x,y,w,3);
    };
    function pot(x,y,s) {
      c.save(); c.translate(x,y); c.scale(s,s);
      shape('#278563',-7,-9,-25,-31,-12,-28,-18,-43,0,-31,7,-60,14,-37,27,-49,22,-27,34,-29,9,-9);
      shape('#91d342',-6,-15,-31,-32,-22,-34,-10,-29,-15,-55,0,-33,8,-47,6,-24,24,-34,10,-13);
      shape('#aa4342',-19,-19,19,-19,14,0,-14,0);
      shape('#fc8052',-19,-19,7,-19,4,0,-14,0);
      r('#ffac65',-22,-22,44,6);
      c.restore();
    }
    function fan(x,y) {
      r(shade,x+6,y+10,65,42); r('#aba9b6',x,y,64,42);
      r('#f2e7c9',x,y,58,37); r(sun,x,y,59,4);
      circle('#57647c',x+21,y+19,15); circle('#9397a8',x+21,y+19,10);
      circle('#58637a',x+21,y+19,5);
      for(let k=0;k<4;k++) r('#9798aa',x+41,y+10+k*5,13,3);
    }
    function parapet() {
      const x = [306,55,249,76,300,112][i];
      r(deep,x-12,92,122,24); r(wall,x-12,92,103,24);
      r('#343453',x+33,14,39,17); r('#585574',x+28,10,49,8);
      r('#373655',x,30,102,62); circle('#373655',x+51,30,51,12);
      r('#585878',x+8,28,56,64); r('#787995',x+12,26,11,64);
      for(let j=0;j<4;j++) {
        r('#252c4b',x-2,31+j*18,106,8);
        r('#5f6781',x,31+j*18,65,4);
      }
      r('#5d5772',x+95,48,40,6); r('#5d5772',x+130,48,5,65);
      const a = i%2 === 0 ? 94 : 348;
      if(i === 1 || i === 4) {
        r('#473b5c',a-56,35,116,80); r(deep,a-55,34,115,80); r(wall,a-55,34,94,80);
        r(dark,a-39,59,33,55); r(trim,a-62,29,130,8);
      } else {
        r('#625572',a,26,4,90);
        r('#564865',a-32,33,65,4); r('#564865',a-23,46,46,4);
        for(let j=-1;j<=1;j++) r('#564865',a+j*23,20,3,29);
      }
      r(wall,0,roof,480,front.height-roof);
      r(deep,0,roof+10,480,20);
      for(let j=0;j<11;j++) r(trim,7+j*44,roof+12,33,14);
      beam(0,roof,480,9);
      beam(0,roof+29,480,17);
    }
    function windowPane(x,y,w,h,curtain) {
      r(trim,x-6,y-7,w+12,h+12); r(deep,x-2,y-2,w+6,h+5);
      r(paint(dark,glass,y,h),x,y,w,h);
      if(curtain) {
        shape('#f19a55',x,y,x+29,y,x+12,y+h*.67,x+24,y+h,x,y+h);
        shape('#ffe496',x,y,x+17,y,x+8,y+h*.64,x+16,y+h,x,y+h);
        r('#ec7854',x+w-15,y,15,h);
      } else {
        r('#4a83a2',x+5,y+6,w-10,h-11);
        shape('#7bcbd2',x+5,y+5,x+w*.7,y+5,x+5,y+h*.7);
        shape('#5fa3c3',x+5,y+h*.81,x+w*.83,y+5,x+w-6,y+5,x+5,y+h-6);
      }
      r(trim,x+w/2-2,y,5,h); r(trim,x,y+22,w,5);
      r(shade,x,y,w,16); r(shade,x,y,8,h); beam(x-11,y-15,w+22,11);
      beam(x-10,y+h,w+20,9);
    }
    function balcony(x,y,w,j) {
      const cloth = ['#e14349','#00a6b2','#e94e69','#f5a72d'];
      shape(shade,x-4,y,x+w+6,y,x+w+33,y+43,x+28,y+43);
      r('#475770',x,y-46,w,7);
      for(let t=1;t<w;t+=19) r('#455170',x+t,y-40,4,44);
      r('#495370',x,y-19,w,4); r('#edf0d4',x,y-46,w,2);
      if(j%3!==2) {
        r(cloth[j%4],x+24,y-46,56,54);
        r('#fce7bc',x+24,y-4,56,5); r('#fce7bc',x+24,y-12,56,3);
        r('#fff2bb55',x+24,y-46,18,53);
      }
      if(j%2===0) pot(x+w-33,y,1);
      beam(x-6,y,w+12,17);
    }
    function floor(j) {
      const y = roof+44+j*step;
      r(wall,0,y,480,step); r(deep,0,y,23,step); r(deep,452,y,28,step);
      r(trim,6,y,9,step); r(trim,452,y,9,step);
      const k = i+j;
      if(k%3===0) {
        windowPane(49,y+32,88,100,true); windowPane(196,y+32,88,100,false);
        windowPane(343,y+32,88,100,true);
        balcony(166,y+150,146,k); fan(67,y+116);
      } else {
        const left = k%2===0;
        const big = left ? 50 : 238, small = left ? 340 : 48;
        windowPane(big,y+30,100,120,false); windowPane(big+111,y+30,87,120,true);
        windowPane(small,y+37,90,91,false);
        fan(small+14,y+120); balcony(big-23,y+149,244,k);
      }
      beam(0,y+step-16,480,16);
      r(shade,0,y,480,12);
    }
    function fascia() {
      r(deep,0,shop,480,286); r(wall,0,shop,466,286);
      r(shade,14,shop+16,466,87); r(dark,4,shop+4,472,86);
      r(sign,7,shop+5,466,80); r(type,11,shop+9,458,3); r(type,11,shop+79,458,3);
      c.textAlign='center'; c.textBaseline='middle'; c.font='900 69px "Arial Black",Arial,sans-serif';
      c.save(); c.translate(240,shop+48); c.scale(320/c.measureText(name).width,1);
      c.fillStyle='#341f4555'; c.fillText(name,2,4);
      c.fillStyle=type; c.fillText(name,0,0); c.restore();
      for(const x of [43,437]) {
        const y=shop+46;
        shape(type,x-20,y,x-6,y-5,x,y-22,x+6,y-5,x+20,y,x+6,y+5,x,y+22,x-6,y+5);
        circle(sign,x,y,4);
      }
    }
    function stall() {
      const base = front.height;
      r(deep,19,shop+92,441,194);
      r(paint('#2b2848','#74516a',shop+98,171),33,shop+92,410,194);
      for (const x of [47,334]) {
        for(let k=0;k<3;k++) {
          const y=base-24-k*39;
          for(let j=0;j<5;j++) {
            const color = ['#de514a','#edaf56','#168672','#e58d3b'][(k+i+j)%4];
            r(color,x+j*18,y-21,14,21); r('#fff59daa',x+j*18,y-15,14,7);
          }
          r('#b66c57',x-3,y,95,6);
        }
      }
      if(i===2) {
        r('#667690',42,shop+105,391,124);
        for(let j=0;j<10;j++) r('#495278',42,shop+113+j*12,391,4);
        for (const x of [101,201,312,394]) {
          circle('#262741',x,base-41,45); circle('#494b66',x-3,base-46,39);
          circle('#252645',x-5,base-42,34); circle('#86889d',x-5,base-42,19);
        }
      } else {
        const x = i%2===0 ? 40 : 218;
        r('#f0a740',x,base-57,222,57); r('#cc573f',x+9,base-47,205,42);
        r(deep,x+120,base-47,85,42); r('#8b424d',x-10,base-61,240,11); r('#ffd891',x-10,base-63,240,5);
        for(let j=0;j<3;j++) {
          const px = x+36+65*j;
          if(i===3 || i===5) {
            for(let t=0;t<5;t++) circle(j===0?'#f8a236':'#ffda69',px-20+10*t,base-65-(t%2)*7,10,9);
          } else {
            r('#8cabc0',px-19,base-95,38,31); r('#fffce6',px-14,base-95,11,30);
            r('#e3ebe9',px-23,base-98,46,7); r('#bdd0d0',px-8,base-104,16,6);
          }
        }
      }
      r(shade,0,shop+97,480,63);
      for(let j=0;j<15;j++) {
        const col = j%2 ? '#ffedb3' : stripe, x=j*32;
        r(col,x,shop+92,32,37); circle(col,x+16,shop+128,16,13);
        r('#fff6c733',x,shop+94,32,18); r('#52285c22',x,shop+119,32,10);
      }
      r(sun,0,shop+91,480,3);
      r('#625574',0,base-7,480,7);
      r('#d79d83',0,base-10,480,4);
    }
    parapet();
    for(let j=0;j<levels;j++) floor(j);
    fascia(); stall();
    r('#4d2c5c20',460,roof,20,front.height-roof);
    cache[key] = front;
    return front;
  };
})();
