// One atlas for the WebGL and Canvas renderers. The road owns world movement.
// Draw the pedestrian with shoes at 87% of the square, the spark at its centre.
(() => {
 'use strict';
 const frames=14, cache=[], tau=2*Math.PI;
 const {sin,cos,max,min}=Math;
 const ink='#101c38',ivory='#fff6d9',skin='#ca7746';
 window.impactSprite=(type,progress=0,side=1)=>{
   const person=type==='pedestrian',rev=side<0;
   const i=Math.round(max(0,min(1,Number(progress)||0))*(frames-1));
   const key=(2*Number(person)+Number(rev))*frames+i;
   if(cache[key])return cache[key];
   const cv=document.createElement('canvas');
   cv.width=cv.height=288;
   const c=cv.getContext('2d'),t=i/(frames-1);
   c.scale(288/448,288/448);c.lineJoin='round';c.lineCap='round';
   if(rev){c.translate(448,0);c.scale(-1,1)}
   function paint(p,color,stroke,width){
     if(color){c.fillStyle=color;c.fill(p)}
     if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
   }
   const shape=(d,color,stroke,w=4)=>paint(new Path2D(d),color,stroke,w);
   function oval(x,y,rx,ry,color,stroke,width=4){
     const path=new Path2D();path.ellipse(x,y,rx,ry,0,0,tau);paint(path,color,stroke,width)
   }
   function line(color,width,x,y,...pts){
     const path=new Path2D();path.moveTo(x,y);
     for(let j=0;j<pts.length;j+=2)path.lineTo(pts[j],pts[j+1]);
     paint(path,null,color,width)
   }
   if(!person){
     c.translate(224,224);
     const swell=min(1,.45+3*t),life=1-t;
     c.globalAlpha=min(1,life*2.6);
     // The white core collapses while the longer incandescent sparks separate.
     for(let j=0;j<17;j++){
       const a=j*2.4-.6,tip=(142+64*cos(j*5))*(.52+.48*t);
       const tail=tip*(.13+.87*t),thick=(j%3===1?9:5)*life;
       c.save();c.rotate(a);c.translate(0,20*t*t*sin(a));
       const p=new Path2D();
       p.moveTo(tail,0);p.lineTo(tail+12*life,-thick);p.lineTo(tip,0);
       p.lineTo(tail+8*life,thick);p.closePath();
       paint(p,j%3?'#ffdb33':'#fffbe2','#ed6110',3*life);
       if(j%2===0)line('#ffffff',2.5*life,tail+5*life,0,tip,0);
       c.restore()
     }
     if(t<.77){
       const s=swell*(1-t/.77);
       for(let j=0;j<3;j++){
         const p=new Path2D();
         for(let n=0;n<22;n++){
           const a=tau*n/22-.32;
           const r=(n%2?56:148+34*sin(n*2))*s*[1,.79,.54][j];
           p.lineTo(r*cos(a),r*sin(a))
         }
         p.closePath();paint(p,['#ff640d','#ffda16','#fffceb'][j],j===0?ink:null,5*s)
       }
     }
     for(let j=0;j<7;j++){
       c.save();c.translate(204-140*t-7*j,(j-3)*15+95*t*t);
       c.rotate(-.32+.42*t);const q=life*(j%2?2.2:3.6);
       line('#f9730c',q*2.4,0,0,-life*139,0);line('#fffbd5',q,0,0,-life*124,0);c.restore()
     }
   }else{
     const shock=sin(Math.PI*Math.pow(t,.66)),spring=sin(2*tau*t)*(1-t);
     const lift=Math.min(1,.23+4*t)*(1-.5*t*t);
     const hipsX=224+16*spring,hipsY=248+11*shock+6*spring;
     // Brace on one foot, step across, then bring the trailing shoe in.
     function leg(near){
       const u=min(1,max(0,near?t*2:t*2-1)),step=u*u*(3-2*u);
       const x=hipsX+(near?9:-9),y=hipsY;
       const ax=224+(near?12+39*step:-54+26*step),ay=374-27*sin(u*Math.PI);
       const dx=ax-x,dy=ay-y,len=Math.hypot(dx,dy);
       const bend=Math.sqrt(max(0,69*69-len*len/4))*(near?1:-1)/len;
       const kx=(x+ax)*.5+dy*bend,ky=(y+ay)*.5-dx*bend;
       line(ink,38,x,y,kx,ky);line(ink,31,kx,ky,ax,ay-4);
       line(near?'#28477d':'#182b51',30,x,y,kx,ky);
       line(near?'#28477d':'#182b51',23,kx,ky,ax,ay-4);
       line('#647f9d',6,ax-10,ay-10,ax+10,ay-10);
       c.save();c.translate(ax,ay);c.rotate(-.32*sin(u*Math.PI));
       shape('M-13 -5L3 -5L12 1L25 5Q32 7 30 15H-14Z',near?'#f4431e':'#90203a',ink);
       shape('M-14 9Q3 12 30 8V14Q29 17 25 17H-13Z',ivory,ink,2);
       line(ivory,3,8,0,4,5);line(ivory,3,14,3,11,6);c.restore()
     }
     function arm(s){
       const ax=83+s*15,ay=81,upper=1.50-lift*1.53+.18*s;
       const ex=ax+s*47*cos(upper),ey=ay+47*sin(upper);
       const lower=.5-2.01*lift+.13*spring;
       const wx=ex+s*42*cos(lower),wy=ey+42*sin(lower);
       line(ink,24,ax,ay,ex,ey,wx,wy);line(skin,16,ax,ay,ex,ey,wx,wy);
       const sx=ax+(ex-ax)*.69,sy=ay+(ey-ay)*.69;
       line(ink,33,ax,ay,sx,sy);line(s===1?'#ffb819':'#ef7713',25,ax,ay,sx,sy);
       line(ivory,4,sx-8*sin(upper),sy+s*8*cos(upper),sx+8*sin(upper),sy-s*8*cos(upper));
       c.save();c.translate(wx,wy);c.rotate(s*(lower+Math.PI/2));
       for(const col of [ink,skin])for(let j=-1;j<=1;j++)
         line(col,col===ink?10:5,j*4,-4,j*9,-20+5*Math.abs(j));
       oval(0,-3,11,11,skin,ink,3);line(skin,11,-5,-10,5,-10);c.restore()
     }
     leg(false);leg(true);
     c.save();c.translate(hipsX,hipsY);c.rotate(.23*spring+.24*shock);c.translate(-83,-158);
     arm(-1);
     const shirt=c.createLinearGradient(56,80,110,80);
     shirt.addColorStop(0,'#f75a0d');shirt.addColorStop(.5,'#ffb70b');shirt.addColorStop(1,'#ffdf24');
     shape('M55 149L61 91Q60 66 81 60L99 63Q118 73 111 105L104 151Z',shirt,ink,5);
     shape('M66 109L104 128L84 128L104 141L64 138Z','#f1780e');
     shape('M55 144L105 145L106 157L52 157Z',ink);
     line(ink,11,99,68,54,135);line('#18b9ba',5,99,68,54,135);
     c.save();c.translate(51,126);c.rotate(.44*spring+.2*shock);
     shape('M-28 1Q-28 -7 -20 -7H16Q23 -7 23 1V36Q23 46 15 46H-20Q-28 46 -28 38Z','#037f94',ink);
     shape('M-30 -7H24V14H-30Z','#10d2bc',ink);
     shape('M-12 9H1V21H-12Z',ivory,ink,2);c.restore();
     shape('M79 39L101 41L99 68L89 77L75 65Z',skin,ink);
     shape('M73 38Q70 17 93 14Q113 14 114 35L120 43L114 46L112 57Q108 66 94 60L79 52Z','#ec9454',ink);
     shape('M76 53Q65 43 66 28Q61 21 73 16Q80 5 98 10Q117 4 118 17Q118 26 91 27L84 42Z','#141d34',ink,3);
     shape('M70 25Q86 10 111 14L93 18L89 22Z','#43506b');
     shape('M86 42L101 53Q111 48 115 51L113 60Q97 72 83 53Z',ink);
     line(ink,4,84,35,114,32);
     shape('M96 33H116L113 44L101 43Z','#235486',ink,3);
     line('#61ebff',2,102,36,109,35);oval(81,41,5,7,skin,ink,2);
     oval(108,55,5,3+shock*3,ivory,ink,2);
     shape('M75 60L96 70L86 82L70 66Z',ivory,ink,3);
     arm(1);c.restore();
     if(t<.78){
       c.globalAlpha=min(1,3*(.78-t));
       c.translate(hipsX+130*shock*.23+63*spring,92+29*shock);
       for(const a of [-.7,-.03,.64]){
         c.save();c.rotate(a);c.translate(0,-9*shock);
         shape('M-6 -53L-9 -76L7 -81L4 -54Z','#ffffff',ink,4);c.restore()
       }
     }
   }
   return cache[key]=cv;
 };
 // Give the tumbling silhouette a bright edge against busy shopfronts.
 let trail;
 window.tumbleTrail=()=>{
   if(trail)return trail;
   const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
   const c=canvas.getContext('2d');
   c.translate(128,128);
   for(const [angle,radius,length] of [[0,97,1.4],[2.45,91,1.2],[3.18,103,.93],[5.4,88,.75]]){
     c.save();c.rotate(angle);
     c.beginPath();c.arc(0,0,radius,0,length);c.arc(0,0,radius-9,length,length-.03,true);
     c.quadraticCurveTo(radius*.94,radius*.71,radius,0);c.closePath();
     c.fillStyle='#fff6b3';c.fill();c.strokeStyle='#ffac18';c.lineWidth=2;c.stroke();
     c.rotate(length);c.translate(radius-4,0);c.beginPath();
     for(let i=0;i<8;i++){
       const a=Math.PI*i/4,r=i%2?5:15;
       c.lineTo(Math.cos(a)*r,Math.sin(a)*r)
     }
     c.closePath();c.fillStyle='#fff';c.stroke();c.fill();c.restore()
   }
   return trail=canvas
 };
})();
