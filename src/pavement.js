/* Street surfaces. One immutable linear texture, one existing draw, no floor
   overlays. All samples follow race metres even when the route bends. */
(() => {
  'use strict';
  let atlas;
  function makeAtlas(T){
    // R aggregate, G fractal roughness, B repairs and tar seams, A projected
    // shade. Independent UVs let all four layers tile at different scales.
    const n=512,rgba=new Uint8Array(4*n*n);
    let seed=7513;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    const min=Math.min,max=Math.max,floor=Math.floor;
    function field(size){
      const a=new Float32Array(size*size),mask=size-1;
      for(let i=0;i<a.length;i++)a[i]=random();
      return (x,y)=>{
        const u=x*(size/n),v=y*(size/n),i=floor(u),j=floor(v);
        const p=u-i,q=v-j,row=j*size,next=((j+1)&mask)*size,k=(i+1)&mask;
        return (1-q)*(a[row+i]*(1-p)+a[row+k]*p)+q*(a[next+i]*(1-p)+a[next+k]*p)
      }
    }
    const broad=field(8),chips=field(32),sand=field(128);
    for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4){
      const fine=sand(x,y),m=chips(x,y);
      rgba[i]=184*random()+71*fine;
      rgba[i+1]=134*broad(x,y)+78*m+43*fine
    }
    // Wrap the brush at each border so mipmapped seams join continuously.
    function dab(channel,x,y,w,h,k){
      for(let b=Math.ceil(y-h);b<=y+h;b++){
        const r=w*Math.sqrt(max(0,1-((b-y)/h)**2)),row=(b&511)*n;
        for(let a=Math.ceil(x-r);a<=x+r;a++){
          const i=((row+(a&511))<<2)+channel;
          if(rgba[i]<k)rgba[i]=k
        }
      }
    }
    function line(c,x,y,u,v,r,k){
      const steps=1+floor(Math.hypot(x-u,y-v)/max(.85,r));
      for(let i=0;i<=steps;i++)dab(c,x+(u-x)*i/steps,y+(v-y)*i/steps,r,r,k)
    }
    // Freshly filled patches with irregular sealed edges and branching cracks.
    for(let i=0;i<9;i++){
      const x=random()*n,y=random()*n,w=12+floor(random()*34),h=7+floor(random()*32);
      let offset=0;
      for(let j=0;j<=h;j++){
        offset=offset*.78+random()*1.5-.75;
        line(2,x+offset,y+j,x+w+offset,y+j,1,j===0||j===h?149:67);
        dab(2,x+offset,y+j,1.25,1,175);dab(2,x+w+offset,y+j,1.25,1,165)
      }
    }
    for(let i=0;i<15;i++){
      let x=random()*n,y=random()*n;
      for(let j=0;j<19;j++){
        const u=x+6*random()-2,v=y+4*random();
        line(2,x,y,u,v,.6+random()*.36,146+random()*82);
        if(random()<.09)line(2,x,y,x-6-random()*9,y+random()*9,.62,137);
        x=u;y=v
      }
    }
    // Orthographic projection of roofs, trunks, branches and foliage onto a
    // continuous 138 m strip. Shadows run from the verge over the curb.
    const fx=x=>(x+11)*n/22,fy=d=>d*n/138;
    for(let i=0;i<6;i++){
      const d=i*23+1,edge=[-3.8,.9,-5.4,-2.7,2.1,-4.6][i];
      for(let k=0;k<fx(edge);k++){
        const slope=k*.22;
        const start=fy(d-11.25)+slope;
        const end=start+fy(13+i%3*2);
        for(let j=Math.ceil(start);j<end;j++)rgba[4*((j&511)*n+k)+3]=151;
        if(k>fx(edge)-9&&k%5===1)line(3,k,start,k,end,1,159)
      }
      for(const side of [-1,1]){
        const anchor=side<0?d+4:d+14;
        const x=fx(side<0?-3.1-random()*1.7:6.7+random()),y=fy(anchor+5);
        const trunk=fx(side*8.2),root=fy(anchor);
        line(3,trunk,root,x,y,1.7,205);
        for(let j=0;j<10;j++){
          const a=j*.628+random()*.4,r=.58+.45*random();
          const u=x+Math.cos(a)*r*52,v=y+Math.sin(a)*r*13;
          line(3,x,y,u,v,1.1,185);
          for(let m=0;m<47;m++){
            const t=random()*6.283,r=Math.sqrt(random());
            dab(3,u+r*Math.cos(t)*28,v+r*Math.sin(t)*7,1+6*random(),.55+random()*1.5,130+123*random())
          }
        }
      }
    }
    const tex=new T.DataTexture(rgba,n,n,T.RGBAFormat);
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;
    tex.magFilter=T.LinearFilter;tex.anisotropy=2;tex.needsUpdate=true;
    return tex
  }
  const surface=`
    if(vRoad.z>0.5){
      float x=vRoad.x, d=vRoad.y, h=vRoad.w, layer=vRoad.z;
      float wet=rushClimate.x,night=rushClimate.y,haze=rushClimate.z;
      float action=rushClimate.w;
      float across=abs(x);
      vec2 metres=vec2(x,d+rushPhase.x);
      vec2 uv=metres*vec2(1.0,0.5);
      vec2 pixel=max(fwidth(metres),vec2(0.0001));
      float aa=pixel.x*0.58;
      // Shift the vertical curb's grain up its face instead of stretching it.
      vec2 stoneUV=uv+vec2(h,0.0);
      vec4 stone=texture2D(rushAsphalt,stoneUV/5.0);
      vec4 wear=texture2D(rushAsphalt,stoneUV/20.0);
      float dust=texture2D(rushAsphalt,stoneUV*vec2(0.36,0.05)).g;
      float shadow=texture2D(rushAsphalt,vec2(0.5+(x-h*0.48)/22.0,(d+rushPhase.z+h)/138.0)).a;
      float proximity=1.0-smoothstep(24.0,109.0,d);
      float grain=((stone.r-0.5)+0.38*(wear.r-0.5))*(1.0-0.45*action)*proximity;
      float broad=wear.g-0.5;
      float coarse=stone.g-0.5;
      vec3 eye=normalize(vRoadEye);
      float fresnel=1.0-clamp(eye.y,0.0,1.0);
      float angle=fresnel*fresnel;
      vec3 city=mix(vec3(0.54,0.68,0.82),vec3(0.19,0.33,0.58),night);
      float drip=coarse*0.12+grain*0.055;
      float shadowAmount=(1.0-0.86*night)*(1.0-0.80*wet)*(1.0-0.60*haze)*(1.0-0.31*action);
      float shade=shadow*shadowAmount;
      float spec=0.0;
      vec3 asphalt=mix(vec3(0.083,0.087,0.095),vec3(0.029,0.041,0.061),wet);
      asphalt=mix(asphalt,vec3(0.032,0.032,0.058),night);
      if(layer<1.5){
        // Repeated twin tracks, drifting centres, compressed aggregate, dark
        // rubber thread and worn lane edges all use perspective-correct UVs.
        float axle=abs(mod(x+1.825,3.65)-1.825);
        float trail=abs(axle-0.79+broad*0.27+coarse*0.041);
        float rubber=1.0-smoothstep(0.07,0.52+aa,trail);
        float tread=1.0-smoothstep(0.04,0.14+aa,abs(trail-0.075));
        float grit=1.0+grain*0.86+coarse*0.39+broad*0.35;
        grit+=0.19*(dust-0.5)-rubber*(0.19-0.14*dust)-tread*0.068;
        grit*=1.0-wear.b*0.53;
        float shoulder=smoothstep(4.93,5.71,across);
        // Aggregate collects in the drainage joint by the shoulder.
        float gutter=1.0-smoothstep(0.008,0.037+aa,abs(across-5.47+coarse*0.035));
        grit*=1.0-shoulder*0.39-gutter*0.30;
        outgoingLight=asphalt*grit;
        float widthJitter=(stone.r-0.5)*0.012+coarse*0.033;
        float dashGap=abs(mod(d+rushPhase.y+4.5,13.5)-6.75);
        float dashAA=max(0.02,pixel.y*0.53);
        float dash=1.0-smoothstep(2.25-dashAA,2.25+dashAA,dashGap+widthJitter*6.0);
        float white=(1.0-smoothstep(0.084-aa,0.084+aa,abs(across-1.825)+widthJitter))*dash;
        float amber=1.0-smoothstep(0.057-aa,0.057+aa,abs(across-5.22)+widthJitter);
        float flakes=smoothstep(0.17,0.39,stone.r+coarse*0.56+0.26*(wear.r-0.5));
        float residue=(0.49+0.47*flakes+grain*0.16)*(1.0-0.53*wear.b);
        float markings=max(white,amber)*residue*(1.0-smoothstep(0.07,0.42,pixel.x));
        vec3 paint=mix(vec3(0.84,0.82,0.72),vec3(0.96,0.63,0.17),amber);
        outgoingLight=mix(outgoingLight,paint*(1.0-0.36*night-0.15*wet),markings);
        // Broken sky reflection and warm streetlamp streaks in the puddles.
        // Two height fields locate shallow puddles in hollows. The smoothed
        // waterline is fixed to the road rather than the scrolling viewport.
        float depression=wear.g+0.42*coarse+0.105*shoulder-0.16*rubber+grain*.08;
        float lip=clamp(.018+fwidth(depression)*.45,.018,.11);
        float pool=smoothstep(.615-lip,.615+lip,depression);
        float meniscus=1.-smoothstep(0.,lip*1.4,abs(depression-.615));
        float water=wet*(0.34+0.66*pool);
        float glint=1.0-smoothstep(0.015,0.23,abs(eye.x+0.17+drip));
        spec=angle*(0.055+water*0.37)*(0.87+coarse*0.54);
        spec+=wet*glint*glint*(0.037+pool*0.21)*(1.0+grain);
        float streak=abs(across-4.26+drip*2.0+0.47*eye.x);
        float strip=1.0-smoothstep(0.012,0.53,streak);
        float flare=strip*strip*(0.18+0.71*dust+0.31*grain)*(0.4+0.94*broad);
        vec3 signs=mix(vec3(1.0,0.46,0.12),vec3(0.12,0.51,0.97),step(0.0,x));
        outgoingLight+=signs*flare*(0.48*night+0.25*water);
        outgoingLight+=city*spec*(1.0-0.71*markings)*(1.0-0.77*rushMirrorStrength);
        // A broken water film over the ruts. Use the depth-varying footprint
        // of the asphalt noise rather than per-frame random pixel jitter.
        if(rushMirrorStrength>0.0){
          vec2 samplePt=gl_FragCoord.xy*rushInvBuffer;
          samplePt.y=1.0-samplePt.y;
          float fres=pow(max(0.0,fresnel),3.0);
          float film=.58*smoothstep(.20,.79,depression)+.42*pool;
          float scatter=(1.0-.73*film)*(.4+.6*proximity);
          float waviness=(stone.g-.5)*.052+grain*.029+broad*.019;
          samplePt+=vec2((stone.r-.5)*.009+coarse*.008,waviness)*scatter;
          vec2 blur=vec2(.0019,.012)*scatter;
          vec3 reflection=texture2D(rushMirror,samplePt).rgb*.44;
          reflection+=(texture2D(rushMirror,samplePt+blur).rgb+texture2D(rushMirror,samplePt-blur).rgb)*.21;
          reflection+=(texture2D(rushMirror,samplePt+2.9*blur).rgb+texture2D(rushMirror,samplePt-2.9*blur).rgb)*.07;
          float blend=rushMirrorStrength*(.09+film*.61+.29*fres)*(.86+grain*.36+coarse*.25)*(1.0-.9*markings);
          // Street lights and sun break into a rough specular lobe on worn tar.
          float sheen=pow(max(0.,1.-abs(eye.x+.135+drip)*2.2),6.);
          vec3 shell=vec3(1.,.66,.28)*(1.-night)*sheen;
          reflection*=mix(vec3(.68,.75,.81),vec3(.92,.96,1.),pool)*(.93+grain*.42);
          reflection+=shell*(.041+meniscus*.135+pool*.18)*max(.03,.65+grain*1.32);
          outgoingLight*=1.-wet*.19*meniscus;
          outgoingLight=mix(outgoingLight,reflection,min(.74,blend));
          float hot=max(reflection.r,max(reflection.g,reflection.b));
          outgoingLight+=reflection*smoothstep(.44,.92,hot)*(.07+film*.37)*rushMirrorStrength;
          if(d<65.0){
            vec2 p=cameraPosition.xz-vRoadEye.xz;
            float tail=0.0;
            for(int k=0;k<6;k++){
              vec4 lamp=rushLamps[k];
              float range=p.y-lamp.y;
              if(lamp.w>0.0 && range>0.0 && range<5.0){
                float shift=eye.x*range/max(.35,eye.z);
                float dx=abs(p.x-lamp.x-shift+drip*1.28)-lamp.z;
                float fall=1.-smoothstep(.08,4.9,range);
                tail+=fall*smoothstep(.0,.8,range)*lamp.w*(.23/(1.+dx*dx*13.)+.77/(1.+dx*dx*105.));
              }
            }
            outgoingLight+=vec3(1.18,.042,.009)*tail*(.56+.78*film)*rushMirrorStrength*max(.1,.51+grain*1.9+coarse);
          }
        }
      }else if(layer<3.5){
        // Narrow construction joints, chipped safety paint, street grime.
        float edge=abs(mod(d+rushPhase.x+1.25,2.5)-1.25);
        float joint=1.0-smoothstep(0.006,0.025+pixel.y,edge);
        float flake=1.0-smoothstep(0.07,0.24,stone.r+coarse*0.5);
        float band=layer<2.5?smoothstep(0.00,0.57,h):1.0;
        float distress=0.28*wear.b+0.40*flake+0.32*joint;
        outgoingLight=mix(outgoingLight,vec3(0.094,0.10,0.105),distress);
        outgoingLight*=max(0.23,0.51+0.47*band+0.67*grain+0.31*coarse-0.28*night-0.13*wet);
      }else if(layer<4.5){
        vec3 grass=mix(vec3(0.06,0.104,0.026),vec3(0.195,0.29,0.072),stone.g);
        grass*=0.82+0.31*wear.g+0.87*grain+0.47*coarse;
        outgoingLight=grass*(0.58+0.42*smoothstep(6.32,7.08,across))*(1.0-0.6*night-0.28*wet);
      }else{
        // Retain the amber hazard border while breaking the water's mirror.
        float ripple=smoothstep(0.54,0.81,stone.g+grain*0.27);
        outgoingLight=mix(vec3(0.025,0.129,0.198),city,0.20+angle*0.44+0.14*coarse);
        outgoingLight+=vec3(0.21,0.32,0.35)*ripple*(0.37+0.56*angle);
      }
      outgoingLight*=vec3(1.0)-shade*vec3(0.56,0.49,0.38);
    }
  `;
  window.RushPavement=(geom,material,capacity)=>{
    const T=THREE;
    const tiles=new Float32Array(3*capacity),phase=new T.Vector3(),climate=new T.Vector4();
    const attr=new T.BufferAttribute(tiles,3).setUsage(T.DynamicDrawUsage);
    geom.setAttribute('pavement',attr);
    if(!atlas)atlas=makeAtlas(T);
    const reflection={lamps:{value:new Float32Array(24)},map:{value:atlas},amount:{value:0},frame:{value:new T.Vector2()}};
    material.customProgramCacheKey=()=> 'rush-pavement-3';
    material.onBeforeCompile=shader=>{
      shader.uniforms.rushLamps=reflection.lamps;
      shader.uniforms.rushMirror=reflection.map;
      shader.uniforms.rushMirrorStrength=reflection.amount;
      shader.uniforms.rushInvBuffer=reflection.frame;
      shader.uniforms.rushAsphalt={value:atlas};
      shader.uniforms.rushPhase={value:phase};
      shader.uniforms.rushClimate={value:climate};
      const vary='varying vec4 vRoad;\nvarying vec3 vRoadEye;\n';
      shader.vertexShader=vary+'attribute vec3 pavement;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vRoad=vec4(pavement,position.y); vRoadEye=cameraPosition-position;');
      shader.fragmentShader=vary+'uniform vec3 rushPhase;\nuniform vec4 rushClimate;\nuniform sampler2D rushAsphalt; uniform sampler2D rushMirror; uniform vec4 rushLamps[6]; uniform float rushMirrorStrength; uniform vec2 rushInvBuffer;\n'
        +shader.fragmentShader.replace('#include <opaque_fragment>',surface+'\n#include <opaque_fragment>')
    };
    let used=0;
    function mark(i,x,d,kind){
      tiles[i]=x;tiles[i+1]=d;tiles[i+2]=kind
    }
    return {
      reflection,
      update(metres,wet,night,haze,action){
        // Independent wraps keep UV precision even on long city routes.
        phase.set(metres%40,metres%13.5,metres%138);
        climate.set(wet,night,haze,action);
        tiles.fill(0,0,used);used=0
      },
      quad(end,kind,left,right,start,finish,farLeft=left,farRight=right){
        const i=end*3-18;
        mark(i,left,start,kind);mark(i+3,right,start,kind);
        mark(i+6,farLeft,finish,kind);mark(i+9,farLeft,finish,kind);
        mark(i+12,right,start,kind);mark(i+15,farRight,finish,kind);
        used=end*3
      },
      prime(renderer){renderer.initTexture?.(atlas)}
    }
  }
})();
