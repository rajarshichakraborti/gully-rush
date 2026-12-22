/* Original rear-view racers. Render once at 3x, then draw at road scale. */
(() => {
  "use strict";
  const cache = new Map();
  const sizes = { auto: [360,360], bike: [256,398], bus: [394,400], scooter: [250,390], erickshaw: [336,390] };
  const ink = '#101933', black = '#0a1025', steel = '#405573', white = '#fffdf1';
  // Use a real named checkpoint on the selected course, never a made-up bus
  // route number. Boards for venue finishes point to a nearby road or area.
  const fleets={
    Bengaluru:{region:'KA',operator:'BMTC',script:'ನಮ್ಮ ಆಟೋ',main:'#1479c8',trim:'#07448b',stripe:'#4de2ec',fallback:'HEBBAL'},
    Mumbai:{region:'MH',operator:'BEST',script:'मुंबई',main:'#df272b',trim:'#931e29',stripe:'#ffd539',fallback:'COLABA'},
    Kolkata:{region:'WB',operator:'WBTC',script:'কলকাতা',main:'#197eb7',trim:'#153875',stripe:'#ffcf24',fallback:'HOWRAH'},
    Delhi:{region:'DL',operator:'DTC',script:'दिल्ली',main:'#76b623',trim:'#257238',stripe:'#ffcb38',fallback:'INDIA GATE'}
  };
  const anchors={sol55:'Sony World',bsf:'Lavelle Road',sapa:'Mysuru',concept:'Hosur',square:'Market Street',
    full:'Hebbal',marine:'Colaba',sea:'Bandra',gate:'India Gate','kol-south':'Deshapriya Park'};
  const boards=new Map();
  window.RushFleet=(city,route)=>{
    const base=fleets[city]||fleets.Bengaluru;
    if(!route?.places?.length||route.city!==city)return base;
    if(boards.has(route.id))return boards.get(route.id);
    const place=anchors[route.id]||route.places.at(-1);
    const destination=place.split(' · ')[0].replace(' 5th Block','').replace('Salt Lake Sector','Sector')
      .replace('KIA Terminal 2','KIA T2').replace('Haldiram Crossing','Haldiram').toUpperCase();
    const board={...base,destination};
    if(route.id==='sapa')Object.assign(board,{operator:'KSRTC',main:'#df3639',trim:'#9d1935',stripe:'#ffba33'});
    boards.set(route.id,board);return board
  };
  function build(kind,fleet=null) {
    const [w,h] = sizes[kind];
    const canvas = document.createElement('canvas');
    const scale=fleet?1:3;
    canvas.width = w*scale;
    canvas.height = h*scale;
    const c = canvas.getContext('2d');
    c.scale(scale,scale);
    c.lineJoin = c.lineCap = 'round';
    const mid = w/2;
    function grad(x1,y1,x2,y2,colors) {
      const g=c.createLinearGradient(x1,y1,x2,y2);
      colors.forEach((color,i) => g.addColorStop(i/(colors.length-1),color));
      return g;
    }
    const v=(a,b,...colors)=>grad(0,a,0,b,colors);
    const u=(a,b,...colors)=>grad(a,0,b,0,colors);
    function draw(shape, fill, stroke, thickness) {
      if(fill) {c.fillStyle=fill; c.fill(shape);}
      if(stroke && thickness) {c.strokeStyle=stroke; c.lineWidth=thickness; c.stroke(shape);}
    }
    function p(s, fill, stroke=ink, thickness=3) {
      draw(new Path2D(s), fill, stroke, thickness);
    }
    const f=(s,color)=>p(s,color,null);
    const line=(s,color=ink,t=2)=>p(s,null,color,t);
    function r(x,y,a,b,radius,fill,stroke=null,t=3) {
      const shape=new Path2D();
      shape.roundRect(x,y,a,b,radius);
      draw(shape,fill,stroke,t);
    }
    function oval(x,y,a,b,fill,stroke=null,t=3) {
      const shape=new Path2D();
      shape.ellipse(x,y,a,b,0,0,Math.PI*2);
      draw(shape,fill,stroke,t);
    }
    function both(fn) {
      fn();
      c.save();
      c.translate(w,0); c.scale(-1,1);
      fn();
      c.restore();
    }
    function label(str,x,y,size,color,max,edge,thick=2,ital=false) {
      c.save();
      c.textBaseline='middle'; c.textAlign='center';
      c.font=(ital?'italic ':'')+'900 '+size+'px "Arial Black", "Helvetica Neue", Arial, sans-serif';
      if(edge){c.strokeStyle=edge; c.lineWidth=thick; c.strokeText(str,x,y,max);}
      c.fillStyle=color; c.fillText(str,x,y,max);
      c.restore();
    }
    const chrome=(y,d)=>v(y,y+d,'#a6bed2',white,'#7798b4','#395670','#b6d5df');
    function plate(x,y,a,b,num) {
      r(x-a/2,y,a,b,3,v(y,y+b,'#fff473','#ffb212'),ink,2.8);
      r(x-a/2+2,y+3,4,b-6,1,'#1a66ae');
      label(num,x+2,y+b*.535,b*.72,ink,a-14);
    }
    function wheel(x,y,a,b) {
      r(x,y,a,b,10,u(x,x+a,'#202943','#404f68','#17233a','#111629',black),black,5);
      for(let i=y+10;i<y+b-6;i+=11) {
        line('M'+(x+4)+' '+i+'l'+(a*.25)+' 4 M'+(x+a-4)+' '+i+'l-'+(a*.25)+' 4',black,2);
      }
      r(x+4,y+6,3,b-13,1,'#687892');
    }
    function auto() {
      const blackCab=fleet?.region==='MH';
      r(52,236,256,86,17,black,ink,4);
      both(()=>{
        wheel(43,268,53,87);
        p('M34 273H99L96 335L39 332Z',v(287,331,'#080f23','#263148'),ink,3);
        line('M42 324L89 326','#44536b',3);
        // Wing mirrors and stems
        p('M52 176L31 160L21 133L16 137L24 164L50 191Z',steel,ink,4);
        p('M4 113Q6 106 15 108L27 110Q34 111 33 123L30 140Q29 148 18 146L10 144Q3 142 4 129Z',v(108,145,'#516584','#172540','#0a122c'),ink,5);
        line('M10 123L11 117Q12 114 16 115L25 117','#a6c1d1',3);
      });
      // Chassis and painted pressed-steel body
      p('M35 141Q29 164 37 209L34 277Q33 302 58 309H302Q327 302 326 277L323 209Q331 164 325 141Z',
        blackCab?u(33,326,'#131831','#323642','#4a5062','#111527'):u(33,326,'#037664','#00ae64','#14c96a','#03ab59','#019253','#006045'),ink,6);
      f('M39 172L322 174L321 203Q294 187 279 194L79 194Q49 197 39 217Z',blackCab?'#191b31':'#006744');
      f('M44 199L50 188L287 185L313 200L278 194H81Q61 194 44 214Z',blackCab?'#9c9dab':'#52df87');
      f('M41 263L75 274L107 273L117 285H275L289 270L321 261V300H41Z',blackCab?'#191b31':'#005345');
      f('M42 210L48 202L44 260H38Z',blackCab?'#9c9dab':'#8cffa5');
      both(()=>{
        p('M30 256Q29 231 37 221L43 240L44 297L30 294Z',blackCab?'#191b31':'#047051',ink,3);
        p('M43 277L88 279L90 297L32 296L32 283Z',blackCab?'#191b31':'#008e55',ink,3);
        p('M54 207Q54 197 64 197L79 197Q91 198 91 210L89 259Q89 269 78 269H60Q48 268 49 258Z',chrome(198,71),ink,4);
        r(55,203,30,61,8,ink);
        r(58,206,24,15,4,v(206,221,'#ffe255','#ff7f00'));
        r(58,224,24,26,4,v(224,249,'#ff6450','#fa1e26','#ad0527'));
        r(58,253,24,8,2,white);
        r(61,209,15,3,1.5,'#ffffaa');
        r(61,227,18,5,2,'#ffb6a1');
        r(62,232,4,9,2,'#ff796b');
        line('M45 282H85',blackCab?'#9c9dab':'#5de78b',2.7);
        r(48,286,30,5,2,'#ff5538',ink,1.8);
      });
      // Hand-lettered back panel, vents and chrome bumper.
      label(fleet?.script||'HORN OK',180,213,30,'#004937',154,'#004937',4,true);
      label(fleet?.script||'HORN OK',180,210,30,'#fff5be',154,'#073633',1.5,true);
      both(()=>{
        f('M93 208L100 202L100 218L93 213Z','#ffe250');
        f('M92 230L110 224L103 232L93 235Z','#ffbe1a');
        f('M94 237L110 231L100 240L93 240Z','#ff6d24');
      });
      r(108,229,144,32,8,blackCab?'#191b31':'#00694d','#074239',2);
      for(let i=0;i<3;i++){
        r(113+i*2,234+i*9,134-i*4,6,3,blackCab?'#9c9dab':'#26c779');
        r(113+i*2,233+i*9,134-i*4,5,2,ink);
      }
      r(113,264,134,33,7,'#013939');
      plate(mid,266,117,27,(fleet?.region||'KA')+' 05  7777');
      p('M28 294L44 292L74 298H286L316 292L332 294L330 310L303 318H57L30 310Z',chrome(294,24),ink,5);
      line('M39 299L70 304H291L320 298',white,3);
      both(()=>{
        r(72,292,16,29,4,'#192842',ink,3);
        r(75,296,5,20,2,'#50627c');
      });
      // Soft yellow vinyl canopy with a high crown, warm seam shadow and padded piping.
      p('M36 169Q23 162 25 143L29 81Q30 42 54 24Q77 5 142 5L214 5Q291 6 311 31Q330 50 331 85L335 148Q335 165 324 169L290 176H69Z',
        v(6,173,'#fff180','#ffce19','#ffba04','#ff9b0b','#d85e0b'),ink,6);
      f('M36 149Q31 108 39 60Q45 30 79 22Q57 43 56 98L54 153Z','#ffe767');
      f('M277 20Q324 42 325 84L330 147L317 155L302 151Q309 40 277 20Z','#dc650b');
      f('M290 31Q318 46 314 149L302 151Q308 93 296 63L252 34Z','#f58a00');
      f('M48 52Q62 15 130 13L221 13Q258 13 283 27Q242 21 204 24L129 25Q71 27 48 52Z','#fff7ae');
      line('M34 89Q40 39 94 36Q179 28 264 36Q316 40 327 84','#b45c14',2.6);
      line('M39 84Q44 41 98 40Q179 32 259 40Q310 44 322 80','#ffe669',3);
      both(()=>{
        line('M68 46Q52 67 52 141L58 161','#9a5018',2.4);
        line('M69 51Q58 82 58 142','#fff288',3.3);
        for(let y=78;y<155;y+=27) oval(44,y,2.5,2.5,ink);
      });
      // Black gasket and tinted rear glass
      p('M74 121L78 82Q81 58 103 55Q180 47 257 55Q279 58 282 82L286 121Q289 141 268 145Q180 150 92 145Q71 141 74 121Z','#d46a06','#ffdb40',3);
      p('M76 118L80 80Q82 59 104 57Q180 49 256 57Q278 59 280 80L284 118Q286 137 266 141Q180 145 94 141Q74 137 76 118Z','#33435d',ink,5.5);
      p('M85 117L89 81Q91 68 106 66Q180 59 254 66Q269 68 271 81L275 117Q277 129 263 132Q180 136 97 132Q83 129 85 117Z',
        v(61,132,'#486284','#20395c','#091a33','#111932'),black,3);
      f('M93 85Q94 70 111 69L157 66L94 128Q87 128 89 114Z','#7095ac55');
      f('M172 66L186 66L119 131H104Z','#b4e3e940');
      f('M201 66L249 69L186 131H137Z','#779fc324');
      f('M229 131L268 90L272 115Q255 128 247 131Z','#5e859737');
      line('M96 81Q98 71 110 71L142 68','#b4d6df',3);
      line('M79 109L81 83Q83 62 105 60L169 56','#818e9d',2);
      // Center brake lamp
      r(152,34,56,15,7,'#833122',ink,2.5);
      r(156,36,48,10,5,'#f62d28');
      r(160,37,32,3,1.5,'#ff9c69');
      p('M31 151Q47 157 75 157Q180 164 285 157Q313 157 329 151L329 169Q306 180 277 179H83Q48 180 31 169Z',
        v(155,180,'#ffc502','#ffaf00','#e87304'),ink,4);
      line('M40 158Q62 165 121 165L241 165Q293 165 320 158','#ffed72',3);
      both(()=>{
        for(const [x,y] of [[48,166],[78,170],[115,171],[151,172]]){
          oval(x,y,2.7,2.7,ink);
          oval(x-.4,y-.8,1.3,1.3,'#d6e1e4');
        }
      });
    }
    function bike(){
      // Forks, wheels, swing arm and pegs
      wheel(94,253,68,140);
      for(let i=305;i<384;i+=17){
        line('M102 '+i+'l16 9m20 0l16 -9',black,4);
      }
      r(74,238,108,104,16,'#25304c',ink,6);
      r(50,279,156,14,5,steel,ink,5);
      both(()=>{
        r(79,248,17,76,6,u(79,96,'#9aaebc',white,'#718194'),ink,3);
        for(let y=263;y<310;y+=10)line('M77 '+y+'l21 -6','#e6991a',4.5);
        oval(90,330,11,11,steel,ink,5);
        oval(90,330,4,4,'#c1d5db');
        // Mirrors and handlebars
        p('M38 103L41 130L55 145L49 153L35 137L30 105Z',steel,ink,4);
        p('M16 72Q18 66 27 71L48 81Q53 83 51 91L44 104Q39 111 26 105L13 94Q8 91 11 82Z',v(70,109,'#44607b','#142544'),ink,5);
        line('M17 87L20 78L38 85','#a1cfe1',3);
        r(8,126,82,14,6,steel,ink,4);
        r(17,116,34,33,10,'#303e5b',ink,4);
        line('M24 125L42 124','#788ca0',3);
        // Jeans, knee guard and boots
        p('M99 164L63 175Q43 186 44 207L48 264L77 264L87 215L113 201Z',v(179,260,'#4d7abc','#26437c','#14213c'),ink,5);
        f('M54 203Q59 188 84 182L72 202L58 211L56 235Z','#689dda');
        line('M50 230L65 240L52 239',ink,3);
        p('M45 247L75 249L83 278Q86 288 74 293L47 292Q38 290 40 273Z','#273654',ink,5);
        p('M42 273Q48 279 81 276L84 287Q77 297 45 292Q37 289 42 273Z',white,ink,4);
        line('M48 263L74 266','#ff4926',6);
      });
      // Twin exhaust details and rear fender
      p('M159 278L172 258L191 263L203 320L166 329Z',u(163,198,'#8293a5',white,'#bacbd5','#52627a'),ink,4);
      oval(183,325,21,18,'#b5cddd',ink,4);
      oval(183,325,14,11,black,'#526784',3);
      r(79,165,98,110,23,'#2a334d',ink,5);
      p('M79 191L177 191L163 247L93 247Z',v(190,245,'#e3f0e9','#8298ac','#354369'),ink,4);
      // Rider
      both(()=>{
        p('M93 88Q71 90 58 101L30 139Q18 119 10 125L5 146Q2 156 11 165L32 175Q45 181 54 168L88 135Z',v(94,173,'#ff663b','#e71923','#970b29'),ink,5);
        f('M72 100L42 142L54 146L78 113Z','#ff8c57');
        p('M40 122L52 106L79 123L66 142Z','#fff2d4',ink,2.5);
        p('M17 157L28 141L43 137L56 156L46 171L31 174Z',steel,ink,3);
        f('M28 155L33 146L42 143L47 151Z','#8397aa');
      });
      p('M74 103Q88 81 128 81Q168 81 182 103L186 139L172 181L172 209Q128 221 84 209L84 181L70 139Z',
        u(70,186,'#be0f2e','#ff4028','#fe552e','#e61a25','#9a102b'),ink,5);
      both(()=>{
        f('M74 139L93 160L100 195L86 191Z','#7f1126');
        f('M83 143L94 164L98 181L91 175Z','#23304b');
        f('M79 109L94 101L112 109L90 111L80 134Z','#ff9b50');
        p('M79 128L79 116L128 134L128 148Z','#fff2cb',null);
      });
      p('M128 122L149 122L137 145L151 145L115 183L124 157L110 157Z','#ffe938',ink,3);
      p('M84 189Q128 196 172 189L174 210Q128 217 82 210Z','#1a2239',ink,4);
      line('M92 199Q128 204 164 199','#576784',4);
      // Helmet shell, raised spoiler and race stripe
      r(92,75,72,36,12,'#303d57',ink,4);
      p('M71 63Q64 6 128 5Q192 6 185 63L178 87Q175 100 128 102Q81 100 78 87Z',
        v(6,99,'#6286a4','#32476f','#132344','#10152d'),ink,6);
      f('M79 47Q81 16 124 11Q115 24 109 29L95 31L85 54Z','#91d3e7');
      f('M86 34Q93 19 113 16L100 25Z',white);
      p('M109 10Q127 5 147 10L142 68H114Z','#ff3b26',ink,3);
      f('M120 10H128L126 65H120Z','#ff9e5a');
      both(()=>{
        f('M79 56L105 45L107 57L78 70Z','#eef6f8');
        line('M82 73L104 61','#f84c29',4);
      });
      p('M81 68Q128 77 175 68L166 82Q128 95 90 82Z','#0c1226',ink,4);
      line('M87 72Q128 79 169 72','#62829f',3);
      // Rear light bank
      both(()=>{
        r(61,243,42,10,4,ink);
        oval(67,248,14,10,'#ff9f0e',ink,4);
        line('M61 245L71 245','#fffb79',3.5);
      });
      p('M66 214L100 208H156L190 214L177 240L156 262H100L79 240Z',v(211,253,'#ff6635','#e81123','#83122c'),ink,5);
      p('M78 223L113 228H143L178 223L159 249L128 255L97 249Z','#28152e',ink,3.5);
      p('M89 229L128 234L167 229L153 244L128 248L103 244Z','#ff2f31',null);
      line('M100 234L128 239L156 234','#ffc78d',4);
      plate(mid,264,82,24,'KA 09  046');
      r(112,293,32,7,2,'#ff392b',ink,2);
    }
    function bus() {
      // Wheels, mudflaps and mirrors
      r(49,279,296,90,17,black,ink,4);
      both(()=>{
        wheel(45,313,69,82);
        r(42,343,75,32,3,'#252b43',ink,4);
        line('M50 367H110',steel,3);
        p('M41 61L13 61L13 79L20 79L21 69L43 69Z',steel,ink,4);
        r(4,72,20,47,6,v(72,120,'#7087a2',ink),ink,5);
        line('M9 88L9 78L16 78','#a3c4d7',2);
      });
      // Blue and porcelain white coach body
      p('M32 60Q34 22 64 13Q105 4 197 4Q289 4 330 13Q360 22 362 60L367 334Q366 357 343 358H51Q28 357 27 334Z',
        fleet?u(28,366,fleet.trim,fleet.main,fleet.main,fleet.trim):u(28,366,'#1061aa','#268dde','#56b5ef','#2b84d3','#0c418b'),ink,6);
      p('M38 45Q40 23 70 16Q136 7 197 9Q258 7 324 16Q354 23 356 45L340 38Q197 21 54 38Z',
        fleet?v(10,45,'#ffffff',fleet.main,fleet.trim):v(10,45,'#e8fbff','#98ceef','#3d8bd0'),null);
      r(115,8,164,15,7,'#d6e6f4','#5c7fa9',2);
      for(let i=0;i<12;i++) r(130+11*i,12,8,6,2,'#617d96');
      both(()=>{
        r(48,37,44,13,6,'#990d27',ink,2.5);
        r(52,40,36,7,3,'#ff3c33');
        r(55,41,29,3,1,'#ffa16d');
      });
      r(145,33,104,14,6,'#a61631',ink,3);
      r(151,36,92,7,3,'#ff5b37');
      line('M154 37H231','#ffb48c',2);
      // Destination board and rear window
      r(44,55,306,137,18,'#213b5b',ink,5);
      r(50,61,294,125,14,v(60,188,'#446b93','#234977','#112b48','#17213a'),black,3);
      f('M52 104L117 63L180 63L58 182Q51 177 52 150Z','#95e6ff44');
      f('M198 63L216 63L95 184H76Z','#a5e6ff40');
      f('M277 63H324L202 184H155Z','#9fcfff1f');
      f('M332 100L342 90V121L280 184H247Z','#77d2ff2e');
      for(let i=0;i<6;i++){
        r(59+i*47,153,41,30,7,'#10182f');
        r(65+i*47,157,29,4,2,'#2a4765');
      }
      r(49,103,296,6,1,ink);
      r(49,138,296,5,1,ink);
      r(90,57,214,44,5,black,ink,3);
      label(fleet?.destination||fleet?.fallback||'500  EXPRESS',197,81,27,'#ffba27',198);
      both(()=>{
        line('M65 113V178','#425f7c',2);
        line('M74 65H85','#aacdde',2);
      });
      // Sweeping livery and fleet wordmark
      p('M33 183Q40 200 65 200H329Q354 200 361 183L363 261Q300 249 242 267Q142 296 31 288Z',
        u(33,360,'#bbd1e1',white,'#fbffff','#d3e5ed','#97b8d1'),null);
      f('M32 287Q130 265 213 262Q299 258 364 224L363 288L31 300Z',fleet?.main||'#078aca');
      f('M31 287Q216 273 360 233L361 241Q217 285 31 295Z',fleet?.stripe||'#22e7df');
      f('M32 300Q215 286 362 251L364 333H30Z',fleet?.trim||'#064387');
      f('M34 292Q219 278 363 242L363 247Q223 283 34 297Z',white);
      label(fleet?.operator||'CITY BUS',197,230,36,fleet?.trim||'#103e83',185,null,0,true);
      both(()=>{
        for(let i=0;i<3;i++){
          const x=61+i*11;
          p('M'+x+' 219l7 0l-7 19l-7 0Z',fleet?.main||(i===0?'#138cd9':'#0a4b9f'),null);
        }
      });
      // Recessed engine grille
      r(91,269,212,57,8,'#234d7c',ink,3);
      for(let j=0;j<5;j++){
        r(97,276+j*10,200,6,2,black);
        r(98,275+j*10,198,2,1,'#62a7d1');
      }
      r(23,327,348,31,7,chrome(327,31),ink,5);
      line('M38 333H355',white,3);
      plate(mid,327,113,28,(fleet?.region||'KA')+' 01  5000');
      both(()=>{
        r(42,258,38,70,9,ink,ink,3);
        for(let j=0;j<3;j++){
          const y=271+22*j;
          oval(61,y,14,10,['#ffc021','#ff2935','#ff2935'][j],black,2);
          oval(58,y-3,7,3,['#fff4a8','#ff9491','#ff9491'][j]);
        }
        r(44,339,55,10,3,'#ee2536',ink,2);
        line('M48 342H93','#ff8e81',2);
        r(111,328,17,33,4,'#253f5a',ink,3);
        r(114,333,4,21,2,'#7995aa');
      });
      // Edge highlights and corner trim
      line('M38 65L36 192L35 251','#8febff',4);
      line('M357 67L359 187L360 246','#275d96',4);
    }
    function scooter() {
      // Short wheelbase, kick stand, airbox and polished silencer.
      wheel(99,295,52,90);
      r(58,275,134,73,24,'#27354f',ink,5);
      r(69,304,112,48,17,steel,ink,4);
      r(86,311,78,49,6,ink,black,4);
      r(101,347,48,6,3,'#fa443f',black,2);
      r(157,306,44,44,14,chrome(306,44),ink,4);
      oval(180,342,19,12,'#bfdbec',ink,4);
      oval(180,342,12,7,black);
      both(()=>{
        // Floating round chrome mirrors
        line('M29 108L45 127L48 154',ink,10);
        line('M28 108L44 127L47 154','#c4e6eb',4);
        oval(25,93,21,21,chrome(72,42),ink,5);
        oval(25,93,16,16,v(78,108,'#a6ebff','#5684ae','#213962'),ink,2);
        line('M15 93Q17 84 25 83',white,3.5);
        r(9,142,78,14,6,'#547285',ink,4);
        r(24,136,35,33,11,'#653441',ink,4);
        line('M30 146L31 142H46','#dd8963',4);
        // Denim legs behind the broad panels
        p('M65 184L50 213L49 269H87L100 193Z',v(183,255,'#263861','#405883','#0f2046'),ink,5);
        p('M96 96Q74 94 61 111L40 139L25 155Q29 181 47 182Q58 183 68 173L95 142Z',
          v(99,179,'#458ff4','#1551db','#132d8d'),ink,5);
        f('M59 122Q69 105 80 107L52 149L41 145Z','#78c6ff');
        p('M42 134L52 121L75 141L64 154Z','#ffdc56',ink,2);
        line('M35 149L54 163','#0b1b6f',4);
      });
      // Cobalt varsity jacket and embroidered wings
      p('M70 114Q76 93 125 87Q174 93 180 114L174 180L182 212Q161 230 125 230Q89 230 68 212L76 180Z',
        u(68,182,'#11308e','#2159eb','#3884ff','#1957da','#0b2475'),ink,5);
      both(()=>{
        f('M75 127Q75 107 97 105L85 115L83 147L78 155Z','#699fff');
        f('M75 166L95 188L79 183L95 200L75 197Z','#0e3288');
        p('M85 140L118 145L116 160L97 158L93 153L107 153L89 150Z','#fff4bc',ink,2);
      });
      oval(mid,152,18,18,'#ffc030',ink,3);
      p('M125 139L129 147L139 148L132 155L133 165L125 160L117 165L118 155L111 148L121 147Z',white,ink,1.5);
      p('M72 191Q125 203 178 191L180 207Q125 220 70 207Z','#0d2567',ink,3);
      line('M78 199Q125 207 172 199','#ffcf30',4);
      // Knotted red scarf, rounded vintage helmet
      p('M90 94Q71 110 52 104L61 118L44 119Q72 131 95 109Z','#ff442b',ink,4);
      p('M87 85H163L163 107Q125 121 87 108Z',v(85,115,'#9d1e2b','#fc3422','#ff8847'),ink,4);
      p('M68 66Q63 6 125 5Q187 6 182 66L178 84Q172 101 125 101Q78 101 72 84Z',
        v(5,100,'#fff98c','#ffe21a','#ffb006','#e8790c'),ink,6);
      f('M149 11Q173 19 178 45Q182 78 160 84Q178 45 149 11Z','#f79100');
      p('M116 8Q125 6 134 8L135 87H115Z','#078e9f',ink,2);
      line('M125 10V83','#9ffff8',4);
      f('M76 49Q79 23 106 15L106 25Q90 32 84 46Z','#fffef1');
      oval(82,54,5,4,white);
      both(()=>{
        r(63,59,14,25,5,'#26364a',ink,3);
        oval(74,72,7,7,chrome(65,14),ink,3);
      });
      p('M75 79Q125 92 175 79L174 89Q125 108 76 89Z',ink,ink,3);
      line('M82 84Q125 95 168 84','#677f9a',3);
      // Two bulbous enamel side covers and saddle
      p('M66 220Q29 234 29 287Q29 323 60 327L88 321Q125 342 162 321L190 327Q221 323 221 287Q221 234 184 220Z',
        u(28,222,'#008c9a','#26f3d7','#04bcb6','#55fff0','#02b1b6','#12d9bf','#006983'),ink,6);
      both(()=>{
        f('M36 281Q39 248 65 239L74 243Q50 256 48 282Z','#adfff4');
        f('M34 292Q41 311 78 305L81 318Q42 335 34 292Z','#00788a');
        p('M49 252Q56 245 63 251Q69 258 66 280Q62 296 49 291Q41 285 43 272Z',chrome(250,40),ink,3);
        r(48,257,14,28,7,v(257,285,'#ffed67','#ff7b01'),ink,2);
        r(50,260,6,12,3,white);
        line('M41 309Q54 315 72 309',white,3);
      });
      p('M79 227H171L180 306Q180 341 125 341Q70 341 70 306Z',v(232,339,'#007e8d','#00c9bb','#4bfee1','#008d9e'),ink,4);
      p('M59 221Q59 203 84 202Q125 198 166 202Q191 203 191 221L186 235Q125 249 64 235Z',
        v(200,240,'#ea955e','#904331','#552235'),ink,5);
      line('M69 214Q125 205 181 214','#ffd793',3);
      line('M61 229Q125 248 189 229',ink,12);
      line('M61 229Q125 248 189 229','#bfdbe6',6);
      line('M67 228Q125 243 183 228',white,2);
      r(90,246,70,40,15,chrome(246,40),ink,4);
      r(95,250,60,29,11,v(250,279,'#ff7369','#fe152d','#ac0f2b'),ink,3);
      r(103,254,38,6,3,'#ffdbc1');
      plate(mid,291,94,27,'MH 02  808');
      line('M106 326Q125 330 144 326','#80ffeb',3);
    }
    function erickshaw() {
      // Independent exposed wheels, rear axle and springs.
      r(35,319,266,31,9,'#243456',ink,5);
      r(135,323,66,35,12,steel,ink,5);
      both(()=>{
        wheel(26,281,48,104);
        r(20,300,60,62,4,'#1d2944',ink,4);
        line('M26 355H73','#495674',3);
        r(82,296,14,68,6,steel,ink,3);
        for(let i=327;i<352;i+=8) line('M79 '+i+'l20 -5','#ef9b33',4);
      });
      // Open cabin. The space between the front screen and the canopy stays clear.
      p('M76 46H260L266 174H70Z',v(55,170,'#345c8b','#8dcfe0','#aaf9fd'),ink,5);
      f('M78 126L132 58H165L76 157Z','#d5ffff7d');
      f('M194 150L253 83L256 105L219 151Z','#d5ffff6b');
      both(()=>{
        line('M53 132L35 137L25 114',ink,8);
        r(13,92,23,35,9,'#235a86',ink,4);
        line('M19 112V101L26 99','#7bcdc8',3);
        line('M74 61L68 175',ink,12);
        line('M74 61L68 175','#208eb3',6);
        // Roll cage, handrails and mounting collars
        p('M36 39L54 39L44 216H27Z',
          u(30,52,'#056b9e','#60eeff','#00adf5','#1057a7'),ink,4);
        line('M40 65L32 204','#c5ffff',3);
        r(32,71,23,12,2,chrome(71,12),ink,2);
        r(25,177,24,17,3,chrome(177,17),ink,3);
        p('M40 61L98 61L51 102L52 88L72 68H40Z','#034176',ink,3);
        r(38,148,55,10,4,chrome(148,10),ink,3);
      });
      // Driver ahead of the bench
      r(152,100,32,41,6,'#aa613c',ink,4);
      oval(168,97,26,29,'#c17b49',ink,4);
      p('M142 105Q129 90 140 79Q133 66 159 69Q169 57 187 72Q202 76 194 98L185 109L173 103L165 109L154 102Z',
        v(67,111,'#384660','#101529'),ink,4);
      line('M145 83Q145 75 165 75','#59698a',3);
      p('M112 159Q111 130 152 123Q168 133 184 123Q225 130 224 159Z','#ffbc0c',ink,4);
      line('M144 129L168 139L192 129','#fe7c06',4);
      // Split padded seat back with contrast piping and armrests.
      r(49,146,238,79,13,'#2e2543',ink,5);
      r(57,152,222,61,9,v(152,213,'#ffab77','#f0443a','#9d153b'),ink,3);
      for(let i=72;i<280;i+=24) {
        line('M'+i+' 157v46','#8e1936',3);
        line('M'+(i+3)+' 159v39','#ff8061',2);
      }
      line('M62 158H274','#ffebbe',3);
      r(44,199,248,24,9,'#371f38',ink,4);
      r(51,201,234,9,4,'#a22b39');
      both(()=>{
        r(26,188,38,41,8,'#343552',ink,3);
        r(30,191,31,9,4,'#586486');
      });
      // Rigid folded roof and scalloped sunshade
      p('M6 39L37 12Q48 5 75 5H261Q288 5 299 12L330 39V56H6Z',
        v(5,56,'#ff9981','#ff3a28','#b60a37'),ink,6);
      both(()=>{
        f('M19 36L46 14Q62 9 90 10L82 14L49 19Z','#ffd8b1');
        line('M83 12L67 34','#bd152f',4);
        line('M89 12L74 33','#ff9877',3);
        line('M136 11L131 32','#c5222f',3);
      });
      r(5,37,326,20,6,v(37,57,'#ff5d40','#c80935'),ink,4);
      line('M11 42H324','#ffb180',3);
      for(let i=0;i<9;i++){
        const x=8+35.5*i;
        p('M'+x+' 54h35.5q-1 13 -17.75 13t-17.75 -13Z',i%2?'#ffcd25':'#ff4935',ink,2.5);
      }
      r(120,32,96,24,6,ink,ink,2);
      label('E–RIDE',168,45,18,'#b6ff5d',81);
      // Battery box and wide bright-blue flared mudguards
      r(25,213,286,106,8,u(25,311,'#0676bd','#4feaff','#029bdf','#00c5fb','#055ab3'),ink,5);
      both(()=>{
        p('M11 271L21 238H78L93 272L89 307H12Z',v(238,307,'#64f7ff','#00b4ff','#0665c7'),ink,4);
        line('M16 272H86','#96f9ff',3);
        r(24,271,54,36,6,steel,ink,4);
        r(28,275,46,16,4,v(275,291,'#ff8671','#ec0924'),ink,2);
        r(32,278,27,4,2,'#ffd3ad');
        r(28,293,24,10,2,'#ffac0a',ink,2);
        r(54,293,19,10,2,white,ink,2);
        p('M45 218H103L99 229H45Z','#feee6d',ink,2);
      });
      r(13,310,310,23,8,chrome(310,23),ink,5);
      both(()=>{
        r(50,308,25,29,6,ink);
        r(56,313,6,18,3,steel);
      });
      // Rear-mounted spare with a painted electric-bolt hub
      oval(168,234,75,73,black,ink,5);
      oval(168,230,72,71,v(159,301,'#506783','#26334a','#11162b'),black,4);
      c.save(); c.translate(168,230);
      for(let i=0;i<24;i++){
        line('M-7 -69L0 -62L7 -68',ink,3);
        c.rotate(Math.PI/12);
      }
      c.restore();
      oval(168,230,51,51,chrome(179,102),black,4);
      oval(168,230,40,40,'#0a4e81',ink,4);
      oval(168,230,33,33,v(197,263,'#17cbf7','#0782ce'),ink,3);
      p('M169 201L186 201L173 224L190 224L153 259L162 237L146 237Z','#ffe028',ink,3);
      r(106,306,124,30,4,'#08764a',ink,3);
      label('DL  1ER  1212',168,322,18,'#fff892',109);
    }
    if(kind==='auto') auto();
    else if(kind==='bike') bike();
    else if(kind==='scooter') scooter();
    else if(kind==='erickshaw') erickshaw();
    else bus();
    return canvas;
  }
  // Keep one low-resolution traffic version per active city/corridor.
  const traffic={};
  window.vehicleSprite = (kind,fleet=null) => {
    if(fleet&&(kind==='auto'||kind==='bus')){
      if(traffic[kind]?.fleet!==fleet)traffic[kind]={fleet,sprite:build(kind,fleet)};
      return traffic[kind].sprite
    }
    if(kind==='car')return stuntCarSprite(0);
    if(!Object.hasOwn(sizes,kind)) kind='auto';
    if(!cache.has(kind)) cache.set(kind,build(kind));
    return cache.get(kind);
  };
})();
