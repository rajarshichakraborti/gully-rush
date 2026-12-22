/* Rear-facing garage bikes. Keep the shared mirrors, grips, legs and riding pose. */
(() => {
  'use strict';
  const cache = new Map();
  const ink = '#101933', dark = '#090f22', white = '#fffef3', metal = '#607895';
  const liveries = {
    delivery: { helmet:['#ffb940','#ff651a','#bb1728'], suit:['#3ee4be','#01867e','#03445a'], trim:'#fff0ce', plate:'KA 02  808' },
    electric: { helmet:['#789bbd','#293464','#101530'], suit:['#b980ff','#553bd5','#1f2156'], trim:'#55ffdc', plate:'KA 05  035' },
    rapido:   { helmet:['#fff373','#ffcd0a','#ed8303'], suit:['#fff575','#ffbf06','#e57404'], trim:'#20283a', plate:'KA 01  101' },
    splendor: { helmet:['#7b879d','#283352','#0a1223'], suit:['#9ee9ff','#3595e6','#27478e'], trim:'#f5f9ff', plate:'KA 03  100' }
  };
  function build(kind, base) {
    const paint = liveries[kind], ev = kind === 'electric', taxi = kind === 'rapido';
    const classic = kind === 'splendor', courier = kind === 'delivery';
    const image = document.createElement('canvas');
    image.width = base.width; image.height = base.height;
    const c = image.getContext('2d');
    c.drawImage(base, 0, 0);
    c.scale(image.width/256, image.height/398);
    c.lineCap = c.lineJoin = 'round';
    function grad(x,y,X,Y,colors) {
      const g = c.createLinearGradient(x,y,X,Y);
      colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
      return g;
    }
    const v = (a,b,...colors) => grad(0,a,0,b,colors);
    const u = (a,b,...colors) => grad(a,0,b,0,colors);
    const chrome = (y,h) => v(y,y+h,'#9fbbd7',white,'#90a1b4','#445672','#adc5d8');
    function draw(shape, fill, edge, width) {
      if (fill) { c.fillStyle = fill; c.fill(shape); }
      if (edge && width) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(shape); }
    }
    const p = (d,fill,edge=ink,width=3) => draw(new Path2D(d),fill,edge,width);
    const f = (d,color) => p(d,color,null);
    const l = (d,color=ink,width=3) => p(d,null,color,width);
    function box(x,y,w,h,r,fill,edge=null,width=3) {
      const s = new Path2D(); s.roundRect(x,y,w,h,r); draw(s,fill,edge,width);
    }
    function dot(x,y,rx,ry,fill,edge=null,width=3) {
      const s = new Path2D(); s.ellipse(x,y,rx,ry,0,0,Math.PI*2); draw(s,fill,edge,width);
    }
    function pair(fn) {
      fn(); c.save(); c.translate(256,0); c.scale(-1,1); fn(); c.restore();
    }
    function type(word,x,y,size,col,width) {
      c.fillStyle=col; c.textAlign='center'; c.textBaseline='middle';
      c.font='900 '+size+'px "Arial Black", "Helvetica Neue", Arial, sans-serif';
      c.fillText(word,x,y,width);
    }
    function plate(y) {
      box(79,y,98,25,4,ev?'#0b885f':taxi?'#ffd21c':'#f5f7ed',ink,3);
      box(82,y+4,5,17,1,'#2169b7');
      type(paint.plate,131,y+13,17,ev?white:ink,83);
    }
    // Erase the racing tail, exhaust and tyre before drawing each bike's running gear.
    c.clearRect(0,299,256,100);
    c.clearRect(78,199,100,102);
    c.clearRect(29,208,198,50);
    c.clearRect(159,258,48,43);
    c.clearRect(84,189,88,20);
    const tw = ev?78:classic?43:taxi?52:58, tx = 128-tw/2;
    box(tx,270,tw,123,12,u(tx,tx+tw,'#212d41','#45506b','#232d43','#12192f',dark),dark,5);
    for(let i=322;i<387;i+=ev?16:12) {
      pair(()=>{
        l('M'+(tx+4)+' '+i+'l'+(tw*.28)+' 6',dark,3.5);
        if(ev) l('M'+(tx+4)+' '+(i-4)+'l'+(tw*.28)+' 6','#687899',1.5);
      });
    }
    if (ev) {
      // Battery, single-sided swingarm and a wide, exhaust-free tail.
      box(79,226,98,77,11,v(227,301,'#385278','#161a36'),ink,5);
      pair(()=>{
        p('M70 240L91 229L102 271L93 343L75 333L80 277Z',
          u(70,102,'#7389ad','#3a4770','#15203b'),ink,4);
        p('M76 248L86 244L95 268L84 265Z','#08eac7',ink,2);
        l('M84 277L81 316','#86b9de',4);
        dot(86,331,12,12,'#151e39',dark,4);
        dot(86,331,7,7,'#21f0d4',ink,2);
        dot(86,331,3.5,3.5,ink);
      });
      p('M89 260H167L151 310H105Z',v(256,311,'#637799','#171c3f'),ink,4);
      box(108,297,40,6,3,'#f5315f',ink,2);
    } else {
      box(78,232,100,70,12,v(230,300,'#4b617f','#14213d'),ink,5);
      pair(()=>{
        const x = classic?88:82;
        box(x-3,245,17,94,7,u(x-3,x+14,'#6f8398',white,'#6c839f',ink),ink,3);
        for(let i=263;i<311;i+=9)l('M'+(x-4)+' '+i+'l20 -5',classic?'#b6d3e7':taxi?'#ffb713':'#fe5d23',4.5);
        dot(x+6,330,11,12,metal,ink,4);
        dot(x+6,330,5,5,'#d5e8fa');
      });
      const end = classic?351:332;
      p('M164 278L177 251L194 256L202 '+end+'H164Z',u(164,203,'#596d89','#c6d6e3',white,'#7191a7','#425573'),ink,4);
      if (!classic) box(171,276,22,37,4,'#1c2741',ink,2);
      dot(183,end,19,15,chrome(end-15,30),ink,4);
      dot(183,end,12,10,dark,'#596982',3);
      p('M91 241H165L158 322L98 322Z',v(243,320,'#445672','#1d2941',ink),dark,4);
      box(110,307,36,7,2,'#f13838',dark,2);
    }
    pair(()=>{
      // Rider's knees, denim cuffs, boots and heel stripes.
      p('M75 183L96 202L79 262L47 261L45 211Q46 192 75 183Z',v(185,262,'#538ac2','#294575','#101735'),ink,4);
      f('M51 206L68 194L58 214L49 229Z','#6ba6d7');
      l('M48 232L64 243L50 240',ink,2);
      p('M44 247L75 249L83 278Q86 288 74 293L47 292Q38 290 40 273Z','#263957',ink,5);
      p('M42 273Q48 279 81 276L84 287Q77 297 45 292Q37 289 42 273Z',white,ink,4);
      l('M48 263L73 266',ev?paint.trim:taxi?'#ffcb12':courier?'#ff6c2f':'#aed3e7',6);
    });

    // Repaint the rider while retaining the underlying hand and shoulder positions.
    const [light,main,shade] = paint.suit;
    pair(()=>{
      p('M93 88Q71 90 58 101L30 139Q18 119 10 125L5 146Q2 156 11 165L32 175Q45 181 54 168L88 135Z',
        v(94,173,light,main,shade),ink,5);
      f('M72 100L42 142L54 146L78 113Z',light);
      p('M40 122L52 106L79 123L66 142Z',paint.trim,ink,2.5);
      p('M17 157L28 141L43 137L56 156L46 171L31 174Z',ev?'#dceefe':'#405573',ink,3);
      f('M28 155L33 146L42 143L47 151Z',ev?'#77ffed':'#8397aa');
    });
    p('M74 103Q88 81 128 81Q168 81 182 103L186 139L172 181L172 210Q128 221 84 210L84 181L70 139Z',
      u(70,186,shade,main,light,main,shade),ink,5);
    pair(()=>{
      f('M74 139L93 160L100 195L86 191Z',shade);
      f('M79 109L94 101L112 109L90 111L80 134Z',light);
    });
    p('M84 189Q128 196 172 189L174 210Q128 217 82 210Z',ink,ink,4);
    l('M92 199Q128 204 164 199',ev?paint.trim:'#556686',4);
    if (ev) {
      pair(()=>{
        p('M71 126L74 103L94 94L119 116L108 135L89 125L88 149Z',
          v(94,144,white,'#c7dafd','#8974ef'),ink,3);
        p('M84 146L124 164L128 182L91 163Z',paint.trim,ink,2);
        l('M78 112L91 103L109 117','#7d94d7',3);
      });
      p('M131 111H151L136 134H151L116 172L124 146H110Z','#69fff2',ink,4);
      l('M133 116L120 138',white,3);
    } else if (taxi) {
      p('M76 121L89 112Q128 120 167 112L180 121L173 159Q128 166 83 159Z',ink);
      type('TAXI',128,138,32,'#ffdd15',82);
      pair(()=>l('M91 171L124 177',ink,5));
      for (let i=0;i<8;i++)box(92+i*9,181+(i%2)*6,9,6,0,ink);
    } else if(classic) {
      // Woven check shirt, diagonal leather satchel strap.
      for(let i=0;i<5;i++) {
        l('M'+(91+i*18)+' 106v83','#194d9299',5);
        l('M'+(95+i*18)+' 106v83','#e6fcff99',2);
        l('M86 '+(115+i*16)+'q42 9 84 0','#174d96aa',5);
        l('M86 '+(118+i*16)+'q42 9 84 0','#eafaffbb',2);
      }
      p('M79 99L95 93L173 184L165 202Z','#713730',ink,4);
      l('M88 102L165 193','#cf8051',4);
      p('M111 144L126 131L140 147L125 160Z','#efb054',ink,3);
      p('M118 144L125 138L132 146L125 152Z',ink,null);
      box(143,176,49,53,8,v(178,227,'#c46b36','#763127'),ink,4);
      box(144,177,47,25,6,'#bf693f',ink,3);
      box(162,195,10,13,2,'#ffd874',ink,2);
    }
    // Helmet shell and markings.
    box(92,75,72,36,12,'#303d57',ink,4);
    p('M71 63Q64 6 128 5Q192 6 185 63L178 87Q175 100 128 102Q81 100 78 87Z',v(6,99,...paint.helmet),ink,6);
    if (taxi) {
      p('M75 51Q128 60 181 51L178 74Q128 82 78 74Z','#ffeb5c',ink,2);
      for(let i=0;i<10;i++) {
        const y=54+4*Math.sin(i*Math.PI/9);
        box(78+i*10,y+(i%2)*10,10,10,1,ink);
      }
      l('M98 86Q128 91 158 86',ink,5);
    } else if(ev) {
      p('M114 8L142 8L132 40L128 67L120 36Z',paint.trim,ink,2);
      pair(()=>{
        p('M70 42L90 52L110 56L122 76L76 64Z','#dbeeff',ink,3);
        l('M79 55L104 63','#05c7bf',5);
        p('M79 73L120 83L112 91L84 85Z',paint.trim,ink,2);
      });
    } else if (classic) {
      pair(()=>{
        p('M75 52L113 64L121 77L78 64Z','#ef3438',ink,2);
        l('M80 43L110 56','#eaf8ff',4);
      });
      l('M87 85Q128 96 169 85','#7890ae',4);
    } else {
      p('M115 9Q128 5 141 9L138 75H118Z',white,ink,2);
      l('M128 11V65','#ff6625',6);
      p('M75 58Q128 73 181 58L176 76Q128 89 80 76Z',ink);
      box(115,64,26,18,4,metal,ink,3);
      box(120,68,16,9,2,ink);
    }
    f('M79 43Q86 16 113 14L101 28L91 31L85 43Z','#cdffff95');
    f('M86 32Q93 19 110 17L99 25Z',white);

    if (ev) {
      // Split tail unit with luminous chevrons.
      p('M52 203L91 193L128 207L165 193L204 203L187 237L152 266H104L69 237Z',
        v(193,264,'#91b1fe','#483ada','#232044'),ink,5);
      pair(()=>{
        p('M58 209L96 203L128 218V243L82 230Z','#162549',ink,3);
        p('M67 211L97 210L126 222V232L89 221Z','#ff2265',null);
        l('M79 214L98 214L124 224','#ffe9e9',3);
        p('M76 237L100 246L108 258L86 247Z',paint.trim,ink,2);
        p('M51 238L75 235L81 247L59 250Z','#ffac11',ink,4);
      });
      plate(265);
    } else if (classic) {
      // Flat two-up seat, tubular luggage carrier and box tail lamp.
      box(68,201,120,38,11,v(201,239,'#687897','#192039','#0e1327'),ink,5);
      box(61,214,134,24,8,chrome(214,24),ink,4);
      box(70,222,116,8,3,'#142038');
      pair(()=>{
        box(72,219,12,22,3,chrome(219,22),ink,2);
        box(40,245,53,10,3,metal,ink,3);
        box(35,236,37,28,6,ink,ink,3);
        box(39,240,29,20,4,v(240,260,'#ffe144','#ff5b00'),dark,2);
        box(43,243,17,4,2,'#fff493');
      });
      box(80,231,96,44,8,'#252f48',ink,5);
      box(87,237,82,30,5,v(237,267,'#ff9385','#fa2338','#a6062f'),ink,3);
      box(95,241,51,5,2,'#fff4cd');
      l('M94 258H162','#ff4755',3);
      plate(276);
    } else {
      // Pillion handhold and tail.
      box(60,199,136,33,12,v(199,232,'#60738d','#182139'),ink,5);
      l('M64 197L60 211Q128 236 196 211L192 197',ink,14);
      l('M64 197L60 211Q128 236 196 211L192 197',chrome(197,25),7);
      p('M67 218L128 227L189 218L169 264H87Z',taxi?'#ffc411':'#ef4721',ink,5);
      p('M77 231L128 239L179 231L162 256L128 261L94 256Z',ink,ink,3);
      p('M88 235L128 243L168 235L156 251L128 255L100 251Z','#ff2335',null);
      l('M101 241L128 247L155 241','#ffbfb7',4);
      pair(()=>{
        box(60,239,34,10,4,ink);
        dot(59,243,15,11,'#ff9712',ink,4);
        l('M52 240H61','#fff487',4);
      });
      plate(267);
    }
    if(courier) {
      // Ribbed insulated food box, reflective tape and a speeding cloche.
      p('M46 128L66 109H190L210 128L206 216L196 232H60L50 216Z',
        u(46,210,'#9f2033','#ff6127','#ff8630','#ed2f19','#921836'),ink,5);
      box(55,129,146,94,7,v(129,223,'#d92814','#ff762f','#f53d18'),ink,4);
      box(44,122,168,23,6,v(122,145,'#ffb13b','#ff5e18','#d52711'),ink,4);
      l('M55 128H196','#ffd87e',3);
      pair(()=>{
        box(61,132,13,85,3,'#25233c',ink,2);
        box(58,140,19,18,4,metal,ink,3);
        box(63,145,9,8,2,ink);
        box(58,199,19,14,3,'#ffdc43',ink,2);
      });
      box(79,205,98,8,2,'#ffe8a1');
      f('M106 187Q109 164 135 163Q157 164 161 187Z',white);
      dot(135,160,5,5,white);
      l('M98 193H167M91 174H104M85 183H98',white,5);
      l('M116 180Q119 173 127 172','#ffbc48',3);
    }
    return image;
  }
  window.bikeVariantSprite = function(variant) {
    if (cache.has(variant)) return cache.get(variant);
    const base = window.vehicleSprite('bike');
    if (!Object.hasOwn(liveries,variant)) return base;
    const image = build(variant,base);
    cache.set(variant,image);
    return image;
  };
})();
