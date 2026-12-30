/* City circuit • perspective chase camera, scenery and traffic
   The road is simulated in metres. One lane is 3.65 units in the scene. */
(() => {
 'use strict';
 if(!window.THREE)return;
 const T=THREE,{min,max,sin,cos,abs,floor}=Math, lane=3.65, depth=.57;
 const {surface}=arcadeArt;
 function chase(camera,W,H,Y,L,F,B,follow){
   const back=F*depth;
   camera.fov=2*Math.atan(H*lane/(2*L*back))*180/Math.PI;
   camera.aspect=W/H;
   camera.position.set(follow*lane,B*lane/L,back);
   camera.updateProjectionMatrix();
   camera.projectionMatrix.elements[9]=Y*2/H-1;
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
   camera.updateMatrixWorld();
   return camera
 }
 // Real block volumes are built once and instanced along the course. Local
 // +X points away from the street, +Y upward, Z along the pavement. The wall
 // photos occupy four adjacent columns in a shared atlas, with no canvas copy.
 function makeArchitecture(scene,streets,texture){
   const span=23*depth,types=[],matrix=new T.Matrix4();
   const colors=new Map();
   function color(hex){
     if(!colors.has(hex))colors.set(hex,new T.Color(hex));
     return colors.get(hex)
   }
   // Linear, neutral plaster grain. It also breaks up long flat parapets and
   // end walls in grazing light without a separate shader or shadow pass.
   const grain=new Uint8Array(128*128*4);
   let seed=7813;
   for(let k=0;k<grain.length;k+=4){
     seed=Math.imul(seed,1664525)+1013904223>>>0;
     grain[k]=grain[k+1]=grain[k+2]=208+(seed>>>27)+(k%512<8?0:12);grain[k+3]=255
   }
   const mortar=new T.DataTexture(grain,128,128);
   mortar.wrapS=mortar.wrapT=T.RepeatWrapping;
   mortar.generateMipmaps=true;mortar.magFilter=T.LinearFilter;mortar.minFilter=T.LinearMipmapLinearFilter;mortar.needsUpdate=true;
   const concrete=new T.MeshBasicMaterial({map:mortar,side:T.DoubleSide,vertexColors:true});
   const photo=new T.MeshBasicMaterial({vertexColors:true});
   const shade=new T.Color(),sun=new T.Color();
   // A canopy silhouette projected onto the masonry. Keep both the direct
   // and reflected pass in building coordinates so the shadow stays put
   // on curves and under changes of camera position.
   const lightState={value:new T.Vector4()},canopyMap={value:null};
   photo.customProgramCacheKey=()=> 'rush-terraces-2';
   photo.onBeforeCompile=shader=>{
     shader.uniforms.rushDay=lightState;
     shader.uniforms.rushFoliage=canopyMap;
     shader.vertexShader='varying vec4 vTerrace;\n'+shader.vertexShader
       .replace('#include <begin_vertex>',`#include <begin_vertex>
       vTerrace=vec4(position.zy,instanceMatrix[0].x,instanceMatrix[1].y);`);
     shader.fragmentShader='varying vec4 vTerrace; uniform vec4 rushDay; uniform sampler2D rushFoliage;\n'+shader.fragmentShader
       .replace('#include <color_fragment>',`
         vec3 housePaint=diffuseColor.rgb;
         #include <color_fragment>
         // Zenith diffuse and the warm key change sides as the light falls.
         float twilight=rushDay.x,drizzle=rushDay.y;
         float lit=.5-.5*vTerrace.z*rushDay.z;
         vec2 wall=vTerrace.xy;
         float stepHeight=vTerrace.w;
         float tile=stepHeight*23.3;
         float u=wall.x*.075+.49+.19*sin(tile)+.023*wall.y;
         float v=(wall.y+1.32+.81*cos(tile))*.094;
         float canopy=texture2D(rushFoliage,clamp(vec2(u,v),.01,.99),1.4).a;
         float dapple=canopy*(1.-smoothstep(.85,1.,v))*rushDay.w;
         float roofline=7.3+1.7*cos(tile)+.44*wall.x;
         float sunlit=smoothstep(roofline-1.,roofline+1.,wall.y);
         vec3 bounce=vec3(.58,.72,.90)+vec3(.13,.095,.07)*sunlit;
         vec3 direct=vec3(1.58,1.22,.89)+vec3(.32,.025,-.16)*twilight;
         float daylight=mix(.39,1.,sunlit)*(1.-dapple*.76);
         vec3 sunBeam=mix(bounce,direct,daylight*lit);
         diffuseColor.rgb*=mix(sunBeam,vec3(.88,.95,1.03),max(.83*drizzle,.71*twilight));
         // Existing lit interiors in the photographs become emissive
         // before sundown. Cool glass keeps the reflected sky colour.
         float warm=smoothstep(.018,.16,housePaint.r-housePaint.b);
         float lamps=warm*smoothstep(.31,.61,housePaint.r);
         float groundFloor=1.-smoothstep(2.74,4.,wall.y);
         float evening=max(twilight,.45*drizzle);
         vec3 shop=vec3(1.0,.45,.128);
         diffuseColor.rgb+=shop*evening*lamps*(.31+.56*groundFloor);
         float awningPool=groundFloor*(.5+.5*cos(1.95*wall.x+tile));
         diffuseColor.rgb+=shop*evening*awningPool*(.026+.18*housePaint.g);
         float windowBlue=smoothstep(.036,.11,housePaint.b-housePaint.r);
         diffuseColor.rgb+=vec3(.056,.104,.16)*windowBlue*daylight*(1.-.66*twilight);
       `);
   };
   function batch(name,mesh,mat){
     const o=new T.InstancedMesh(mesh,mat,32);
     o.name=name;o.count=0;o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);
     o.setColorAt(0,sun);o.instanceColor.setUsage(T.DynamicDrawUsage);scene.add(o);streets.set(o,o);
     return o
   }
   function shape(index){
     const levels=3,height=[14.2,15.3,15.9,14.5][index];
     const half=[5.45,5.32,5.58,5.1][index],width=[9.6,11.4,9.4,10.7][index];
     const skin=[0xdac8ad,0xa7aea8,0xb8a695,0xcdb598][index];
     const slab=0xc8bca7,iron=0x465058,dark=0x29343d,pale=0xe8d9bf;
     const pos=[],uv=[],tint=[],indices=[];
     function face(a,b,c,d,hex,bottom=1,top=bottom){
       const n=pos.length/3,col=color(hex);
       for(const p of [a,b,c,d]){
         const f=p===a||p===b?bottom:top;
         pos.push(...p);uv.push((p[0]+p[2])*.32,(p[1]+p[2]*.13)*.32);
         tint.push(col.r*f,col.g*f,col.b*f)
       }
       indices.push(n,n+1,n+2,n+1,n+3,n+2)
     }
     function end(z,x,y,w,h,hex,low=1,high=low){
       face([x,y,z],[x+w,y,z],[x,y+h,z],[x+w,y+h,z],hex,low,high)
     }
     function wall(x,y,z,h,l,hex,low=1,high=low){
       face([x,y,z],[x,y,z+l],[x,y+h,z],[x,y+h,z+l],hex,low,high)
     }
     function deck(x,y,z,w,l,hex,f){
       face([x,y,z],[x+w,y,z],[x,y,z+l],[x+w,y,z+l],hex,f)
     }
     // Only exposed surfaces are submitted. Recesses, reveals and the backs
     // of window shades get separate lighting, even on unlit mobile hardware.
     function mass(x,y,z,w,h,l,hex,light=1){
       wall(x,y,z,h,l,hex,.73*light,light);
       end(z,x,y,w,h,hex,.49*light,.71*light);
       end(z+l,x,y,w,h,hex,.56*light,.8*light);
       deck(x,y+h,z,w,l,hex,1.11*light);
       deck(x,y,z,w,l,hex,.26*light)
     }
     for(const s of [-1,1]){
       const z=half*s;
       end(z,0,-.6,width,height+.6,skin,.27,.89);
       end(z+s*.014,0,.06,width,.54,iron,.47,.65);
       for(let level=1;level<levels;level++){
         const fy=height*(level+.20)/levels;
         const pane=level===2?0x384f59:0x4f6469;
         for(let k=0;k<2;k++){
           const x=1.1+k*3.93;
           end(z+s*.022,x-.12,fy-.13,1.94,2.05,dark);
           end(z+s*.037,x,fy,1.7,1.78,pane,.64,1.22);
           end(z+s*.055,x+.79,fy,.087,1.8,iron);
           end(z+s*.057,x,fy+1.32,1.7,.085,iron);
           end(z+s*.068,x,fy+1.44,1.7,.36,dark,.68,1);
           mass(x-.28,fy+1.92,z+(s<0?-.36:0),2.27,.14,.36,slab)
         }
       }
       // Weathered drainpipes run down the shaded return walls.
       end(z+s*.032,.34,0,.19,height,dark,.53,.84);
       end(z+s*.044,.37,0,.08,height,slab,.61,1);
       if(index!==3){
         const fy=height*.43,px=3.48;
         mass(px,fy,z+(s<0?-.32:0),1.12,.77,.32,slab);
         end(z+s*.33,px+.07,fy+.08,.66,.61,dark);
         for(let n=0;n<6;n++)end(z+s*.35,px+.08,fy+.1+n*.1,.63,.038,iron)
       }
     }
     wall(width,-.6,-half,height+.6,half*2,skin,.28,.52);
     wall(.03,-.6,-half,.82,half*2,dark);
     // Extend the foundations under the pavement so the deeper forecourts,
     // setbacks and service alleys show paving all the way to the threshold.
     const pad=span*.5;
     deck(-3.37,.065,-pad,width+8.07,pad*2,0xb09c85,.79);
     deck(-.83,.085,-pad,1,pad*2,0x695c55,.8);
     deck(0,height,-half,width,half*2,slab,.81);
     // Projecting cornice, parapet and coping with a thin occlusion line.
     mass(-.25,height-.09,-half-.14,width+.48,.19,2*half+.28,pale);
     mass(-.02,height+.08,-half,.22,.41,2*half,skin,.79);
     mass(-.08,height+.48,-half-.04,.32,.075,2*half+.08,pale);
     for(const s of [-1,1]){
       mass(.14,height+.09,s<0?-half:half-.18,width-.14,.4,.18,skin,.87);
       mass(-.067,.12,s<0?-half:half-.145,.19,height-.19,.145,pale,.79)
     }
     // A narrow chajja catches light above the shop. No synthetic window
     // grid is laid over the photograph, which already contains the glazing.
     const canopy=.13+(height-.13)*[.254,.265,.254,.251][index];
     const rim=[0x5a6a69,0x6e5953,0x595653,0x526066][index];
     mass(-.78,canopy,-half+.12,.88,.14,2*half-.24,rim);
     mass(-.81,canopy-.12,-half+.12,.09,.18,2*half-.24,rim);
     mass(-.33,.055,-half+.05,.38,.22,2*half-.1,0x968e80);
     // A recessed stair head and ribbed rooftop water tank break the skyline.
     const hx=1.14+index*.31,hz=index%2?-half+.59:half-3.22;
     mass(hx,height,hz,3.05,1.86,2.68,skin,.87);
     mass(hx-.14,height+1.85,hz-.15,3.33,.17,2.98,slab);
     wall(hx-.02,height+.12,hz+.68,1.55,.91,iron);
     if(index!==1){
       const tx=1.55+index*.19,tz=index%2?2.36:-2.29;
       mass(tx-1.17,height,tz-1.17,2.34,.33,2.34,iron);
       const ring=(angle,r,y)=>[tx+r*cos(angle),height+.33+y,tz+r*sin(angle)];
       for(let m=0;m<12;m++){
         const a=m*Math.PI/6,b=a+Math.PI/6,f=.7-.53*cos(a-.48);
         for(const [y1,y2,r,r2,c] of [[0,1.63,1.02,1.02,0x333943],[.27,.34,1.057,1.057,0x59626a],[1.38,1.45,1.057,1.057,0x59626a],[1.63,1.85,1.02,.48,0x4e535b],[1.85,1.9,.48,0,iron]]){
           face(ring(a,r,y1),ring(b,r,y1),ring(a,r2,y2),ring(b,r2,y2),c,.74*f,f)
         }
       }
     }else{
       mass(hx+.6,height+1.94,hz+1.45,.068,2.04,.068,dark);
       mass(hx+.6,height+3.23,hz+.57,.05,.055,1.88,iron)
     }
     const geometry=new T.BufferGeometry();
     geometry.setIndex(indices);geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
     geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
     geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3));
     // Project the slabs and balconies out from the glazing. Both atlases
     // share storey breaks. The rounded bay in column 3 follows a deeper arc.
     const front=new T.BufferGeometry(),p=[],coords=[],rgb=[],ids=[];
     const profile=[[0,.46,0],[.08,.89,0],[.24,.64,0],[.25,.86,.15],[.34,1,.24],
       [.348,.96,.03],[.585,.75,.03],[.593,.91,.38],[.651,1,.38],[.66,.96,.04],
       [.887,.82,.04],[.896,.98,.23],[.94,1,.23],[1,.74,.03]];
     const edge=index===2?[-1,-.93,-.54,-.33,0,.33,.54,.93,1]:[-1,-.93,.93,1];
     for(const [v,brightness,projection] of profile){
       const row=p.length/3;
       for(let j=0;j<edge.length;j++){
         const s=edge[j],bay=index===2&&v>.24?.49*max(0,1-(s/.58)**2):0;
         const x=abs(s)===1?0:-projection-bay;
         const light=brightness*(abs(s)===1?.73:1);
         p.push(x,.13+v*(height-.13),s*half);
         coords.push(index*.25+.125+.123*s,.003+v*.993);
         rgb.push(light,light,light);
         if(row&&j){
           const n=row+j,m=n-edge.length;
           ids.push(m-1,m,n-1,m,n,n-1)
         }
       }
     }
     front.setAttribute('position',new T.Float32BufferAttribute(p,3));
     front.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
     front.setAttribute('color',new T.Float32BufferAttribute(rgb,3));front.setIndex(ids);
     return {height,half,canopy,shell:batch('City masonry '+index,geometry,concrete),front:batch('Street elevation '+index,front,photo)}
   }
   function start(atlas,night,wet){
     if(!types.length)for(let i=0;i<4;i++)types.push(shape(i));
     if(atlas&&photo.map?.image!==atlas){
       const tex=texture(atlas);tex.anisotropy=4;
       photo.map=tex;photo.needsUpdate=true
     }
     const tree=window.RushCinema?.tree?.('broad');
     canopyMap.value=tree?texture(tree):null;
     const key=Gully.clamp(1.7-night*3,-1,1);
     lightState.value.set(night,wet,key,tree?1:0);
     sun.setRGB(1.08-.78*night-.31*wet,.99-.67*night-.18*wet,.93-.46*night-.035*wet);
     shade.setRGB(.78-.54*night-.18*wet,.811-.54*night-.106*wet,.914-.43*night-.04*wet);
     // The direct key crosses through zero as evening progresses. Let
     // the colour differences converge first to avoid a one-frame pop.
     sun.lerp(shade,1-abs(key)*(key<0?.64:1));
     return types
   }
   function add(mesh,tone){
     mesh.setMatrixAt(mesh.count,matrix);mesh.setColorAt(mesh.count++,tone)
   }
   function place(type,side,near,far,setback,yScale,z,hasPhoto){
     const x=(near+far)*.5+side*setback;
     // The shear follows the bend exactly at both ends. Turning the whole
     // block 180 degrees on the opposite verge preserves readable lettering.
     matrix.set(side,0,side*(near-far)/span,x,0,yScale,0,0,0,0,side,-z*depth,0,0,0,1);
     const tone=side*lightState.value.z<0?sun:shade;
     add(type.shell,tone);
     if(hasPhoto)add(type.front,tone)
   }
   return {start,place}
 }
 window.rushCamera=chase;
 window.makeThreeRace=canvas=>{
   const opts={antialias:true,alpha:false,powerPreference:'high-performance',stencil:false,depth:true};
   const context=canvas.getContext('webgl2',opts);
   if(!context)return null;
   const renderer=new T.WebGLRenderer({canvas,context,...opts});
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,1.1,510);
   renderer.outputColorSpace=T.SRGBColorSpace;
   let failed=false;
   if(renderer.debug)renderer.debug.onShaderError=()=>{failed=true};
   canvas.addEventListener('webglcontextlost',()=>{failed=true});
   const optics=window.RushOptics?.(T,renderer);
   const sunlight=new T.DirectionalLight(0xfff5d0,2.05);
   const skyFill=new T.HemisphereLight(0xffffff,0xb6a2ba,1.9);
   sunlight.position.set(-4,7,3);scene.add(sunlight,skyFill);
   scene.fog=new T.Fog(0xffe6c4,66,202);
   const texCache=new WeakMap(),painted=new Map();
   function paint(key,w,h,draw){
     if(!painted.has(key))painted.set(key,surface(w,h,draw));
     return painted.get(key)
   }
   function texture(cv){
     if(!texCache.has(cv)){
       const tex=new T.CanvasTexture(cv);
       tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;texCache.set(cv,tex)
     }
     return texCache.get(cv)
   }
   // Pool by geometry and texture. Reusing objects avoids per-frame GPU uploads.
   const pools=new Map(),plane=new T.PlaneGeometry(1,1),box=new T.BoxGeometry(1,1,1);
   const matCache=new Map();
   function flat(color){
     if(!matCache.has(color))matCache.set(color,new T.MeshBasicMaterial({color,side:T.DoubleSide}));
     return matCache.get(color)
   }
   function take(key,build){
     let p=pools.get(key);
     if(!p){p={n:0,group:[]};pools.set(key,p)}
     let o=p.group[p.n++];
     if(!o){o=build();p.group.push(o);scene.add(o)}
     o.visible=true;return o
   }
   function card(cv,x,y,z,w,h,angle=0,tilt=0){
     const o=take(cv,()=>new T.Mesh(plane,new T.MeshBasicMaterial({map:texture(cv),side:T.DoubleSide,alphaTest:.25})));
     o.scale.set(w,h,1);o.position.set(x,y,z);o.rotation.set(tilt,angle,0,'YXZ');return o
   }
   // Fronts, vegetation and street lights are repeated billboards. Batch by
   // bitmap without rebuilding a mesh or uploading artwork each time it passes.
   const streets=new Map(),poseMatrix=new T.Object3D();
   function facade(cv,x,y,z,w,h,angle=0,lean=0){
     if(!art||!T.InstancedMesh)return card(cv,x,y,z,w,h,angle);
     let batch=streets.get(cv);
     // Signs and coins share the same plane shader and instance pool as the shops.
     if(!batch){
       batch=new T.InstancedMesh(plane,new T.MeshBasicMaterial({map:texture(cv),side:T.DoubleSide,alphaTest:.25}),32);
       batch.count=0;batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
       streets.set(cv,batch);scene.add(batch)
     }
     if(batch.count>=32)return card(cv,x,y,z,w,h,angle);
     poseMatrix.position.set(x,y,z);
     poseMatrix.rotation.set(0,angle+(w<0?Math.PI:0),lean,'YXZ');
     poseMatrix.scale.set(abs(w),h,1);
     poseMatrix.updateMatrix();batch.setMatrixAt(batch.count++,poseMatrix.matrix)
   }
   // Lens scatter originates at each emitter in local model space.
   const tailMount={auto:[.711,.826,.625],erickshaw:[.711,.826,.625],car:[.848,.711,1.055],
     bike:[0,.853,.356],scooter:[0,.736,.493],bus:[.958,.945,1.43]};
   const haloCentre=new T.Vector3();
   let redHalo;
   function taillights(model,kind,strength){
     const mount=tailMount[kind];
     if(!mount)return;
     if(!redHalo)redHalo=paint('tail-scatter',96,96,g=>{
       const drop=g.createRadialGradient(48,48,0,48,48,47);
       drop.addColorStop(0,'rgba(255,91,29,.94)');
       drop.addColorStop(.14,'rgba(255,27,9,.6)');
       drop.addColorStop(.43,'rgba(226,6,3,.19)');
       drop.addColorStop(1,'rgba(173,3,1,0)');
       g.fillStyle=drop;g.fillRect(0,0,96,96)
     });
     const [width,y,z]=mount;
     for(let side=width?-1:1;side<=1;side+=2){
       const centre=haloCentre.set(width*side,y*model.scale.y,z).applyQuaternion(model.quaternion).add(model.position);
       const size=.57+.58*strength;
       const glow=card(redHalo,centre.x,centre.y,centre.z,size,width?size:size*.59);
       glow.userData.noMirror=true;
       const m=glow.material;m.transparent=true;m.depthWrite=false;
       m.alphaTest=.003;m.blending=T.AdditiveBlending;m.opacity=strength;
     }
   }
   const plateAt={bike:[.68,.407,.578],scooter:[.57,.46,.59],bus:[.57,1.38,.99],auto:[.615,.606,.86],erickshaw:[.429,.695,.842],car:[.61,1.012,.83]};
   let plateTag,plateMesh;
   function registration(model,kind,text){
     const stamp=art?.plate?.(text),mount=plateAt[kind];
     if(!stamp||!mount)return;
     if(plateTag!==stamp){
       if(plateMesh){
         plateMesh.material.map.dispose();plateMesh.material.map=texture(stamp)
       }else{
         plateMesh=new T.Mesh(plane,new T.MeshBasicMaterial({map:texture(stamp)}));scene.add(plateMesh)
       }
       plateTag=stamp
     }
     const [y,z,w]=mount;
     // Fit the actual rear mount even in a drift, jump or barrel roll.
     plateMesh.visible=true;plateMesh.quaternion.copy(model.quaternion);
     plateMesh.scale.set(w,w*.26,1);
     plateMesh.position.set(0,y*model.scale.y,z).applyQuaternion(model.quaternion).add(model.position)
   }
   function block(x,y,z,w,h,l,color){
     // Batch repeated supports by material. Single-use rider colours stay pooled.
     if(T.InstancedMesh&&(color===0x2a344d||color===0xa77a61||color===0x273048||color===0x1b2845)){
       let batch=streets.get(color);
       if(!batch){
         batch=new T.InstancedMesh(box,flat(color),32);
         batch.count=0;batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
         streets.set(color,batch);scene.add(batch)
       }
       if(batch.count<32){
         poseMatrix.position.set(x,y,z);poseMatrix.rotation.set(0,0,0);poseMatrix.scale.set(w,h,l);
         poseMatrix.updateMatrix();batch.setMatrixAt(batch.count++,poseMatrix.matrix);return
       }
     }
     const o=take('block'+color,()=>new T.Mesh(box,flat(color)));
     o.position.set(x,y,z);o.scale.set(w,h,l);return o
   }
   const size=48000;
   const data=new Float32Array(3*size),tint=new Float32Array(3*size);
   const geom=new T.BufferGeometry();
   geom.setAttribute('position',new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage));
   geom.setAttribute('color',new T.BufferAttribute(tint,3).setUsage(T.DynamicDrawUsage));
   const road=new T.Mesh(geom,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
   const pavement=window.RushPavement?.(geom,road.material,size);
   const reflection=window.RushReflection?.(T,renderer,road,pavement);
   const weather=window.RushWeather?.create(T,scene);
   road.frustumCulled=false;road.name='Road and guardrails';scene.add(road);
   const inks=new Map();
   let count=0;
   function quad(col,x,y,z,X,Y,Z,x2,y2,z2,X2,Y2,Z2){
     if(!inks.has(col))inks.set(col,new T.Color(col));
     const ink=inks.get(col);let i=count*3;
     data[i]=x;data[i+1]=y;data[i+2]=z;
     data[i+3]=X;data[i+4]=Y;data[i+5]=Z;
     data[i+6]=x2;data[i+7]=y2;data[i+8]=z2;
     data[i+9]=x2;data[i+10]=y2;data[i+11]=z2;
     data[i+12]=X;data[i+13]=Y;data[i+14]=Z;
     data[i+15]=X2;data[i+16]=Y2;data[i+17]=Z2;
     for(let j=i;j<i+18;j+=3){tint[j]=ink.r;tint[j+1]=ink.g;tint[j+2]=ink.b}
     count+=6
   }
   const shadow=paint('shadow',160,200,g=>{
     g.translate(80,100);g.scale(.8,1);
     const f=g.createRadialGradient(0,0,18,0,0,100);
     f.addColorStop(0,'#141126ee');f.addColorStop(.68,'#12142599');f.addColorStop(1,'#14112600');
     g.fillStyle=f;g.fillRect(-100,-100,200,200)
   });
   const dust=paint('drift-dust',96,96,g=>{
     const f=g.createRadialGradient(48,48,1,48,48,47);
     f.addColorStop(0,'#fffffa');f.addColorStop(.48,'#fff5dfaa');f.addColorStop(1,'#dce2f000');
     g.fillStyle=f;g.fillRect(0,0,96,96)
   });
   const sign=(s,street)=>paint('sign'+s+street,480,118,g=>{
     g.fillStyle='#14223b';g.fillRect(0,0,480,118);
     g.fillStyle=s?'#ffc416':'#fff5de';g.fillRect(5,5,470,108);
     g.fillStyle=s?'#202541':'#087865';g.fillRect(10,10,460,98);
     g.fillStyle=s?'#ffd318':'white';g.textAlign='center';g.font='900 53px system-ui';
     g.fillText(s?(s>0?'❯  ❯  ❯  ❯':'❮  ❮  ❮  ❮'):'↑  '+street.toUpperCase(),240,77,428)
   });
   // Keep the pole centre at pixel 152 so the utility cables meet the shaft
   // on both sides, even where the streetlight turns around a corner.
   const streetlights=[false,true].map(lit=>paint(lit?'nightlight':'light',180,520,g=>{
     const steel=g.createLinearGradient(143,0,161,0);
     steel.addColorStop(0,'#252926');steel.addColorStop(.35,lit?'#968576':'#c3c6b5');
     steel.addColorStop(.58,lit?'#474855':'#7c8987');steel.addColorStop(1,'#262c39');
     g.fillStyle=steel;g.beginPath();g.moveTo(143,520);g.lineTo(147.5,86);
     g.lineTo(156.5,86);g.lineTo(161,520);g.closePath();g.fill();
     for(let i=0;i<2;i++){
       g.strokeStyle=i?lit?'#796962':'#b4bcad':'#393f45';g.lineWidth=i?3:9;
       g.beginPath();g.moveTo(152-i,88);g.bezierCurveTo(152-i,57,135,39,112,35-i);
       g.lineTo(69,30-i);g.stroke()
     }
     g.fillStyle='#222d3b';g.fillRect(144,85,16,7);g.fillRect(143,449,18,68);
     g.fillStyle=steel;g.fillRect(138,495,28,25);
     for(let i=0;i<2;i++){
       g.fillStyle=lit?'#ac7737':'#e3ad3b';g.fillRect(143,459+i*16,18,8)
     }
     g.fillStyle=lit?'#2d2c38':'#4e575a';g.beginPath();
     g.moveTo(6,28);g.lineTo(21,19);g.lineTo(66,21);g.lineTo(86,29);
     g.lineTo(83,37);g.lineTo(8,34);g.closePath();g.fill();
     if(lit){
       const bloom=g.createRadialGradient(40,36,8,40,36,58);
       bloom.addColorStop(0,'#fffac7d0');bloom.addColorStop(.52,'#ffba6246');bloom.addColorStop(1,'#f8904100');
       g.fillStyle=bloom;g.fillRect(0,0,100,100)
     }
     g.fillStyle=lit?'#fff9cf':'#c4d2d7';g.fillRect(13,33,54,5)
   }));
   const label=a=>paint((a.boss?'boss':'r')+a.name+a.color,172,52,g=>{
     g.beginPath();g.roundRect(3,3,166,46,12);g.lineWidth=5;g.strokeStyle=a.color;g.fillStyle=a.boss?'#6e1f35':'#132141';g.fill();g.stroke();
     g.fillStyle=a.boss?'#ffe074':'#fff';g.font='italic 900 32px system-ui';g.textAlign='center';g.fillText((a.boss?'★ ':'')+a.name.toUpperCase(),86,38,149)
   });
   const art=window.StreetArt;
   const architecture=makeArchitecture(scene,streets,texture);
   const frontage=new WeakMap();
   const plotOrder=[0,1,3,0,2,1,0,1,2,0,1,3,1,0,2,1];
   function shopPhoto(source,mode){
     let store=frontage.get(source);
     if(!store){store=[];frontage.set(source,store)}
     if(!store[mode]){
       const sign=mode===2,crop=sign?source.height-281:mode===1?113:0;
       const w=sign?460:source.width,h=sign?80:source.height-crop;
       const dw=sign?w:min(304,w),dh=Math.round(h*dw/w);
       store[mode]=surface(dw,dh,g=>{
         g.filter=sign?'saturate(66%) brightness(93%)':'saturate(52%) contrast(88%)';
         g.drawImage(source,sign?10:0,crop,w,h,0,0,dw,dh)
       })
     }
     return store[mode]
   }
   const pivotPoint=new T.Vector3();
   // Overlays are camera-aligned planes just inside the near plane. They
   // reuse tiny cached textures so weather never triggers GPU uploads per frame.
   function overlay(cv,opacity,zOrder,W,H,Y,L,F,time=null){
     if(opacity<.005)return;
     const distance=1.52, unit=distance*lane/(L*F*depth);
     const sheet=card(cv,camera.position.x,camera.position.y+(Y-H/2)*unit,camera.position.z-distance,W*unit,H*unit);
     if(camera.rotation.z){
       sheet.quaternion.copy(camera.quaternion);
       sheet.position.set(0,(Y-H/2)*unit,-distance).applyQuaternion(camera.quaternion).add(camera.position)
     }
     const mat=sheet.material;
     mat.transparent=true;mat.depthTest=mat.depthWrite=mat.fog=false;mat.alphaTest=0;mat.opacity=opacity;sheet.renderOrder=zOrder;
     if(time!==null){
       const tex=mat.map;
       if(tex.wrapS!==T.RepeatWrapping){
         tex.wrapT=tex.wrapS=T.RepeatWrapping;tex.needsUpdate=true
       }
       tex.repeat.set(Math.max(.72,W/H)*1.55,1.55);
       tex.offset.set((time*.34)%1,(time*2)%1)
     }
   }
   let skyReady=false,oldSky,skyFraction,metro,metroW,metroH,width,height;
   const twilight=new T.Color(0x695372),storm=new T.Color(0xa9b6bf),eveningSun=new T.Color(0x98afff);
   const neon={Kolkata:0x94425f,Mumbai:0x2b699b,Delhi:0x965248,Bengaluru:0x247383};
   const motion=matchMedia('(prefers-reduced-motion: reduce)');
   function draw({run,sky,W,H,Y,L,F,B,turn,follow,t,D,launch,bank=0,near=0,cockpit=false,reducedDetail=false}){
     if(width!==canvas.width||height!==canvas.height){
       width=canvas.width;height=canvas.height;renderer.setSize(width,height,false)
     }
     window.makeCabRegion?.(run.city,run.route);
     const reduced=motion.matches,hit=run.impact,delhi=run.city==='Delhi';
     const gas=reduced?0:run.throttle||0;
     const mode=run.weather||'Clear',rain=mode==='Rain',fog=mode==='Fog',dusk=mode==='Dusk';
     const drive=Gully.clamp((run.v-120)/18,0,1);
     const wet=rain?(.38+.62*(run.rain??.72)):0,night=dusk?(run.night??.45):0,mist=fog?(run.fog??.7):0;
     scene.fog.near=fog?41-19*mist:rain?23-11*wet:delhi?27:32;
     scene.fog.far=fog?174-56*mist:rain?165-43*wet:delhi?166:189;
     scene.fog.color.setHex(fog?(delhi?0xead5bd:0xe2e8ee):rain?0xd4c6b1:dusk?0xffac82:delhi?0xe4cfb3:0xd3d7da);
     if(dusk)scene.fog.color.lerp(twilight,night);
     if(rain)scene.fog.color.lerp(storm,wet);
     sunlight.color.setHex(dusk?0xffcb94:rain?0xcfe5ff:0xfff5d0);
     if(dusk)sunlight.color.lerp(eveningSun,night);
     sunlight.intensity=run.garage?2.55:2.05-.46*night-.25*wet;
     if(run.garage)sunlight.position.set(-5,4,4);
     else sunlight.position.set(-4,7,3);
     window.RushFinish?.sky(reduced?0:run.d,night,wet,mist);
     window.RushFinish?.light?.(sunlight,skyFill,run,night,wet,mist,texture,reduced,reducedDetail);
     if(hit&&!reduced&&hit.age<.23){
       const f=hit.age/.23,kick=hit.strength*sin(Math.PI*f)*(1-f);
       follow+=.036*kick*hit.side;
       B+=.006*H*kick
     }
     camera.rotation.z=bank;
     chase(camera,W,H,Y,L,F,B,follow);
     if(plateMesh)plateMesh.visible=false;
     for(const o of streets.values())o.count=0;
     for(let p of pools.values())p.n=0;
     if(sky!==oldSky||(!skyReady&&window.RushCinema?.revision)){
       skyReady=!!window.RushCinema?.revision;
       if(scene.background)scene.background.dispose();
       oldSky=sky;skyFraction=Y/H;
       const bg=surface(width,height,g=>{
         if(!window.RushCinema?.sky?.(g,width,Math.ceil(Y*height/H),run.city,mode))g.drawImage(sky,0,0,width,Math.ceil(Y*height/H));
         const f=g.createLinearGradient(0,Y*height/H,0,height);
         const sea=run.city==='Mumbai'||run.city==='Kolkata',waterline=Math.floor(Y*height/H);
         f.addColorStop(0,dusk?'#884f5e':rain?'#8598a1':fog?'#ded4ba':sea?'#95b1bd':'#91a18e');
         f.addColorStop(.37,dusk?'#503848':rain?'#415264':sea?'#447183':'#56655e');
         f.addColorStop(1,'#2d2c39');
         g.fillStyle=f;g.fillRect(0,waterline,width,height);
         if(sea){
           // Distant water at bridge approaches takes the same skyline.
           // Bake once with the city rather than issuing another GL pass.
           g.save();g.translate(0,waterline);g.scale(1,-1);
           g.globalAlpha=dusk?.4:.32;
           g.drawImage(g.canvas,0,0,width,waterline,0,0,width,height-waterline);
           g.restore();
           const path=dusk?.38:.62;
           let state=9183;
           const rng=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
           for(let i=0;i<540;i++){
             const f=rng(),p=f*f,x=rng();
             const nearSun=abs(x-path)<.04+.21*p;
             g.fillStyle=nearSun&&rng()<.69?(rain?'#ffefca36':'#ffe3a571'):rng()<.51?'#151b342e':'#9ac1c934';
             g.fillRect(x*width,waterline+(height-waterline)*p,width*(.004+rng()*.015)*(1+p),.48+1.23*p)
           }
         }
       });
       scene.background=texture(bg)
     }
     // The road and skyline share one optical axis. Texture-space rotation
     // uses the same roll around the horizon with crop only at the bleed.
     if(scene.background){
       const ar=W/H,inv=1/(1+abs(bank)*max(ar,1.4/ar)),horizon=1-Y/H;
       const a=cos(bank)*inv,b=-sin(bank)*inv/ar,d=sin(bank)*inv*ar;
       scene.background.matrixAutoUpdate=false;
       // Align the same sky to either eye height. Rebuilding a full-screen
       // texture on a camera switch also forced a synchronous GPU upload.
       const ratio=skyFraction/(Y/H);
       scene.background.matrix.set(a,b,.5-.5*a-b*horizon,d*ratio,a*ratio,1-skyFraction-(horizon*a+.5*d)*ratio,0,0,1)
     }
     if(art?.localTrain&&run.city==='Mumbai'){
       const k=lane/L*(1+245/(F*depth));
       art.localTrain(W,H,0,reduced?0:t,(img,x,y,w,h)=>{
         const carriage=card(img,camera.position.x+(x+.5*w-.5*W)*k,camera.position.y-(y+.5*h)*k,-245,w*k,h*k);
         carriage.material.fog=false
       })
     }
     if(run.city==='Bengaluru'){
       // Paint only the fixed viaduct on resize. The moving train reuses three
       // small, immutable carriage textures across all frames and views.
       const deckHeight=H*.128;
       if(!metro)metro=surface(1024,120,()=>{});
       if(metroW!==W||metroH!==H){
         metroW=W;metroH=H;
         const g=metro.getContext('2d');
         g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,metro.width,metro.height);
         g.scale(metro.width/W,metro.height/deckHeight);
         blrMetro.bridge(g,W,deckHeight,H/1000);
         const tex=texture(metro);tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;tex.needsUpdate=true
       }
       const unit=lane/L*(1+243/(F*depth)),h=deckHeight*unit;
       const m=card(metro,camera.position.x,camera.position.y+h*.5,-243,W*unit,h);
       m.material.fog=false;
       // Origin is the horizon. Keep the train just behind the deck edge.
       const scale=lane/L*(1+244/(F*depth));
       blrMetro.cars(W,H,0,t,(image,x,y,w,h)=>{
         const car=card(image,camera.position.x+(x+.5*w-.5*W)*scale,
           camera.position.y-(y+.5*h)*scale,-244,w*scale,h*scale);
         car.material.fog=false
       })
     }
     const travel=run.d,street=run.locality;
     // The road behind the rear axle follows the camera tangent. Extending
     // the forward curve into negative depth used to pull walls through the lens.
     const curve=z=>z<=0?0:turn*lane/L*z*z/(F*(F+z));
     const dir=z=>-Math.atan((curve(z+1)-curve(z-1))/(2*depth));
     const roadX=(l,z)=>l*lane+curve(z);
     const step=4.5;
     pavement?.update(travel,wet,night,mist,reduced?1:Gully.clamp(run.v/150,0,1));
     count=0;
     const segment=(z,end,tag)=>{
       const x=curve(z),xf=curve(end),a=-depth*z,b=-depth*end;
       function strip(color,left,right,y=0,h=y,surface=0){
         quad(color,x+left,y,a,x+right,h,a,xf+left,y,b,xf+right,h,b);
         if(surface)pavement.quad(count,surface,left,right,z,end)
       }
       if(pavement){
         // The shader draws paint in the road surface, avoiding depth fights
         // between distant thin decals. The same UVs continue across the verge.
         strip(0x4c5057,-5.8,5.8,0,0,1);
         for(const side of [-1,1]){
           const edge=5.77*side,out=6.3*side;
           strip(0x333849,edge,edge,-1,.46,2);
           strip(0xe8a733,edge,edge,.46,.62,2);
           strip(0xffd36b,edge,out,.62,.62,3);
           strip(0x6b8732,6.02*side,10.8*side,.16,.16,4)
         }
         return
       }
       // Longitudinal asphalt panels meet edge to edge. Cross-road bands
       // would alternate across the whole viewport at 13 Hz at top speed.
       strip(rain?0x354459:dusk?0x2b2a49:0x44475c,-1.75,1.75);
       for(const side of [-1,1]){
         strip(rain?0x3c4e67:dusk?0x323153:0x484a5e,side*1.75,side*5.36);
         if(dusk){
           strip(0x664462,side*4.52,side*5.17,.005);
           strip(neon[run.city]||0x2b699b,side*4.12,side*4.54,.006);
           if((tag+(side>0?3:0))%7<2){
             strip(0x905b66,side*3.38,side*4.76,.011);
             strip(0xc38567,side*3.49,side*3.7,.015)
           }
         }
         if(rain){
           strip(0x495e77,side*3.12,side*3.4,.005);
           strip(0x50677d,side*4.75,side*4.84,.006);
           if(tag%11===(side<0?3:8)){
             // Reflected light in shallow puddles, broken up by tyre tracks.
             strip(0x587795,side*3.63,side*4.96,.011);
             strip(0x7d99b2,side*3.68,side*3.91,.014);
             strip(0xacb8b6,side*4.67,side*4.86,.015)
           }
         }
         strip(0x39364c,side*5.36,side*5.8);
         strip(0xffedae,side*5.18,side*5.27,.018);
         if(tag%3===0)strip(0xf6edd6,side*1.75,side*1.90,.022);
         const edge=5.77*side,out=6.3*side;
         strip(0x282c43,edge,edge,-1,.46);
         strip(0xe9aa35,edge,edge,.46,.62);
         strip(0xffd569,edge,out,.62)
       }
     };
     for(let j=floor((travel-F+2)/step);j<(travel+345)/step;j++){
       let start=j*step,end=start+step;
       for(const g of run.gaps){
         if(start>=g&&start<g+27)start=g+27;
         if(end>g&&end<=g+27)end=g
       }
       if(start<end)segment(start-travel,end-travel,j)
     }
     if(run.floods?.length||run.roadblocks?.length)art?.laneMarks?.(run,(ink,h,l,a,r,b,m,c,n,d)=>{
       quad(ink,roadX(l,a),h,-depth*a,roadX(r,b),h,-depth*b,roadX(m,c),h,-depth*c,roadX(n,d),h,-depth*d);
       if(ink===0x1275a6||ink===0x4ba8ca)pavement?.quad(count,5,l*lane,r*lane,a,c,m*lane,n*lane)
     });
     // Pylons, stays and lower carriageway use the road's triangle batch.
     // Keep all offsets in race metres until projection to the .57 depth scale.
     function pylon(at){
       if(at<=-F*.75||at>285)return;
       const x=curve(at),q=-depth*at;
       if(at> -F*.8){
         quad(0x17455d,x-5,11.7,q,x+5,11.7,q,x-5,13,q,x+5,13,q);
         quad(0x4dcacc,x-5,12.1,q+.01,x+5,12.1,q+.01,x-5,12.86,q+.01,x+5,12.86,q+.01);
         quad(0xfbf3d0,x-5,12.86,q,x+5,12.86,q,x-5,13.12,q,x+5,13.12,q);
       }
       for(const s of [-1,1]){
         const b=x+s*6.38,h=x+s*4.55;
         if(at> -F*.8){
           quad(0x225575,b-.62,-6,q,b+.62,-6,q,h-.42,16,q,h+.42,16,q);
           quad(0xffefcd,b-.62,-6,q+.02,b+.34,-6,q+.02,h-.42,16,q+.02,h+.18,16,q+.02);
           quad(0xffb848,b-.53,-6,q+.03,b-.21,-6,q+.03,h-.36,16,q+.03,h-.12,16,q+.03);
           quad(0x3f8392,b+s*.62,-6,q,h+s*.42,16,q,b+s*.62,-6,q-1.32,h+s*.42,16,q-1.32);
           quad(0xf84838,h-.37,16,q,h+.37,16,q,h-.27,16.45,q,h+.27,16.45,q);
         }
         for(let j=1;j<=6;j++)for(const side of [-1,1]){
           const end=at+side*(7+j*5);
           if(end<=-F*.75)continue;
           const foot=curve(end)+s*6.16,anchor=h+s*(6-j)*.09;
           const y=15.48-(6-j)*.82;
           quad(0x316c7b,anchor-.055,y,q,anchor+.055,y,q,foot-.055,.53,-depth*end,foot+.055,.53,-depth*end);
           quad(0xffebad,anchor-.026,y,q+.02,anchor+.026,y,q+.02,foot-.026,.53,-depth*end+.02,foot+.026,.53,-depth*end+.02);
         }
       }
     }
     function underpass(z){
       const x=curve(z+13.5),q=-(z+13.5)*depth,y=-5.1;
       function tile(color,cx,h,d,w,l){
         quad(color,cx-w,h,d-l,cx+w,h,d-l,cx-w,h,d+l,cx+w,h,d+l)
       }
       tile(0x326775,x,y-.24,q,75,42);
       tile(0x293149,x,y,q,62,6.96);
       for(const s of [-1,1]){
         tile(0xffd263,x,y+.01,q+s*.14,60,.055);
         tile(0x9ba4b9,x,y+.01,q+s*6.6,60,.15);
         for(let j=-6;j<=6;j++)tile(0xd8ebdd,x+j*5,y+.02,q+s*3.44,1.3,.075);
         for(let j=0;j<5;j++){
           const cx=x+s*((t*(j%2?16:12)+j*8.6+(s>0?2:6))%43-21.5);
           const d=q+s*(j%2?1.9:5),col=[0xffb314,0xfff6e5,0xeb5641,0x40d9dc,0xfff6e5][j];
           tile(0x1f2337,cx,y+.03,d,2.46,1.09);
           quad(col,cx-2,y+.2,d+.9,cx+2,y+.2,d+.9,cx-2,y+.94,d+.9,cx+2,y+.94,d+.9);
           tile(col,cx,y+.94,d,2,.9);
           tile(0x193653,cx,y+1.25,d,1.42,.85);
           tile(col,cx,y+1.45,d,.86,.75);
           for(const side of [-1,1])tile(0x141c34,cx+side*1.37,y+.4,d+.92,.33,.1);
         }
       }
     }
     for(const g of run.gaps){
       const z=g-travel;
       if(z>310||z< -124)continue;
       pylon(z-38);pylon(z+66);
       if(z<95&&z> -31)underpass(z);
       if(z> -34){
         const x=curve(z+27),q=-depth*(z+27);
         block(x,-.78,q,12.6,1.55,.44,0x39455c);
         for(let i=-1;i<=1;i++)block(x+4.25*i,-5,q,1.33,8,1.26,0xa77a61);
         for(let i=0;i<14;i++){
           const a=x-6.24+i*.86;
           quad(0xffb42e,a,-1,q+.24,a+.42,-1,q+.24,a+.38,-.05,q+.24,a+.8,-.05,q+.24)
         }
       }
       if(z> -4){
         const f=-depth*(z-11),a=curve(z-11),b=curve(z);
         quad(0xff9b10,a-5.74,.04,f,a+5.74,.04,f,b-5.74,1.6,-depth*z,b+5.74,1.6,-depth*z);
         for(let i=-1;i<=1;i++){
           const cv=raceItem('ramp');
           card(cv,roadX(i,z-5.5),.91,-depth*(z-5.5),3.58,6.4,dir(z-5.5),-Math.PI/2+.25)
         }
         for(const s of [-1,1]){
           const ax=b+s*5.99,q=-depth*z;
           block(ax,2.47,q,.68,5.8,.72,0x273048);
           block(ax-s*.29,6.52,q-.23,2.02,3.33,.36,0x1b2845);
           for(let j=0;j<6;j++){
             const y=j*.78+.64;
             quad(0xffac16,ax-.34,y,q+.38,ax+.34,y+.29,q+.38,ax-.34,y+.4,q+.38,ax+.34,y+.69,q+.38)
           }
           for(let j=0;j<3;j++){
             const drop=j*.95,cx=ax-s*.29,cy=7.63-drop;
             for(const side of [-1,1]){
               const u=cx+side*.92;
               quad(j===0?0xfffccc:0xffb738,u,cy-.56,q,cx,cy,q,u,cy-.11,q,cx,cy+.45,q)
             }
           }
         }
       }
       // The painted landing lane follows bends, including through tight corners.
       const center=run.landingLane(g)*lane;
       const mark=(ink,l,r,a,b,h)=>{
         const x=curve(a)+center,xf=curve(b)+center;
         quad(ink,x+l,h,-depth*a,x+r,h,-depth*a,xf+l,h,-depth*b,xf+r,h,-depth*b)
       };
       for(let i=0;i<4;i++){
         const a=z+81+i*5.5,b=a+5.5;
         if(b>222||a< -F*.76)continue;
         mark(0x007961,-1.75,1.75,a,b,.027);
         for(const s of [-1,1]){
           mark(0xc9ff27,s*1.54,s*1.75,a,b,.035);
           const x=curve(a+.6)+center+s*1.34,tip=curve(a+3)+center;
           const x2=curve(a+2.6)+center+s*1.34,tip2=curve(a+5)+center;
           quad(0xcfff2d,x,.038,-depth*(a+.6),tip,.038,-depth*(a+3),x2,.038,-depth*(a+2.6),tip2,.038,-depth*(a+5))
         }
       }
     }
     const verge=window.RushVerge;
     function plantTree(plant,z,side,small=false){
       const kind=small?'broad':plant.kind,photo=verge.photo(kind);
       const img=photo||roadSprite(kind==='palm'?'palm':'tree');
       // Anchor the trunk at the pavement. Preserve the aspect of each
       // photographic cutout, including the tall crowns of coastal palms.
       const ratio=img.width/img.height;
       const h=photo?min(plant.height,plant.width/ratio):min(6.6,plant.height*.8);
       const height=small?h*.54:h,w=height*ratio;
       const tilt=small?-plant.lean:plant.lean,mirrored=small?-plant.flip:plant.flip;
       const yaw=dir(z)+(small?-plant.angle:plant.angle);
       const root=curve(z)+side*(plant.setback+(small?.44:0)),shift=-sin(tilt)*height*.5*mirrored;
       facade(img,root+shift*cos(yaw),.16+cos(tilt)*height*.5,-depth*z-shift*sin(yaw),w*mirrored,height,yaw,tilt);
       const batch=streets.get(img);
       // Neutral daylight keeps the source's natural colour. The canopy
       // becomes a cool silhouette in the night market with no texture swap.
       if(photo&&batch?.count===1)batch.material.color.setRGB(1-.64*night-.23*wet,1-.56*night-.17*wet,1-.35*night-.06*wet)
     }
     // Cable endpoints are on the actual stems of two successive streetlights.
     // Low rails stay outside the barrier. All share the existing road draw.
     function cable(z,side){
       const end=z+23;
       if(run.gaps.some(g=>end+travel>g-64&&end+travel<g+104))return;
       const a=dir(z),b=dir(end);
       const x0=curve(z)+side*(6.74+.703*cos(a)),q0=-depth*z-side*.703*sin(a);
       const x1=curve(end)+side*(6.74+.703*cos(b)),q1=-depth*end-side*.703*sin(b);
       let x=x0,q=q0,y=4.79;
       for(let i=1;i<=5;i++){
         const f=i*.2,nx=x0+(x1-x0)*f,nq=q0+(q1-q0)*f,ny=4.79-1.97*f*(1-f);
         quad(0x343334,x,y,q,x,y+.047,q,nx,ny,nq,nx,ny+.047,nq);
         x=nx;q=nq;y=ny
       }
     }
     function gardenRail(z,side){
       // Short painted steel bays with a lighter top rail and green posts.
       const metal=dusk?0x384459:rain?0x586971:0x798a7f,trim=dusk?0x7c6a7c:rain?0x9fb7bd:0xc6c9b9;
       for(let k=0;k<=4;k++){
         const d=z-9+k*4.5,x=curve(d)+side*6.69,q=-depth*d;
         quad(0x324b46,x-.055,.16,q,x+.055,.16,q,x-.055,1.03,q,x+.055,1.03,q);
         if(k===4)break;
         const xx=curve(d+4.5)+side*6.69,qq=-depth*(d+4.5);
         quad(metal,x,.91,q,x,1.01,q,xx,.91,qq,xx,1.01,qq);
         quad(trim,x,1.01,q,x,1.043,q,xx,1.01,qq,xx,1.043,qq)
       }
     }
     const base=floor(travel/23),rows=window.LocalStreets?.course(run,dusk);
     const atlas=window.RushCinema?.fronts?.(run.city);
     const plans=architecture.start(atlas,night,wet);
     const mumbai=run.city==='Mumbai',kolkata=run.city==='Kolkata';
     for(let i=base-1;i<base+10;i++)for(const side of [-1,1]){
       const z=i*23+(side===1?11:1)-travel,j=i+28+(side===1?3:0);
       if(z<=-F*.86)continue;
       if(run.gaps.some(g=>z+travel>g-64&&z+travel<g+104))continue;
       const a=dir(z),x=curve(z);
       const address=rows?.[i],landmark=side<0&&address?.special;
       const near=curve(z-11.5),far=curve(z+11.5),span=23*depth;
       if(landmark){
         // The profile of each named sight stays visible above the adjacent
         // low buildings. Ground it on the same pavement as the photo blocks.
         const img=shopPhoto(landmark,0),h=10.8*img.height/img.width;
         const width=Math.hypot(span,far-near),angle=-Math.atan2(far-near,span);
         facade(img,(near+far)*.5+side*10.14,h*.5+.13,-z*depth,width,h,angle-side*Math.PI/2);
         if(z>0)facade(img,near+side*15.54,h*.5+.13,-(z-11.5)*depth,10.8,h)
       }else{
         // Skew shared atlas selection toward local material and colour.
         // Dimensions, gaps and offsets depend on the lot, never the camera.
         const lot=j+(side>0?4:0);
         const variant=kolkata||mumbai?plotOrder[lot%16]^(mumbai?2:0):(lot+(lot>>2)+(lot>>3))%4;
         const court=side>0?0:rows?.[i+1]?.special?13.91:rows?.[i+2]?.special?12.27:0;
         const type=plans[variant],setback=court||10.18+.31*(lot%4)+(j%5===1?1.09:0);
         const heightScale=.88+.054*((j*7)%5);
         architecture.place(type,side,near,far,setback,heightScale,z,!!atlas);
         if(!atlas){
           const local=j%4===1||j%7===3?address?.front:null;
           const img=shopPhoto(local||(art?art.shop(j%6,run.city,dusk):shopSprite(j%6,run.city)),local?0:1);
           const h=type.height*heightScale;
           const width=Math.hypot(span,far-near)/span*2*type.half,angle=-Math.atan2(far-near,span);
           facade(img,(near+far)*.5+side*setback,h*.5,-z*depth,width,h,angle-side*Math.PI/2)
         }
         if(art&&j%5===2&&z>0){
           // Projecting signboards retain local scripts on photographic streets.
           const board=shopPhoto(art.shop(j%6,run.city,dusk),2);
           const offset=type.half-.85;
           facade(board,(near+far)*.5+(near-far)*offset/span+side*(setback-1.23),
             type.canopy*heightScale+.42,-z*depth+offset,2.55,.5)
         }
       }
       if(art?.feature){
         // Alternate city-specific structures with the green verge.
         const id=run.city==='Bengaluru'&&j%9===0?'works':
           run.city==='Kolkata'&&side<0&&j%12===0?'tram':
           run.city==='Delhi'&&j%12===0?'chhatri':'';
         if(id){
           const w=id==='works'?4.9:id==='tram'?2.98:4.2,h=w*600/340;
           facade(art.feature(id),x+side*(id==='tram'?7.93:8.82),h/2-.08,-depth*z,w,h,a);
         }
         if(side<0&&run.city==='Kolkata'&&j%9===4){
           facade(art.feature('toran'),x,7.44,-depth*z,15.66,2.75,a)
         }
       }
       if(reducedDetail&&z>128)continue;
       const dz=z+4,x1=curve(dz);
       const plant=verge?.sample(run.city,i,side,address?.name);
       const sight=landmark||side<0&&(rows?.[i+1]?.special||rows?.[i+2]?.special);
       const busy=run.city==='Bengaluru'&&j%9===0||run.city==='Kolkata'&&side<0&&j%12===0||delhi&&j%12===0;
       if(!sight&&!busy){
         if(dusk&&art?.cart&&j%2===0){
           facade(art.cart(run.city,j%4===0?1:0),x1+side*8.15,1.95,-dz*depth,3.9,3.61,a)
         }else if(plant?.visible){
           plantTree(plant,z+plant.offset,side);
           if(plant.paired&&!reducedDetail)plantTree(plant,z-6.35,side,true);
           if(plant.garden&&!reducedDetail)gardenRail(z,side)
         }
       }
       if(dusk&&side<0&&j%4===0&&!sight&&art?.lanterns&&!(run.city==='Kolkata'&&j%9===4)){
         facade(art.lanterns(run.city),x,7.55,-depth*z,16.2,3.37,a)
       }
       if(plant?.wired&&!sight&&!reducedDetail)cable(z,side);
       facade(streetlights[dusk||rain?1:0],x+side*6.74,3.075,-z*depth,2.04*side,5.83,a);
       const bend=run.track?.bend(i*23+22)??run.bend;
       const arrow=abs(bend)>.33&&Math.sign(bend)===-side;
       if(arrow||j%4===0){
         const q=z+10.5,xc=curve(q)+side*6.31;
         const board=!arrow&&window.LocalStreets?.sign(address?.name||street);
         facade(board||sign(arrow?Math.sign(bend):0,arrow?'':street),xc,board?2.71:2.35,-q*depth,arrow?3.14:4.42,board?1.77:1.08,dir(q));
         block(xc,1,-q*depth,.12,2.1,.12,0x2a344d)
       }
     }
     function trail(x,y,q,size,f,side){
       if(reduced||f<.04||f>.82)return;
       const ring=card(tumbleTrail(),x,y,q-.93,size*side,size);
       ring.rotation.z=-side*f*7.8;
       ring.material.transparent=true;ring.material.depthWrite=false;
       ring.material.opacity=min(1,(f-.04)*8,(.82-f)*7)
     }
     // The rear axle is the origin for all vehicle meshes. Trace each tyre
     // through the recent lateral motion, shortening the marks as grip returns.
     function skid(owner,kind,x,q,yaw,angle){
       const amount=min(1,(abs(angle)-7)/31),length=1.05+5.6*amount;
       const track=kind==='bus'?1.005:kind==='car'?.84:kind==='bike'||kind==='scooter'?0:.79;
       const lateral=(owner.slideVelocity??angle*.085)*lane/max(22,(owner.v||run.v)*depth);
       for(let s=track?-1:0;s<=1;s+=2){
         const ax=x+s*track*cos(yaw),az=q-s*track*sin(yaw);
         const width=(track?.145:.106)*(.65+.35*amount);
         let u=ax,v=az,w=width;
         for(let i=1;i<=5;i++){
           const f=i/5,b=length*f;
           const xx=ax-b*(lateral+sin(angle*Math.PI/180)*.18*f),zz=az+b,ww=width*(1-.78*f*f);
           quad(i<4?0x222335:i===4?0x303143:0x3c3e51,u-w,.053,v,u+w,.053,v,xx-ww,.053,zz,xx+ww,.053,zz);
           u=xx;v=zz;w=ww
         }
         for(let j=0;j<3;j++){
           const f=(t*2.9+j/3+.13*s+1)%1,b=.2+f*length*.74;
           const radius=(.4+f*1.16)*(.7+.47*amount);
           const smoke=card(dust,ax-b*lateral+s*f*.25,.15+f*.58,az+b,radius,radius*.8);
           smoke.material.transparent=true;smoke.material.alphaTest=.01;smoke.material.depthWrite=false;
           smoke.material.opacity=.58*Math.sqrt(amount)*sin(Math.PI*f)
         }
       }
     }
     const brakeLamps=pavement?.reflection?.lamps?.value;
     let litCount=0;
     if(brakeLamps)brakeLamps.fill(0);
     function vehicle(kind,l,z,jump,lean,owner,pose=null){
       const tumble=pose&&!reduced?Gully.tumble(pose.f,pose.side,kind):null;
       const x=roadX(l,z),y=jump*H*.225*lane/L,q=-z*depth;
       const w=kind==='bus'?2.5:kind==='scooter'||kind==='bike'?1.26:2;
       if(tumble)trail(x,y+tumble.lift+(kind==='bus'||kind==='truck'?1.5:1),q,max(3.8,w*2.1),pose.f,pose.side);
       const aboveGap=run.gaps.some(g=>travel+z>=g-1&&travel+z<g+28);
       const angle=pose||jump||owner.spinAngle||owner.air||owner.flight||owner.over||aboveGap?0:owner.driftAngle||0;
       const drift=angle*Math.PI/180*(reduced?.45:1);
       const heading=dir(z)-lean*.155*(1-min(1,abs(angle)/23));
       const grounded=!aboveGap&&!owner.isGhost;
       const contacts=grounded&&window.RushFinish?.contact&&
         (kind==='bike'||kind==='scooter'||kind==='car'||kind==='auto'||kind==='erickshaw'||kind==='bus');
       if(grounded&&!contacts){
         // Keep the contact shadow under the wheelbase on the angled garage shot.
         const parked=run.garage&&owner===run,poseAngle=parked?owner.turnAngle:0;
         const center=kind==='bus'?2.4:w===1.26?.83:1.04;
         const shade=card(shadow,parked?x-center*sin(poseAngle):x,.044,parked?q-center*cos(poseAngle):q-1.01,
           w*(1.73-.39*jump),kind==='bus'?(parked?9.1:7.2):4.65,dir(z)-drift+poseAngle,-Math.PI/2);
         shade.material.transparent=true;shade.material.alphaTest=.01;shade.material.depthWrite=false
       }
       const object=art?.obstacle(kind);
       if(object){
         const ww=art.obstacleW(kind),h=ww*object.height/object.width;
         const prop=card(object,x,h*.5+y+(tumble?.lift||0),q,ww,h,dir(z));
         if(tumble)prop.rotation.z=-tumble.roll;
         return
       }
       if(kind==='truck'||kind==='taxi'){
         const img=kind==='taxi'&&run.city==='Kolkata'&&art?.feature?art.feature('taxi'):roadSprite(kind,run.city),ww=kind==='taxi'?2.34:2.52,h=ww*img.height/img.width;
         const billboard=card(img,x,h*.5+y+(tumble?.lift||0),q,ww,h,dir(z));
         if(tumble)billboard.rotation.z=-tumble.roll;
         return
       }
       // Cars, riders and cabs can form a full grid of the same vehicle.
       // Keep a separate transform per instance while sharing the model data.
       const variant=kind==='car'?(owner.paint??0):kind==='bike'?(owner.variant||'sport'):'';
       const localFleet=owner!==run&&!owner.rival&&!owner.network&&!owner.isGhost&&(kind==='bus'||kind==='auto');
       const model=take((owner.isGhost?'ghost-':owner===run?'hero-':localFleet?'fleet-':'model-')+kind+variant,()=>{
         const inst=kind==='car'?makeStuntCar3D(variant):kind==='bike'||kind==='scooter'?makeBike3D(kind,variant):makeCab3D(kind,localFleet);
         if(owner.isGhost){
           const aura=new T.MeshBasicMaterial({color:0x61f2f9,transparent:true,opacity:.43,depthWrite:false});
           inst.traverse(m=>{if(m.isMesh)m.material=aura})
         }else window.RushFinish?.prepare(inst,owner===run);
         return inst
       });
       if(owner===run)art?.livery(model,kind,variant,/^#[0-9a-f]{6}$/i.test(run.paintColor)?run.paintColor:null);
       model.name=owner===run?'player':owner?.name||'traffic';
       model.position.set(x,y,q);
       const spin=owner.spinAngle||0, pitch=owner.air?-sin(2*Math.PI*owner.air/owner.spec.air)*(owner.flight?.32:.115):owner.pitch||0;
       model.rotation.set(pitch,heading-drift+spin+(owner.turnAngle||0),-lean*(w===1.26?.24:.058)-drift*(w===1.26?.25:.055)+sin(spin)*.14,'YXZ');
       if(owner===run)window.RushFinish?.look(model,reduced||pose||spin?0:Gully.clamp(lean+drift*.45,-1,1));
       if(drift){
         // Positive input turns the nose (+right, -Z) while the tail steps left.
         const pivot=kind==='bus'?2.15:kind==='car'?1.24:w===1.26?.78:1.03;
         model.position.x+=pivot*(sin(heading-drift)-sin(heading));
         model.position.z+=pivot*(cos(heading-drift)-cos(heading));
         if(!reduced&&!owner.isGhost&&abs(angle)>7&&z<75)skid(owner,kind,model.position.x,model.position.z,heading-drift,angle)
       }
       if(tumble){
         // Roll the model around its centre of mass.
         const cy=kind==='bus'?1.46:kind==='car'?.78:1,cz=kind==='bus'?-1.9:kind==='car'?-1.05:-.52;
         model.rotation.set(.31*sin(pose.f*Math.PI*2),dir(z)+tumble.yaw,-tumble.roll,'YXZ');
         pivotPoint.set(0,cy,cz).applyQuaternion(model.quaternion);
         model.position.set(x-pivotPoint.x,y+cy+tumble.lift-pivotPoint.y,q+cz-pivotPoint.z)
       }else if(owner===run&&hit&&!reduced){
         const kick=hit.strength*sin(hit.age*24)*Math.exp(-7*hit.age);
         model.rotation.x+=kick*.13;model.rotation.y+=kick*hit.side*.25;model.rotation.z+=kick*hit.side*.33
       }
       if(owner===run&&spin&&!tumble){
         const pivot=kind==='bus'?1.75:kind==='car'?1.05:.52;
         model.position.x+=pivot*sin(spin);model.position.z+=pivot*(cos(spin)-1);
       }
       // Use the transformed rear axle, including drift and spin pivots.
       if(contacts)window.RushFinish.contact(kind,paint,card,model.position.x,model.position.z,
         model.rotation.y,Math.max(0,y+(tumble?.lift||0)),wet);
       if(owner===run&&run.squash)model.scale.y=1-run.squash*.09;
       else model.scale.y=1;
       if(owner.strikeTime>0&&!pose&&!reduced){
         const s=owner.strikeSide||1,phase=sin(Math.PI*Gully.clamp(owner.strikeTime/.32,0,1));
         if(kind==='bike'||kind==='scooter'){
           // Unfold a boot outward from the peg, with a bent knee and ankle.
           const sleeve=(x0,y0,x1,y1,width,col)=>{
             const dx=x1-x0,dy=y1-y0;
             const o=take('guard'+col,()=>new T.Mesh(box,flat(col)));
             o.position.set(x+s*(x0+x1)/2,y+(y0+y1)/2,q-.52);
             o.scale.set(Math.hypot(dx,dy)+.04,width,width*1.23);
             o.rotation.z=Math.atan2(dy,s*dx)
           };
           const knee=.3+phase*.48,shoe=.32+phase*1.05,heel=.6+phase*.48;
           sleeve(.17,1,knee,.85+.24*phase,.238,0x29406f);
           sleeve(knee,.85+.24*phase,shoe,heel,.198,0x29406f);
           sleeve(shoe-.08,heel-.04,shoe+.1,heel+.115,.21,0x192039)
         }
         model.rotation.z+=s*phase*.14;
         for(let j=-1;j<=1;j++){
           const px=x+s*(w*.5+phase*.68),py=y+1.08+j*.18;
           quad(0xffec97,px,py,q,px,py+.047,q,px+s*.47*phase,py+j*.11,q,px+s*.47*phase,py+j*.11+.006,q)
         }
       }
       if(brakeLamps&&litCount<24&&(wet||night)&&z>=-1&&z<61&&!aboveGap&&!jump&&!tumble&&!owner.isGhost&&!spin){
         const yaw=model.rotation.y;
         brakeLamps[litCount++]=model.position.x+sin(yaw)*.58;
         brakeLamps[litCount++]=model.position.z+cos(yaw)*.58;
         brakeLamps[litCount++]=kind==='bike'||kind==='scooter'?0:kind==='bus'?.97:kind==='car'?.74:.57;
         brakeLamps[litCount++]=(owner.input?.brake||owner.stun?1.22:.52)*(owner===run?1:min(1,1.4-z/52));
       }
       if(owner===run){
         registration(model,kind,run.plate||art?.defaultPlate?.(run.city));
         const luminosity=owner.input?.brake?.93:.48*night+.37*wet;
         if(!reducedDetail&&!run.garage&&!pose&&!spin&&luminosity>.04)taillights(model,kind,luminosity)
       }
       const crowd=(run.gridSize||run.pack?.length||0)>=7;
       if(!run.gridShot&&(!cockpit||z>9)&&(owner.rival||owner.isGhost)&&z<(owner.boss?130:crowd?47:58)&&!pose&&(!rain||owner.boss||owner.network||owner.isGhost||owner.stun)){
         const ww=min(4.3,1.32+z*.039)*(owner.boss?1.16:crowd?.88:1);
         const marker=card(label(owner),x,y+(kind==='bus'?3.12:2.48)+.21*ww,q,ww,ww*.302);
         if(marker.userData)marker.userData.noMirror=true;
         marker.material.color.set(owner.stun?0xff6aff:0xffffff);
         if(!aboveGap&&!owner.isGhost)block(x,.052,q+.91,w,.046,.27,owner.color)
       }
       if(owner===run||owner.stunt){
         if(!pose&&!spin&&(owner.stunt?jump>0:run.nitro||run.power||run.pad||run.overdrive)){
           const col=drive>.15?0x18ffe0:run.nitro?0x0bdaff:run.pad?0x39ffd9:0xff7e19;
           const len=1.53+.23*sin(t*22)+gas*.4+1.45*drive;
           for(const side of [-1,1]){
             const tail=kind==='bus'?1.44:kind==='car'?1:.79,dx=side*w*.32;
             const f=model.position.x+dx*cos(drift)-tail*sin(drift),r=model.position.z+tail*cos(drift)+dx*sin(drift);
             const end=f-len*sin(drift)*.65;
             quad(col,f-.14,y+.34,r,f+.14,y+.34,r,end-.03,y+.12,r+len,end+.03,y+.12,r+len);
             const tip=f+(end-f)*.62;
             quad(0xffffff,f-.065,y+.36,r,f+.065,y+.36,r,tip-.01,y+.18,r+.62*len,tip+.01,y+.18,r+.62*len)
           }
         }
       }
     }
     const bay=run.delivery?.stations[run.delivery.index];
     if(bay){
       const z=bay.d-travel,accent=bay.kind==='pick'?0x5bffb8:0xffd064;
       if(z>-34&&z<254){
         const near=Math.max(0,z-34),far=Math.min(254,z+34);
         // Thin longitudinal stripes and crossbars follow the same road
         // geometry as the nearest moving traffic, without new colliders.
         for(let a=near;a<far;a+=8){
           const b=Math.min(far,a+7.9);
           for(const offset of [-.44,.44]){
             const x=roadX(bay.lane+offset,a),xx=roadX(bay.lane+offset,b);
             quad(accent,x-.12,.057,-depth*a,x+.12,.057,-depth*a,xx-.12,.057,-depth*b,xx+.12,.057,-depth*b)
           }
           const x=roadX(bay.lane-.40,a),xx=roadX(bay.lane+.40,a);
           quad(accent,x,.057,-depth*a,xx,.057,-depth*a,x,.057,-depth*(a+1.2),xx,.057,-depth*(a+1.2))
         }
         if(z>0)card(raceItem(bay.kind==='pick'?'delivery-pick':'delivery-drop'),roadX(1.57*Math.sign(bay.lane),z),2.5,-depth*z,3.2,4.5,dir(z))
       }
     }
     for(const o of run.items){
       const pose=o.rival?Gully.contactPose(run,o):null;
       const z=pose?pose.z:o.d-travel;
       if(o.done||z< (pose?-8:-4)||z>254||o.kind==='gap'||o.kind==='ramp')continue;
       const x=roadX(o.lane,z),q=-depth*z;
       if(art?.obstacle(o.kind)){
         if(z>0||abs(o.lane-run.x)>.64)vehicle(o.kind,o.lane,z,0,0,o);
         continue
       }
       if(o.kind==='pedestrian'){
         for(let j=-6;j<=6;j++){
           const a=roadX(j*.23,z-3),b=roadX(j*.23,z+3);
           quad(0xfff6ce,a-.245,.034,q+3*depth,a+.245,.034,q+3*depth,b-.245,.034,q-3*depth,b+.245,.034,q-3*depth);
         }
         for(const s of [-1,1])card(crossingSprite('sign'),roadX(1.53*s,z-5),1.6,q+5*depth,1.86,3.2,dir(z-5));
         if(!o.touched){
           card(crossingSprite('pedestrian',run.t,1),x,1.075,q,o.dir<0?-1.24:1.24,2.15);
           card(shadow,x,.04,q,1.16,.86,dir(z),-Math.PI/2)
         }
         continue
       }
       if(o.kind==='finish'){card(raceItem('finish'),x,3.02,q,13.6,6.04,dir(z));continue}
       if(o.kind==='coin'){
         facade(arcadeArt.money,x,1.05+(o.rise||0)*H*.225*lane/L+.09*sin(5*t+z*.05),q,.94,.94,sin(t*4+z*.07)*1.1)
       }else if(o.kind==='pad'||o.kind==='hole'){
         card(raceItem(o.kind),x,.052,q,2.98,o.kind==='hole'?1.9:4.35,dir(z),-Math.PI/2)
       }else if(o.kind==='bolt'||o.kind==='pulse'){
         card(raceItem(o.kind),x,1.35+.19*sin(5*t),q,1.48,1.48)
       }else if(z>0||pose||abs(o.lane-run.x)>.65){
         const jump=o.jump||0;
         vehicle(o.kind,pose?pose.lane:o.lane,z,o.rival?4*jump*(1-jump):o.lift||0,o.stun?.78*sin(t*18):0,o,pose)
       }
     }
     const ghost=run.ghost;
     if(ghost){
       const z=ghost.d-travel;
       if(z>-.25&&z<190&&(z>3.6||abs(ghost.lane-run.x)>.54))
         vehicle(ghost.kind,ghost.lane,z,ghost.lift||0,ghost.lean||0,{...ghost,isGhost:true})
     }
     for(const other of run.pack||(run.peer?[run.peer]:[]))if(other&&other.active!==false){
       const pose=Gully.contactPose(run,other),z=pose?pose.z:other.d-travel;
       if(pose||z> -3&&z<254&&(z>3||abs(other.lane-run.x)>=.68)){
         vehicle(other.kind,pose?pose.lane:other.lane,z,other.lift,other.lean,{...other,rival:true},pose)
       }
     }
     // Follow the same forward and outward trajectory as the Canvas camera.
     for(const e of run.reactions){
       if(!e.actor)continue;
       const {f,side,z,lane:l}=launch(e),x=roadX(l,z),q=-z*depth;
       if(e.type==='pedestrian'){
         const p=reduced?null:Gully.tumble(f,side,'pedestrian');
         const person=card(impactSprite('pedestrian',reduced?.32:f,1),x,1.22+(p?.lift||0),q,side<0?-3.31:3.31,3.31);
         if(p){
           person.rotation.z=-p.roll;
           trail(x,1.22+p.lift,q,3.96,f,side)
         }
         card(shadow,x,.042,q,1.26,.84,dir(z),-Math.PI/2)
       }else{
         vehicle(e.actor.kind,l,z,0,0,e.actor,{f,side})
       }
     }
     const taken=run.reactions.find(e=>e.type==='taken');
     if(!weather&&!cockpit&&run.wading>0&&!reduced){
       // Wheel spray follows actual tyre contact. Reuse the skid texture.
       for(let side=-1;side<=1;side+=2)for(let j=0;j<4;j++){
         const f=(run.t*3.8+.25*j)%1,x=run.x*lane+side*(.38+f*.89);
         const mist=card(dust,x,.12+f*.72,1.1+f*1.63,.42+f,.19+.55*f);
         mist.rotation.z=side*.43;
         mist.material.transparent=true;mist.material.depthWrite=false;
         mist.material.opacity=run.wading*.74*(1-f)
       }
     }
     if(!cockpit)vehicle(run.ride,run.x,0,run.height,run.lean,run,taken?{f:taken.age/taken.duration,side:-taken.side}:null);
     for(const e of run.reactions){
       if(e.age>=.44||reduced)continue;
       const at=roadX(e.x+e.side*.21,0),size=2.65+e.strength*.6;
       const flash=card(impactSprite('hit',e.age/.44,1),at,1.51,1.65,e.side<0?-size:size,size);
       flash.material.transparent=true;flash.material.depthWrite=false;
       flash.material.alphaTest=.02;flash.material.fog=false
     }
     if(run.pulseTime>0){
       const u=1-run.pulseTime/.63;
       for(let i=0;i<3;i++){
         const z=max(0,u-.055*i)*145;
         const ring=take('sound',()=>new T.Mesh(new T.TorusGeometry(1,.038,4,32),flat(0xe062ff)));
         ring.position.set(roadX(run.x*(1-u),z),1,-depth*z);ring.scale.set(1.8+u*6,1+u*4,1)
       }
     }
     // Motion trails stream past outside the playable lanes.
     if((gas>.2||run.nitro)&&run.v>48&&!reduced){
       const intensity=gas*Gully.clamp((run.v-40)/55,0,1);
       const length=2.12+2.55*intensity+(run.nitro?.85:0);
       for(let i=0;i<(run.nitro?14:floor(8*intensity));i++){
         let z=(i*17-travel*.58)%49;if(z<0)z+=49;z-=F*.55;
         const x=roadX((i%2?-1:1)*(1.62+sin(i*5)*.1),z),q=-depth*z,h=1+3.2*(.5+.5*cos(i*3.3));
         quad(run.nitro?0x6bd4ed:0xc2bcc0,x,h,q,x,h+.027,q,x,h,q+length,x,h+.005,q+length)
       }
     }
     weather?.draw({run,camera,roadX,dir,W,H,Y,L,F,wet,night,mist,reduced,reducedDetail,cockpit});
     if(art){
       if(!weather&&(rain||fog||dusk))overlay(art.wash(dusk?'Night':mode),dusk?night:rain?wet:mist,10,W,H,Y,L,F);
       if(!weather&&rain&&!reduced)overlay(art.rain(),.2+.78*wet,11,W,H,Y,L,F,t);
       if(!reduced){
         const pass=run.t-run.lastPass;
         if(drive||run.draft)overlay(art.wash('boost'),min(1,drive+.28*(run.draft||0)),12,W,H,Y,L,F);
         if(near&&art.nearBrush)overlay(art.nearBrush(run.nearSide),near*.86,13,W,H,Y,L,F);
         else if(run.nearMiss==null&&pass>=0&&pass<.42)overlay(art.wash('close'),sin(Math.PI*pass/.42)*.65,13,W,H,Y,L,F);
         if(run.pursuit>0)overlay(art.wash('chase'),.47+.18*sin(t*4),14,W,H,Y,L,F)
       }
     }
     geom.setDrawRange(0,count);
     for(const attr of Object.values(geom.attributes)){
       attr.clearUpdateRanges();attr.addUpdateRange(0,count*3);attr.needsUpdate=true
     }
     for(const p of pools.values())for(let i=p.n;i<p.group.length;i++)p.group[i].visible=false;
     for(const batch of streets.values()){
       batch.visible=batch.count>0;
       if(batch.visible){
         const m=batch.instanceMatrix;
         m.clearUpdateRanges();m.addUpdateRange(0,batch.count*16);m.needsUpdate=true;
         const color=batch.instanceColor;
         if(color){color.clearUpdateRanges();color.addUpdateRange(0,batch.count*3);color.needsUpdate=true}
       }
     }
     const shutter=reduced||run.garage?0:Gully.clamp((run.v-41)/100,0,.83)+(run.nitro?.32:0);
     reflection?.draw(scene,camera,width,height,wet,night,reducedDetail);
     if(!optics?.apply(scene,camera,width,height,.5+Gully.clamp(turn/W,-.18,.18),Y/H,night,wet,mist,shutter,reducedDetail,dusk))renderer.render(scene,camera);
     if(failed)throw Error('Three.js unavailable')
   }
   // Warm sprites in small garage-only slices. Mirror the plane for the other
   // direction instead of painting, uploading and retaining a second animation.
   function* artwork(){
     if(pavement)pavement.prime(renderer);
     yield tumbleTrail();
     yield raceItem('ramp');yield raceItem('pad');yield raceItem('hole');
     for(let i=0;i<5;i++){yield impactSprite('hit',i/13,1);yield crossingSprite('pedestrian',(i+.5)/12,1)}
     if(art){yield art.wash('boost');yield art.nearBrush(1);yield art.nearBrush(-1)}
     for(let i=5;i<14;i++){
       yield impactSprite('hit',i/13,1);
       if(i<12)yield crossingSprite('pedestrian',(i+.5)/12,1);
       yield impactSprite('pedestrian',i/13,1)
     }
   }
   let disposed=false;
   function prime(){
     if(!window.requestIdleCallback||!renderer.initTexture)return;
     const sprites=artwork();
     function slice(deadline){
       if(disposed||failed||document.hidden||context.isContextLost())return;
       // The grid is a safe place to finish uploading impact sprites. Stop
       // the instant the timer goes live, even if the player skips the film.
       if(!canvas.hidden&&document.getElementById('gridFilm')?.hidden!==false)return;
       try{
         for(let i=0;i<3&&deadline.timeRemaining()>3;i++){
           const item=sprites.next();
           if(item.done)return;
           renderer.initTexture(texture(item.value))
         }
         window.requestIdleCallback(slice)
       }catch{/* Optional. The same frame can still load on demand. */}
     }
     window.requestIdleCallback(slice)
   }
   return {draw,prime,sharedSky:true,lost:()=>failed||context.isContextLost(),dispose(){disposed=true;weather?.dispose?.();reflection?.dispose();optics?.dispose();renderer.dispose();renderer.forceContextLoss()}}
 };
})();

