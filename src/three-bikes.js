// The garage riders in 3D. Local +Z points to the tail.
// Bake all bodywork, clothing, rims and trim into a single indexed draw per rider.
(() => {
  'use strict';
  const cached = new Map();
  // All vehicles keep the Lambert pass, sharing one cheap analytic reflection
  // of the skyline. No mirror camera, cube-map capture or per-frame uploads.
  // Two bytes per vertex carry clearcoat strength and a rigid head mask.
  const light=new THREE.Vector4(), upright=new THREE.Matrix3();
  const projection=`
    if(vRushCoat > 0.0) {
      vec3 eye = normalize(vViewPosition);
      vec3 ray = inverseTransformDirection(reflect(-eye, normal), viewMatrix);
      float edge = 1.0 - clamp(dot(eye, normal), 0.0, 1.0);
      float night = rushLight.y, rain = rushLight.z, haze = rushLight.w;
      vec3 sky = mix(vec3(0.20,0.54,0.94), vec3(0.36,0.48,0.69), rain);
      sky = mix(sky, vec3(0.075,0.105,0.32), night);
      vec3 horizon = mix(vec3(1.0,0.90,0.74), vec3(0.98,0.29,0.22), night);
      vec3 road = mix(vec3(0.074,0.089,0.14),vec3(0.032,0.035,0.09),night);
      vec3 env = mix(road, mix(horizon,sky,smoothstep(0.0,0.65,ray.y)), smoothstep(-0.24,0.05,ray.y));
      // Broad passing facades roll across side glass. The reflected horizon
      // stays level as the player leans, jumps and banks through a turn.
      float facade = sin(13.0*ray.x + 7.0*ray.z + rushLight.x);
      float skyline = 0.16 + 0.14*facade;
      float city = smoothstep(-0.23,-0.08,ray.y)*(1.0-smoothstep(skyline,skyline+0.035,ray.y));
      vec3 wall = mix(vec3(0.047,0.072,0.13),vec3(0.2,0.34,0.51),0.5+0.5*facade);
      env = mix(env, wall, city*0.84);
      env += mix(vec3(0.8,0.93,1.0),vec3(0.9,0.36,0.13),night)
          * smoothstep(0.65,0.96,facade) * (1.0-smoothstep(0.04,0.12,abs(ray.y+0.20))) * (0.35+night*0.72);
      env = mix(env,vec3(0.65,0.72,0.79),0.57*haze);
      float glint = max(0.0,dot(ray,vec3(-0.465,0.814,0.349)));
      glint *= glint; glint *= glint; glint *= glint; glint *= glint;
      float sun = (0.35*glint+2.75*glint*glint*glint*glint)*(1.0-max(haze,max(rain,night))*0.85);
      float gloss = vRushCoat * (0.27 + 0.53*edge*edge + 0.10*rain);
      outgoingLight = mix(outgoingLight,env,gloss) + vec3(1.0,0.965,0.87)*sun*vRushCoat;
    }`;
  function varnish(material,pivot,gaze){
    const centre=new THREE.Vector3();
    if(pivot)centre.fromArray(pivot);
    material.customProgramCacheKey=()=> 'rush-finish-1';
    material.onBeforeCompile=shader=>{
      shader.uniforms.rushGaze={value:gaze};
      shader.uniforms.rushPivot={value:centre};
      shader.uniforms.rushLight={value:light};
      shader.vertexShader=`attribute vec2 rushSurface;
        uniform vec3 rushPivot;
        uniform mat3 rushGaze;
        varying float vRushCoat;
      `+shader.vertexShader
        .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
          vRushCoat=rushSurface.x;
          if(rushSurface.y>0.5) objectNormal=rushGaze*objectNormal;`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          if(rushSurface.y>0.5) transformed=rushPivot+rushGaze*(transformed-rushPivot);`);
      shader.fragmentShader='varying float vRushCoat;\nuniform vec4 rushLight;\n'+shader.fragmentShader
        .replace('#include <opaque_fragment>',projection+'\n#include <opaque_fragment>');
    };
  }
  const finished=new WeakSet();
  window.RushFinish={
    sky(metres,night,rain,haze){ light.set((metres*.028)%(2*Math.PI),night,rain,haze) },
    prepare(model,hero){
      const mesh=model.children[0];
      if(!mesh?.geometry?.attributes.rushSurface)return;
      const pivot=mesh.geometry.userData.head;
      if(hero&&pivot){
        // A shared material would also turn the heads of every matching rival.
        mesh.material=mesh.material.clone();
        model.userData.gaze=new THREE.Matrix3();
      }
      if(!finished.has(mesh.material)){
        varnish(mesh.material,pivot,model.userData.gaze||upright);
        finished.add(mesh.material)
      }
    },
    look(model,steer){
      const matrix=model.userData.gaze;
      if(!matrix)return;
      const yaw=-steer*.36,bank=steer*.095;
      const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(bank),v=Math.sin(bank);
      matrix.set(c*u,-c*v,s, v,u,0, -s*u,s*v,c)
    }
  };
  // Paint, jacket, trim, helmet shell, centre stripe.
  const liveries = {
    sport:[0xf23019,0xff3020,0xfff6d8,0x24395b,0xf23019],
    delivery:[0xff5514,0xff4216,0xfff9db,0xff490d,0xfff5d4],
    electric:[0x00dce9,0x094775,0x00fff1,0x051f42,0x26fff3],
    rapido:[0xffc300,0xffcb0a,0x161e35,0xffd00d,0x141b2d],
    splendor:[0x151d30,0x243047,0xd9e6ef,0xd5ddeb,0x162037],
    scooter:[0x00c6b5,0x1758e7,0xfed436,0xffc50d,0x009f9a]
  };
  // A single tiny swatch serves every bike. Keep the numberplate and the
  // textile weave in the same draw as the bodywork, even on split screen.
  let bikeSheet;
  function textile(T){
    if(bikeSheet)return bikeSheet;
    const cv=document.createElement('canvas');cv.width=384;cv.height=256;
    const c=cv.getContext('2d');
    c.fillStyle='#fff';c.fillRect(0,0,384,256);
    c.fillStyle='#e9e8db';c.fillRect(0,0,304,86);
    c.fillStyle='#143479';c.fillRect(0,0,39,86);c.fillStyle='#fff';
    c.font='bold 17px Arial';c.fillText('IND',4,59,33);
    c.fillStyle='#15191e';c.font='900 58px Arial';c.fillText('GR 01 1000',46,63,248);
    c.fillStyle='#e9ebee';c.fillRect(0,96,256,160);
    // The warp and weft are filtered down by the mip chain in chase view.
    for(let i=-160;i<256;i+=5){
      c.strokeStyle='#b2bac2';c.lineWidth=1;c.beginPath();c.moveTo(Math.max(i,0),96+Math.max(0,-i));c.lineTo(Math.min(256,i+160),256-Math.max(0,i-96));c.stroke()
    }
    for(let y=99;y<256;y+=4){
      c.fillStyle='#faf9f6';c.fillRect(0,y,256,1)
    }
    bikeSheet=new T.CanvasTexture(cv);bikeSheet.colorSpace=T.SRGBColorSpace;
    return bikeSheet
  }
  window.makeBike3D = function(kind,variant='sport') {
    const T = THREE, root = new T.Group();
    const scooter = kind === 'scooter', pi = Math.PI, vec = (...args) => new T.Vector3(...args);
    const key=scooter?'scooter':(['delivery','electric','rapido','splendor'].includes(variant)?variant:'sport');
    const ev=key==='electric', classic=key==='splendor', taxi=key==='rapido', delivery=key==='delivery';
    root.name = kind;
    root.userData.variant=key;
    if (cached.has(key)) { root.add(cached.get(key).clone()); return root; }
    const xyz=[], normals=[], rgb=[], indices=[], finish=[], uv=[], temp=vec(), up=vec(0,1,0);
    let head=false,plate=false,moving=0;
    const linkage=[];
    const sphere=new T.SphereGeometry(1,12,8), small=new T.SphereGeometry(1,8,6);
    const cylinder=new T.CylinderGeometry(1,1,1,8), cube=new T.BoxGeometry(1,1,1);
    function piece(geometry,colour,x,y,z,sx=1,sy=1,sz=1,rotation) {
      const q = rotation?.isQuaternion ? rotation : new T.Quaternion().setFromEuler(new T.Euler(...(rotation||[])));
      const m = new T.Matrix4().compose(vec(x,y,z),q,vec(sx,sy,sz));
      const n = new T.Matrix3().getNormalMatrix(m);
      const {position,normal}=geometry.attributes, base=xyz.length/3;
      const tint = new T.Color(colour);
      const cloth=!head&&(colour===jacket||colour===jeans);
      const gloss=colour===0xffb02b?252:colour===0xff1531?253:colour===0xfff3c5?254:
        colour===0x172645||colour===0x476893||colour===0x82d4ed?245:
        head?157:colour===silver?174:colour===steel?91:colour===paint?106:0;
      for(let i=0;i<position.count;i++) {
        temp.fromBufferAttribute(position,i).applyMatrix4(m); xyz.push(head?temp.x*.928:temp.x,temp.y,temp.z);
        if(plate)uv.push((2+geometry.attributes.uv.getX(i)*300)/384,1-(84-geometry.attributes.uv.getY(i)*82)/256);
        else if(cloth)uv.push((128+temp.x*198+temp.z*10)/384,(10+temp.y*84)/256);
        else uv.push(.91,.48);
        temp.fromBufferAttribute(normal,i).applyMatrix3(n).normalize(); normals.push(temp.x,temp.y,temp.z);
        rgb.push(tint.r,tint.g,tint.b);
        finish.push(gloss,head?255:0);linkage.push(moving);
      }
      const ix=geometry.index;
      for(let i=0;i<(ix?ix.count:position.count);i++)indices.push(base+(ix?ix.getX(i):i));
    }
    const oval=(colour,...args)=>piece(sphere,colour,...args);
    const bead=(colour,...args)=>piece(small,colour,...args);
    const box=(colour,...args)=>piece(cube,colour,...args);
    const bar=(colour,a,b,r,r2=r)=>{
      let dir=vec(...b).sub(vec(...a)), len=dir.length(), mid=vec(...a).addScaledVector(dir,.5);
      piece(r===r2?cylinder:new T.CylinderGeometry(r2,r,1,8),colour,mid.x,mid.y,mid.z,r===r2?r:1,len,r===r2?r:1,new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
    };
    // Each loop describes one cross-section from bottom to top of a shaped shell.
    function shell(colour,profiles) {
      const pos=[],tri=[],segments=14;
      profiles.forEach(([y,z,w,d],i)=>{
        for(let j=0;j<segments;j++) {
          const a=j*2*pi/segments;
          pos.push(w*Math.sin(a),y,z+d*Math.cos(a));
          if(!i)continue;
          const l=(i-1)*segments+j,r=(i-1)*segments+(j+1)%segments;
          tri.push(l,r,l+segments,r,r+segments,l+segments);
        }
      });
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(tri);g.computeVertexNormals();
      piece(g,colour,0,0,0);
    }
    const tyre=0x141519,ink=0x171c27,steel=0x58616c,silver=0xc6cbd0,cream=0xfff6d8,amber=0xffb31b;
    const [paint,jacket,trim,helmet,stripe]=liveries[key];
    const shade=0x006780,jeans=0x26364e;
    const front=scooter?-1.58:-1.79,r=scooter?.292:.367;
    const sides=[-1,1];
    for(const z of [0,front]) {
      const thickness=classic?.074:z===0?(scooter?.092:.112):.078;
      const ring=(colour,radius,tube,offset=0)=>piece(new T.TorusGeometry(radius,tube,8,24),colour,offset,r,z,1,1,1,[0,pi/2,0]);
      moving=z===0?1:2;
      ring(tyre,r-thickness,thickness);
      ring(steel,r-thickness*1.74,.031);
      bar(steel,[-.126,r,z],[.126,r,z],.068);
      for(const s of sides)ring(scooter||classic?silver:paint,r-thickness*1.69,.012,s*.033);
      const spokes=classic?14:6;
      for(let n=0;n<spokes;n++){
        const a=n*2*pi/spokes;
        bar(classic?silver:ink,[0,r,z],[0,r+Math.sin(a)*(r-thickness*1.7),z+Math.cos(a)*(r-thickness*1.7)],classic?.009:.026);
      }
      // Drilled rotors, caliper and carrier on the visible face of each wheel.
      if(!scooter&&!(ev&&z===0)){
        const x=z===0?.093:-.093,rad=z===0?.115:.145;
        piece(new T.RingGeometry(rad*.59,rad,20),silver,x,r,z,1,1,1,[0,Math.sign(x)*pi/2,0]);
        moving=0;
        box(classic?steel:0xaa2920,x,r+.025,z+rad*.92,.066,.133,.057,[.16,0,0]);
        for(let j=0;j<9;j++){
          const a=j*2*pi/9;
          box(ink,x*1.024,r+Math.sin(a)*rad*.835,z+Math.cos(a)*rad*.835,.007,.012,.012)
        }
      }
      moving=z===0?1:2;
      if(ev&&z===0){
        bar(ink,[-.083,r,z],[.083,r,z],.139);
        for(const s of sides)ring(paint,.124,.014,s*.083);
      }
      if(z===0)for(let i=0;i<26;i++){
        const a=i*2*pi/26;
        for(const s of sides)box(0x2e3545,s*.045,r+Math.sin(a)*r,Math.cos(a)*r,.083,.015,.009,[-a,0,s*.45]);
      }
      moving=0;
      for(const s of sides){
        const x=s*.135;
        bar(silver,[x,r,z],[x+s*.02,r,z],.045);
        if(z!==0)bar(silver,[x,r,z],[x,1.165,z+.31],.042);
        else {
          bar(steel,[x,r,z],[x,r+.035,-.87],.057);
          bar(silver,[x,r,z],[s*.204,.82,-.21],.032);
          if(!scooter){
            // Progressive coil wrapped around a polished damper, inclined to
            // meet the same mount as the swingarm and upper frame.
            const path=[];
            for(let i=0;i<=40;i++){
              const t=i/40,a=t*pi*10;
              path.push(vec(s*(.151+.049*t)+.046*Math.cos(a),.46+.3*t+.016*Math.sin(a),-.044-.142*t+.042*Math.sin(a)))
            }
            piece(new T.TubeGeometry(new T.CatmullRomCurve3(path),40,.011,5,false),ev?paint:classic?silver:0xd99520,0,0,0);
            bar(ink,[x,r,z],[s*.154,.47,-.05],.048);
            bar(steel,[s*.197,.762,-.182],[s*.208,.83,-.213],.052)
          }
        }
      }
    }
    oval(paint,0,r*1.86,front,.157,.083,.257);
    if(!scooter){
      // Short rear hugger and a dark chain guard following the swingarm.
      const guard=new T.CylinderGeometry(r+.032,r+.032,.245,18,1,true,.86,1.57);
      piece(guard,0x262a30,0,r,0,1,1,1,[0,0,pi/2]);
      box(ink,-.176,r+.087,-.354,.044,.052,.817,[.03,0,0]);
      bar(steel,[-.175,r-.025,.05],[-.178,r+.117,-.22],.022);
      for(const s of sides)bar(steel,[s*.189,.484,-.44],[s*.24,.79,-.094],.022)
    }
    box(ink,0,.415,-.87,.45,.214,.77);
    if(scooter){
      box(shade,0,.36,-.887,.613,.092,.866);
      oval(paint,0,.79,-1.378,.346,.537,.118,[.02,0,0]);
      oval(paint,0,.62,-.188,.388,.316,.538);
      for(const s of sides) {
        oval(paint,s*.272,.608,-.128,.168,.234,.47);
        box(silver,s*.397,.558,-.055,.028,.039,.476);
        bead(silver,s*.289,.662,.239,.069,.125,.042);
        bead(0xffb02b,s*.289,.663,.261,.044,.1,.036);
        bar(silver,[.25*s,.883,.05],[.254*s,.957,.253],.024);
      }
      bar(silver,[-.254,.957,.253],[.254,.957,.253],.025);
    }else{
      if(ev){
        // Closed battery case, charge bars, angled fairing and rear light blades.
        box(0x112b49,0,.591,-.928,.557,.494,.672,[.13,0,0]);
        box(paint,0,.821,-1.083,.587,.303,.762,[.21,0,0]);
        shell(paint,[[.845,-1.124,.299,.39],[1.081,-1.16,.28,.36],[1.162,-1.132,.21,.167],[1.163,-1.132,.001,.001]]);
        box(ink,0,.827,-.435,.434,.133,1.221,[.11,0,0]);
        box(paint,0,1.132,-1.622,.452,.307,.23,[-.3,0,0]);
        for(const s of sides){
          box(0x09243f,s*.276,.627,-.903,.037,.232,.445,[.13,0,0]);
          for(let j=0;j<4;j++)box(0x6affef,s*.299,.631,-.74-.091*j,.019,.122,.045,[-.16,0,0]);
          box(paint,s*.228,.853,-.336,.092,.122,1.103,[.119,0,0]);
          bar(0x7ffff9,[s*.185,.842,.222],[s*.316,.904,-.127],.029);
        }
      }else{
        box(steel,0,.591,-.979,.493,.406,.446,[.17,0,0]);
        for(let j=0;j<4;j++)box(ink,0,.51+j*.055,-.981,.52,.024,.41);
        oval(paint,0,.956,-1.095,.306,classic?.204:.28,.457,[.18,0,0]);
        oval(paint,0,.817,-.496,.271,.138,.633,[.064,0,0]);
        oval(ink,0,1.037,-1.634,.278,.228,.224);
      }
      for(const s of sides) {
        bar(paint,[s*.209,.48,-.595],[s*.217,.92,-1.24],.043);
        bar(silver,[s*.211,.507,-.562],[s*.41,.507,-.562],.028);
        bar(ink,[0,.865,-.003],[s*.352,.835,.069],.024);
        bead(0xffb02b,s*.354,.837,.09,.063,.046,.056);
        bead(cream,s*.349,.843,.139,.044,.02,.012);
      }
    }
    // Saddle, rear lighting, plate, chrome exhaust lip.
    oval(ink,0,.897,-.343,.288,.102,.553,[.086,0,0]);
    box(ink,0,.744,.265,.296,.286,.052,[-.45,0,0]);
    const ly=scooter?.735:.853, lz=scooter?.33:.208, plateZ=scooter?.367:.326;
    const sport=!scooter&&!classic&&!delivery&&!taxi;
    // Swept tail cowl. The lens, its dark gasket and the inner LED guide
    // have separate depths so the light remains legible in three-quarter view.
    if(!scooter)shell(paint,[[.741,-.011,.117,.159],[.823,-.025,.235,.269],[.92,-.062,.252,.302],[.951,-.099,.171,.222]]);
    for(const s of sides){
      const tilt=s*(sport?.25:.09);
      box(ink,s*.089,ly,lz+.022,.204,.135,.091,[0,0,tilt]);
      box(0x760a17,s*.087,ly,lz+.074,.184,.099,.04,[0,0,tilt]);
      box(0xff1531,s*.088,ly+.017,lz+.101,.172,.023,.014,[0,0,tilt]);
      box(0xff1531,s*.087,ly-.014,lz+.099,.133,.011,.018,[0,0,tilt]);
      box(0xffc8ae,s*.096,ly+.024,lz+.11,.123,.005,.006,[0,0,tilt]);
      bar(ink,[s*.096,ly-.029,lz+.042],[s*.109,ly-.148,plateZ-.026],.017);
      box(steel,s*.131,ly-.161,plateZ+.016,.016,.023,.018)
    }
    box(ink,0,ly-.162,plateZ-.024,.286,.122,.053);
    plate=true;
    piece(new T.PlaneGeometry(.251,.09),0xffffff,0,ly-.162,plateZ+.013);
    plate=false;
    if(!scooter){
      box(ink,0,ly-.242,plateZ-.006,.151,.051,.034);
      box(0xab1622,0,ly-.242,plateZ+.015,.126,.029,.016)
    }
    if(!ev){
      const exhaustX=scooter?.259:.304;
      bar(classic?silver:steel,[exhaustX,.315,-.745],[exhaustX,.42,.19],.077,.107);
      bar(silver,[exhaustX,.42,.184],[exhaustX,.424,.264],.103);
      bar(tyre,[exhaustX,.424,.26],[exhaustX,.426,.275],.07);
      bar(0x777f8a,[exhaustX,.425,.273],[exhaustX,.426,.277],.049);
      bar(0x090b0d,[exhaustX,.426,.277],[exhaustX,.426,.285],.041);
      for(const z of [-.388,.074])bar(ink,[exhaustX,.39+z*.11,z],[exhaustX,.394+z*.11,z+.032],z<0?.098:.111);
    }
    if(delivery) {
      // Insulated cargo cube with a hinged lid, reflectors and a winged parcel.
      box(ink,0,.991,.008,.765,.065,.584);
      // A padded, sewn bag. Pronounced piping and a tensioned lid outline the
      // silhouette even in the small chase view. Contours share one mesh.
      const bag=(colour,w,d,rows)=>{
        const p=[],ix=[],n=24;
        rows.forEach(([y,factor],row)=>{
          for(let j=0;j<n;j++){
            const a=pi*2*j/n;
            const curve=u=>Math.sign(u)*Math.pow(Math.abs(u),.32);
            const x=w*curve(Math.sin(a))*factor,z=d*curve(Math.cos(a))*factor;
            p.push(x,y,z+.008);
            if(row){const b=(row-1)*n+j,k=(row-1)*n+(j+1)%n;ix.push(b,k,b+n,k,k+n,b+n)}
          }
        });
        const g=new T.BufferGeometry();g.setIndex(ix);
        g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();
        piece(g,colour,0,0,0)
      };
      bag(0xe9320c,.369,.281,[[.997,.91],[1.039,.996],[1.205,1.019],[1.225,1.006],[1.392,1.018],[1.489,.989]]);
      bag(ink,.377,.29,[[1.446,.993],[1.459,1.009],[1.496,1.001],[1.512,.974]]);
      bag(0xff6516,.384,.297,[[1.488,.966],[1.502,1.004],[1.547,.995],[1.566,.943],[1.571,.80],[1.58,.42],[1.583,.001]]);
      bag(ink,.374,.284,[[1.013,.967],[1.025,1.009],[1.053,1.01],[1.066,.994]]);
      const nylon=0x211e20;
      for(const side of sides){
        const x=side*.251;
        bar(nylon,[x,1.037,.274],[x,1.475,.285],.024);
        box(ink,x,1.36,.298,.075,.114,.023);
        box(steel,x,1.372,.312,.059,.071,.023);
        box(ink,x,1.375,.326,.039,.048,.008);
        box(cream,x,1.148,.31,.059,.105,.014);
        box(0xff6516,x,1.139,.32,.058,.022,.007);
        bar(nylon,[side*.136,1.57,.087],[side*.092,1.614,.087],.018);
        bar(nylon,[side*.349,1.096,.198],[side*.377,1.436,.234],.019)
      }
      bar(nylon,[-.095,1.615,.087],[.095,1.615,.087],.019);
      for(const s of sides){
        bar(0xff6a14,[.307*s,1.035,.268],[.311*s,1.45,.268],.023);
        box(cream,.288*s,1.079,.303,.102,.048,.023);
        box(cream,.369*s,1.255,.01,.011,.065,.556);
        box(ink,.231*s,1.513,.305,.05,.108,.025);
        box(cream,.211*s,1.311,.299,.148,.037,.02,[0,0,.17*s]);
        box(cream,.193*s,1.248,.299,.11,.028,.02,[0,0,.17*s]);
      }
      box(cream,0,1.257,.304,.225,.196,.023);
      box(0xff4a0a,0,1.318,.322,.048,.078,.016);
    }else if(taxi) {
      // A second yellow helmet is secured to the pillion seat with the visor facing back.
      oval(paint,0,1.215,-.009,.239,.232,.241);
      oval(ink,0,1.18,.131,.237,.114,.132);
      oval(0x476893,0,1.2,.143,.226,.075,.127);
      bar(0xb8f3ff,[-.142,1.219,.242],[.025,1.233,.265],.01);
      for(const s of sides){
        bar(tyre,[s*.116,1.333,.183],[s*.237,.93,.228],.017);
        bar(silver,[s*.254,.894,.071],[s*.262,1.012,.262],.024);
      }
      bar(silver,[-.262,1.012,.262],[.262,1.012,.262],.025);
      for(let i=0;i<8;i++)box(ink,(i-3.5)*.039,1.353+(i%2)*.034,.17,.04,.04,.041);
    }else if(classic){
      // Long, flat bench seat with pinstriped covers and a tubular chrome luggage carrier.
      box(0x1a2029,0,.916,-.335,.456,.129,1.006);
      for(const s of sides){
        box(silver,s*.232,.891,-.303,.015,.026,.921);
        box(0xcd282e,s*.241,.85,-.273,.014,.029,.803,[.095,0,0]);
        box(silver,s*.298,.972,-1.104,.02,.045,.446,[.22,0,0]);
        box(0xc81b28,s*.294,.917,-1.09,.016,.03,.39,[.22,0,0]);
        bar(silver,[s*.201,.776,-.205],[s*.26,1.013,.321],.021);
        bar(silver,[s*.26,.98,-.096],[s*.26,1.013,.321],.024);
      }
      for(let i=0;i<4;i++)bar(silver,[-.26,.99+i*.009,.011+i*.104],[.26,.99+i*.009,.011+i*.104],.018);
    }
    // Rider hips, boots, lower body and riding position.
    const seat=scooter?-.437:-.567;
    const neck=seat-(scooter?.094:classic||taxi||delivery?.197:.346),handZ=front+.369;
    oval(jeans,0,1.026,seat,.266,.166,.254);
    bar(steel,[0,.924,front+.223],[0,1.277,handZ],.054);
    bar(steel,[-.502,1.268,handZ],[.502,1.268,handZ],.032);
    oval(paint,0,1.28,handZ-.077,.242,.129,.138);
    oval(0xfff3c5,0,1.294,handZ-.197,.107,.093,.041);
    for(const s of sides){
      const knee=[s*.329,.849,seat+.02-.494],ankle=[s*.32,scooter?.473:.579,scooter?-.81:-.528];
      bar(jeans,[s*.162,1.046,seat],knee,.134,.117);bead(jeans,...knee,.119,.119,.119);
      bar(jeans,knee,ankle,.114,.091);
      const [x,y,z]=ankle;
      box(ink,x,y,z-.048,.182,.16,.282);
      box(0x9c9d97,x,y-.068,z-.048,.191,.026,.288);
      box(paint,x,y+.013,z+.096,.144,.026,.011);
      const elbow=[s*.444,1.263,neck-.026],hand=[s*.411,1.28,handZ];
      const shoulder=[s*.242,1.531,neck+.044];
      moving=4;
      bar(jacket,shoulder,elbow,.129,.1);bead(jacket,...shoulder,.135,.129,.14);
      bar(trim,[s*.33,1.42,neck+.013],[s*.364,1.375,neck+.004],.123);
      moving=0;
      bead(ink,...elbow,.108,.105,.107);bar(jacket,elbow,hand,.102,.079);
      bead(ink,...hand,.093,.089,.096);
      bar(silver,[s*.36,1.272,handZ],[s*.486,1.541,handZ-.12],.015);
      const mirror=[s*.494,1.553,handZ-.122];
      bead(ink,...mirror,.095,.074,.03,[0,-s*.23,-s*.16]);
      bead(0x82d4ed,mirror[0],mirror[1],mirror[2]+.018,.079,.057,.024,[0,-s*.23,-s*.16]);
    }
    moving=3;
    // A tailored waist, compressed lumbar folds and raised shoulder armour.
    const back=(y)=>neck+(seat-neck)*Math.max(0,(1.64-y)/.57);
    shell(jacket,[[1.05,seat,.218,.174],[1.119,seat-.015,.249,.207],
      [1.16,back(1.16),.258,.192],[1.176,back(1.176),.247,.173],
      [1.208,back(1.208),.259,.191],[1.232,back(1.232),.247,.177],
      [1.298,back(1.298),.259,.189],[1.445,neck+.091,.289,.191],
      [1.532,neck+.034,.318,.182],[1.565,neck+.025,.299,.169],[1.639,neck,.169,.128],[1.66,neck,.01,.01]]);
    for(const s of sides){
      bar(ink,[s*.19,1.115,seat+.137],[s*.249,1.405,neck+.212],.029,.049);
      bar(trim,[s*.189,1.131,seat+.155],[s*.238,1.39,neck+.241],.008);
      bead(ink,s*.257,1.549,neck+.078,.128,.077,.134,[0,0,-s*.25]);
      bead(jacket,s*.261,1.568,neck+.073,.115,.067,.118,[0,0,-s*.25]);
      bar(ink,[s*.12,1.597,neck+.142],[s*.278,1.524,neck+.168],.014);
      for(let j=0;j<3;j++)bar(steel,[s*.383,1.295+j*.027,neck+.048],[s*.449,1.302+j*.027,neck+.067],.007)
    }
    oval(ink,0,1.099,seat,.25,.063,.215);
    for(const s of sides){
      bar(trim,[s*.266,1.513,neck+.174],[0,1.446,neck+.283],.017);
      bar(ink,[s*.225,1.46,neck+.22],[s*.16,1.38,neck+.275],.018);
    }
    if(sport||scooter){
      // Articulated back protector follows the rider's forward lean.
      const slope=scooter?.31:.68;
      for(let j=0;j<5;j++){
        const y=1.175+j*.041,z=back(y)+.195;
        box(0x161e29,0,y,z,.23+j*.007,.055,.035,[-slope,0,0]);
        for(const s of sides)box(0x374756,s*.055,y+.013,z+.023,.098,.011,.009,[-slope,0,s*.078])
      }
    }
    // Racing badge on the back.
    if(taxi){
      for(let i=0;i<9;i++)for(let j=0;j<2;j++){
        const x=(i-4)*.044;
        box((i+j)%2?ink:cream,x,1.381+j*.039,neck+.324-x*x*1.52-j*.021,.046,.049,.031,[-.42,x*2.4,0]);
      }
    }else if(classic){
      for(const s of sides){
        bar(0xbc293e,[s*.25,1.449,neck+.193],[0,1.372,neck+.336],.026);
        bar(silver,[s*.25,1.413,neck+.202],[0,1.337,neck+.35],.013);
      }
    }else if(ev){
      for(const s of sides)for(let i=0;i<2;i++)
        bar(0x3ffffb,[s*.136,1.356-i*.091,neck+.334+i*.062],[0,1.461-i*.091,neck+.295+i*.064],.029);
    }else{
      const incline=scooter?.339:.735;
      bead(ink,0,1.4,neck+.303,.091,.09,.027,[-incline,0,0]);
      bead(amber,0,1.408,neck+.323,.071,.069,.026,[-incline,0,0]);
      bar(cream,[-.016,1.381,neck+.378],[.02,1.435,neck+.331],.013);
    }
    const hz=neck-.055, hy=scooter?1.883:1.844;
    oval(scooter?0xff361d:ink,0,1.66,neck,.196,.088,.19);
    if(scooter){
      bar(0xff371a,[-.116,1.654,neck+.115],[-.328,1.544,neck+.35],.068,.044);
      bar(0xf91d15,[-.328,1.544,neck+.35],[-.39,1.56,neck+.563],.044,.018);
    }
    head=true;
    const dome=new T.SphereGeometry(1,24,15);
    piece(dome,helmet,0,hy,hz,.253,.249,.258);
    // Moulded lower neck spoiler and high visibility reflex chevrons.
    for(const s of sides){
      for(let i=0;i<2;i++){
        const y=hy+.028+i*.046;
        bar(i?stripe:ink,[s*.058,y,hz+.252-i*.008],[s*.139,y+.03,hz+.208-i*.009],.018);
        bar(i?stripe:ink,[s*.139,y+.03,hz+.208-i*.009],[s*.211,y+.009,hz+.137-i*.01],.016)
      }
      bar(ink,[s*.223,hy-.023,hz+.108],[s*.239,hy+.003,hz-.084],.028);
      bar(0x476893,[s*.245,hy+.018,hz-.035],[s*.211,hy+.02,hz-.27],.036)
    }
    // Lower skirt and wind-cut chin bar give the shell a full-face profile.
    shell(helmet,[[hy-.174,hz-.061,.18,.208],[hy-.141,hz-.036,.218,.239],
      [hy-.089,hz-.028,.237,.252],[hy-.043,hz-.021,.244,.242]]);
    shell(ink,[[hy-.182,hz-.062,.17,.206],[hy-.17,hz-.06,.189,.216],
      [hy-.161,hz-.067,.184,.205]]);
    // Continuous moulded centre strip following the composite helmet shell.
    function ribbon(x,w,c){
      const vertices=[],ids=[];
      for(let i=0;i<=21;i++){
        const a=(i-9)*pi/19;
        for(const j of [-1,1]){
          const dx=x+w*j,scale=Math.sqrt(1-(dx/.254)**2);
          vertices.push(dx,hy+.246*scale*Math.cos(a),hz+.259*scale*Math.sin(a))
        }
        const n=i*2;if(i)ids.push(n-2,n,n-1,n-1,n,n+1)
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geometry.setIndex(ids);geometry.computeVertexNormals();piece(geometry,c,0,0,0)
    }
    ribbon(0,.035,stripe);
    for(const s of sides)ribbon(s*.048,.005,cream);
    shell(ink,[[hy-.191,hz-.018,.17,.181],[hy-.173,hz-.015,.218,.213],[hy-.143,hz,.22,.221]]);
    for(const s of sides){
      bar(ink,[s*.187,hy-.078,hz+.152],[s*.135,hy-.12,hz+.19],.015);
      bead(silver,s*.25,hy-.026,hz-.028,.012,.032,.032);
      bead(ink,s*.252,hy-.025,hz-.028,.011,.014,.014);
      bar(stripe,[s*.226,hy+.026,hz+.106],[s*.203,hy-.033,hz+.158],.014)
    }
    oval(ink,0,hy-.137,hz,.217,.059,.222);
    piece(dome,0x172645,0,hy-.028,hz-.142,.253,.108,.151);
    for(const s of sides){
      bead(steel,s*.242,hy-.025,hz-.017,.026,.069,.065);
      bar(trim,[s*.217,hy+.022,hz+.13],[s*.081,hy+.054,hz+.24],.009);
      bar(ink,[s*.212,hy-.021,hz+.141],[s*.098,hy-.047,hz+.233],.012);
      bead(ink,s*.091,hy+.218,hz+.021,.022,.014,.076);
      bead(steel,s*.091,hy+.227,hz+.014,.01,.008,.061);
      // Inset rear vents make the rider's gaze readable from the chase camera.
      bead(ink,s*.098,hy+.123,hz+.198,.048,.012,.013,[-.48,s*.42,-.14*s]);
    }
    if(!scooter){
      // Rear exhaust vent and a short aero lip over the rubber seal.
      box(ink,0,hy-.081,hz+.204,.304,.036,.088,[-.23,0,0]);
      box(helmet,0,hy-.059,hz+.219,.308,.013,.073,[-.23,0,0]);
      for(const s of sides)box(steel,s*.076,hy-.078,hz+.25,.092,.007,.007,[0,0,s*.046])
    }
    const final=new T.BufferGeometry();
    final.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    final.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    final.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    final.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    final.setAttribute('rushSurface',new T.Uint8BufferAttribute(finish,2,true));
    final.userData.head=[0,hy-.157,neck];
    final.userData.axles=[r,front];
    final.setAttribute('rushLinkage',new T.Uint8BufferAttribute(linkage,1));
    final.setIndex(indices); final.computeBoundingSphere();
    const body=new T.Mesh(final,new T.MeshLambertMaterial({vertexColors:true,map:textile(T)}));
    body.name=kind+'-and-rider';cached.set(key,body);root.add(body.clone());return root;
  };
})();
