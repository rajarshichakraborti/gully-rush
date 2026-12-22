/* Gully Rush. A small WebGL 1 batch renderer for the street camera.
   Screen-space road triangles, particles and textured sprites share one stream.
   The same scenery code drives the Canvas and WebGL paths. */
(() => {
 'use strict';
 const VS=`
   attribute vec2 xy;
   attribute vec2 uv;
   attribute vec4 tint;
   attribute float slot;
   uniform vec2 view;
   varying mediump vec2 texCoord;
   varying lowp vec4 color;
   varying mediump float sprite;
   void main() {
     gl_Position = vec4((xy / view * 2.0 - 1.0) * vec2(1.0, -1.0), 0.0, 1.0);
     texCoord = uv;
     color = tint;
     sprite = slot;
   }`;
 // WebGL 1 mandates at least eight samplers. Explicit lookups are portable
 // across older phones that cannot dynamically index sampler arrays.
 const FS=`
   precision mediump float;
   varying mediump vec2 texCoord;
   varying lowp vec4 color;
   varying mediump float sprite;
   uniform sampler2D s0,s1,s2,s3,s4,s5,s6,s7;
   void main() {
     vec4 texel;
     if (sprite < -0.5) texel=vec4(1.0);
     else if (sprite < 0.5) texel=texture2D(s0,texCoord);
     else if (sprite < 1.5) texel=texture2D(s1,texCoord);
     else if (sprite < 2.5) texel=texture2D(s2,texCoord);
     else if (sprite < 3.5) texel=texture2D(s3,texCoord);
     else if (sprite < 4.5) texel=texture2D(s4,texCoord);
     else if (sprite < 5.5) texel=texture2D(s5,texCoord);
     else if (sprite < 6.5) texel=texture2D(s6,texCoord);
     else texel=texture2D(s7,texCoord);
     gl_FragColor = texel * color;
   }`;
 const colors=new Map(), white=[1,1,1,1];
 function ink(s){
   if(typeof s!=='string')return s;
   if(colors.has(s))return colors.get(s);
   let a;
   if(s.startsWith('#')){
     let h=s.slice(1);
     if(h.length<5)h=h.replace(/./g,'$&$&');
     a=[0,2,4,6].map(i=>parseInt(h.slice(i,i+2)||'ff',16)/255);
   }else{
     const j=s.match(/[\d.]+/g);
     a=j&&j.length>2?[j[0]/255,j[1]/255,j[2]/255,Number(j[3]??1)]:s==='white'?white:[0,0,0,1];
   }
   if(colors.size>384)colors.clear();
   colors.set(s,a);return a;
 }
 function linear(x,y,a,b){
   const dx=a-x,dy=b-y,inv=1/(dx*dx+dy*dy||1);
   const stops=[],sample=[0,0,0,0];
   return {stops,x,y,dx,dy,
     addColorStop(k,col){stops.push([k,ink(col)])},
     at(u,v){
       const t=((u-x)*dx+(v-y)*dy)*inv;
       if(t<=stops[0][0])return stops[0][1];
       for(let i=1;i<stops.length;i++)if(t<stops[i][0]){
         const [l,c]=stops[i-1],[h,d]=stops[i],f=(t-l)/(h-l);
         for(let j=0;j<4;j++)sample[j]=c[j]+(d[j]-c[j])*f;
         return sample;
       }
       return stops[stops.length-1][1];
     }
   };
 }
 function setup(canvas,g){
   const program=g.createProgram();
   for(const [kind,src] of [[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){
     const sh=g.createShader(kind);g.shaderSource(sh,src);g.compileShader(sh);
     if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh));
     g.attachShader(program,sh);g.deleteShader(sh);
   }
   g.linkProgram(program);
   if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
   g.useProgram(program);
   const view=g.getUniformLocation(program,'view');
   const stream=new Float32Array(9*16384),buffer=g.createBuffer();
   g.bindBuffer(g.ARRAY_BUFFER,buffer);g.bufferData(g.ARRAY_BUFFER,stream.byteLength,g.DYNAMIC_DRAW);
   for(const [field,n,off] of [['xy',2,0],['uv',2,2],['tint',4,4],['slot',1,8]]){
     const id=g.getAttribLocation(program,field);
     g.enableVertexAttribArray(id);g.vertexAttribPointer(id,n,g.FLOAT,false,36,off*4);
   }
   g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
   g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
   g.clearColor(.3,.55,.78,1);
   const blank=g.createTexture();
   for(let i=0;i<8;i++){
     g.uniform1i(g.getUniformLocation(program,'s'+i),i);g.activeTexture(g.TEXTURE0+i);
     g.bindTexture(g.TEXTURE_2D,blank);
     if(!i)g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
   }
   if(g.getError()!==g.NO_ERROR)throw Error('WebGL initialisation failed');
   const textures=new WeakMap(),labels=new Map(),slots=[],stack=[],paths=[];
   const maxSize=g.getParameter(g.MAX_TEXTURE_SIZE);
   let n=0,add=false,bad=false,path;
   canvas.addEventListener('webglcontextlost',()=>{bad=true});
   function flush(){
     if(n){
       g.bufferSubData(g.ARRAY_BUFFER,0,stream.subarray(0,n));
       g.drawArrays(g.TRIANGLES,0,n/9);
     }
     n=0;slots.length=0;
   }
   function reserve(count){
     const plus=ctx.globalCompositeOperation==='lighter';
     if(add!==plus||n+count*9>stream.length){
       flush();
       if(add!==plus){add=plus;g.blendFunc(g.ONE,add?g.ONE:g.ONE_MINUS_SRC_ALPHA)}
     }
   }
   function texture(img){
     let tex=textures.get(img),id=tex?slots.indexOf(tex):-1;
     if(id!==-1)return id;
     if(slots.length===8)flush();
     id=slots.length;g.activeTexture(g.TEXTURE0+id);
     if(!tex){
       if(Math.max(img.width,img.height)>maxSize)throw Error('Sprite exceeds WebGL texture limit');
       tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);
       g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
       g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
       g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);
       g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
       g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img);
       if(g.getError()!==g.NO_ERROR)throw Error('WebGL texture unavailable');
       textures.set(img,tex);
     }else g.bindTexture(g.TEXTURE_2D,tex);
     slots.push(tex);return id;
   }
   let m=[1,0,0,1,0,0];
   function vertex(x,y,paint,u=0,v=0,id=-1){
     const a=paint.at&&paint.stops?paint.at(x,y):paint,k=a[3]*ctx.globalAlpha;
     stream[n++]=x*m[0]+y*m[2]+m[4];stream[n++]=x*m[1]+y*m[3]+m[5];
     stream[n++]=u;stream[n++]=v;stream[n++]=a[0]*k;stream[n++]=a[1]*k;
     stream[n++]=a[2]*k;stream[n++]=k;stream[n++]=id;
   }
   function box(x,y,w,h,paint,id=-1,u=0,v=0,s=1,t=1){
     vertex(x,y,paint,u,v,id);vertex(x+w,y,paint,s,v,id);vertex(x,y+h,paint,u,t,id);
     vertex(x+w,y,paint,s,v,id);vertex(x+w,y+h,paint,s,t,id);vertex(x,y+h,paint,u,t,id);
   }
   const defaults={fillStyle:'#000',strokeStyle:'#000',lineWidth:1,globalAlpha:1,globalCompositeOperation:'source-over',font:'12px sans-serif',textAlign:'left',textBaseline:'alphabetic',shadowColor:'transparent',shadowBlur:0};
   const keys=Object.keys(defaults);
   const ctx={
     ...defaults,canvas,createLinearGradient:linear,
     save(){const s={};for(const k of keys)s[k]=this[k];stack.push([s,m.slice()])},
     restore(){if(stack.length){const [s,t]=stack.pop();Object.assign(this,s);m=t}},
     setTransform(a,b,c,d,x,y){m=[a,b,c,d,x,y]},
     resetTransform(){m=[1,0,0,1,0,0]},
     translate(x,y){m[4]+=m[0]*x+m[2]*y;m[5]+=m[1]*x+m[3]*y},
     scale(x,y){m[0]*=x;m[1]*=x;m[2]*=y;m[3]*=y},
     rotate(angle){
       const [a,b,c,d]=m,C=Math.cos(angle),S=Math.sin(angle);
       m[0]=C*a+S*c;m[1]=C*b+S*d;m[2]=C*c-S*a;m[3]=C*d-S*b;
     },
     drawImage(img,x,y,w=img.width,h=img.height,dx,dy,dw,dh){
       if(!w||!h)return;
       reserve(6);
       const id=texture(img);
       if(dx===undefined)box(x,y,w,h,white,id);
       else box(dx,dy,dw,dh,white,id,x/img.width,y/img.height,(x+w)/img.width,(y+h)/img.height);
     },
     fillRect(x,y,w,h){
       const paint=ink(this.fillStyle);
       if(!paint.stops){reserve(6);box(x,y,w,h,paint);return}
       // Split at the stops to preserve multiple bands across a single rect.
       reserve(6*(paint.stops.length+1));
       const hori=paint.dx!==0,limit=hori?x+w:y+h;
       let p=hori?x:y;
       for(const [t] of paint.stops){
         const q=hori?paint.x+paint.dx*t:paint.y+paint.dy*t;
         if(q<=p||q>=limit)continue;
         if(hori)box(p,y,q-p,h,paint);else box(x,p,w,q-p,paint);
         p=q;
       }
       if(hori)box(p,y,limit-p,h,paint);else box(x,p,w,limit-p,paint);
     },
     beginPath(){paths.length=0;path=null},
     moveTo(x,y){path=[x,y];paths.push(path)},
     lineTo(x,y){if(path)path.push(x,y);else this.moveTo(x,y)},
     closePath(){if(path)path.closed=true},
     ellipse(x,y,rx,ry,rot,start,end){
       const steps=Math.min(72,Math.max(10,Math.ceil(Math.sqrt(Math.max(rx,ry))*4)));
       this.moveTo(x+rx*Math.cos(start),y+ry*Math.sin(start));
       for(let j=1;j<=steps;j++){
         const a=start+(end-start)*j/steps;
         this.lineTo(x+rx*Math.cos(a),y+ry*Math.sin(a));
       }
     },
     arc(x,y,r,a,b){this.ellipse(x,y,r,r,0,a,b)},
     stroke(){
       const paint=ink(this.strokeStyle);
       for(const p of paths){
         const end=p.closed?p.length+2:p.length;
         reserve(6*end/2);
         for(let i=2;i<end;i+=2){
           const x=p[i-2],y=p[i-1],a=p[i%p.length],b=p[i%p.length+1];
           const t=.5*this.lineWidth/(Math.hypot(a-x,b-y)||1),u=(y-b)*t,v=(a-x)*t;
           vertex(x-u,y-v,paint);vertex(x+u,y+v,paint);vertex(a-u,b-v,paint);
           vertex(a-u,b-v,paint);vertex(x+u,y+v,paint);vertex(a+u,b+v,paint);
         }
       }
     },
     fill(){
       const paint=ink(this.fillStyle);
       for(const p of paths){
         const len=p.length;
         if(len<6)continue;
         reserve(3*len/2);
         const emit=i=>vertex(p[i],p[i+1],paint);
         // The road is two equal, reverse-order edge chains. Pair their
         // vertices so deep bends tessellate without crossing the inside line.
         if(len>=24&&len%4===0&&p[0]===p[len-2]&&p[1]===p[len-1]){
           for(let i=0,j=len-2;i+2<j;i+=2,j-=2){
             emit(i);emit(j);emit(i+2);emit(i+2);emit(j);emit(j-2);
           }
         }else if(len===16){
           // The eight-point sparkle is concave but star-shaped at its centre.
           const x=(p[0]+p[8])*.5,y=(p[1]+p[9])*.5;
           for(let i=0;i<len;i+=2){vertex(x,y,paint);emit(i);emit((i+2)%len)}
         }else for(let i=2;i<len-2;i+=2){emit(0);emit(i);emit(i+2)}
       }
     },
     fillText(text,x,y,maxWidth=Infinity){
       const key=[this.font,this.fillStyle,text].join('|');
       let glyph=labels.get(key);
       if(!glyph){
         const a=document.createElement('canvas'),c=a.getContext('2d');
         c.font=this.font;
         const w=Math.ceil(c.measureText(text).width+4),h=Math.ceil(1.6*(parseFloat(this.font.match(/[\d.]+px/)?.[0])||14));
         a.width=2*w;a.height=2*h;c.scale(2,2);
         c.font=this.font;c.fillStyle=this.fillStyle;c.textBaseline='middle';
         c.fillText(text,2,h*.5);glyph={a,w,h};
         if(labels.size>=96)labels.delete(labels.keys().next().value);
         labels.set(key,glyph);
       }
       const {a,h}=glyph,w=Math.min(maxWidth,glyph.w);
       const dx=this.textAlign==='center'?.5:/right|end/.test(this.textAlign)?1:0;
       const dy=this.textBaseline==='middle'?.5:/top|hanging/.test(this.textBaseline)?0:.8;
       this.drawImage(a,x-w*dx,y-h*dy,w,h);
     }
   };
   return {
     ctx,
     begin(){
       slots.length=stack.length=n=0;
       ctx.resetTransform();Object.assign(ctx,defaults);ctx.beginPath();
       g.viewport(0,0,canvas.width,canvas.height);
       g.uniform2f(view,canvas.width,canvas.height);g.clear(g.COLOR_BUFFER_BIT);
     },
     end:flush,
     lost:()=>bad||g.isContextLost()
   };
 }
 window.makeGLRace=canvas=>{
   try{
     const gl=canvas.getContext('webgl',{alpha:false,antialias:true,stencil:false,depth:false,powerPreference:'high-performance'});
     return gl&&!gl.isContextLost()?setup(canvas,gl):null;
   }catch{return null}
 };
})();
