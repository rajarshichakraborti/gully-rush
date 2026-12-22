/* Gully Rush · moving automotive finishes. Read the same city atlas as
   the rendered street. All bodywork still shares the rider's single draw. */
(()=>{
  'use strict';
  const T=window.THREE,finish=window.RushFinish;
  if(!T||!finish)return;

  const lights=new T.Vector4(),key=new T.Vector3(),tint=new T.Color();
  const photo={value:null},prepared=new WeakSet(),base=finish.prepare;
  const brake={value:0},off={value:0};
  const skyMap={value:null},hasSky={value:0};
  // The shader uses a fixed steering axis at the rider's hips and two
  // wheel pivots. Static links, fork, brake callipers and pegs stay put.
  const axles={bike:new T.Vector4(),scooter:new T.Vector4()};
  const riderPose=new T.Vector2(),idlePose=new T.Vector2();
  const joints=`
    if(rushLinkage>.5&&rushLinkage<2.5){
      vec2 hub=vec2(finishAxles.z, rushLinkage<1.5?0.:finishAxles.w);
      mat2 roll=mat2(finishAxles.x,finishAxles.y,-finishAxles.y,finishAxles.x);
      transformed.yz=hub+roll*(transformed.yz-hub);

    }else if(rushLinkage>2.5){
      // Blend to zero at the elbows, keeping both hands fixed on the bars.
      float k=rushLinkage>3.5?smoothstep(1.31,1.52,position.y):1.;
      float raised=max(0.,transformed.y-1.08)*k;
      transformed.xz+=finishPose*raised;
      transformed.y-=dot(finishPose,finishPose)*.5*raised;
    }
  `;
  const poseUpdate=(kind,distance,r,z)=>{
    const a=-distance/r;
    axles[kind].set(Math.cos(a),Math.sin(a),r,z)
  };
  const probe=`
    {
      float layer=floor(vRushCoat*255.+0.5);
      float night=rushLight.y,rain=rushLight.z,mist=rushLight.w;
      float air=max(rain,mist),height=finishLocal.y;
      vec3 eye=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      float nv=clamp(dot(eye,normal),0.,1.);
      float edge=1.-nv;
      float edge2=edge*edge;
      float fresnel=edge2*edge2*edge;
      float throwLight=max(dot(N,finishKey),0.);
      float nearDetail=1.-smoothstep(20.,54.,length(vViewPosition));
      // Occlusion under the chassis and a cool edge on shaded shoulders.
      float groundAO=mix(.52,1.,smoothstep(.045,.93,height));
      float facing=dot(N,vec3(-.766,.342,-.544));
      float rim=smoothstep(.04,.84,facing)*edge2;
      outgoingLight*=groundAO;
      outgoingLight+=vec3(.104,.184,.285)*rim*(.7+.7*night);
      if(layer>251.5){
        vec3 amber=vec3(1.09,.34,.018);
        vec3 red=vec3(1.22,.024,.003);
        vec3 bulb=layer<252.5?amber:layer<253.5?red:vec3(.85,1.08,1.30);
        float stop=layer>252.5&&layer<253.5?finishBrake:0.;
        outgoingLight=mix(outgoingLight,bulb,.45+.23*max(rain,night));
        outgoingLight+=mix(bulb,vec3(1.37,.36,.082),.78)*stop*.82;
      }else if(layer>0.5&&nearDetail>0.){
        float windowPane=smoothstep(210.,242.,layer);
        float chrome=(1.-windowPane)*smoothstep(164.,174.,layer);
        float gloss = mix(.23+.61*vRushCoat,.86,windowPane);
        float finishRoughness=mix(.35,.105,gloss)-rain*.045;
        // Local parallax for the four actual shopfronts. A reflection ray
        // meets a street wall at the same 23 m pitches as the city mesh.
        float direction=ray.x<0.?-1.:1.;
        float reach=clamp((9.9-finishWorld.x*direction)/max(.26,abs(ray.x)),1.1,29.);
        float level=finishWorld.y+reach*ray.y;
        float shop=finishDrive.x-finishWorld.z-ray.z*reach;
        float u=(shop/(23.*.57)+.5)*.25;
        float v=clamp((level+.34)/14.86,.025,.975);
        vec2 facadeUv=vec2(fract(u*direction),v);
        vec3 building=texture2D(finishFronts,facadeUv,finishRoughness*2.6).rgb;
        building=mix(vec3(.10,.155,.21),building,finishDrive.y);
        float roof=12.5+1.8*sin(u*25.13274);
        float wall=(1.-smoothstep(roof-1.6,roof+.7,level))*smoothstep(.12,.52,abs(ray.x));
        wall*=smoothstep(-.52,.66,level);
        vec3 horizon=mix(vec3(.94,.845,.688),vec3(.99,.28,.12),night);
        vec3 sky=mix(vec3(.21,.50,.85),vec3(.25,.37,.53),rain);
        sky=mix(sky,vec3(.045,.067,.21),night);
        vec3 reflected=mix(horizon,sky,smoothstep(.015,.57,ray.y));
        // The horizon on the glass is the same image as the race sky.
        // Compress the far edges for a very wide reflected field of view.
        if(finishHasSky>.5&&finishDrive.w>.5){
          vec2 skyCoord=vec2(.633+ray.x*.34*mix(1.,-1.,step(.01,night)),.081+max(0.,ray.y)*.86);
          vec3 weather=texture2D(finishClouds,skyCoord,1.5*finishRoughness).rgb;
          weather*=mix(vec3(1.22,1.13,1.0),vec3(.26,.155,.25),night);
          weather=mix(weather,weather.bgr*vec3(.62,.81,.96),rain*.6);
          reflected=mix(reflected,weather,.81);
        }
        building*=mix(vec3(1.02,.98,.91),vec3(.35,.39,.65),night);
        reflected=mix(reflected,building*.89+.016,wall);
        // A low mirror ray meets tarmac. Pick up the white edge of the
        // lane even while the bike is banked, without screen-space sampling.
        float down=clamp(finishWorld.y/max(.10,-ray.y),0.,12.);
        float edgeX=abs(finishWorld.x+ray.x*down);
        float white=1.-smoothstep(.045,.18+finishRoughness,abs(edgeX-1.825));
        vec3 ground=vec3(.052,.061,.081)+white*vec3(.31,.29,.225);
        reflected=mix(reflected,ground,1.-smoothstep(-.22,-.008,ray.y));
        reflected=mix(reflected,vec3(.63,.71,.78),mist*.57);
        // Swept amber and cool LED pools glide over the waist and glass.
        float strip=abs(fract(u*2.+.18)-.5)*26.22;
        float dy=(level-5.55)*1.13;
        float wash=1./(1.+strip*strip*1.8+dy*dy);
        vec3 lamp=mix(vec3(1.,.36,.09),vec3(.31,.70,1.),step(.0,ray.x));
        reflected+=lamp*(.56+night*3.25+rain*.93)*wash;
        // GGX specular lobe in world space. The same key illuminates the
        // diffuse finish and drives the tight moving clearcoat highlight.
        vec3 V=inverseTransformDirection(eye,viewMatrix);
        vec3 Hh=normalize(V+finishKey);
        float nh=clamp(dot(N,Hh),0.,1.);
        float a2=finishRoughness*finishRoughness;
        a2*=a2;
        float denom=1.+nh*nh*(a2-1.);
        float distribution=a2/max(.000015,3.14159*denom*denom);
        float broad=max(0.,dot(ray,finishKey));
        broad*=broad;broad*=broad;broad*=broad;broad*=broad;
        float glint=(min(2.85,distribution*.086)+broad*.21)*throwLight*finishDrive.z;
        float reflectivity=(.24+.58*fresnel+.095*rain)*gloss+.22*chrome+.205*windowPane;
        float vinyl=1.-step(26.,layer);
        // Smoked glass remains darker than chrome. The mesh curvature
        // supplies the moving highlight rather than a flat painted stripe.
        outgoingLight*=1.-windowPane*.52;
        reflectivity*=mix(1.,.78,windowPane);
        float lintel=exp(-abs(ray.y-.32)*19.)*(.3+.7*abs(ray.x));
        reflected+=vec3(.46,.62,.83)*lintel*(1.-.8*night);
        // Narrow transmission bands on laminated glass.
        float band=1.-smoothstep(.012,.038,abs(ray.y-.22+ray.x*.18));
        reflected+=vec3(.11,.17,.21)*band*windowPane;
        // Enameled paint reflects from a clear film over the pigment.
        reflected*=mix(vec3(1.),outgoingLight*.76+.24,.29*(1.-chrome-windowPane));
        reflectivity*=mix(1.,.29+.62*rain,vinyl);
        vec3 lacquer=mix(outgoingLight,reflected,clamp(reflectivity,0.,.91));
        lacquer+=finishTint*glint*gloss;
        // Wet bead centres are attached to the vehicle, never the display.
        // Derivative fading removes them before they become subpixel noise.
        vec2 beadUv=vec2(finishLocal.x+.73*finishLocal.z,finishLocal.y-finishLocal.z*.7)*vec2(51.,35.);
        vec2 pixel=fwidth(beadUv);
        if(rain>.01&&max(pixel.x,pixel.y)<.42&&finishDrive.w>.5){
          vec3 r=fract(floor(beadUv).xyx*vec3(.1031,.103,.0973));
          r+=dot(r,r.yzx+33.33);
          vec2 jitter=fract((r.xx+r.yz)*r.zy);
          vec2 local=fract(beadUv)-.5+(jitter-.5)*.615;
          float radius=.076+.10*jitter.y;
          float mask=(1.-smoothstep(radius*.53,radius,length(local)))*
            (1.-smoothstep(.11,.42,max(pixel.x,pixel.y)))*rain;
          float pearl=smoothstep(-.25,.53,(local.y-local.x*.46)/radius);
          lacquer=lacquer*(1.-.43*mask)+mask*pearl*vec3(.38,.53,.73);
        }
        outgoingLight=mix(outgoingLight,lacquer,nearDetail);
      }
      // Preserve coloured highlights through the 8-bit scene target.
      vec3 hot=max(vec3(0.),outgoingLight-vec3(.67));
      outgoingLight=outgoingLight-hot+hot/(1.+hot*3.06);
    }
  `;
  // Keep the garage's pivot and steering uniforms. Replace only the optical
  // part of its fallback material, once when a model enters the pool.
  finish.prepare=(model,hero)=>{
    const mesh=model.children[0];
    if(!mesh?.geometry?.attributes.rushSurface)return;
    if(hero&&!mesh.geometry.userData.head)mesh.material=mesh.material.clone();
    base(model,hero);
    const mat=mesh.material;
    if(prepared.has(mat))return;
    const compile=mat.onBeforeCompile;
    const rig=mesh.geometry.userData.axles?(model.name==='scooter'?'scooter':'bike'):null;
    mat.customProgramCacheKey=()=>rig?'rush-rider-optics-v2':'rush-auto-optics-v2';
    mat.onBeforeCompile=(shader,renderer)=>{
      const fragment=shader.fragmentShader;
      compile.call(mat,shader,renderer);
      Object.assign(shader.uniforms,{
        finishDrive:{value:lights},finishTint:{value:tint},finishKey:{value:key},
        finishFronts:photo,finishClouds:skyMap,finishHasSky:hasSky,finishBrake:hero?brake:off
      });
      if(rig){
        shader.uniforms.finishAxles={value:axles[rig]};
        shader.uniforms.finishPose={value:hero?riderPose:idlePose};
        shader.vertexShader='attribute float rushLinkage; uniform vec4 finishAxles; uniform vec2 finishPose;\n'
          +shader.vertexShader.replace('#include <defaultnormal_vertex>',`
            if(rushLinkage>.5&&rushLinkage<2.5){
              mat2 roll=mat2(finishAxles.x,finishAxles.y,-finishAxles.y,finishAxles.x);
              objectNormal.yz=roll*objectNormal.yz;
            }
            #include <defaultnormal_vertex>`).replace('#include <project_vertex>',joints+'\n#include <project_vertex>');
      }
      const varying='varying vec3 finishWorld,finishLocal;\n';
      shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n finishLocal=transformed;finishWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader=varying+`varying float vRushCoat;
        uniform vec4 rushLight,finishDrive;
        uniform vec3 finishTint,finishKey;
        uniform float finishBrake;
        uniform sampler2D finishFronts,finishClouds;
        uniform float finishHasSky;
      `+fragment.replace('#include <opaque_fragment>',probe+'\n#include <opaque_fragment>');
    };
    prepared.add(mat)
  };
  finish.light=(sun,hemi,run,night,wet,mist,texture,calm,low)=>{
    const garage=run.garage;
    const fronts=window.RushCinema?.fronts?.(run.city);
    photo.value=fronts?texture(fronts):null;
    const clouds=!low&&window.RushCinema?.clouds?.();
    skyMap.value=clouds?texture(clouds):null;hasSky.value=clouds?1:0;
    const distance=garage||calm?0:run.d||0;
    poseUpdate('bike',distance,.367,-1.79);
    poseUpdate('scooter',distance,.292,-1.58);
    const tuck=garage||calm?0:Math.min(1,(run.v||0)/108);
    riderPose.set(Math.max(-.15,Math.min(.15,(run.lean||0)*.16))*tuck,-tuck*(run.input?.brake?.048:.109));
    const cover=Math.max(mist,wet);
    if(garage)sun.position.set(-5.7,4.55,3.1);
    else sun.position.set(6.7-11.5*night,5.7+cover*2.2,2.0+night);
    sun.color.setHex(night?0xffaf69:wet?0xe0eeff:mist?0xfff1df:0xffdfb1);
    sun.intensity=(garage?3.32:2.96)-1.01*night-1.14*cover;
    hemi.color.setHex(night?0xb6cbff:wet?0xe6eeff:0xe4eeff);
    hemi.groundColor.setHex(night?0x725585:wet?0x7c8eab:0x968878);
    hemi.intensity=(garage?1.74:1.52)+cover*.26-night*.27;
    tint.copy(sun.color);key.copy(sun.position).normalize();
    lights.set(calm?0:((run.d||0)%92)*.57,fronts?1:0,(1.-cover*.79)*(1-night*.35),low?0:1);
    brake.value=run.input?.brake||(run.stun||0)>.12?1:0
  };

  // Per-model occlusion and tyre contacts are baked onto the same pooled
  // plane as the soft cast shadow. Dimensions use rear-axle coordinates.
  const profiles={
    bike:    [2.11,3.65,.875,1.79,0,0,.19],
    scooter: [2.06,3.45,.79,1.58,0,0,.18],
    car:     [3.98,6.22,1.07,2.34,.914,.914,.28],
    auto:    [3.54,5.11,1.04,2.36,.79,0,.23],
    bus:     [4.15,9.51,2.43,4.94,1.,1.,.33]
  };
  const cushions=new WeakMap();
  function footprint(kind,paint){
    const [width,length,centre,axle,rear,front,pad]=profiles[kind];
    const slim=kind==='bike'||kind==='scooter';
    const W=160,H=kind==='bus'?384:256;
    return paint('footprint-'+kind,W,H,g=>{
      const px=W/width,py=H/length;
      function shade(x,z,w,l,k,contact=false){
        g.save();
        g.translate(W*.5+x*px,H*.5+(z+centre)*py);
        g.scale(w*px,l*py);
        const gradient=g.createRadialGradient(0,0,0,0,0,1);
        gradient.addColorStop(0,'rgba(3,5,9,'+k+')');
        gradient.addColorStop(contact?.54:.32,'rgba(5,7,12,'+k*.87+')');
        gradient.addColorStop(.81,'rgba(5,7,12,'+k*.24+')');
        gradient.addColorStop(1,'rgba(5,7,12,0)');
        g.fillStyle=gradient;g.fillRect(-1,-1,2,2);
        g.restore()
      }
      shade(-width*.055,-centre+.14,width*.443,length*.45,.52);
      shade(0,-centre,width*(slim?.294:.39),length*.425,.73);
      for(const side of [-1,1]){
        if(rear||side===1)shade(side*rear,0,pad*1.55,pad*1.89,.97,true);
        if(front||side===1)shade(side*front,-axle,pad*1.52,pad*1.86,.95,true);
        if(!slim)shade(side*rear*.71,-centre,width*.175,length*.40,.50)
      }
      if(slim)shade(0,-.72,.23,.84,.76)
    })
  }
  finish.contact=(kind,paint,card,x,z,yaw,lift,wet)=>{
    if(kind==='erickshaw')kind='auto';
    const spec=profiles[kind];
    if(!spec)return;
    let place=cushions.get(paint);
    if(!place){place=new Map();cushions.set(paint,place)}
    if(!place.has(kind))place.set(kind,footprint(kind,paint));
    const centre=spec[2],blur=1+Math.min(.18,lift*.14);
    const item=card(place.get(kind),x-centre*Math.sin(yaw),.049,z-centre*Math.cos(yaw),
      spec[0]*blur,spec[1]*blur,yaw,-Math.PI/2);
    const mat=item.material;
    mat.transparent=true;mat.alphaTest=.007;mat.depthWrite=false;
    mat.opacity=(.94+.06*wet)*Math.max(.14,1-lift*.68);
    return item
  };
})();
