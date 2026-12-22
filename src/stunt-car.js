/* Gully Rush · taxi special. All three liveries share the same coachwork.
   Rear axle at z=0, nose facing -Z. One mesh and one draw per car. */
(() => {
 'use strict';
 const models=[],sprites=[];
 const schemes=[
   ['#ffba05','#ed7607','#ffed67','#111c32','WB 04 0063'],
   ['#f4fbff','#81badc','#ffffff','#1850d2','KA 05 8080'],
   ['#ff463c','#b0193b','#ffad78','#fff1c5','MH 01 0042']
 ];
 const ink='#10172f',gun='#303c5b',chrome='#c4dbe7',glint='#fffcec',glass='#203554';
 const variantOf=n=>n===1||n===2?n:0;
 function build(id){
   const T=window.THREE;
   const [body,low,high,stripe,number]=schemes[id];
   const atlas=document.createElement('canvas');atlas.width=512;atlas.height=256;
   const ctx=atlas.getContext('2d');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,512,256);
   for(let j=0;j<2;j++){
     ctx.fillStyle=j?'#ffd021':'#fff49e';ctx.fillRect(0,j*120,512,120);
     ctx.fillStyle=ink;ctx.font='900 100px Arial, sans-serif';ctx.textAlign='center';
     ctx.fillText(j?number:'T A X I',256,96+j*120,468);
   }
   const pos=[],colors=[],uv=[],idx=[],pigments=new Map(),finish=[];
   const enamel=new Set([body,low,high,stripe]);
   const point=(p,col,u=.5,v=.025)=>{
     if(!pigments.has(col))pigments.set(col,new T.Color(col));
     const c=pigments.get(col);
     pos.push(...p);colors.push(c.r,c.g,c.b);uv.push(u,v);
     const lamp=col==='#ffb02b'?252:col==='#ff1531'?253:col==='#fff3c5'?254:0;
     finish.push(v!==.025?0:lamp?lamp:col===glass||col==='#47789e'?245:col===chrome?182:enamel.has(col)?111:0,0);
   };
   function add(shape,col,x,y,z,angle=0){
     shape.rotateZ(angle);shape.translate(x,y,z);
     const p=shape.attributes.position,offset=pos.length/3;
     for(let i=0;i<p.count;i++)point([p.getX(i),p.getY(i),p.getZ(i)],col);
     for(const k of shape.index.array)idx.push(offset+k);
     shape.dispose();
   }
   function pipe(c,a,b,r){
     const start=new T.Vector3(...a),end=new T.Vector3(...b),axis=end.clone().sub(start);
     const mid=start.add(end).multiplyScalar(.5);
     const tube=new T.CylinderGeometry(r,r,axis.length(),7,1,true);
     tube.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()));
     add(tube,c,mid.x,mid.y,mid.z)
   }
   const box=(c,x,y,z,w,h,d,angle)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,angle);
   const disc=(c,x,y,z,r,d,side=false)=>add(new T.CylinderGeometry(r,r,d,16).rotateX(side?0:Math.PI/2),c,x,y,z,side?Math.PI/2:0);
   function panel(c,a,b,d,e,row=-1){
     const base=pos.length/3;
     if(row<0){for(const p of [a,b,d,e])point(p,c)}
     else{
       const top=1-(120*row+2)/256,btm=top-116/256;
       point(a,c,.005,btm);point(b,c,.995,btm);point(d,c,.995,top);point(e,c,.005,top);
     }
     idx.push(base,base+1,base+2,base+2,base+3,base);
   }
   // Belt lines taper into a curved boot and a swept-back windscreen.
   // Continuous contours around the shoulders and boot. Share normals
   // across the radiused corners, keeping each horizontal crease sharp.
   function ring(y,w,nose,tail,r){
     const out=[];
     for(let corner=0;corner<4;corner++){
       const x=corner<2?w-r:r-w,z=corner===0||corner===3?tail-r:nose+r;
       for(let step=0;step<=6;step++){
         const a=(corner+step/6)*Math.PI/2;
         out.push([x+r*Math.sin(a),y,z+r*Math.cos(a)])
       }
       if(corner===1||corner===3)out.push([0,y,corner===1?nose-.015:tail+.012])
     }
     return out
   }
   let last=ring(.25,.91,-2.95,.74,.14);
   function band(c,...args){
     const next=ring(...args),base=pos.length/3,n=last.length;
     for(const p of last)point(p,c);
     for(const p of next)point(p,c);
     for(let i=0;i<n;i++){
       const a=base+i,b=base+(i+1)%n;
       idx.push(a,b,a+n,b,b+n,a+n)
     }
     last=next
   }
   box(ink,0,.275,-1.09,1.77,.16,3.66);
   band(low,.40,1.04,-3,.84,.19);
   band(body,.80,1.07,-3.10,.86,.17);
   band(high,.91,1.04,-3.04,.81,.20);
   band(body,1.01,.93,-2.91,.63,.18);
   band(body,1.015,.93,-2.24,.36,.14);
   band(ink,1.05,.925,-2.21,.33,.135);
   band(glass,1.193,.888,-2.023,.169,.158);
   band(glass,1.36,.831,-1.79,-.057,.151);
   band('#47789e',1.47,.797,-1.64,-.19,.11);
   band(ink,1.50,.79,-1.61,-.22,.11);
   band(body,1.56,.765,-1.56,-.27,.10);
   band(high,1.585,.69,-1.5,-.33,.08);
   box(body,0,1.569,-.918,1.37,.034,1.15);
   box(ink,0,1.68,-.94,.78,.216,.235);
   panel('#ffffff',[-.36,1.60,-.82],[.36,1.60,-.82],[.36,1.765,-.82],[-.36,1.765,-.82],0);
   box(ink,0,.7,.872,1.86,.33,.064);
   box(chrome,0,.467,.855,2.14,.115,.13);
   box(ink,0,.341,.815,2.11,.112,.208);
   box(ink,0,.609,.938,.794,.224,.074);
   panel('#ffffff',[-.37,.518,.978],[.37,.518,.978],[.37,.70,.978],[-.37,.70,.978],1);
   box(chrome,0,.786,.919,.325,.036,.013);
   // Winged badge and a four-blade stop light recessed into the high wing.
   for(const s of [-1,1]){
     pipe(chrome,[s*.022,.807,.917],[s*.187,.833,.917],.009);
     box('#c6122d',s*.866,1.212,.696,.242,.026,.022);
     box('#ff1531',s*.861,1.213,.716,.223,.015,.014)
   }
   disc(chrome,0,.806,.928,.046,.015);
   disc(ink,0,.806,.942,.032,.015);
   // Stamped tailgate, licence light, rubber bumper inset and diffuser.
   box(low,0,.883,.841,1.594,.046,.035);
   box(chrome,0,.893,.868,1.622,.014,.023);
   box(glint,0,.745,.968,.232,.013,.017);
   box(gun,0,.486,.925,1.812,.029,.022);
   box('#21252a',0,.294,.855,1.28,.117,.159);
   for(let j=-3;j<=3;j++)box(ink,.178*j,.257,.915,.027,.118,.151);
   for(let j=0;j<5;j++){
     const y=1.093+j*.059,z=.339-(y-1.05)*1.248;
     box('#262e36',0,y,z,1.391-j*.028,.006,.008)
   }
   pipe(ink,[-.115,1.07,.331],[.432,1.178,.199],.011);
   pipe(gun,[.194,1.154,.235],[.583,1.196,.181],.012);
   box(ink,0,.65,-3.09,1,.31,.061);
   for(let i=0;i<9;i++)box(chrome,(i-4)*.102,.65,-3.125,.023,.25,.016);
   for(const s of [-1,1]){
     // Pillars, windows and mirror caps.
     box(body,s*.872,1.26,-.96,.056,.5,.11,s*.29);
     pipe(body,[s*.864,1.028,.303],[s*.742,1.506,-.236],.064);
     pipe(chrome,[s*.916,1.046,.247],[s*.776,1.486,-.252],.017);
     pipe(chrome,[s*.886,1.044,-2.157],[s*.777,1.496,-1.617],.014);
     box(ink,s*.97,1.11,-1.75,.26,.06,.08);
     box(body,s*1.05,1.15,-1.76,.145,.14,.21);
     box(glass,s*1.05,1.15,-1.65,.123,.097,.01);
     box(chrome,s*.942,1.016,-1.026,.014,.026,2.567);
     box(ink,s*1.052,.623,-1.004,.015,.349,.015);
     for(const z of [-1.83,-.738]){
       box(ink,s*1.051,.865,z,.028,.057,.281);
       box(chrome,s*1.075,.873,z,.031,.023,.218)
     }
     box(0x1b2433,s*.965,.251,-1.169,.178,.091,1.716);
     box(chrome,s*1.054,.293,-1.169,.025,.013,1.702);
     box(stripe,s*.184,1.59,-.915,.232,.008,1.14);
     box(stripe,s*.184,1.02,-2.56,.232,.01,.67);
     box(stripe,s*.184,1.02,.493,.232,.01,.265);
     box(stripe,s*.184,.938,.762,.232,.207,.024);
     box(stripe,s*1.071,.79,-1.1,.026,.128,3.36);
     for(let i=0;i<13;i++)box(body,s*1.087,.79+(i%2?1:-1)*.031,-1.77+i*.13,.01,.065,.13);
     for(const z of [-2.34,0]){
       const side=s*.916;
       disc(ink,side,.37,z,.368,.324,true);
       for(const f of [-1,1])disc('#202942',side+f*.078,.37,z,.37,.125,true);
       disc(chrome,s*1.08,.37,z,.269,.031,true);
       disc(ink,s*1.1,.37,z,.221,.021,true);
       for(let i=0;i<6;i++){
         const a=i*Math.PI/3;
         box(chrome,s*1.115,.37+.13*Math.sin(a),z+.13*Math.cos(a),.019,.08,.076);
       }
       disc(body,s*1.12,.37,z,.102,.01,true);
       disc(chrome,s*1.129,.37,z,.059,.023,true);
       for(let j=0;j<6;j++){
         const a=j*Math.PI/3,b=a+.17;
         pipe(gun,[s*1.134,.37+.105*Math.cos(a),z+.105*Math.sin(a)],
           [s*1.134,.37+.212*Math.cos(b),z+.212*Math.sin(b)],.017)
       }
     }
     disc(chrome,s*.735,.703,-3.079,.165,.052);
     disc('#fff3c5',s*.735,.703,-3.118,.125,.052);
     for(let i=0;i<2;i++){
       const x=s*(.593+i*.256);
       disc(chrome,x,.708,.927,.121,.06);
       disc('#b5002a',x,.708,.964,.108,.026);
       disc('#681625',x,.708,.984,.082,.028);
       add(new T.TorusGeometry(.081,.013,5,20),i?'#ff1531':'#ffb02b',x,.708,1.004);
       disc(i?'#db2331':'#b86731',x,.708,1.004,.053,.009);
       disc(i?'#ff1531':'#ffe2aa',x,.708,1.012,.024,.009);
     }
     disc(chrome,s*.716,.303,.894,.111,.166);
     disc(ink,s*.716,.303,.978,.081,.018);
     add(new T.TorusGeometry(.096,.012,4,18),chrome,s*.716,.303,.984);
     box('#b32027',s*.938,.398,.924,.176,.039,.016);
     box(gun,s*.85,.386,.935,.022,.097,.043);
     box(ink,s*.64,1.078,.55,.07,.252,.136);
     box(stripe,s*1.056,1.18,.574,.06,.185,.35);
   }
   // The wing arcs back at the tips. Its end plates follow the quarter panels.
   const wing=new T.BoxGeometry(2.115,.065,.276,16,1,2);
   const section=wing.attributes.position;
   for(let j=0;j<section.count;j++){
     const x=section.getX(j),z=section.getZ(j);
     section.setZ(j,z+.085*x*x);
     section.setY(j,section.getY(j)+.046*x*x+z*.073)
   }
   wing.computeVertexNormals();add(wing,ink,0,1.192,.562);
   for(let i=-7;i<=7;i++){
     const x=i*.14;
     box(stripe,x,1.232+.046*x*x,.573+.085*x*x,.145,.011,.222,.092*x)
   }
   box('#6b1b21',0,1.191,.704,.566,.037,.01);
   for(let i=0;i<9;i++)box('#ff1531',(i-4)*.059,1.191,.711,.051,.02,.009);
   const geo=new T.BufferGeometry();
   geo.setAttribute('rushSurface',new T.Uint8BufferAttribute(finish,2,true));
   for(const [name,array,size] of [['position',pos,3],['color',colors,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(array,size));
   geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
   const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;
   const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map,vertexColors:true}));
   mesh.name='Jump cab';mesh.castShadow=true;
   const root=new T.Group();root.add(mesh);return root;
 }
 window.makeStuntCar3D=(variant=0)=>{
   const id=variantOf(variant);
   return (models[id]||(models[id]=build(id))).clone();
 };
 function sprite(id){
   const [body,low,high,stripe,number]=schemes[id];
   const cv=document.createElement('canvas');cv.width=1200;cv.height=912;
   const g=cv.getContext('2d');g.scale(3,3);g.lineJoin='round';
   const fill=(p,c,l)=>{g.fillStyle=c;g.fill(p);if(l){g.lineWidth=l;g.strokeStyle=ink;g.stroke(p)}};
   const path=(s,c,l=0)=>fill(new Path2D(s),c,l);
   function box(x,y,w,h,r,c,l=0){const p=new Path2D();p.roundRect(x,y,w,h,r);fill(p,c,l)}
   function dot(x,y,r,c,l=0){const p=new Path2D();p.arc(x,y,r,0,Math.PI*2);fill(p,c,l)}
   function grad(y,h,...colors){
     const v=g.createLinearGradient(0,y,0,y+h);
     colors.forEach((c,i)=>v.addColorStop(i/(colors.length-1),c));return v
   }
   function label(text,y,size,w){
     g.fillStyle=ink;g.textAlign='center';g.font='900 '+size+'px Arial, sans-serif';g.fillText(text,200,y,w)
   }
   function pair(draw){draw();g.save();g.translate(400,0);g.scale(-1,1);draw();g.restore()}
   const steel=grad(232,21,glint,chrome,'#68829e',gun,chrome);
   pair(()=>{
     box(30,220,59,81,12,ink,4);
     for(let i=0;i<3;i++)box(37+i*17,244,10,54,4,'#272b40');
     path('M69 119L26 100V89L69 99Z',ink);
     box(5,75,44,29,12,body,4);box(9,83,36,18,7,glass);
   });
   path('M41 161L70 58Q80 26 126 23H274Q320 26 330 58L359 161Z',grad(23,138,high,body,low),5);
   pair(()=>path('M151 25H191V57H140Z',stripe));
   box(138,3,124,39,8,'#fff39a',6);label('T A X I',33,29,105);
   path('M64 138L87 68Q92 50 126 50H274Q308 50 313 68L336 138Z',grad(50,80,'#599ec1',glass),6);
   path('M91 79L140 56H205L96 118H78ZM126 118L236 56H256L148 118Z','#b7edff51');
   pair(()=>box(96,93,64,40,14,glass,4));
   path('M14 184Q14 161 31 148L62 124H338L369 148Q386 161 386 184V248Q386 275 354 275H46Q14 275 14 248Z',grad(126,146,high,body,low,body),6);
   pair(()=>{
     path('M143 126H190V253H137Z',stripe);
     path('M20 177L35 154L71 132H130L91 159L35 163Z',high);
     path('M86 154L98 114H118L113 154Z',ink);
   });
   box(9,102,382,21,6,ink,4);box(15,104,370,7,3,stripe);box(147,114,106,5,2,'#ff343f');
   pair(()=>box(7,96,14,36,4,stripe,4));
   box(20,170,360,59,22,ink,4);box(26,178,348,8,4,gun);
   box(165,178,70,6,3,chrome);
   box(14,246,372,25,11,gun,4);
   box(9,232,382,21,9,steel,4);
   pair(()=>{
     for(const x of [53,104]){
       dot(x,199,23,chrome,3);dot(x,199,19,'#ae0030');dot(x,198,15,'#ff3d35');dot(x,197,8,'#fff2ba');
     }
     dot(71,261,18,chrome,4);dot(71,261,12,ink);
     box(127,253,7,19,2,ink);
   });
   box(134,193,132,43,6,'#ffcf15',5);label(number,224,26,121);
   return cv;
 }
 window.stuntCarSprite=(variant=0)=>{
   const id=variantOf(variant);
   return sprites[id]||(sprites[id]=sprite(id));
 };
})();
