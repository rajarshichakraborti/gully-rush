/* One full-screen pass. The centre of the driving line stays crisp even on
   boost. A capped shutter streak builds only in the fast-moving periphery. */
(()=>{
 'use strict';
 window.RushOptics=(T,renderer)=>{
   if(!renderer.setRenderTarget||!T.WebGLRenderTarget||!renderer.capabilities?.isWebGL2)return null;
   const depthAware=!!T.DepthTexture&&!!T.UnsignedIntType;
   const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,samples:0});
   target.texture.colorSpace=T.SRGBColorSpace;
   if(depthAware)target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
   // A low resolution buffer integrates shafts through visible gaps in the
   // buildings. A single full-screen read adds the halo at display resolution.
   const diffuse=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
   const source={value:new T.Vector4()},stepUV={value:new T.Vector2()};
   const scatterScene=new T.Scene();
   const camera=new T.OrthographicCamera(-1,1,1,-1,0,1),scene=new T.Scene();
   const uniforms={source,stepUV,depthOf:{value:target.depthTexture||target.texture},diffuseMap:{value:diffuse.texture},world:{value:target.texture},state:{value:new T.Vector4()},lens:{value:new T.Vector4()}};
   const lightPass=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
   vertexShader:`varying vec2 uv0;
    void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`varying vec2 uv0;uniform vec4 state,source,lens;uniform vec2 stepUV;
   uniform sampler2D world;
   vec3 bright(vec2 p){
     vec3 v=texture2D(world,p).rgb;
     float l=dot(v,vec3(.28,.55,.17));
     return v*smoothstep(.40,.91,l)+vec3(.32,.011,.001)*smoothstep(.52,1.,v.r-v.g);
   }
   void main(){
     vec2 s=uv0;
     vec3 bloom=bright(s)*.2;
     const vec2 k=vec2(.92388,.38268);
     for(int i=0;i<4;i++){
       vec2 off=vec2(k.x,k.y);
       if(i==1)off=vec2(-k.y,k.x);
       if(i==2)off=vec2(k.y,k.x)*2.;
       if(i==3)off=vec2(-k.x,k.y)*2.;
       bloom+=(bright(s+off*stepUV)+bright(s-off*stepUV))*.1;
     }
     vec2 ray=source.xy-s;
     float r=length(ray*vec2(lens.w,1.));
     float shafts=0.;
     if(r<.68&&s.y>lens.y-.36){
       for(int i=0;i<12;i++){
         float f=(float(i)+.5)/12.;
         vec2 tap=s+ray*f;
         vec3 c=texture2D(world,tap).rgb;
         shafts+=smoothstep(.48,.88,dot(c,vec3(.35,.52,.13)))*smoothstep(lens.y,lens.y+.05,tap.y);
       }
       shafts=shafts*(1.-smoothstep(.0,.68,r))*smoothstep(lens.y-.36,lens.y,s.y)/12.;
     }
     gl_FragColor=vec4(bloom,shafts);
   }`});
   const material=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 vUv;
      void main(){ vUv=uv;gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader:`uniform sampler2D world;
    uniform vec4 state,lens,source; uniform sampler2D diffuseMap,depthOf;uniform vec2 stepUV;
    varying vec2 vUv;
    void main(){
      vec2 uv=vUv;
      vec2 along=uv-lens.xy;
      float outer=smoothstep(.24,.51,abs(uv.x-.5))+ .32*smoothstep(.25,.52,abs(uv.y-.48));
      vec3 light=texture2D(world,uv).rgb;
      float shutter=outer*state.w;
      if(shutter>.025){
        vec2 v=along*.0095*shutter;
        light=light*.36+(texture2D(world,uv-v).rgb+texture2D(world,uv+v).rgb)*.21+
                             (texture2D(world,uv-2.*v).rgb+texture2D(world,uv+2.*v).rgb)*.11;
      }
      float lum=dot(light,vec3(.2126,.7152,.0722));
      float dusk=state.x,wet=state.y,mist=state.z;
      float ambient=1.-.28*dusk-.115*wet;
      // Vertical sky bounce, dim lower facades and road, then a cool
      // shadow toe and warm rolloff. Preserve brake and signal colours.
      float cloud=smoothstep(lens.y-.28,lens.y+.4,uv.y);
      vec2 sun=(uv-source.xy)*vec2(lens.w,1.);
      float glow=exp(-dot(sun,sun)*19.)*wet*.42;
      float sheen=smoothstep(.14,.58,lum);
      light*=mix(.70,1.18,cloud)*(.86+.22*sheen);
      light*=1.-wet*.23*(1.-smoothstep(.09,.75,lum));
      light*=1.+.18*smoothstep(.1,.54,lum);
      light+=vec3(.21,.216,.208)*glow*(.24+.76*sheen);
      lum=dot(light,vec3(.2126,.7152,.0722));
      vec3 coolShade=vec3(.81,.97,1.08);
      vec3 key=mix(vec3(1.09,1.025,.94),vec3(1.07,1.035,.995),max(wet,mist));
      light=mix(vec3(lum),light,1.02-.12*wet-.09*mist);
      light*=mix(coolShade,key,smoothstep(.03,.52,lum))*ambient;
      light=light*(1.17+light*.40)/(1.0+light*.66);
      light=pow(max(light,vec3(.0)),vec3(1.055));
      vec2 rim=uv-vec2(.5,.55);
      light*=1.06-.84*dot(rim,rim);
      // Relative depth, not brightness, anchors the near contact term.
      if(source.z>.5){
        float z=texture2D(depthOf,uv).r;
        if(z<.992){
          float left=texture2D(depthOf,uv-vec2(stepUV.x,0.)).r;
          float right=texture2D(depthOf,uv+vec2(stepUV.x,0.)).r;
          float up=texture2D(depthOf,uv+vec2(0.,stepUV.y)).r;
          float down=texture2D(depthOf,uv-vec2(0.,stepUV.y)).r;
          vec4 dz=(z-vec4(left,right,up,down))/max(.001,1.-z);
          vec4 occ=smoothstep(.016,.065,dz)*(1.-smoothstep(.11,.5,dz));
          light*=1.-.096*dot(occ,vec4(1.));
        }
      }
      vec4 air=texture2D(diffuseMap,uv)*.32;
      air+=.17*(texture2D(diffuseMap,uv+stepUV)+texture2D(diffuseMap,uv-stepUV)+
      texture2D(diffuseMap,uv+vec2(stepUV.x,-stepUV.y))+texture2D(diffuseMap,uv-vec2(stepUV.x,-stepUV.y)));
      light+=air.rgb*(.115+.15*dusk+.085*wet);
      light+=air.a*vec3(1.,.678,.326)*(.21+.13*wet)*(1.-.93*dusk)*(1.-mist);
      vec2 ray=sun;
      float scatter=.038*exp(-dot(ray,ray)*8.)*(1.-max(mist,wet));
      light+=vec3(1.,.68,.33)*scatter;
      light+=vec3(.0025,.003,.0037);
      gl_FragColor=vec4(max(light,vec3(0.)),1.);
      #include <colorspace_fragment>
    }`});
   const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material);
   const gather=new T.Mesh(mesh.geometry,lightPass);
   gather.frustumCulled=false;scatterScene.add(gather);
   mesh.frustumCulled=false;scene.add(mesh);
   let disabled=false;
   return {
     apply(world,cam,width,height,focus,horizon,night,wet,mist,strength,low,dusk){
       if(disabled)return false;
       try{
         target.setSize(width,height);
         uniforms.state.value.set(night,wet,mist,strength);
         uniforms.lens.value.set(focus,1-horizon,night?.34:.74,width/height);
         const dw=Math.min(low?170:324,Math.ceil(width/4)),dh=Math.max(2,Math.ceil(height*dw/width));
         diffuse.setSize(dw,dh);
         uniforms.stepUV.value.set(1/dw,1/dh);
         source.value.set(dusk?.38:.62,1-horizon*.60,depthAware&&!low?1:0,0);
         renderer.setRenderTarget(target);renderer.render(world,cam);
         renderer.setRenderTarget(diffuse);renderer.render(scatterScene,camera);
         renderer.setRenderTarget(null);renderer.render(scene,camera);return true
       }catch{
         disabled=true;renderer.setRenderTarget(null);target.dispose();return false
       }
     },
     dispose(){target.dispose();diffuse.dispose();lightPass.dispose();material.dispose();mesh.geometry.dispose()}
   }
 };
})();
