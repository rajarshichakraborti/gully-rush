/* Purple Line • the city moves independently of the player's lane and speed. */
(() => {
  'use strict';
  let stock;
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Cache the cars once at high resolution, including both driving cabs.
  function carriage(cab, tail) {
    const cv = document.createElement('canvas');
    cv.width=576; cv.height=120;
    const c=cv.getContext('2d');
    c.scale(2,2); c.translate(0,6);
    const box=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    function shape(d,color,line,weight=1) {
      const p=new Path2D(d);
      c.fillStyle=color;c.fill(p);
      if(line){c.strokeStyle=line;c.lineWidth=weight;c.stroke(p)}
    }
    const stripe='#8834b7', ink='#333655';
    if(tail){c.translate(288,0);c.scale(-1,1)}
    box('#434563',0,10,7,35);
    if(!cab)box('#434563',281,10,7,35);
    box('#555474',14,45,258,6);
    for(const x of [27,227]) {
      box(ink,x,46,31,8);box('#777e97',x+4,48,23,2);
    }
    for(const x of [26,166]) {
      box('#6b738d',x,-3,75,6);box('#f9f2df',x+3,-3,69,2);
      for(let j=0;j<10;j++)box('#a0b1c0',x+5+j*6,-1,3,2);
    }
    const side=c.createLinearGradient(0,0,0,48);
    for(const [u,col] of [[0,'#afbdd6'],[.12,'#fff8e4'],[.61,'#f2f5ff'],[.67,'#ced2e5'],[1,'#8f9eb9']])side.addColorStop(u,col);
    const body=cab
      ?'M3 43V6Q3 1 8 1H253Q268 1 276 13L285 29Q288 34 285 43L278 48H9Q3 48 3 43Z'
      :'M3 43V6Q3 1 8 1H280Q285 1 285 6V43Q285 48 280 48H8Q3 48 3 43Z';
    shape(body,side,ink,2);
    c.save();c.clip(new Path2D(body));
    box('#fffde6',6,2,254,2);
    box(stripe,0,6,288,4);
    box('#7b2caa',0,32,288,9);box('#df86f7',0,32,288,2);
    box('#586083',0,45,288,3);
    for(let j=0;j<4;j++){
      const x=10+62*j;
      box('#818ca8',x,9,24,35);box('#d6e0e6',x+1.5,10,21,32);
      box('#5d6583',x+11,10,2,34);
      box(stripe,x+1,32,10,9);box(stripe,x+13,32,10,9);
      box('#303956',x+2,13,8,15);box('#303956',x+14,13,8,15);
      box('#90dafa',x+3,14,6,4);box('#8bd4fa',x+15,14,6,4);
      c.fillStyle='#2a395d';
      const a=x+28;
      c.beginPath();c.roundRect(a,12,30,17,3);c.fill();
      box(j%3===0?'#fff1a1':'#ffd77c',a+2,14,26,12);
      box('#fff7c7',a+2,14,26,3);
      box('#4e526c',a+14,13,2,15);
      for(let k=0;k<2;k++) {
        const u=a+7+12*k,v=22+(j+k)%3;
        c.beginPath();c.arc(u,v-1,2.35,0,Math.PI*2);
        c.fillStyle='#805f64';c.fill();
        box('#836971',u-4,v+1,8,25-v);
      }
    }
    if(cab) {
      shape('M246 0H289V46H264L253 41L263 30L255 10Z',stripe);
      shape('M253 6H281L288 31H265Z','#242e54');
      shape('M257 9H270L281 27H266Z','#366090');
      shape('M260 10H266L274 22H265Z','#82d3ef');
      box('#363d60',278,31,10,10);
      box(tail?'#ff4554':'#fffcba',279,32,6,5);
      box('#c073df',255,40,22,2);
    } else {
      box('#333e5b',260,12,19,17);box('#ffdc87',262,14,15,12);
      box('#fff3ba',262,14,15,3);
    }
    c.restore();
    return cv;
  }

  // Piers straddle the vanishing point. Keep a clear corridor under the deck.
  function bridge(c,W,Y,k) {
    const span=Math.min(W*.39,Math.max(W*.235,k*208));
    const rect=(paint,x,y,w,h)=>{c.fillStyle=paint;c.fillRect(x,y,w,h)};
    c.save();
    c.translate(W/2,Y);c.scale(k,k);
    const reach=W/(2*k), step=span/k;
    for(let x=step*.5;x<reach+32;x+=step)for(const sign of [-1,1]) {
      const a=x*sign;
      rect('#63708c',a-9,-44,18,44);
      rect('#dfb9a2',a-8,-36,11,36);rect('#ffe1b8',a-8,-33,3,33);
      c.beginPath();c.moveTo(a-23,-46);c.lineTo(a+23,-46);
      c.lineTo(a+8,-28);c.lineTo(a-8,-28);c.closePath();
      c.fillStyle='#656884';c.fill();
      rect('#a99497',a-21,-44,42,5);
    }
    rect('#505978',-reach,-57,reach*2,14);
    rect('#c6a299',-reach,-54,reach*2,7);
    rect('#f3d1ad',-reach,-54,reach*2,3);
    for(let x=-reach;x<reach;x+=64)rect('#8e8191',x,-54,1.8,7);
    rect('#ffecd0',-reach,-56,reach*2,1.8);
    c.restore();
  }

  // Both renderers use the same timetable, cabs and screen-space dimensions.
  function cars(W,H,Y,t,draw) {
    if(!(W>0 && H>0))return;
    if(!stock)stock=[carriage(true,true),carriage(false,false),carriage(true,false)];
    const k=H/1000;
    const h=Math.min(37*k,W*.069), w=h*6;
    const count=Math.min(6,Math.max(3,Math.ceil(.55*W/w)));
    const length=count*w, cycle=W+length+.11*W;
    const speed=Math.max(W*.082,.80*w);
    const head=(W*.61+(reduce?0:t*speed))%cycle;
    const y=Y-57*k-h*1.25;
    for(let i=0;i<count;i++){
      const x=head-(count-i)*w;
      if(x>W||x+w<0)continue;
      draw(stock[i===0?0:i===count-1?2:1],x,y,w+.35,h*1.25);
    }
  }

  function blrMetro(ctx,W,H,Y,t=0) {
    if(!(W>0 && H>0))return;
    cars(W,H,Y,t,(image,x,y,w,h)=>ctx.drawImage(image,x,y,w,h));
    bridge(ctx,W,Y,H/1000);
  }
  window.blrMetro=Object.assign(blrMetro,{cars,bridge});
})();
