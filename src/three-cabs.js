/* Gully Rush. Vehicle coordinates are centred on the rear axle, +Z aft.
   All fittings, wheels, body panels and lettering share one indexed draw. */
(() => {
  'use strict';
  const T=THREE, models=new Map(), pi=Math.PI;
  const dark=0x10192f, rubber=0x242a40, metal=0xc5dbea, white=0xfffbe9, amber=0xffb800;
  const green=0x04b962, pine=0x006b51, cyan=0x00bff7, red=0xff3340, blue=0x116ec8;
  const glazing=new Set([0x28587b,0x306d95,0x588eb1,0x1e4d7d,0x427eaa,0x1c4266,0x418bae,0x7dcde0,0x739bb2,0x224764,0x3d6d8a,0x8ad4d8]);
  const enamel=new Set([blue,cyan,green,pine,amber,0x07539d,0x0ae4ea,0xe5f3fd,0xffc709,0xef273c]);
  // One shared traffic atlas per body style. Only route changes update it.
  let region='KA',fleet;
  const regions={Bengaluru:'KA',Kolkata:'WB',Delhi:'DL',Mumbai:'MH'};
  const plates=[];
  window.makeCabRegion=(city,route)=>{
    const code=regions[city]||'KA';
    const board=window.RushFleet?.(city,route);
    if(code===region&&board===fleet)return;
    region=code;fleet=board;
    for(const repaint of plates)repaint()
  };
  function build(kind,traffic=false) {
    const positions=[],indices=[],normals=[],colors=[],uv=[],finish=[];
    const pigment=kind==='bus'?[blue,0x07539d,0x0ae4ea]:[green,pine];
    const panels=[];
    let head=false;
    const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=512;
    const paint=atlas.getContext('2d');
    paint.fillStyle='#fff';paint.fillRect(0,0,1024,512);
    // Whitened vinyl has subtle grit and gathered folds at the buckles.
    // Reserve the last quadrant of the atlas for painted ornament.
    if(kind==='auto'){
      let seed=33381;
      for(let j=0;j<104;j++)for(let i=0;i<120;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const u=(i-60)/60,v=j/104;
        const fold=Math.sin(38*u+5*v)+Math.sin(84*u-v*8);
        const tone=Math.round(242+(seed>>>27)*.4+fold*(2+7*v*v+6*u*u)-17*v**4);
        paint.fillStyle='rgb('+tone+','+tone+','+(tone-4)+')';
        paint.fillRect(782+i*2,4+j*2,2,2)
      }
      // Truck-art fans, concentric petals, hand-painted pin lines.
      paint.fillStyle='#122f29';paint.fillRect(0,260,768,220);
      for(const x of [97,671]){
        paint.save();paint.translate(x,371);
        for(let i=0;i<12;i++){
          paint.rotate(pi/6);
          paint.fillStyle=i%2?'#fcb03e':'#ffe687';paint.fillRect(-12,25,24,54);
          paint.fillStyle='#de4b31';paint.fillRect(-5,28,10,29);
        }
        paint.fillStyle='#49c0ad';paint.fillRect(-16,-16,32,32);paint.restore()
      }
      paint.font='bold italic 102px Georgia, serif';paint.textAlign='center';
      paint.fillStyle='#ffbc4c';paint.fillText('HORN OK',384,405,415)
    }
    let row=0;
    // Static parts are transformed once and folded into the same geometry.
    function place(g,tone,x,y,z,rx=0,ry=0,rz=0,label=false){
      g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
      const a=g.attributes,base=positions.length/3,t=new T.Color(tone);
      if(traffic){
        const slot=pigment.indexOf(tone);
        if(slot!==-1)panels.push([base,base+a.position.count,slot])
      }
      const cloth=kind==='auto'&&(tone===0xffc709||tone===amber&&hull);
      const gloss=cloth?25:label?0:tone===0xffb02b?252:tone===0xff1531?253:tone===0xfff3c5?254:
        glazing.has(tone)?245:tone===metal?177:enamel.has(tone)?91:0;
      for(let i=0;i<a.position.count;i++){
        positions.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));
        normals.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));
        colors.push(t.r,t.g,t.b);
        finish.push(gloss,head?255:0);
        if(label===2)uv.push((5+a.uv.getX(i)*756)/1024,1-(274+(1-a.uv.getY(i))*191)/512);
        else if(label)uv.push((6+a.uv.getX(i)*752)/1024,1-(128*row+4+(1-a.uv.getY(i))*120)/512);
        else if(cloth)uv.push((899+a.position.getX(i)*107)/1024,1-(8+(2.417-a.position.getY(i))*155)/512);
        else uv.push(.9,.5);
      }
      if(g.index){for(let i=0;i<g.index.count;i++)indices.push(base+g.index.getX(i))}
      else for(let i=0;i<a.position.count;i++)indices.push(base+i);
      g.dispose();
    }
    let hull=false;
    function tube(t,a,b,r){
      const start=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.clone().sub(start);
      const mid=start.add(end).multiplyScalar(.5),pipe=new T.CylinderGeometry(r,r,delta.length(),8,1,true);
      pipe.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));
      place(pipe,t,mid.x,mid.y,mid.z)
    }
    function box(t,x,y,z,w,h,d,rz=0){place(new T.BoxGeometry(w,h,d),t,x,y,z,0,0,rz)}
    function oval(t,x,y,z,w,h,d){place(new T.SphereGeometry(1,12,8).scale(w,h,d),t,x,y,z)}
    function disc(t,x,y,z,r,d,axis='x'){
      place(new T.CylinderGeometry(r,r,d,20),t,x,y,z,axis==='z'?pi/2:0,0,axis==='x'?pi/2:0);
    }
    // Rounded rectangular extrusion with softened fore and aft edges.
    function body(t,x,y,z,w,h,d,rad){
      const a=w*.5,b=h*.5,bevel=Math.min(.043,d*.21,rad*.31),r=rad-bevel;
      const l=-a+bevel,u=b-bevel;
      const s=new T.Shape();
      s.moveTo(l+r,-u);s.lineTo(-l-r,-u);s.quadraticCurveTo(-l,-u,-l,-u+r);
      s.lineTo(-l,u-r);s.quadraticCurveTo(-l,u,-l-r,u);
      s.lineTo(l+r,u);s.quadraticCurveTo(l,u,l,u-r);s.lineTo(l,-u+r);
      s.quadraticCurveTo(l,-u,l+r,-u);
      const g=new T.ExtrudeGeometry(s,{depth:d-bevel*2,bevelThickness:bevel,bevelSize:bevel,bevelSegments:traffic?1:2,curveSegments:3});
      place(g,t,x,y,z-d*.5+bevel);
    }
    function letter(text,k,fg,bg,italic=false){
      paint.fillStyle=bg;paint.fillRect(0,k,768,128);
      paint.fillStyle=fg;paint.textAlign='center';paint.textBaseline='middle';
      paint.font=(italic?'italic ':'')+'1000 100px Arial, sans-serif';
      paint.fillText(text,382,k+68,705);
    }
    function sign(text,x,y,z,w,h,fg,bg,italic=false){
      letter(text,128*row,fg,bg,italic);
      place(new T.PlaneGeometry(w,h),0xffffff,x,y,z,0,0,0,true);row++;
    }
    function wheel(x,z,r,w){
      disc(dark,x,r,z,r*.992,w);
      for(let i=-1;i<=1;i++)disc(rubber,x+i*w*.32,r,z,r,w*.238);
      const f=x>0?1:-1;
      for(const s of x?[f]:[-1,1]){
        const k=x+s*w*.5;
        disc(metal,k,r,z,r*.68,.025);
        disc(rubber,k+s*.02,r,z,r*.48,.022);
        disc(0xa5bacc,k+s*.042,r,z,r*.3,.028);
        disc(amber,k+s*.056,r,z,r*.14,.028);
        if(!traffic)for(let j=0;j<8;j++){
          const a=j*pi/4;
          box(0x12181c,k+s*.018,r+r*.573*Math.sin(a),z+r*.573*Math.cos(a),.027,.044,.037,a)
        }
        if(!traffic)for(let j=0;j<6;j++){
          const a=j*pi/3;
          box(0x364048,k+s*.061,r+r*.213*Math.sin(a),z+r*.213*Math.cos(a),.017,.026,.026)
        }
      }
    }
    function light(x,y,z,w,h){
      // Rubber surround, reflector cup and a split bank of lamp lenses.
      box(rubber,x,y,z,w,h,.058);
      box(metal,x,y,z+.026,w*.87,h*.934,.018);
      box(0x4e1419,x,y,z+.04,w*.81,h*.897,.018);
      box(0xffb02b,x,y+h*.307,z+.053,w*.75,h*.205,.024);
      box(0x8d0e1e,x,y-h*.036,z+.053,w*.75,h*.404,.026);
      for(const y0 of [-.158,-.064,.03,.124])box(0xff1531,x,y+h*y0,z+.074,w*.69,h*.043,.016);
      box(0xffd99e,x,y+h*.348,z+.067,w*.65,h*.046,.011);
      box(white,x,y-h*.347,z+.055,w*.756,h*.135,.019);
    }
    const bus=kind==='bus',ev=kind==='erickshaw';
    if(bus){
      box(dark,0,.56,-2.41,2.17,.43,7.15);
      for(const s of [-1,1]){
        for(const z of [0,-4.94])wheel(1.005*s,z,.432,.33);
      }
      body(blue,0,1.66,-2.44,2.42,2.35,7.34,.17);
      body(0xe5f3fd,0,2.75,-2.44,2.37,.34,7.26,.159);
      body(white,0,2.927,-2.8,1.58,.13,2.66,.05);
      for(let i=0;i<10;i++)box(0x6083a9,0,2.997,-3.84+i*.153,1.28,.015,.066);
      box(white,0,1.415,-2.44,2.454,.554,7.386);
      box(0x0ae4ea,0,1.066,-2.44,2.459,.067,7.398);
      for(const s of [-1,1]){
        for(let i=0;i<7;i++){
          const z=.602-i*1.006;
          box(dark,s*1.21,2.14,z,.035,.90,.974);
          box(i%2?0x28587b:0x306d95,s*1.23,2.14,z,.019,.835,.88);
          box(0x588eb1,s*1.242,2.31,z,.01,.116,.88);
          box(dark,s*1.249,2.22,z,.011,.034,.9);
        }
        box(0x07539d,s*1.229,1.205,-2.46,.012,.118,7.24);
        box(amber,s*1.235,.83,-2.35,.013,.062,7.08);
        light(s*.958,.946,1.29,.251,.655);
        box(dark,s*.924,2.671,1.254,.316,.104,.046);
        box(0xff1531,s*.924,2.679,1.279,.276,.066,.033);
        for(let i=0;i<3;i++)box(blue,s*(.818+i*.082),1.446,1.273,.048,.162,.019,-.32);
      }
      body(dark,0,2.134,1.235,2.2,.924,.068,.103);
      body(0x1e4d7d,0,2.132,1.268,2.09,.825,.035,.075);
      box(0x427eaa,0,2.308,1.289,2.018,.446,.012);
      for(let i=0;i<5;i++)box(0x122134,-.824+i*.412,1.845,1.299,.314,.195,.023);
      for(const y of [1.968,2.21])box(dark,0,y,1.302,2.101,.04,.022);
      sign('500  EXPRESS',0,2.401,1.322,traffic?1.95:1.55,.284,'#ffba1b','#0b1627');
      sign('CITY BUS',0,1.438,1.284,1.215,.306,'#043f88','#fff',true);
      box(0x113c6f,0,.857,1.271,1.496,.417,.059);
      for(let j=0;j<5;j++)box(dark,0,.706+j*.076,1.31,1.414,.045,.032);
      box(dark,0,.557,1.247,2.425,.236,.124);
      box(metal,0,.605,1.315,2.445,.118,.051);
      sign('KA 01 5000',0,.57,1.35,.833,.19,'#191626','#ffcb15');
      body(0x1c4266,0,2.078,-6.111,2.175,1.186,.115,.121);
    }else{
      const primary=ev?cyan:green,trim=ev?blue:pine;
      box(dark,0,.376,-.934,1.55,.323,2.81);
      box(metal,0,.323,0,1.59,.107,.12);
      wheel(0,-2.362,.32,.24);
      body(primary,0,.84,-2.29,1.31,.582,.62,.16);
      body(amber,0,1.538,-2.382,1.426,.916,.11,.22);
      for(const s of [-1,1]){
        tube(0x55555d,[s*.22,1.446,-1.638],[s*.342,1.226,-1.95],.095);
        tube(0x9e6641,[s*.342,1.226,-1.95],[s*.287,1.266,-2.19],.067);
        tube(0x28313c,[s*.248,1.27,-2.186],[s*.414,1.269,-2.186],.045)
      }
      body(0x418bae,0,1.604,-2.447,1.302,.831,.045,.156);
      body(0x7dcde0,0,1.604,-2.318,1.278,.814,.043,.15);
      disc(0xfff3c5,0,.865,-2.605,.155,.065,'z');
      body(trim,0,.6,-1.12,1.72,.25,2.63,.09);
      box(dark,0,.728,-.839,1.54,.136,1.656);
      // Driver, padded rear bench and open sides.
      body(0x27203b,0,.94,-1.62,.745,.32,.502,.105);
      oval(ev?0xd58a25:0xb58761,0,1.292,-1.638,.289,.341,.212);
      if(ev){
        body(rubber,0,1.239,-1.413,.658,.544,.122,.059);
        for(const s of [-1,1])tube(metal,[s*.281,.984,-1.327],[s*.273,1.466,-1.33],.019);
        for(let j=0;j<4;j++)box(0x3c4555,0,1.113+j*.089,-1.349,.437,.016,.016)
      }
      head=true;
      oval(0xc8814d,0,1.649,-1.63,.177,.202,.16);
      oval(dark,0,1.737,-1.629,.192,.141,.178);
      head=false;
      body(rubber,0,.932,-.326,1.645,.218,.792,.104);
      body(dark,0,1.181,-.018,1.668,.486,.175,.094);
      body(ev?red:0x613f4a,0,1.222,.067,1.551,.35,.106,.087);
      for(let i=0;i<10;i++)box(ev?0xb3203a:0x361e31,-.675+i*.15,1.22,.124,.023,.293,.021);
      body(primary,0,.824,.028,1.842,.833,.914,.136);
      for(const s of [-1,1]){
        wheel(s*.79,0,.303,.235);
        body(trim,.814*s,.669,-.04,.311,.331,.83,.095);
        box(dark,.78*s,.32,.363,.319,.296,.053);
        for(let j=0;j<5;j++)box(0x353941,.78*s+(j-2)*.05,.282,.392,.017,.145,.008);
        tube(metal,[s*.889,.72,-.53],[s*.889,1.61,-.743],.022);
        tube(metal,[s*.884,.72,-.56],[s*.867,.72,-1.957],.027);
        tube(0x383039,[s*.875,1.95,-.64],[s*.771,1.965,-2.16],.027);
        for(const y of [.563,1.108]){
          box(metal,s*.704,y,.506,.194,.014,.022);
          box(0x7a712e,s*.491,y,.487,.048,.025,.033)
        }
        box(metal,s*.799,.218,.399,.262,.026,.02);
        box(metal,s*.829,.516,-1.305,.135,.078,1.696);
        box(0xffb509,s*.909,.567,-1.317,.034,.034,1.65);
        box(ev?blue:dark,s*.847,1.504,-.743,.059,.861,.079);
        box(metal,s*.848,1.125,-.388,.044,.045,.782);
        box(dark,s*.697,1.482,-2.232,.066,.827,.079);
        box(metal,s*.825,1.477,-2.181,.27,.04,.043,s*.52);
        body(dark,s*.972,1.584,-2.173,.136,.226,.098,.058);
        box(0x739bb2,s*.972,1.591,-2.118,.092,.165,.016);
        box(amber,s*.708,1.136,.493,.246,.035,.02);
        light(.711*s,.827,.506,.232,ev?.384:.465);
      }
      box(dark,0,.402,.476,1.892,.137,.153);
      box(metal,0,.426,.566,1.908,.084,.059);
      for(const s of [-1,1])box(dark,s*.613,.42,.603,.094,.171,.057);
      if(!traffic){
        tube(metal,[-.864,.316,.594],[.864,.316,.594],.032);
        for(const s of [-1,1]){
          tube(metal,[s*.856,.319,.594],[s*.932,.455,.463],.031);
          tube(0x283036,[s*.562,.318,.594],[s*.562,.354,.274],.029);
          box(0xeeefe1,s*.816,.415,.604,.162,.041,.012);
          box(0xb91d15,s*.806,.415,.616,.082,.031,.009)
        }
      }
      if(ev){
        body(0xef273c,0,2.2,-.948,1.979,.22,2.913,.102);
        box(0xa0172e,0,2.128,.516,1.932,.103,.054);
        for(let i=0;i<9;i++)oval(i%2?amber:red,-.856+i*.214,2.079,.51,.108,.086,.053);
        sign('E-RIDE',0,2.157,.561,.578,.141,'#bcff57','#12233f');
        for(const s of [-1,1]){
          box(blue,s*.844,1.66,.245,.105,.955,.092);
          box(cyan,s*.859,1.66,.296,.044,.911,.026);
          for(const y of [1.322,1.927])box(metal,s*.845,y,.25,.124,.062,.126);
        }
        disc(dark,0,1.002,.589,.413,.173,'z');
        disc(rubber,0,1.002,.675,.368,.095,'z');
        disc(metal,0,1.002,.72,.273,.052,'z');
        disc(blue,0,1.002,.744,.216,.066,'z');
        for(let n=0;n<20;n++){
          const a=n*pi/10;
          box(0x2c313b,.385*Math.cos(a),1.002+.385*Math.sin(a),.681,.047,.082,.046,a);
          if(!(n%4))box(metal,.182*Math.cos(a),1.002+.182*Math.sin(a),.787,.032,.032,.022,a)
        }
        tube(metal,[-.846,1.41,.223],[.846,1.41,.223],.022);
        box(amber,-.035,1.062,.789,.09,.187,.017,-.477);
        box(amber,.02,.934,.79,.086,.215,.018,-.642);
        box(amber,0,1.01,.79,.151,.063,.015);
        sign('DL 1ER 1212',0,.443,.626,.786,.173,'#ffffac','#008559');
      }else{
        // One continuous sprung hood, from the rear valance up over the
        // roof bows and down the nose. The side wings tuck back inward.
        const grid=(tone,points)=>{
          const p=[],ix=[],stride=points[0].length;
          for(let row=0;row<points.length;row++)for(let col=0;col<stride;col++){
            p.push(...points[row][col]);
            const a=row*stride+col;
            if(row&&col)ix.push(a-stride-1,a-stride,a-1,a-1,a-stride,a)
          }
          const g=new T.BufferGeometry();
          g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
          place(g,tone,0,0,0)
        };
        const n=traffic?14:24;
        const arch=(y,z,w,bend,roll,turn)=>Array.from({length:n+1},(_,i)=>{
          const a=(i/n-.5)*pi,u=Math.sin(a),c=Math.cos(a);
          return [w*u,y+bend*c-roll*u**8,z-turn*(1-c)]
        });
        hull=true;
        const canopy=[
          arch(1.181,.44,.897,.022,.01,.265),
          arch(1.302,.494,.938,.0,.016,.258),
          arch(1.541,.511,.957,.022,.047,.271),
          arch(1.829,.495,.937,.042,.033,.247),
          arch(1.939,.467,.909,.141,.107,.197),
          arch(2.008,.411,.907,.161,.103,.135),
          arch(2.059,.326,.924,.16,.126,.083)
        ];
        // Rounded ribs drum the tarpaulin into five subtly scalloped panels.
        for(let i=0;i<=5;i++){
          const t=i/5,z=.235-t*2.495,w=.944-.163*t*t;
          const y=2.096+.062*Math.sin(t*pi)-t*t*.052;
          canopy.push(arch(y,z,w,.154,.172,0));
          if(i<5)canopy.push(arch(y-.022,z-.246,w-.014,.143,.143,0))
        }
        canopy.push(arch(1.985,-2.424,.743,.135,.094,-.051));
        canopy.push(arch(1.936,-2.465,.73,.066,.071,-.034));
        grid(amber,canopy);
        hull=false;
        // Dark lining visible in the open driver's cabin and rear wing.
        const liner=canopy.slice(0,7).map(line=>line.slice().reverse().map(([x,y,z])=>[x*.99,y-.019,z-.022]));
        grid(0x3d3127,liner);
        for(const s of [-1,1]){
          const a=s===1?n:0;
          const wing=[0,1,2,3,4,5].map(i=>{
            const [x,y,z]=canopy[i][a],line=[[x,y,z],[x+s*.012,y,-.22],[s*.904,y,-.729]];
            return s===1?line:line.reverse()
          });
          hull=true;grid(amber,wing);hull=false;
          const e=canopy.slice(5).map(line=>line[a]);
          for(let j=1;j<e.length;j++)tube(0x493529,e[j-1],e[j],.022);
          tube(metal,[s*.878,1.877,-.687],[s*.754,1.888,-2.267],.021);
          tube(0x332923,[s*.91,1.295,-.723],[s*.91,1.914,-.723],.025);
          tube(amber,[s*.817,1.293,.397],[s*.79,1.882,.345],.015);
          for(let i=0;i<4;i++)box(0xd0b777,s*.917,1.35+i*.155,-.723,.028,.026,.032);
          for(let j=0;j<2;j++){
            const x=s*(.667+j*.085);
            tube(0x4f3118,[x,1.282,.487-j*.026],[x,1.404,.462-j*.029],.017);
            box(metal,x,1.31,.497-j*.029,.058,.048,.026)
          }
        }
        // Stitched piping curves around the roof, not a flat decal.
        for(const j of [1,5,8,14]){
          if(traffic&&j>5)continue;
          const points=canopy[j];
          for(let i=1;i<=n;i++)tube(j>5?0xc38932:0x553417,points[i-1],points[i],j>5?.009:.014)
        }
        box(0xe5830b,0,1.222,.512,1.734,.087,.041);
        box(0xffe34a,0,1.258,.542,1.687,.039,.027);
        body(0xb27714,0,1.708,.515,1.448,.607,.077,.163);
        body(dark,0,1.708,.551,1.407,.567,.065,.155);
        // Slightly convex smoked glazing rolls the street reflection from edge to edge.
        const glass=[];
        for(let j=0;j<9;j++){
          const y=(j-4)*.057,w=.646-.055*((j-4)/4)**6;
          glass.push(Array.from({length:17},(_,k)=>{
            const u=(k-8)/8;return [u*w,1.71+y,.66-.066*u*u-.72*y*y]
          }))
        }
        grid(0x224764,glass);
        box(0x331824,0,2.039,.516,.389,.062,.049);
        box(0xff1531,0,2.039,.543,.322,.018,.009);
        for(const s of [-1,1]){
          body(rubber,s*.279,1.546,.57,.393,.073,.04,.034);
          box(0x253544,s*.514,1.61,.612,.012,.199,.015);
          box(metal,s*.66,1.708,.591,.026,.148,.017);
          box(0x38404a,s*.656,1.73,.604,.023,.026,.016);
          for(let j=0;j<3;j++)box(0xf8dfa1,s*(.21+.248*j),1.237,.552,.027,.025,.016);
          box(amber,s*.518,1.031,.516,.062,.107,.026,-.345);
          box(amber,s*.562,1.031,.516,.026,.086,.026,-.345);
        }
        box(0x17362e,0,1.037,.484,.993,.219,.049);
        box(0xe6ae41,0,1.037,.51,.974,.212,.009);
        if(traffic)sign('HORN OK',0,1.037,.517,.944,.20,'#fff3be','#075a39',true);
        else{place(new T.PlaneGeometry(.944,.20),0xffffff,0,1.037,.517,0,0,0,2);row++}
        for(const s of [-1,1]){
          tube(metal,[s*.514,.546,.52],[s*.514,1.093,.52],.014);
          box(0x1d272e,s*.704,.875,.476,.278,.544,.033);
          box(0x912016,s*.703,.95,.563,.172,.124,.019);
          for(let i=0;i<4;i++)box(0xff1531,s*.704,.758+i*.047,.588,.16,.028,.012);
          for(let i=0;i<3;i++)tube(0xf9af17,[s*.547,.563+i*.025,.52],[s*.787,.563+i*.025,.52],.007)
        }
        box(pine,0,.832,.506,.956,.193,.057);
        for(let j=0;j<3;j++){
          box(dark,0,.784+j*.052,.539,.832,.032,.019);
          box(0x40856e,0,.797+j*.052,.552,.846,.011,.026)
        }
        for(const s of [-1,1]){
          box(pine,s*.505,.827,.49,.022,.421,.031);
          box(metal,s*.478,.865,.49,.071,.039,.022);
          tube(0x274037,[s*.487,.518,.488],[s*.848,.518,.488],.015)
        }
        tube(0x838487,[.396,.298,-.188],[.443,.291,.542],.054);
        disc(dark,.443,.291,.556,.04,.024,'z');
        box(dark,0,.618,.519,.831,.191,.064);
        sign('KA 05 7777',0,.618,.558,.747,.15,'#141620','#ffd20e');
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setAttribute('rushSurface',new T.Uint8BufferAttribute(finish,2,true));
    if(!bus)geometry.userData.head=[0,1.505,-1.63];
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);geometry.computeBoundingSphere();
    const map=new T.CanvasTexture(atlas);
    map.colorSpace=T.SRGBColorSpace;
    const electric=kind==='erickshaw';
    // Save the vertex ranges that form each painted panel once. Updating
    // them never touches a hero paint job, tyres, glazing or lights.
    const bodyColor=geometry.attributes.color;
    const repaint=()=>{
      if(traffic&&fleet){
        const black=region==='MH';
        const tones=(bus?[fleet.main,fleet.trim,fleet.stripe]:black?[0x262a38,0x171924]:[green,pine]).map(col=>new T.Color(col));
        for(const [first,last,slot] of panels){
          const rgb=tones[slot];
          for(let k=first;k<last;k++)bodyColor.setXYZ(k,rgb.r,rgb.g,rgb.b)
        }
        bodyColor.needsUpdate=true;
        if(bus){
          letter(fleet.destination||fleet.fallback,0,'#ffcb3e','#09172b');
          letter(fleet.operator,128,fleet.trim,'#fff',true)
        }else letter(fleet.script,0,'#fff7bd',black?'#181c28':'#046741')
      }
      const number=kind==='bus'?' 01 5000':electric?' 1ER 1212':' 05 7777';
      letter(region+number,128*(row-1),electric?'#ffffac':kind==='bus'?'#191626':'#141620',electric?'#008559':kind==='bus'?'#ffcb15':'#ffd20e');
      map.needsUpdate=true
    };
    plates.push(repaint);repaint();
    const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,map}));
    mesh.name=kind+' body';mesh.castShadow=true;
    const model=new T.Group();model.name=kind;model.add(mesh);
    return model;
  }
  window.makeCab3D=(kind,traffic=false)=>{
    const key=traffic?'fleet-'+kind:kind;
    if(!models.has(key))models.set(key,build(kind,traffic));
    return models.get(key).clone();
  };
})();
