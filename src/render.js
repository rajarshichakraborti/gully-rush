/* Project the track into a chase view. One lane is the unit of lateral distance. */
(() => {
 'use strict';
 const {clamp}=Gully;
 const {money,asphalt,surface}=arcadeArt;
 const sin=Math.sin,cos=Math.cos,min=Math.min,max=Math.max,abs=Math.abs;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 window.makeView=(canvas,outputCanvas)=>{
 let c=canvas.getContext('2d',{alpha:false}),W,H,D,M,Y,B,L,F,V,sky,city='',t,travel,home,ride,base,pattern,recorded,shake=0,trail=[],speed,weather;
 let variant="sport",scaleLimit=2,slowFrames=0,turn=0,follow=0;
 let framesSeen=0,sampleTime=0,missedWindows=0,reducedDetail=false,replay=false;
 let nextLimit=null,portrait=null,parked=null,garageDisabled=false,primed=false;
 // Keep canvas backing stores and the cached skyline stable from start to finish.
 // Apply a learned pixel budget at the next garage/grid transition only.
 function reset(){
   trail=[];shake=0;slowFrames=framesSeen=sampleTime=missedWindows=0;
   if(nextLimit!==null){
     scaleLimit=nextLimit;nextLimit=null;reducedDetail=false;resize()
   }
 }
 const cpu=c,gpuCanvas=outputCanvas||document.getElementById('glworld');
 let gl,usingGL=false,raceSky=null,cockpit=false;
 function warm(data){
   // Garage idle and the pre-clock grid can have different vehicle selections.
   if(!outputCanvas&&!replay&&gpuCanvas.hidden){
     try{window.RushCockpit?.prime?.(data.run?.ride,W,H,D)}catch{/* Draw on demand. */}
   }
   if(primed||!gpuCanvas.hidden||!W||!H||gl&&!gl.draw)return;
   const prevSky=sky,prevCity=city,prevY=Y,prevRoad=recorded,prevWeather=weather;
   try{
     if(gpuCanvas.width!==canvas.width)gpuCanvas.width=canvas.width;
     if(gpuCanvas.height!==canvas.height)gpuCanvas.height=canvas.height;
     const gpu=gl||window.makeThreeRace?.(gpuCanvas);
     if(!gpu||gpu.lost())return;
     gl=gpu;usingGL=true;primed=true;
     // Build the common traffic meshes and upload their textures before they
     // enter the chase camera. This preview is never displayed or advanced.
     const run=Object.create(data.run);
     run.items=run.rivals.concat(['bus','auto','erickshaw','bike','scooter','car','car','taxi','truck','coin','pad','hole','bolt','pulse','pedestrian','barrier','cow','wrongway','police']
       .map((kind,i)=>({kind,d:56+6*i,lane:i%3-1,paint:i===5?1:2,dir:1})));
     // Prime boost and speed streaks while the garage frame is still visible.
     run.v=125;run.throttle=1;run.nitro=1;run.t=1;
     frame({...data,run},0);
     gpu.prime?.()
   }catch{
     // A failed preview must never prevent the normal renderer fallback.
     gl?.dispose?.();gl=undefined
   }finally{
     usingGL=false;sky=prevSky;city=prevCity;Y=prevY;recorded=prevRoad;weather=prevWeather
   }
 }
 function graphics(on){
   if(on&&gl===undefined){
     try{gl=window.makeThreeRace?.(gpuCanvas)||window.makeGLRace?.(gpuCanvas)||null}catch{gl=null}
   }
   usingGL=!!(on&&gl&&!gl.lost());
   if(gpuCanvas.hidden===usingGL)gpuCanvas.hidden=!usingGL;
   if(usingGL){
      if(gpuCanvas.width!==canvas.width)gpuCanvas.width=canvas.width;
      if(gpuCanvas.height!==canvas.height)gpuCanvas.height=canvas.height;
      gl.begin?.();c=gl.ctx||cpu
   }else c=cpu;
 }
 function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   const d=replay?1:Math.min(devicePixelRatio||1,scaleLimit,Math.sqrt((w<h?1190000:1420000)/Math.max(1,w*h)));
   if(w===W&&h===H&&d===D)return;
   W=w;H=h;D=d;raceSky=null;portrait=null;
   canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);M=W/2;
   sky=null;recorded=null;pattern=null
 }
 resize();
 function poly(col,...p){
   c.beginPath();c.moveTo(p[0],p[1]);
   for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);
   c.closePath();c.fillStyle=col;c.fill()
 }
 function rect(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function ellipse(col,x,y,w,h){if(w<=0||h<=0)return;c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.fillStyle=col;c.fill()}
 function line(col,lw,...p){
   c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.moveTo(p[0],p[1]);
   for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);c.stroke()
 }
 function grad(y,h,...colors){
   let g=c.createLinearGradient(0,y,0,y+h);
   colors.forEach((q,i)=>g.addColorStop(i/(colors.length-1),q));return g
 }
 function scale(z){return F/max(.25,F+z)}
 function py(k){return Y+B*k}
 function px(l,k){return M+(l-follow)*L*k+turn*max(0,1-k)**2}
 function sprite(img,x,y,w){let h=img.height/img.width*w;c.drawImage(img,x-w*.5,y-h,w,h)}
 // Sprites are anchored at the wheels or shoes. Keep the pivot at body centre.
 function rollAt(x,y,height,angle){
   c.translate(x,y-height*.5);c.rotate(angle);c.translate(0,height*.5)
 }
 function glint(x,y,r){
   c.save();c.translate(x,y);c.rotate(.2);
   poly('#fffde0',0,-r*1.5,r*.23,-r*.25,r,0,r*.23,r*.25,0,r*1.5,-r*.23,r*.25,-r,0,-r*.23,-r*.25);
   c.restore()
 }
 function streamers(side){
   c.save();if(side===1){c.translate(W,0);c.scale(-1,1)}
   const end=min(W*.31,H*.57),a=H*.098,b=min(H*.075,W*.089);
   const cord=f=>a+.053*H*f+sin(f*2.96)*b;
   c.beginPath();c.moveTo(0,a);
   for(let j=1;j<=40;j++)c.lineTo(end*j/40,cord(j/40));
   c.strokeStyle='#654044';c.lineWidth=1.6;c.stroke();
   line('#594250',1.8,end-1,cord(1),end+W*.024,cord(1)+H*.018,M,H*.181);
   const cols=['#ff7137','#fff9c9','#16b784','#ffbd0b','#fc475c','#21c6c8'];
   for(let i=0;i<13;i++){
     let u=i/13,v=u+.062,x=end*u,z=end*v;
     poly(cols[(i+(side===1?2:0))%6],x,cord(u),z,cord(v),x+end*.035,cord(u)+end*.08*(1-.45*u))
   }c.restore()
 }
 function skyline(){
   const hh=Math.ceil(Y);
   const cv=surface(Math.ceil(W*D),Math.ceil(hh*D),g=>{
     g.scale(D,D);drawSkyline(g,W,hh,city,home?null:weather)
   });
   return cv
 }
 function crane(x,y,q,s){
   c.save();c.translate(x,y);c.scale(s*q,q);
   let a='#db7b31',b='#f7ac30',d='#9e613d';
   rect(a,-6,-144,12,144);rect(b,-6,-144,3,144);
   for(let j=0;j<14;j++)line(d,1.7,-5,-j*10,5,-(j+1)*10);
   line(d,1,-44,-141,0,-170,114,-140);poly(a,-6,-140,0,-173,6,-140);
   rect(a,-47,-148,188,9);
   for(let j=0;j<18;j++)poly(b,-46+j*10,-147,-37+j*10,-147,-41+j*10,-140);
   rect(d,-46,-140,23,12);rect(d,3,-139,13,14);rect('#99c5db',6,-137,8,7);
   line('#644654',1,100,-140,100,-93);rect(a,97,-94,6,8);c.restore()
 }
 function backdrop(){
   c.drawImage(sky,0,0,W,Math.ceil(Y)+1);
   if(city==='Bengaluru')blrMetro(c,W,H,Y,t);
 }
 function farCity(){
   if(!home)backdrop();
   rect(grad(Y,H-Y,'#f2c98b','#b58669','#705569'),0,Y,W,H-Y);
   if(W>H*.83 && city!=='Bengaluru')crane(M-W*.162,Y,H*.00093,1);
   for(let s of [-1,1]){
     for(let j=0;j<18;j++){
       const x=M+s*(.15*W+((j*1.73)%8)*.056*W);
       const h=H*(.03+.017*(j%5)),y=Y+H*.027*(j%6);
       rect(['#bd7b6b','#eaa872','#ebc18d','#a99799'][j%4],x,y-h*.4,W*.08,h*2);
       rect('#ffdc98',x-1,y-h*.4,W*.08+2,4);
     }
   }
 }
 function buildings(s){
   // Both street walls project toward the same horizon. The near shops pass outside the camera.
   let step=home?13.5:26,slot=Math.floor(travel/step),phase=travel%step;
   const reach=max(2.22*L,W*.63),facadeW=min(.39*H,W*.34);
   for(let i=7;i>=0;i--){
     let j=slot+i+(s<0?3:0),z=i*step-phase+(s<0?5.8:9.5);
     if(z<-F*.85)continue;
     let k=scale(z),r=scale(z+step),x=M+s*reach*k,xf=M+s*reach*r;
     let w=k*facadeW,im=shopSprite((j+Gully.cities.indexOf(city))%6,city);
     let y=py(k)+k*H*.12,fy=py(r)+r*H*.12;
     let roof=y-w*(im.height-113)/im.width,farRoof=fy-r*facadeW*(im.height-113)/im.width;
     if(i>=4&&i<6){
       poly(['#b26059','#a65951','#bd7c60','#906169'][j%4],xf,farRoof,x,roof,x,y,xf,fy);
       for(let m=1;m<=3;m++){
         let y1=roof+(y-roof)*m*.219,y2=farRoof+(fy-farRoof)*m*.219;
         line('#ffcf98',max(1,4*k),x,y1,xf,y2);
         for(let n=0;n<3;n++){
           let a=n*.3+.07,b=a+.17;
           let win=(q,t=0)=>[x+(xf-x)*q,y1+(y2-y1)*q+((y-roof)*(1-q)+(fy-farRoof)*q)*t];
           poly('#384560',...win(a,-.145),...win(b,-.145),...win(b,-.02),...win(a,-.02))
         }
       }
     }
     if(i<4&&Math.abs(xf-M)<M&&Math.abs(xf-x)>1){
       // Exclude the portion of an approaching facade already behind the camera.
       const visibleFrom=Math.max(0,(Math.abs(x-M)-M)/Math.abs(xf-x));
       const first=Math.min(visibleFrom,.999);
       const count=home?Math.min(260,Math.ceil(Math.abs(xf-x)/2)):Math.min(42,Math.ceil(Math.abs(xf-x)*(1-first)/6));
       const slices=Math.max(1,count);
       for(let a=0;a<slices;a++){
         const l=first+(1-first)*a/slices,r=first+(1-first)*(a+1)/slices,p=(l+r)/2;
         const dx=x+(xf-x)*l,xb=x+(xf-x)*r,by=y+(fy-y)*p,hh=(y-roof)*(1-p)+(fy-farRoof)*p;
         if(Math.min(dx,xb)>W||Math.max(dx,xb)<0)continue;
         // Keep signs aligned as storefronts recede toward the horizon.
         const shear=((fy-y)*.67+(farRoof-roof)*.33)/(xf-x);
         c.save();c.translate(Math.min(dx,xb),by-hh-shear*Math.abs(xb-dx)*.5);
         if(c.transform)c.transform(1,shear,0,1,0,0);
         c.drawImage(im,480*(s<0?l:1-r),113,480*(r-l),im.height-113,0,0,Math.abs(dx-xb)+.9,hh);
         c.restore();
       }
       poly(s===-1?'#39263f32':'#321b3526',xf,farRoof,x,roof,x,y,xf,fy)
     }
     if(x>-w&&x<W+w)c.drawImage(im,x-(s<0?w:0),y-w*im.height/im.width,w,w*im.height/im.width);
     if(i>2){
       c.globalAlpha=.16*(i-2);rect('#ffd9ae',x-(s<0?w:0),roof,w,y-roof);c.globalAlpha=1;
     }
   }
 }
 function lamp(x,y,q,s){
   c.save();c.translate(x,y);c.scale(s*q,q);
   poly('#303957',-5,0,-2,-239,3,-239,7,0);rect('#ffd385',-2,-209,2,199);
   line('#303957',5,0,-237,-14,-259,-55,-264);
   line('#c5c2af',2,0,-240,-13,-261,-55,-266);
   poly('#293754',-46,-269,-90,-266,-94,-260,-53,-258,-43,-262);
   rect('#fff5b3',-89,-262,35,3);
   line('#303957',3,-15,-211,14,-211);
   for(let i=-1;i<2;i++)rect('#303957',i*11-2,-218,4,8);
   c.restore()
 }
 // Street traffic runs below the elevated playable lanes.
 function serviceRoads(){
   const baseY=Y+B+.135*H, reach=L*2.22;
   for(let s of [-1,1]){
     const outer=reach+min(.35*L,W*.16);
     poly('#73696b',M,Y,M+s*outer*2,2*baseY-Y,M+s*L*3.02,2*baseY-Y);
     line('#e5c59b',2,M,Y,M+s*outer*2,2*baseY-Y);
     const rides=['auto','scooter','erickshaw','bike','bus','scooter','auto','bike'];
     for(let j=7;j>=0;j--){
       const frame=travel*.61+(s>0?3.5:0);
       const z=14*j-frame%14;
       if(z<-F*.55)continue;
       const idx=(j+Math.floor(frame/14)+(s===1?4:0))%rides.length;
       const k=scale(z);
       const kind=rides[idx],img=vehicleSprite(kind);
       const w=k*L*({auto:.41,erickshaw:.385,scooter:.237,bike:.248,bus:.545}[kind]);
       const x=M+s*(reach-.035*L+(idx%2)*.14*L)*k,y=Y+(baseY-Y)*k;
       if(x<-w||x>W+w)continue;
       shadow(x,y,w,.09*w);
       sprite(img,x,y,w);
     }
   }
 }
 function edges(s){
   let step=home?14:22,phase=travel%step;
   let edge=1.74*L;
   for(let i=7;i>=-1;i--){
     let z=i*step-phase+3.2;
     if(z<-F*.7)continue;
     let idx=i+Math.floor(travel/step)+20;
     let k=scale(z),r=scale(z+step);
     let x=M+s*edge*k,y=py(k),xf=M+s*edge*r;
     let h=H*.00114;
     if((s<0||idx%2===0)&&k<2){
       let w=min(H*.53,W*.37)*k;
       let palm=(city==='Mumbai'||(idx+(s<0?1:0))%3===0);
       rect('#86503d',x+s*w*.53-w*.023,y+k*H*.069,w*.046,H*.21*k);
       const blossom=city==='Bengaluru'&&(idx+(s>0?0:2))%4===0;
       sprite(roadSprite(blossom?'blossom':palm?'palm':'tree'),x+s*w*.53,y+k*H*.075,w)
     }
     for(let j=0;j<2;j++){
       let offset=(212+9*j)*h;
       if(x>W*2||x< -W)continue;
       let ay=y-offset*k,by=py(r)-offset*r;
       c.beginPath();c.moveTo(x,ay);c.quadraticCurveTo((x+xf)*.5,(ay+by)*.5+H*k*(.048+j*.017),xf,by);
       c.lineWidth=max(.6,k*1.6);c.strokeStyle='#383251';c.stroke();
     }
     lamp(x,y,k*h,s);
   }
 }
 function span(col,l1,l2,k,r){
   poly(col,px(l1,k),py(k),px(l2,k),py(k),px(l2,r),py(r),px(l1,r),py(r))
 }
 function asphaltRoad(){
   let near=(H-Y)/B+.02;
   rect(grad(Y,H-Y,'#9c8481','#615d68','#494b5e','#34394d'),0,Y,W,H-Y);
   for(let s of [-1,1]){
     span(grad(Y,H-Y,'#aa8c85','#68616b','#4c4c5c','#343749'),.51*s,1.58*s,0,near);
     for(let a of [.28,.75,1.27])span('#2e28361c',a*s,(a+.092)*s,0,near);
   }
   if(!pattern)pattern=c.createPattern(asphalt,'repeat');
   c.save();c.translate(0,(travel*20)%512);c.fillStyle=pattern;c.fillRect(0,-512,W,H+520);c.restore();
   const d=travel;
   const dash=home?6.8:10.8;
   for(let j=Math.floor((d-F+1)/dash);j<=(d+200)/dash;j++){
     const z=j*dash-d;let k=min(near,scale(z)),r=min(near,scale(z+dash*.52));
     if(k<=r)continue;
     for(let s of [-1,1])span('#fff6d7',.478*s,.522*s,k,r);
   }
   for(let s of [-1,1]){
     span('#fff0bc',1.43*s,1.457*s,0,near);
     span('#201e345f',1.472*s,1.62*s,0,near);
   }
 }
 function curb(s){
   const edge=1.57,hh=.07*H;
   let near=(H-Y)/(B-hh)+.1;
   let edgeY=k=>py(k)-hh*k;
   poly('#2d2936',M,Y,px(edge*s,near),py(near),px(edge*s,near),edgeY(near));
   const stride=home?1.95:4.5;
   for(let i=Math.floor((travel-F)/stride);i<Math.ceil((travel+200)/stride);i++){
     let z=i*stride-travel,k=min(near,scale(z)),r=min(near,scale(z+stride));
     if(k===r)continue;
     let x=px(s*edge,k),xf=px(s*edge,r);
     if(i%2)poly(s>0?'#e1940c':'#ffc32a',x,py(k),x,edgeY(k),xf,edgeY(r),xf,py(r));
     poly(i%2?'#ffe474':'#575568',x,edgeY(k),px(1.735*s,k),edgeY(k),px(1.735*s,r),edgeY(r),xf,edgeY(r));
   }
   line('#f8c575',2,M,Y,px(edge*s,near),edgeY(near));
   line('#201e36',2.2,M,Y,px(edge*s,near),py(near));
 }
 function road(){
   farCity();
   buildings(-1);buildings(1);
   if(city==='Bengaluru'&&!home)serviceRoads();
   edges(-1);edges(1);
   c.save();
   poly('#574f5c',M,Y,px(1.62,V),H+1,px(-1.62,V),H+1);c.clip();
   asphaltRoad();
   c.restore();
   curb(-1);curb(1);
   rect(grad(Y-.065*H,H*.17,'#ffdfad00','#ffdfad50','#ffdfad00'),0,Y-.065*H,W,H*.17);
   if(home){for(let s of [-1,1])streamers(s)}
 }
 function shadow(x,y,w,h){
   ellipse('#16152c40',x+w*.04,y,w*.59,h);ellipse('#1213288c',x,y,w*.47,h*.66);
 }
 function streetVehicle(kind){
   return kind==='taxi'&&city==='Kolkata'&&window.StreetArt?.feature?StreetArt.feature('taxi'):roadSprite(kind,city)
 }
 function prop(kind,lane,z,factor,fleet){
   if(z<-F*.41||z>293)return;
   let k=scale(z),x=px(lane,k),y=py(k);
   let img=Gully.rides[kind]?vehicleSprite(kind,fleet):streetVehicle(kind);
   let w=L*k*(factor||({truck:.69,auto:.52,bus:.66,bike:.34,scooter:.33,erickshaw:.51,warning:.34,barrier:.72,taxi:.66,cone:.31})[kind]);
   shadow(x,y,w,w*.073);sprite(img,x,y,w)
 }
 function coin(l,z,rise=0){
   const k=scale(z),x=px(l,k),sz=min(L*.268,H*.099)*k*(home?1.02:.91);
   if(z< -3.8||z>235)return;
   const a=t*3.3+z*.087+l*.7;
   let y=py(k)-sz*(.74+.07*sin(a))-rise*k*H*.235;
   let w=sz*(.84+.15*cos(a));
   ellipse('#28203945',x,py(k),sz*.4,sz*.064);
   c.drawImage(money,x-w*.5,y-sz*.5,w,sz);
   let light=(.5+.5*sin(t*4+z*.8))**4;
   if(light>.12)glint(x-sz*.26,y-sz*.33,sz*.22*light)
 }
 const labels=new Map();
 function raceLabel(it){
    const key=(it.boss?'*':'')+it.name+it.color;
    if(!labels.has(key))labels.set(key,surface(178,60,g=>{
      g.beginPath();g.roundRect(2,1,174,47,12);g.fillStyle=it.boss?'#6e1f35':'#102144';g.fill();
      g.lineWidth=4;g.strokeStyle=it.color;g.stroke();
      g.beginPath();g.moveTo(78,46);g.lineTo(89,59);g.lineTo(100,46);g.fillStyle=it.color;g.fill();
      g.fillStyle='#ffffff';g.textAlign='center';g.font='italic 900 32px system-ui';g.fillText((it.boss?'★ ':'')+it.name.toUpperCase(),89,36,153)
    }));
    return labels.get(key)
 }
 function spiral(x,y,w,f,side){
   if(reduced||f<.04||f>.82)return;
   c.save();c.translate(x,y);c.rotate(f*7.8*side);c.scale(side,1);
   c.globalAlpha=min(1,(f-.04)*8,(.82-f)*7);
   c.drawImage(tumbleTrail(),-w*.5,-w*.5,w,w);c.restore()
 }
 let tyreDust;
 function skid(owner,kind,x,y,w,angle){
   if(reduced||abs(angle)<=7)return;
   const intensity=min(1,(abs(angle)-7)/31),length=w*(.65+intensity);
   const track=kind==='bike'||kind==='scooter'?0:w*.31;
   const dx=-length*((owner.slideVelocity??angle*.085)*.11+angle*.003);
   if(!tyreDust)tyreDust=surface(96,96,g=>{
     const f=g.createRadialGradient(48,48,1,48,48,47);
     f.addColorStop(0,'#fffffa');f.addColorStop(.48,'#fff5dfaa');f.addColorStop(1,'#dce2f000');
     g.fillStyle=f;g.fillRect(0,0,96,96)
   });
   c.save();
   for(let s=track?-1:0;s<=1;s+=2){
     const ax=x+track*s,ex=ax+dx+s*length*.15,ww=w*(track?.054:.078);
     const ink=grad(y,length,'#17182fdd','#23233891','#29263700');
     poly(ink,ax-ww,y,ax+ww,y,ex+ww*.65,y+length,ex-ww*.65,y+length);
     for(let j=0;j<3;j++){
       const f=(t*2.9+j/3+.13*s+1)%1,r=w*(.32+f*.51);
       c.globalAlpha=.56*Math.sqrt(intensity)*sin(Math.PI*f);
       c.drawImage(tyreDust,ax+(ex-ax)*f*.72-r*.5,y+length*f*.42-r*.44,r,r*.77)
     }
   }
   c.restore()
 }
 // Both cameras use the original contact point, even if the player steers
 // during the flip. Finish the spin at the shoulder before leaving the frame.
 function launch(e){
   const f=clamp(e.age/e.duration,0,1),start=e.actor.lane;
   const side=Math.sign(start-e.x)||Math.sign(start)||e.side;
   const z=1.7+(reduced?1:4.1)*f*(2-f),k=scale(z);
   const edge=(W*.5-side*(px(0,k)-W*.5))/(L*k);
   const shoulder=max(side*start+.38,min(1.55,edge-.34));
   const sweep=reduced?f:1-(1-f)**2.4;
   const exit=clamp((f-.77)/.23,0,1)**2;
   const lane=start+(side*shoulder-start)*sweep+side*max(0,edge+1.15-shoulder)*exit;
   return {f,side,z,lane}
 }
 function raceWorld(run){
   const fleet=window.RushFleet?.(city,run.route);
   drawRaceRoad({c,W,H,Y,B,L,F,V,M,city,t,travel,run,sky,scale,px,py});
   let actors=run.items;
   if(run.peer||run.pack||run.ghost){
     actors=run.items.slice();
     for(const other of run.pack||(run.peer?[run.peer]:[]))if(other&&other.active!==false)actors.push({...other,rival:true,network:true});
     if(run.ghost&&run.ghost.d>=run.d)actors.push({...run.ghost,rival:true,network:true,isGhost:true})
   }
   const vis=[];
   for(const o of actors){
     // Sort and cull riders by their visible trajectory, not race distance.
     const contact=o.rival&&Gully.contactPose(run,o);
     if(contact)vis.push({...o,contact,lane:contact.lane,d:travel+contact.z});
     else if((!o.done||o.kind==='gap')&&o.d-travel<315&&o.d-travel>(o.kind==='gap'?-38:-13))vis.push(o)
   }
   vis.sort((a,b)=>b.d-a.d);
   for(const o of vis)if(o.kind==='pedestrian'){
     const z=o.d-travel,k=min(V,scale(z-3)),r=scale(z+3);
     for(let j=-6;j<=6;j++)span('#fff8da',j*.23-.072,j*.23+.072,k,r);
     for(const s of [-1,1]){
       const m=scale(z-5);
       if(m<1.45)sprite(crossingSprite('sign'),px(s*1.49,m),py(m),L*m*.53)
     }
   }
   for(const g of run.gaps){
     const z=g+92-travel;
     if(z>218||z< -20)continue;
     const lane=run.landingLane(g),k=min(V,scale(z-11)),r=min(V,scale(z+11));
     span('#c9ff38',lane-.48,lane+.48,k,r);span('#047664',lane-.43,lane+.43,k,r);
     for(let i=-7;i<10;i+=6){
       const a=scale(z+i),b=scale(z+i+2.8);
       for(const s of [-1,1])poly('#deff56',px(lane+s*.37,a),py(a),px(lane,b),py(b),px(lane,b*1.043),py(b*1.043),px(lane+s*.37,a*1.05),py(a*1.05))
     }
   }
   // Delivery markers are renderer-only; they cannot collide, grant items,
   // or change the deterministic race simulation.
   const bay=run.delivery?.stations[run.delivery.index];
   if(bay){
     const z=bay.d-travel,accent=bay.kind==='pick'?'#5bffb8':'#ffd064';
     if(z>-34&&z<270){
       const back=Math.max(0,z-34),front=Math.min(300,z+34);
       if(front>back){
         const k=min(V,scale(back)),r=min(V,scale(front));
         span(accent,bay.lane-.48,bay.lane-.40,k,r);
         span(accent,bay.lane+.40,bay.lane+.48,k,r);
         for(let d=back;d<front-2;d+=8){
           const a=min(V,scale(d)),b=min(V,scale(d+2));
           span(accent,bay.lane-.4,bay.lane+.4,a,b)
         }
       }
       if(z>0)vis.push({kind:bay.kind==='pick'?'delivery-pick':'delivery-drop',d:bay.d,lane:Math.sign(bay.lane)*1.57});
       vis.sort((a,b)=>b.d-a.d)
     }
   }
   for(const o of vis)if(o.kind==='gap'){
     let k=min(V+.02,scale(o.d-travel)),r=scale(o.d+o.len-travel);
     if(k<=r)continue;
     span('#251e32',-1.61,1.61,k,r);
     const hh=Math.min(.08*H*r,(k-r)*B);
     const x0=px(-1.61,r),x1=px(1.61,r);
     rect('#ffba0b',x0,py(r),x1-x0,hh);
     for(let i=0;i<15;i++){
       let x=x0+(x1-x0)*i/15,w=(x1-x0)/30;
       poly('#372638',x,py(r),x+w,py(r),x+2*w,py(r)+hh,x+w,py(r)+hh)
     }
   }
   for(const o of vis){
     const z=o.d-travel,kind=o.kind;
     if(kind==='gap'||(!o.contact&&z< -F*.37))continue;
     const k=scale(z),x=px(o.lane,k),y=py(k);
     if(kind==='pedestrian'){
       if(!o.touched){shadow(x,y,L*k*.33,L*k*.044);sprite(crossingSprite('pedestrian',run.t,o.dir),x,y,L*k*.36)}
       continue
     }
     if(kind==='coin'){coin(o.lane,z,o.rise);continue}
     if(kind==='delivery-pick'||kind==='delivery-drop'){sprite(raceItem(kind),x,y,L*k*.80);continue}
     const streetObj=window.StreetArt?.obstacle(kind);
     if(streetObj){
       if(z>0||abs(o.lane-run.x)>.64){
         const w=L*k*StreetArt.obstacleW(kind)/3.65;
         shadow(x,y,w,.077*w);sprite(streetObj,x,y,w)
       }
       continue
     }
     if(kind==='auto'&&o.turnAngle&&!o.rival){
       const w=.54*L*k;
       shadow(x,y,w,.078*w);
       sprite(abs(o.turnAngle)>Math.PI/2?StreetArt.obstacle('wrongway'):vehicleSprite('auto',fleet),x,y,w*(1+.15*abs(sin(o.turnAngle))));continue
     }
     if(o.rival){
       const contact=o.contact;
       if(!contact&&(z< -3||o.network&&z<3&&abs(o.lane-run.x)<.68))continue;
       const im=kind==='bike'?bikeVariantSprite(o.variant):kind==='car'?stuntCarSprite(o.paint):vehicleSprite(kind);
       const w=L*k*(kind==='bike'||kind==='scooter'?.37:kind==='bus'||kind==='car'?.66:.58);
       const pose=contact&&!reduced?Gully.tumble(contact.f,contact.side,kind):null;
       const h=w*im.height/im.width,cy=y-(contact?(pose?.lift||0)*L*k/3.65:(o.network?o.lift:4*o.jump*(1-o.jump))*H*.24*k);
       const angle=contact||o.lift||o.jump||o.spinAngle?0:o.driftAngle||0;
       const drift=angle*(reduced?.0026:.006),rear=x-drift*w*.51;
       if(contact){
         c.save();
         if(z< -3||(o.network&&z<3&&abs(o.lane-run.x)<.68))c.globalAlpha=clamp((1-contact.f)*7,0,1)
       }
       if(o.isGhost){c.save();c.globalAlpha=.42}
       shadow(x,y,w,.07*w);ellipse(o.stun?'#f95bfd':o.color,x,y-w*.017,w*.46,.045*w);
       if(angle&&!o.isGhost&&z<75)skid(o,kind,rear,y,w,angle);
       if(contact)spiral(x,cy-h*.5,L*k*1.1,contact.f,contact.side);
       c.save();rollAt(rear,cy,h,contact?pose?.roll||0:o.spinAngle||0);
       if(drift)c.rotate(drift);
       sprite(im,0,0,w);c.restore();
       if(o.isGhost)c.restore();
       if(o.strikeTime>0&&!reduced&&!contact)strike(o,rear,cy,w);
       if(!run.gridShot&&(!cockpit||z>9)&&z<(o.boss?145:run.gridSize>=7?78:108)){
         const label=raceLabel(o);
         sprite(label,x,cy-h-3,clamp(k*min(W*.175,94),min(W*.106,46),105))
       }
       if(o.stun&&!reduced)for(let i=0;i<3;i++)glint(x+cos(i*2.09+t*9)*.57*w,cy-h*.8+sin(i*2.09+t*9)*w*.19,w*.11);
       if(contact)c.restore()
     }else if(kind==='finish')sprite(raceItem(kind),x,y,3.52*L*k);
     else if(kind==='ramp'){
       for(let lane of [-1,0,1])sprite(raceItem(kind),px(lane,k),y,L*k*1.03)
     }else if(kind==='pad'||kind==='hole')sprite(raceItem(kind),x,y,L*k*(kind==='hole'?.74:.87));
     else if(kind==='bolt'||kind==='pulse'){
       const w=L*k*.42;
       shadow(x,y,w,w*.1);sprite(raceItem(kind),x,y-w*(.33+.12*sin(t*5)),w)
     }else if(o.stunt||o.lift){
       const im=o.stunt?stuntCarSprite(o.paint):Gully.rides[kind]?vehicleSprite(kind,fleet):streetVehicle(kind);
       const w=L*k*(kind==='bike'||kind==='scooter'?.37:kind==='auto'?.52:.66);
       if(!run.gaps.some(g=>o.d>=g&&o.d<=g+27))shadow(x,y,w,.07*w);
       sprite(im,x,y-H*.229*k*(o.lift||0),w)
     }else prop(kind,o.lane,z,undefined,fleet)
   }
   // Static obstacles have already left the simulation. Advance a short visual
   // reaction on the road without reintroducing a second collision.
   for(const e of run.reactions||[]){
     if(!e.actor)continue;
     const {f:u,side,z,lane}=launch(e);
     const ped=e.type==='pedestrian',kind=ped?'pedestrian':e.actor.kind;
     const k=scale(z),y=py(k),x=px(lane,k);
     const pose=reduced?null:Gully.tumble(u,side,kind),cy=y-(pose?.lift||0)*L*k/3.65;
     spiral(x,cy-L*k*.31,L*k*(kind==='bus'||kind==='truck'?1.45:1.08),u,side);
     c.save();c.globalAlpha=min(1,(1-u)*7);
     if(ped){
       const w=L*k*.91;
       shadow(x,y,w*.27,w*.038);
       rollAt(x,cy,w*.65,pose?.roll||0);
       c.drawImage(impactSprite('pedestrian',reduced?.32:u,side),-w*.5,-w*.87,w,w)
     }else{
       const w=L*k*({bike:.34,scooter:.33,erickshaw:.51,auto:.52,bus:.66,truck:.69,taxi:.66}[kind]||.6);
       const img=window.StreetArt?.obstacle(kind)||(kind==='bike'?bikeVariantSprite(e.actor.variant||'sport'):Gully.rides[kind]?vehicleSprite(kind,fleet):streetVehicle(kind));
       if(pose&&u<.2&&pose.lift<.5){
         for(const sign of [-1,1]){
           const dx=sign*.31*w;
           line('#151a354f',max(2,.073*w),x+dx,y,px(e.actor.lane,1)+dx*.8,H+.1*w)
         }
       }
       shadow(x,y,w,.075*w);
       rollAt(x,cy,w*img.height/img.width,pose?.roll||0);
       sprite(img,0,0,w)
     }
     c.restore()
   }
   if(run.pulseTime>0){
     const f=1-run.pulseTime/.63;
     for(let j=0;j<3;j++){
       const k=scale(140*max(0,f-.09*j)),w=k*L*(1+f*.7);
       c.beginPath();c.ellipse(px(run.x*(1-f),k),py(k)-L*k*.31,w,w*.42,0,0,2*Math.PI);
       c.lineWidth=1+6*(1-f);c.strokeStyle=j%2?'#ffffff':'#e49bff';c.stroke()
     }
   }
   if(run.stun>0&&!reduced)rect('#ee372b20',0,0,W,H);
 }
 function menuProps(){
   if(city==='Bengaluru'){
     prop('bus',-1,26,.75);prop('auto',1,34,.59);
     prop('scooter',-1.36,21,.275);
   }else{prop('truck',-1,31,.75);prop('bus',1,52,.73)}
   prop('warning',-1.42,11,.34);
   prop('barrier',1.16,12.8,.66);
   prop('cone',1.39,-1.9,.22);
   for(let i=2;i>=0;i--){
     let z=[-.3,4.2,10.3][i];
     coin(-.99,z);if(i<2)coin(.96,z-1.4)
   }
 }
 function strike(owner,x,y,w){
   const s=owner.strikeSide||1,phase=sin(Math.PI*clamp(owner.strikeTime/.32,0,1)),bike=['bike','scooter'].includes(owner.ride||owner.kind);
   const px=x+w*s*.24,py=y-w*(bike?.66:.4),tx=x+w*s*(.3+phase*.79),ty=y-w*(.49+.23*phase);
   if(bike){
     line('#25385e',w*.18,px,py,tx,ty);
     line('#151c31',w*.2,tx,ty,tx+s*w*.05,ty-.14*w)
   }
   for(const j of [-1,0,1])line('#ffd85a',w*.024,tx,ty+j*w*.09,tx+w*s*.29*phase,ty+j*w*.17)
 }
 function player(run,data){
   const baseImg=ride==='bike'?bikeVariantSprite(variant):vehicleSprite(ride);
   const img=window.StreetArt?.paintSprite(baseImg,run?run.paintColor:data.paintColor)||baseImg,k=home?1:1-(run.height*.046),air=home?0:run.height;
   const w=home?min(H*({auto:.287,car:.238,bus:.298,bike:.196,scooter:.197,erickshaw:.264})[ride],L*({auto:1.12,car:1.18,bus:1.19,bike:.83,scooter:.83,erickshaw:1.05})[ride]):min(H*(.215+.29*(run.gridShot||0)),L*({auto:.65,car:.705,bus:.716,bike:.41,scooter:.42,erickshaw:.62})[ride]);
   let x=px(home?0:run.x,1),y=py(1);
   let bob=sin(t*(home?3:20))*H*.0018,bodyY=y-air*H*.25+bob;
   const taken=!reduced&&run?.reactions?.find(e=>e.type==='taken');
   const pose=taken?Gully.tumble(taken.age/taken.duration,-taken.side,ride):null;
   const angle=home||pose||air||run.air||run.flight||run.spinAngle||run.over?0:run.driftAngle||0;
   const drift=angle*(reduced?.0026:.006);
   x-=drift*w*.51;
   if(angle)skid(run,ride,x,y,w,angle);
   if(pose)bodyY-=pose.lift*L*k/3.65;
   if(!home&&run.over==='gap'){bodyY+=H*.12}
   if(!home&&run.nitro&&!reduced&&!pose){
     const size=min(w*.85,.15*H);
     c.save();c.globalCompositeOperation='lighter';
     for(let side of [-1,1]){
       const xx=x+w*side*.275,yy=bodyY-w*.055;
       const g=grad(yy,size,'#dafcff','#06bff5','#164bfa00');
       poly(g,xx-w*.12,yy,xx+w*.12,yy,xx+w*.066-run.lean*13,yy+size,xx-w*.066-run.lean*13,yy+size);
       poly('#d9ffff',xx-w*.05,yy,xx+w*.05,yy,xx,yy+size*(.48+.12*sin(t*34)));
     }
     c.restore()
   }
   if(!home&&run.power&&!run.nitro&&!pose){
    c.save();c.globalCompositeOperation='lighter';
    for(let i=0;i<2;i++){
      let a=x+w*(i?.28:-.28);
      poly('#f65a16',a-w*.14,bodyY-w*.13,a+w*.14,bodyY-w*.13,a,bodyY+w*(.48+.16*sin(31*t+i)));
      poly('#ffc525',a-w*.08,bodyY-w*.15,a+w*.08,bodyY-w*.15,a,bodyY+w*.34)
    }c.restore()
   }
   if(!home&&!reduced&&!pose&&run.v>48&&(!angle||abs(angle)<7)){
     const length=H*(.055+.085*clamp((run.v-48)/52,0,1)+.068*(run.throttle||0));
     const glow=grad(y,length,run.nitro?'#6dffffdb':'#fff6d780','#ffe4ad00');
     for(let side of [-1,1]){
       const pos=x+side*w*(ride==='bike'||ride==='scooter'?.09:.30);
       poly(glow,pos-w*.034,y,pos+w*.034,y,pos+w*.08-run.lean*70+side*.045*w,y+length,pos-w*.08-run.lean*70+side*.045*w,y+length);
     }
   }
   if(home||run.over!=='gap'&&!run.gaps?.some(g=>run.d>g&&run.d<g+27))shadow(x,y,w*(1-air*.28),.105*w);
   if(taken)spiral(x,bodyY-w*img.height/img.width*.5,L*k*1.2,taken.age/taken.duration,-taken.side);
   const hit=run?.impact;
   const recoil=hit&&!reduced?hit.side*hit.strength*sin(hit.age*23)*Math.exp(-hit.age*7.5):0;
   c.save();c.translate(x-recoil*.12*w,bodyY+abs(recoil)*.045*w);
   if(!pose)c.rotate(home?0:run.lean*.10+drift-recoil*.19+(run.over?.17:0));
   const sc=k*(run?.over==='gap'?.64:1),sy=sc*(1-(run?.squash||0)*.075+sin(t*3)*.003);
   if(pose||run?.spinAngle)rollAt(0,0,w*img.height/img.width*sy,pose?pose.roll:run.spinAngle);
   c.scale(sc,sy);
   if(run?.power&&!usingGL){c.shadowColor='#ffb800';c.shadowBlur=22*D}
   sprite(img,0,0,w);
   const plate=window.StreetArt?.plate?.((run?run.plate:data.plate)||window.StreetArt?.defaultPlate?.(run?.city||city));
   if(plate){
     const anchor=ride==='bike'?(variant==='delivery'?.445:.46):
       ride==='scooter'?.34:ride==='car'?.222:ride==='bus'?.15:ride==='erickshaw'?.2:.224;
     const pw=w*(ride==='bike'||ride==='scooter'?.465:ride==='bus'?.337:.382);
     c.drawImage(plate,-pw*.5,-anchor*w-.13*pw,pw,pw*.26)
   }
   c.restore();
   if(run?.strikeTime>0&&!reduced)strike(run,x,bodyY,w);
   if(hit&&!reduced&&hit.age<.44){
     const size=min(.31*H,.83*L)*(.8+.28*hit.strength);
     const cx=x+hit.side*.46*w,cy=(pose?y:bodyY)-w*.48;
     c.drawImage(impactSprite('hit',hit.age/.44,hit.side),cx-size*.5,cy-size*.5,size,size)
   }
 }
 function fx(name,lane){
   if(reduced)return;
   let n=({coin:6,smash:26,land:10,crash:30,boost:22})[name]||0;
   if(name==='crash'||name==='smash')shake=1;
   for(let i=0;i<n;i++){
    trail.push({x:px(lane||0,1),y:py(1)-(name==='land'?0:.085*H),vx:(Math.random()-.5)*H*.55,vy:-Math.random()*H*.48,life:.24+Math.random()*.38,max:4+Math.random()*8,color:(name==='land'?'#fff5d8':['#ff9724','#fff398','#ffde19','#ffffeb'][i%4])})
   }
 }
 // A parked portrait uses the very same renderer and meshes as a race.
 // Copy its finished frame once: the hidden GL canvas remains free to warm
 // traffic shaders. A parked vehicle never advances simulation or requests
 // another WebGL frame until the player, viewport or scenery changes.
 function garage(data){
   if(outputCanvas||!data.route||!W||!H)return false;
   const {route,ride,variant,paintColor,plate}=data,revision=window.RushCinema?.revision||0;
   if(portrait&&portrait.route===route&&portrait.ride===ride&&portrait.variant===variant&&
      portrait.paintColor===paintColor&&portrait.plate===plate&&portrait.revision===revision)return true;
   graphics(false);
   portrait={route,ride,variant,paintColor,plate,revision};
   // The same dirty check covers the original Canvas-only garage.
   if(garageDisabled||!window.makeThreeRace)return false;
   try{
     if(gpuCanvas.width!==canvas.width)gpuCanvas.width=canvas.width;
     if(gpuCanvas.height!==canvas.height)gpuCanvas.height=canvas.height;
     if(gl===undefined)gl=window.makeThreeRace(gpuCanvas)||undefined;
     if(!gl?.draw||gl.lost()){garageDisabled=true;return false}
     if(parked?.route!==route){
       const {track,gaps}=new Gully.Race(ride,route,()=>{},variant);
       parked={route,track,gaps}
     }
     // Reserve the actual space between the menu bars, including the extra
     // horizontal row of actions on phones. Avoid layout reads while idle.
     const bounds=id=>document.getElementById(id)?.getBoundingClientRect?.();
     const top=bounds('branding'),modes=bounds('tour'),bottom=bounds('bottom');
     const stacked=modes?modes.left<W*.5&&modes.right>W*.5:W<H;
     const ceiling=clamp((stacked?modes:top)?.bottom||H*(stacked?.43:.29),.23*H,.51*H);
     const floor=clamp(bottom?.top||H*.745,H*.63,H*.84)-H*.026;
     const gap=floor-ceiling;
     const slim=ride==='bike'||ride==='scooter',bus=ride==='bus',car=ride==='car';
     const lane=3.65,yaw=-(slim?.79:bus?.50:car?.65:.58)*(stacked?.78:1);
     const height=slim?2.14:bus?3.22:car?1.83:ride==='auto'?2.35:2.48;
     const back=slim?5.65:bus?9.65:car?7.5:6.75;
     const centre=slim?(ride==='bike'?.73:.60):bus?1.10:car?.60:.56;
     const nearest=slim?.46:bus?1.74:car?1.36:1.05;
     const horizon=ceiling+gap*(stacked?.28:.33);
     const clearance=(floor-horizon)*(1-nearest/back);
     const width=stacked||!modes?W:max(W*.46,W-2*(modes.right+12));
     const framing=min(gap*lane*.85/height,width*(slim?1.14:bus?.52:car?.78:.84));
     const skyHeight=Math.ceil(horizon);
     const sky=surface(canvas.width,Math.ceil(skyHeight*D),g=>{
       g.scale(D,D);drawSkyline(g,W,skyHeight,route.city,'Rain')
     });
     // Move the rear axle left to keep the centre of the turned body under
     // the logo. Leave the road tangent and local landmarks on this route.
     const d=14,bend=parked.track.bend(d+34);
     const run={...parked,garage:true,city:route.city,locality:route.places[0],ride,variant,paintColor,plate,
       d,bend,x:sin(yaw)*centre/lane,turnAngle:yaw,t:0,v:0,height:0,lean:0,weather:'Rain',rain:.84,night:0,
       items:[],reactions:[],gridShot:1,gaps:parked.gaps.filter(g=>g>d+325)};
     gl.draw({run,W,H,Y:horizon,B:clearance,F:back/.57,L:framing,turn:min(.26*W,.32*H)*bend,follow:0,t:0,sky,D,launch});
     cpu.save();
     try{
       cpu.setTransform(D,0,0,D,0,0);
       cpu.drawImage(gpuCanvas,0,0,W,H);
       const shade=cpu.createLinearGradient(0,0,0,H);
       shade.addColorStop(0,'#070e3270');shade.addColorStop(.28,'#110e2500');
       shade.addColorStop(floor/H,'#08152b00');shade.addColorStop(1,'#071124c9');
       cpu.fillStyle=shade;cpu.fillRect(0,0,W,H)
     }finally{cpu.restore()}
     return true
   }catch(error){
     // A preview failure is local to this screen. Keep race fallbacks usable.
     garageDisabled=true;console.warn('Garage preview unavailable.',error);
     return false
   }
 }
 function render(data,dt){
   if(data.run)portrait=null;
   else if(garage(data)){
     if(cockpit){cockpit=false;window.RushCockpit?.draw(null,W,H,D)}
     return
   }
   // Split-screen and exported highlights keep the external camera.
   cockpit=!outputCanvas&&!data.replay&&!!window.RushCockpit?.active(data.run);
   try{
     graphics(!!data.run?.race);
     frame(data,dt);
     if(usingGL)gl.end?.();
   }catch(err){
     if(!usingGL)throw err;
     console.warn('Switching to Canvas rendering.',err);
     gl=null;graphics(false);frame(data,0)
   }
   if(!outputCanvas)window.RushCockpit?.draw(cockpit?data.run:null,W,H,D)
 }
 function frame(data,dt){
   let run=data.run;home=!run;ride=data.ride;variant=data.variant||"sport";t=data.t;travel=home?0:run.d;speed=run?.v||0;const nextWeather=run?.weather||data.weather||'Clear';
   if(weather!==nextWeather){sky=null;weather=nextWeather}
   // Trim distant scenery first. A steady 30 Hz display is not evidence
   // that the GPU is overloaded. Wait for two windows of sub-30 Hz delivery.
   const exporting=!!data.replay;
   if(exporting!==replay){
     replay=exporting;resize();graphics(!!run?.race)
   }
   if(!home&&!replay&&!run.over&&run.t>1&&dt>0&&dt<.15){
     sampleTime+=dt;framesSeen++;
     if(dt>.021)slowFrames++;
     if(sampleTime>=1.25){
       if(missedWindows>=1&&slowFrames>framesSeen*.62)reducedDetail=true;
       missedWindows=sampleTime/framesSeen>.036?missedWindows+1:0;
       if(missedWindows>=2&&D>.79)nextLimit=Math.max(.78,D*.81);
       slowFrames=framesSeen=sampleTime=0
     }
   }
   const narrow=W/H<.91;
   const horizon=home?(narrow?.421:.397):cockpit?.385:run.race?(narrow?.37:.414):.325;
   turn=run?.race?min(.32*W,.49*H)*run.bend:0;
   follow=run?.race?run.cam*(narrow?.51:.49):0;
   if(data.city!==city||Y!==H*horizon){city=data.city;sky=null;recorded=null}
   Y=H*horizon;
   if(!sky){
     const fits=raceSky?.horizon===horizon||usingGL&&gl.sharedSky;
     sky=run?.race&&raceSky?.city===city&&fits&&raceSky.weather===weather?raceSky.image:skyline();
     if(run?.race)raceSky={city,image:sky,weather,horizon}
   }
   base=home?(narrow?.708:.712):narrow?.784:.846;
   B=H*base-Y;F=home?12:28-3*clamp((speed-30)/65,0,1);L=min(W*(home?.307:.296),H*(home?.403:.344));V=(H-Y)/B;
   let bank=0,near=0;
   if(run?.race){
     F=(narrow?19.6:17.8)-clamp((speed-35)/84,0,1)*3.1;
     const lift=run.flight&&!reduced?run.height:0;
     const pull=reduced?0:clamp(run.pullback||0,0,1),rush=clamp((speed-55)/69,0,1);
     const boost=clamp((pull-.66)/.34,0,1);
     const burst=boost*boost*(3-2*boost);
     // The tiny lateral recoil and lens widening peak just after the pass.
     // Never slow simulation time or move a collision to create the effect.
     near=reduced?0:sin(Math.PI*clamp(run.nearMiss||0,0,1));
     const direction=run.nearSide||1;
     if(!reduced){
       bank=clamp(-.025*run.bend-.018*run.lean-.013*near*direction,-.048,.048)
         *(.33+.67*rush)*min(1,W/H*1.55,2*H/W);
       follow+=.046*run.lean*rush-.042*near*direction
     }
     // Maintain a readable player silhouette in portrait. Extra perspective
     // is strongest at the periphery, with a brief push out on boost.
     L=min(W*(narrow?.395:.388),H*(ride==='bus'?.418:ride==='bike'||ride==='scooter'?.513:.463))*(reduced?1:max(.78,1-.077*pull-.082*lift-.064*burst-.039*clamp((run.v-120)/18,0,1)-.023*near));
     if(narrow&&!replay){
       const clear=clamp(H-192,H*.667,H*.748);
       B=clear-Y
     }
     // Small suspension travel under the road camera. Fixed horizon prevents
     // a background reallocation. Keep the sightline stable through landings.
     if(!reduced&&!run.gridShot){
       const compression=(.0022*sin(2.18*travel*.57)+.0016*cos(.42*travel+.73))*rush;
       B+=H*compression;
       bank+=.0023*sin(.123*travel)*rush;
     }
     B+=H*(.057*lift-.018*burst-.009*near);F+=2.1*lift+.56*burst;V=(H-Y)/B;
     if(cockpit)({L,B,F,V,bank,follow}=RushCockpit.camera(run,W,H,Y,bank));
     if(run.gridShot&&!replay){
       // Pull out from the rear axle and lift into the chase view. Preserve
       // the sky horizon so no sky texture is generated during the move.
       const u=run.gridShot,bus=ride==='bus',bike=ride==='bike'||ride==='scooter';
       const hero=min(W*(narrow?(bike?1.34:bus?.85:.99):(bike?.99:bus?.46:.59)),H*(narrow?(bike?.73:bus?.40:.55):(bike?1.12:bus?.56:.80)));
       L+=(hero-L)*u;
       F+=((bus?10.8:bike?6.9:9.3)-F)*u;
       B+=(H*(narrow?.42:bus?.37:.40)-B)*u;
       follow-=min(.75,W*(narrow?.045:bus?.158:.189)/L)*u;
       bank+=.03*u;
       V=(H-Y)/B
     }
     if(usingGL&&gl.draw){
       gl.draw({run,W,H,Y,B,F,L,turn,follow,t,sky,D,launch,bank,near,cockpit,reducedDetail:reducedDetail&&!replay});
       if(trail.length)trail.length=0;
       return
     }
   }
   if(bank){
     const pad=D*(1+abs(bank)*max(W/H,1.42*H/W)),a=pad*cos(bank),b=pad*sin(bank);
     c.setTransform(a,b,-b,a,(D-a)*M+b*Y,(D-a)*Y-b*M);
   }else c.setTransform(D,0,0,D,0,0);
   if(shake>0){
     shake=max(0,shake-4*dt);c.translate(0,4*shake*sin(Math.PI*shake));
   }
   if(home){
     if(!recorded){
       let prev=c;
       recorded=surface(canvas.width,canvas.height,g=>{c=g;c.scale(D,D);pattern=null;road();c=prev;pattern=null})
     }
     backdrop();c.drawImage(recorded,0,0,W,H);menuProps()
   }else raceWorld(run);
   if(window.StreetArt&&!home&&['Rain','Fog','Dusk'].includes(weather)){
     c.globalAlpha=weather==='Dusk'?(run.night??.45):weather==='Rain'?(run.rain??.72):(run.fog??.7);
     c.drawImage(StreetArt.wash(weather==='Dusk'?'Night':weather),0,0,W,H);
     c.globalAlpha=1;
   }
   if((weather==='Rain'||weather==='Monsoon')&&!reduced){
     if(weather==='Monsoon')rect('#20315a46',0,0,W,H);
     c.globalAlpha=run?.rain??1;
     for(let i=1;i<=90;i++){
       let y=((i*.671+t*1.53)%1)*H,x=((i*.2173+.09)%1)*W;
       line('#d9eeff80',1,x,y,x-4,y+H*.033);
     }
     c.globalAlpha=1;
   }else if(weather==='Sunset'){
     rect(grad(0,H,'#f54b5b66','#ffbc5b50','#a7475c35'),0,0,W,H)
   }
   if(!home&&!reduced){
     if(window.StreetArt){
       const pass=run.t-run.lastPass;
       if(near&&StreetArt.nearBrush){
         c.globalAlpha=.86*near;
         c.drawImage(StreetArt.nearBrush(run.nearSide),0,0,W,H)
       }else if(run.nearMiss==null&&pass>=0&&pass<.42){
         c.globalAlpha=sin(Math.PI*pass/.42)*.65;
         c.drawImage(StreetArt.wash('close'),0,0,W,H)
       }
       if(run.pursuit>0){
         c.globalAlpha=.47+.18*sin(t*4);
         c.drawImage(StreetArt.wash('chase'),0,0,W,H)
       }
       c.globalAlpha=1
     }
     const rush=clamp((speed-30)/75,0,1);
     const gas=(run.throttle||0)*rush;
     const amount=run.nitro?16:Math.floor((run.power>0?9:0)+gas*8);
     const stretch=.07+rush*.19+gas*.15;
     const wash=c.createLinearGradient(0,0,W,0);
     const rim=run.overdrive?'#16f9ff99':run.nitro?'#00c5ff50':'#13234a35';
     wash.addColorStop(0,rim);wash.addColorStop(.15,'#20275500');wash.addColorStop(.85,'#20275500');wash.addColorStop(1,rim);
     rect(wash,0,0,W,H);
     for(let i=0;i<amount;i++){
       let k=(travel*.032+i*.673)%1,xx=M+(i%2?1:-1)*(.24+k*.33)*W,yy=Y+(.24+k*.55)*H*(.45+sin(i*4)*.63);
       line(run.nitro?'#89faff65':run.power?'#fff59d55':'#ffffff29',1+k*2,xx,yy,xx+(xx-M)*stretch,yy+(yy-Y)*stretch)
     }
   }
   if(run?.wading&&!reduced){
     c.globalAlpha=run.wading;
     for(let i=0;i<12;i++){
       const side=i%2?1:-1,f=(i*.41+t*2.8)%1;
       ellipse('#c2f5ffcc',px(run.x+side*(.08+f*.34),1),py(1)-L*.17*sin(f*Math.PI),L*(.025+.063*f),L*.026);
     }
     c.globalAlpha=1
   }
   if(!cockpit)player(run,data);
   for(const p of trail){
    p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=H*dt;
    c.globalAlpha=clamp(p.life*3,0,1);ellipse(p.color,p.x,p.y,p.max*.64,p.max);
   }
   c.globalAlpha=1;trail=trail.filter(p=>p.life>0);
   if(home)rect(grad(.71*H,.29*H,'#10173200','#10173255','#10173294'),0,.71*H,W,.29*H);
 }
 return {resize,render,warm,fx,gpu:()=>usingGL?(gl.draw?"Three.js · WebGL 2":"WebGL"):"Canvas",dispose(){gl?.dispose?.()},reset:reset};
 }
})();

