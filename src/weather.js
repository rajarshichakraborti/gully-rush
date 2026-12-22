/* Rain in metres, spray at the contact patch and droplets on the glass.
   All particles use the race clock. A replay or a second view can therefore
   draw the same instant without advancing a shared particle simulation. */
(()=>{
 'use strict';
 const {min,max,abs,sin,cos,floor,PI}=Math;
 const sat=x=>min(1,max(0,x)),frac=x=>x-floor(x);
 const tracks={bus:1.005,truck:.94,taxi:.79,car:.84,bike:0,scooter:0,auto:.79,erickshaw:.79};
 let atlas;
 function artwork(){
   if(atlas)return atlas;
   const cv=document.createElement('canvas');cv.width=512;cv.height=256;
   const g=cv.getContext('2d');
   let state=82073;
   const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
   function tile(n,fn){
     g.save();g.translate(n%4*128,floor(n/4)*128);g.beginPath();g.rect(2,2,124,124);g.clip();
     fn();g.restore()
   }
   function cloud(x,y,r,a){
     const f=g.createRadialGradient(x,y,0,x,y,r);
     f.addColorStop(0,'#fff');f.addColorStop(.56,'#ffffff53');f.addColorStop(1,'#ffffff00');
     g.globalAlpha=a;g.fillStyle=f;g.fillRect(x-r,y-r,r*2,r*2)
   }
   tile(0,()=>{
     // Fine airborne spray with a compact, bright foot and a broken crest.
     for(let n=0;n<70;n++){
       const u=rand();
       cloud(64+(rand()-.5)*(65-41*u),34+u*66,14+rand()*17,.075+u*.19)
     }
   });
   tile(1,()=>{
     g.lineCap='round';g.strokeStyle='#fff';
     for(let i=0;i<220;i++){
       const t=rand(),x=64+(rand()-.5)*(12+81*t),y=118-105*t;
       g.lineWidth=.45+rand()*1.56;g.globalAlpha=(1-t*.84)*(.38+.62*rand());
       g.beginPath();g.moveTo(x,y);g.lineTo(x+(x-64)*.135,y-2-rand()*7);g.stroke()
     }
   });
   tile(2,()=>{
     for(let n=0;n<92;n++){
       const x=22+rand()*84;
       cloud(x,45+rand()*39,12+rand()*16,(.039+rand()*.11)*sin((x-22)/84*PI))
     }
   });
   tile(3,()=>{cloud(64,64,60,.61);cloud(64,64,24,.81);cloud(64,64,11,.97)});
   tile(4,()=>{
     const grad=g.createLinearGradient(0,2,0,126);
     grad.addColorStop(0,'#ffffff00');grad.addColorStop(.55,'#ffffff67');
     grad.addColorStop(.87,'#fffffffb');grad.addColorStop(1,'#ffffff00');
     g.fillStyle=grad;g.beginPath();g.moveTo(60,3);g.lineTo(77,114);g.lineTo(60,125);
     g.lineTo(50,108);g.closePath();g.fill()
   });
   for(const n of [5,6,7])tile(n,()=>{
     // A clear centre, bright sky above, dark reflection and a trailing lip.
     const y=n===5?62:96,r=n===5?37:17,bend=n===7?-23:17;
     if(n!==5){
       const f=g.createLinearGradient(0,6,0,90);
       f.addColorStop(0,'#e4ebf500');f.addColorStop(.77,'#d6e8f581');f.addColorStop(1,'#14253596');
       g.strokeStyle=f;g.lineWidth=6;g.beginPath();g.moveTo(65-bend,4);
       g.bezierCurveTo(48+bend,41,64-bend,56,64,y);g.stroke()
     }
     const rim=g.createLinearGradient(0,y-r,0,y+r);
     rim.addColorStop(0,'#f7fcfff2');rim.addColorStop(.3,'#cadfe831');
     rim.addColorStop(.63,'#192e4630');rim.addColorStop(.89,'#0c1a2dbe');rim.addColorStop(1,'#eceefbdb');
     g.fillStyle=rim;g.beginPath();g.ellipse(64,y,r*.9,r,0,0,PI*2);g.fill();
     g.strokeStyle='#fff';g.lineCap='round';g.lineWidth=r*.15;
     g.beginPath();g.arc(64,y,r*.66,3.55,4.66);g.stroke()
   });
   return atlas=cv
 }
 const field=Array.from({length:190},(_,i)=>({
   x:frac(i*.723978+.78),y:frac(i*.476431+.24),phase:frac(i*.18423+.51),
   size:frac(i*.31789+.4),v:.78+frac(i*.6931+.2)*.45
 }));
 function create(T,scene){
   // One alpha batch per view. The first triangles are distant vapour, the
   // last are within the camera's near plane margin. Opaque bodies occlude
   // world spray normally, while the droplets remain on the lens.
   const limit=320,bytes=new Float32Array(limit*4*9),indices=new Uint16Array(limit*6);
   const buf=new T.InterleavedBuffer(bytes,9).setUsage(T.DynamicDrawUsage);
   const geometry=new T.BufferGeometry();
   for(let i=0;i<limit;i++){
     const k=i*4;indices.set([k,k+1,k+2,k+2,k+1,k+3],i*6)
   }
   geometry.setIndex(new T.BufferAttribute(indices,1));
   geometry.setAttribute('position',new T.InterleavedBufferAttribute(buf,3,0));
   geometry.setAttribute('uv',new T.InterleavedBufferAttribute(buf,2,3));
   geometry.setAttribute('color',new T.InterleavedBufferAttribute(buf,4,5));
   const map=new T.CanvasTexture(artwork());map.colorSpace=T.SRGBColorSpace;
   const mat=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,fog:false,toneMapped:false});
   const layer=new T.Mesh(geometry,mat);layer.frustumCulled=false;layer.visible=false;layer.renderOrder=7;
   layer.name='Road spray and lens';scene.add(layer);
   let count=0;
   function sprite(tile,x,y,z,w,h,angle,alpha,r=1,g=1,b=1){
     if(count>=limit||alpha<.006)return;
     const j=count++*36,a=cos(angle)*.5,s=sin(angle)*.5;
     const wx=w*a,wy=w*s,hx=-h*s,hy=h*a;
     const u=(tile%4+.5)*.25,v=.75-floor(tile/4)*.5;
     for(let n=0;n<4;n++){
       const i=j+n*9,sx=n&1?1:-1,sy=n&2?1:-1;
       bytes[i]=x+wx*sx+hx*sy;bytes[i+1]=y+wy*sx+hy*sy;bytes[i+2]=z;
       bytes[i+3]=u+.121*sx;bytes[i+4]=v+.242*sy;
       bytes[i+5]=r;bytes[i+6]=g;bytes[i+7]=b;bytes[i+8]=alpha
     }
   }
   function draw({run,camera,roadX,dir,W,H,Y,L,F,wet=0,night=0,mist=0,reduced,reducedDetail,cockpit}){
     layer.visible=false;
     if(run.garage||!(wet||night||mist)||!W||!H)return;
     count=0;
     const t=reduced?0:run.t||0,d=run.d||0,velocity=sat((run.v||0)/110);
     const depth=.57,scale=3.65,air=wet*.65+mist+.22*night;
     // A low, broken layer rolls across distant buildings. Closer vapour
     // catches light at the verge. Neither is fixed to the screen.
     for(let i=0;i<8;i++){
       const z=163-i*16,side=i%2?1:-1;
       const x=roadX(side*(1.8+.83*sin(i*8.3+t*.09)),z);
       sprite(2,x,2.2+2.4*(1+cos(i*3.6+t*.17)),-z*depth,41,8+4*sin(i*3.18+1.7),.02,
         air*(i<5?.44:.25),.52+.14*mist,.63+.12*mist,.72+.09*mist)
     }
     // Streetlight lenses follow the actual 23-metre pole spacing. Opaque
     // objects between the light and camera naturally block the flare.
     if((night||wet)&&!reducedDetail){
       const base=floor(d/23);
       for(let i=base;i<base+5;i++)for(let side=-1;side<=1;side+=2){
         const z=i*23+(side>0?11:1)-d;
         if(z<1||run.gaps?.some(g=>z+d>g-64&&z+d<g+104))continue;
         const a=dir(z),x=roadX(0,z)+side*(6.74-.55*cos(a)),q=-z*depth+side*.55*sin(a)+.09;
         const glow=(night*.53+wet*.40)*sat((100-z)/32);
         sprite(3,x,5.61,q,2.1,2.1,0,glow,1,.75,.45);
         if(z<48)sprite(3,x,5.61,q,3.8,.17,0,glow*.6,1,.84,.68)
       }
     }
     function spray(o,kind,l,z,hero){
       const axle=tracks[kind];
       if(axle==null||o.isGhost||o.done||o.jump||o.lift||o.height>.025||o.air||o.contact||o.spinAngle||o.turnAngle)return;
       if(run.gaps?.some(g=>z+d>=g-1&&z+d<g+28))return;
       const speed=sat(((o.v??45)-4)/68);
       if(!speed)return;
       const drift=(o.driftAngle||0)*PI/180,heading=dir(z)-(o.lean||0)*.155*(1-min(1,abs(drift)/.4));
       const yaw=heading-drift,pivot=kind==='bus'?2.15:kind==='car'?1.24:axle===0?.78:1.03;
       const x=roadX(l,z)+pivot*(sin(yaw)-sin(heading)),q=-z*depth+pivot*(cos(yaw)-cos(heading));
       const puddle=hero?run.wading||0:0,force=(.38+.62*wet)*speed+.68*puddle;
       const fade=hero?1:sat((69-z)*.049)*sat((z+1)/5);
       const puffs=reducedDetail?2:hero?6:4;
       for(let side=-1;side<=1;side+=2){
         const rx=x+axle*side*cos(yaw),rz=q-axle*side*sin(yaw);
         for(let j=0;j<puffs;j++){
           const age=frac(t*(3.16+.17*side)+j/puffs+.19*side+(Number(o.id)||0)*.21);
           const launch=min(1,age*8),back=.11+age*(hero?2.48:3.12)*speed;
           const spread=age*(.67+.56*force+.66*puddle);
           const dx=side*(spread+.04)+back*(sin(heading)-min(.49,max(-.49,(o.slideVelocity||0)*scale/56)));
           const height=(.24+age*(1.28+puddle))*(.64+.48*force);
           const weight=fade*launch*(1-age)*force*(reducedDetail?.82:hero?.51:.44);
           sprite(0,rx+dx,.35*height,rz+back,.35+spread*1.33,height,-side*.47,weight,.7,.83,.9);
           if(!reducedDetail&&(hero||j===1))sprite(1,rx+dx*.88,.46*height,rz+back+.04,.16+height*.61,height,-side*.6,weight*1.54)
         }
       }
     }
     if(wet&&!reduced){
       let remaining=reducedDetail?3:7;
       for(const o of run.items||[]){
         const z=o.d-d;
         if(z<.5||z>68||tracks[o.kind]==null||o.done||o.isGhost)continue;
         spray(o,o.kind,o.lane,z,false);
         if(!--remaining)break
       }
       if(!cockpit)spray(run,run.ride,run.x,0,true);
       // Lens coordinates share the active camera projection. Water tracks
       // stay with its roll and gather on the rim, away from the racing line.
       const dist=max(1.22,camera.near+.1),unit=dist*scale/(L*F*depth),q=camera.position.z-dist;
       const roll=camera.rotation.z,cs=cos(roll)*unit,sn=sin(roll)*unit;
       const short=min(W,H),size=short/720,wind=run.city==='Kolkata'?.074:-.063;
       const total=reducedDetail?53:W<H?91:126;
       for(let i=0;i<total;i++){
         const p=field[i],f=frac(p.phase+(t*1.51+d*.009)*p.v),out=p.x-.5;
         const y=f*1.24-.12,dx=(out*velocity*1.57+wind);
         const ax=(out*W+(f-.4)*dx*short),ay=Y-H*y;
         const len=short*(.013+.056*p.size)*(.7+.72*velocity)*p.v;
         const focus=sat((abs(ax)/W+abs(ay)/H-.086)*3.2);
         sprite(4,camera.position.x+ax*cs-ay*sn,camera.position.y+ax*sn+ay*cs,q,
           max(3,size*(4+5*p.size))*unit,len*unit,roll+Math.atan(dx),(.13+.69*wet)*(.16+.84*focus))
       }
       if(!cockpit){
         const amount=reducedDetail?12:33;
         for(let i=0;i<amount;i++){
           const p=field[i+131],age=frac(t*(.34+p.v*.33)+p.phase),side=i%2?1:-1;
           const rim=.31+.19*p.x,ax=side*(W*rim+short*age*age*.064*velocity);
           const ay=Y-H*(.07+p.y*.84)+short*age*age*(velocity-.39)*.074;
           const width=short*(.007+.013*p.size),runoff=i%4===0;
           const fade=sat(age*6)*sat((1-age)*5)*(.43+.44*wet);
           sprite(runoff?6+(i>>2)%2:5,camera.position.x+ax*cs-ay*sn,camera.position.y+ax*sn+ay*cs,q,
             unit*width*(runoff?1.56:1),unit*width*(runoff?4.3:1.28),roll+side*(runoff?-.25:.14),fade)
         }
       }
     }
     if(!count)return;
     geometry.setDrawRange(0,count*6);buf.clearUpdateRanges();buf.addUpdateRange(0,count*36);buf.needsUpdate=true;
     layer.visible=true
   }
   return {draw,dispose(){scene.remove(layer);geometry.dispose();mat.dispose();map.dispose()}}
 }
 window.RushWeather={create}
})();
