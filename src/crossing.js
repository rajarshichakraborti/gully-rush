// Crossing artwork. Fixed bounds keep the shoes and signpost anchored on the road.
(() => {
  'use strict';
  const cache=new Map(),frames=12,tau=Math.PI*2;
  window.crossingSprite=(kind,phase=0,dir=1)=>{
    const sign=kind==='sign', reverse=dir<0;
    const frame=Math.floor(phase*frames)%frames;
    const index=(frame+frames)%frames;
    const key=sign?'sign':index+(reverse?frames:0);
    if(cache.has(key))return cache.get(key);
    const canvas=document.createElement('canvas');
    const W=sign?210:176,H=sign?362:304,D=sign?2:1.5;
    canvas.width=W*D;canvas.height=H*D;
    const c=canvas.getContext('2d');
    c.scale(D,D);c.lineCap=c.lineJoin='round';
    if(reverse&&!sign){c.translate(W,0);c.scale(-1,1)}
    const ink='#101c38',milk='#fff6d9',skin='#c87440';
    function paint(path,fill,stroke,width=4){
      if(fill){c.fillStyle=fill;c.fill(path)}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(path)}
    }
    const shape=(path,...style)=>paint(new Path2D(path),...style);
    function box(x,y,w,h,r,...style){
      const path=new Path2D();path.roundRect(x,y,w,h,r);paint(path,...style)
    }
    function oval(x,y,w,h,...style){
      const path=new Path2D();path.ellipse(x,y,w,h,0,0,tau);paint(path,...style)
    }
    function line(color,width,...points){
      const path=new Path2D();path.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)path.lineTo(points[i],points[i+1]);
      paint(path,null,color,width)
    }
    function grad(x,y,u,v,...colors){
      const g=c.createLinearGradient(x,y,u,v);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g
    }
    if(sign){
      box(95,116,20,243,3,grad(95,0,115,0,'#5a7386','#e7edf2','#7a8b9d'),ink);
      [216,265,314].forEach(y=>box(95,y,20,26,1,ink));
      box(85,343,40,16,3,'#677484',ink);
      const board='M98 7Q105 0 112 7L203 98Q210 105 203 112L112 203Q105 210 98 203L7 112Q0 105 7 98Z';
      shape(board,grad(0,7,0,203,'#ffef57','#ffd315','#ffaf00'),ink,6);
      shape('M105 16L194 105L105 194L16 105Z',null,ink,5);
      oval(114,57,10.5,10.5,ink);
      line(ink,17,107,78,96,108);
      line(ink,9,105,76,82,86,75,105);
      line(ink,9,109,80,118,98,136,103);
      line(ink,12,99,107,113,118,128,140);
      line(ink,12,95,106,85,127,72,139);
      for(let j=0;j<5;j++)box(63+j*17.5,148,13,6,1,ink);
      box(80,159,50,4,1,ink);
    }else{
      const t=index/frames*tau,bob=-4*Math.sin(t)**2;
      // Each foot has a planted half-cycle and a lifted recovery. Solve the
      // knee from the hip and ankle so the leading leg straightens at contact.
      function leg(a,near){
        const x=78,y=158+bob, lift=Math.max(0,-Math.sin(a));
        const ax=x+47*Math.cos(a),ay=284-29*lift;
        const dx=ax-x,dy=ay-y,l=Math.hypot(dx,dy);
        const bend=Math.sqrt(Math.max(0,68*68-l*l*.25));
        const kx=(x+ax)*.5+dy*bend/l,ky=(y+ay)*.5-dx*bend/l;
        const denim=near?'#254375':'#182c57';
        line(ink,38,x,y,kx,ky);line(ink,31,kx,ky,ax,ay-4);
        line(denim,30,x,y,kx,ky);line(denim,23,kx,ky,ax,ay-4);
        if(near){
          line('#38659b',6,x+10,y+4,kx+8,ky-4);
          line('#142e52',5,kx-8,ky+3,ax-6,ay-13);
        }
        line('#647f9d',6,ax-10,ay-10,ax+10,ay-10);
        c.save();c.translate(ax,ay);c.rotate(.35*lift);
        shape('M-13 -5L3 -5L12 1L25 5Q32 7 30 15H-14Z',near?'#f4431e':'#90203a',ink,4);
        shape('M-14 9Q3 12 30 8V14Q29 17 25 17H-13Z',milk,ink,2);
        line(milk,3,8,0,4,5);line(milk,3,14,3,11,6);c.restore()
      }
      function arm(a,near){
        const swing=-Math.cos(a),sx=near?81:93,sy=78;
        const ex=sx+26*swing,ey=sy+Math.sqrt(46*46-(26*swing)**2);
        const angle=.35+swing*.65,wx=ex+42*Math.sin(angle),wy=ey+42*Math.cos(angle);
        const flesh=near?skin:'#994631',shirt=near?'#ffae0b':'#ed6010';
        line(ink,23,sx,sy,ex,ey,wx,wy);line(flesh,15,sx,sy,ex,ey,wx,wy);
        oval(wx+2,wy+4,10,12,flesh,ink,3);
        line(ink,32,sx,sy,sx*.33+ex*.67,sy*.33+ey*.67);
        line(shirt,24,sx,sy,sx*.33+ex*.67,sy*.33+ey*.67);
        if(near){
          line(milk,6,sx*.42+ex*.58-8,sy*.42+ey*.58+6*swing,sx*.42+ex*.58+8,sy*.42+ey*.58-6*swing);
          line(ink,7,wx-8-5*Math.sin(angle),wy-5*Math.cos(angle),wx+7-5*Math.sin(angle),wy-10*Math.cos(angle));
        }
      }
      leg(t+Math.PI,false);leg(t,true);
      c.translate(0,bob);
      arm(t+Math.PI,false);
      // Collared shirt, belt, cross-body messenger bag and shoulder strap.
      shape('M55 149L61 91Q60 66 81 60L99 63Q118 73 111 105L104 151Z',grad(56,80,110,80,'#f75a0d','#ffb70b','#ffdf24'),ink,5);
      shape('M66 109L104 128L84 128L104 141L64 138Z','#f1780e');
      shape('M55 144L105 145L106 157L52 157Z',ink);
      box(95,146,9,8,1,'#ffde68');
      line(ink,11,99,68,54,135);line('#18b9ba',5,99,68,54,135);
      box(24,119,49,52,8,'#037f94',ink,4);
      box(21,118,53,21,6,'#10d2bc',ink,4);
      box(39,134,13,12,2,milk,ink,2);
      line('#15d0c6',5,31,149,31,162,56,162);
      // Profile, sunglasses, swept hair and short beard.
      shape('M79 39L101 41L99 68L89 77L75 65Z',skin,ink);
      shape('M73 38Q70 17 93 14Q113 14 114 35L120 43L114 46L112 57Q108 66 94 60L79 52Z',grad(83,16,110,54,'#ffb369','#bc6638'),ink);
      shape('M76 53Q65 43 66 28Q61 21 73 16Q80 5 98 10Q117 4 118 17Q118 26 91 27L84 42Z','#141d34',ink,3);
      shape('M70 25Q86 10 111 14L93 18L89 22Z','#43506b');
      shape('M86 42L101 53Q111 48 115 51L113 60Q97 72 83 53Z',ink);
      line(ink,4,84,35,114,32);
      shape('M96 33H116L113 44L101 43Z','#235486',ink,3);
      line('#61ebff',2,102,36,109,35);
      oval(81,41,5,7,skin,ink,2);
      shape('M75 60L96 70L86 82L70 66Z',milk,ink,3);
      arm(t,true);
    }
    cache.set(key,canvas);return canvas;
  };
})();
