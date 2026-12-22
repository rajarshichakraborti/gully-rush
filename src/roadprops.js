// Road furniture, traffic and plants. Cache the original art at double resolution.
(() => {
  'use strict';
  const dimensions={cone:[160,187],barrier:[360,200],taxi:[350,248],truck:[342,405],warning:[166,315],tree:[400,427],blossom:[400,427],palm:[420,537]};
  const sprites=new Map();
  window.roadSprite = (kind,city) => {
    const fleet=city&&(kind==='taxi'||kind==='truck')?window.RushFleet?.(city):null;
    const key=fleet?kind+fleet.region:kind;
    if(sprites.has(key)) return sprites.get(key);
    const [w,h]=dimensions[kind], canvas=document.createElement('canvas');
    canvas.width=w*2; canvas.height=h*2;
    const c=canvas.getContext('2d'); c.scale(2,2); c.lineJoin=c.lineCap='round';
    const ink='#111c3a', white='#fffdef', chrome='#b9d6ea', red='#f63028', gold='#ffd937';
    function draw(q,col,stroke,t=3) {
      if(col){c.fillStyle=col; c.fill(q);}
      if(stroke){c.strokeStyle=stroke; c.lineWidth=t;c.stroke(q);}
    }
    function p(d,col,b,t) {draw(new Path2D(d),col,b,t);}
    function r(x,y,a,b,s,col,br,t) { const q=new Path2D(); q.roundRect(x,y,a,b,s); draw(q,col,br,t); }
    function o(x,y,a,b,col,br,t) { const q=new Path2D();q.ellipse(x,y,a,b,0,0,Math.PI*2);draw(q,col,br,t); }
    function g(x,y,u,v,...colors) {
      const grad=c.createLinearGradient(x,y,u,v); colors.forEach((col,i)=>grad.addColorStop(i/(colors.length-1),col));return grad;
    }
    const both=fn=>{fn();c.save();c.translate(w,0);c.scale(-1,1);fn();c.restore();};
    function label(msg,x,y,width,size,col,outline) {
      c.save();c.font='900 '+size+'px "Arial Black",Arial,sans-serif'; c.textBaseline='middle'; c.textAlign='center';
      c.translate(x,y);c.scale(width/c.measureText(msg).width,1);
      if(outline){c.strokeStyle=outline;c.lineWidth=4;c.strokeText(msg,0,0);}
      c.fillStyle=col;c.fillText(msg,0,0);c.restore();
    }
    function cone(){
      p('M22 133H138L156 153V175Q156 183 147 183H13Q4 183 4 175V153Z','#46506a',ink,6);
      r(7,157,146,15,4,'#262342');r(12,149,136,12,5,'#ff7832');
      const shell=new Path2D('M23 145L64 11Q66 4 80 4T96 11L137 145Q137 161 80 161T23 145Z');
      draw(shell,g(22,0,129,0,'#ec3b0a','#ff8318','#ff5717','#d32615'));
      c.save();c.clip(shell);
      p('M34 43Q80 51 126 43V70Q80 79 34 70ZM20 95Q80 108 140 95V125Q80 139 20 125Z',g(35,0,126,0,'#d6ecff','#ffffff','#fff8da','#9cb4d4'));
      p('M70 11L33 146L49 148L77 12Z','#ffec9077');
      p('M86 8L107 149L135 150L98 9Z','#9c153533');
      c.restore();draw(shell,null,ink,6);o(80,10,11,3,'#ab2c26');
    }
    function barrier(){
      both(()=>{
        r(43,28,32,158,6,'#52617c',ink,5);r(46,57,9,120,2,chrome);
        r(19,176,80,20,5,'#34405e',ink,6);r(23,179,72,5,2,chrome);
        o(59,27,23,23,'#ff980d',ink,6);o(59,25,16,16,g(59,10,59,43,white,'#ffe129','#ff9900'));o(53,20,6,5,white);
      });
      for(const [y,hh] of [[53,53],[116,43]]){
        const board=new Path2D();board.roundRect(4,y,352,hh,6);
        draw(board,white); c.save();c.clip(board);
        for(let x=-55;x<360;x+=76) p('M'+x+' '+(y+hh)+'l37 -'+hh+'h38l-37 '+hh+'Z',red);
        r(4,y+hh-11,352,12,0,'#38346638');r(4,y,352,7,0,'#fff9c758');
        c.restore();draw(board,null,ink,6);
        both(()=>o(59,y+hh/2,5,5,chrome,ink,2));
      }
    }
    function warning(){
      r(74,94,18,220,1,'#60728f',ink,3);r(76,142,6,169,0,chrome);r(74,219,18,42,0,'#283555');
      p('M73 10Q83 -3 93 10L161 132Q166 146 151 146H15Q0 146 5 132Z','#ed2e27',ink,5);
      p('M83 27L140 129H26Z',white);
      o(90,60,8,8,ink);
      p('M84 72L68 87L57 118M67 87L86 100L82 118',null,ink,9);
      p('M76 73L62 71L57 87M83 73L89 88L78 95',null,ink,5);
      p('M46 78L111 117',null,ink,4);
      p('M94 121L102 110L110 107L117 113L121 121Z',ink);
    }
    function taxi(){
      const whiteCab=city==='Bengaluru'||city==='Delhi';
      both(()=>{
        r(39,180,53,64,13,'#202035',ink,5);r(46,201,9,35,3,'#3e4463');
        p('M49 112L13 109Q0 104 5 88Q13 82 34 88L42 101L55 100Z','#fac01a',ink,4);
      });
      p('M128 43L137 11Q139 4 146 4H204Q211 4 213 11L222 43Z',gold,ink,5);
      label('TAXI',175,22,62,24,ink);
      p('M26 136Q29 116 43 103L69 48Q74 32 97 31Q175 26 253 31Q276 32 281 48L307 103Q321 116 324 136L322 204Q318 224 302 224H48Q31 222 28 204Z',whiteCab?g(0,42,0,216,'#fffefa','#dae4f2','#95acbf'):g(0,42,0,216,'#ffdd22','#ffaf0c','#dc6811'),ink,6);
      p('M62 105L83 51Q85 45 95 45Q176 40 255 45Q265 45 267 51L288 105Z',g(0,43,0,112,'#2a4667','#489abb'),ink,6);
      p('M90 51L78 85L131 49ZM151 49L99 100H125L176 49ZM259 52L273 89L207 49Z','#a1f2f74d');
      both(()=>{r(104,80,45,25,10,'#213857');p('M76 49Q80 37 108 37H149',null,'#fff9a6',4);});
      p('M24 138Q26 117 45 111H305Q324 117 326 138V204Q320 218 310 218H40Q30 218 24 204Z',whiteCab?g(0,111,0,210,'#e1edfa','#fdfdf7','#8eabca'):g(0,111,0,210,'#526784','#23304b','#161b34'),ink,5);
      if(whiteCab){
        r(28,128,294,12,2,city==='Delhi'?'#20894e':'#f5b619');
        r(34,128,280,3,1,'#fffff7')
      }else p('M40 132H310L290 139H60Z','#849dbc');
      p('M114 148L126 189H224L236 148Z','#10192d');
      r(136,157,78,24,4,gold,ink,2);label((fleet?.region||'MH')+' 01 7157',175,170,62,12,ink);
      both(()=>{
        r(35,143,60,44,11,'#ac1e32',ink,4);r(40,148,49,15,4,'#ff5840');r(40,166,49,7,2,'#ffbd32');r(47,151,29,5,2,'#fff5cb');
      });
      r(24,195,302,23,9,g(0,196,0,216,'#f8fffa','#8597af','#3a4462'),ink,4);
      both(()=>r(77,191,29,31,4,'#2f3953',ink,3));o(175,127,12,8,chrome,ink,3);
    }
    function truck(){
      both(()=>{
        r(30,296,66,105,10,'#242942',ink,6);r(38,363,8,30,3,'#494d69');r(71,363,9,30,3,'#494d69');
        r(4,78,23,51,8,'#2c4e72',ink,5);r(16,89,24,9,2,ink);
      });
      r(18,5,306,350,12,'#b83930',ink,7);
      r(26,15,290,291,8,g(0,10,0,280,'#078f9e','#004b74'),ink,4);
      for(let y=79;y<257;y+=41) r(41,y,260,38,1,'#e25a29',ink,2);
      both(()=>{
        r(31,21,18,270,2,'#f79216',ink,3);r(33,22,5,269,1,gold);
        for(let y=40;y<286;y+=28) o(40,y,4,4,'#fff8ba');
        r(51,77,23,168,1,'#123d64',ink,2);
        for(let y=100;y<230;y+=40) {
          o(62,y,9,15,'#13cdaa');o(62,y,6,7,white);o(62,y,3,4,red);
        }
      });
      r(52,23,238,50,6,fleet?.trim||'#ea4933',gold,4);
      const name={Bengaluru:'ಕರ್ನಾಟಕ',Kolkata:'বাংলা',Mumbai:'महाराष्ट्र',Delhi:'दिल्ली'}[city];
      label(name||'GOODS CARRIER',171,50,name?165:215,32,white,ink);
      r(77,83,188,153,6,'#f4c139',ink,4);
      r(82,87,178,144,4,'#066b78',white,3);
      label('HORN',171,131,154,48,'#fff6b0',ink);
      label('OK',171,193,107,61,gold,ink);
      both(()=>{o(100,193,12,12,'#f45437',white,3);o(100,193,4,4,gold);});
      r(50,246,242,43,3,'#164478',gold,3);label('PLEASE',171,269,152,36,white,ink);
      r(18,300,306,42,4,'#384667',ink,4);
      r(126,305,90,30,2,gold,ink,3);label((fleet?.region||'KA')+' 05 8823',171,322,79,18,ink);
      both(()=>{
        r(27,308,71,25,4,'#fa272d',ink,4);r(31,312,35,7,2,'#ff9481');r(70,310,25,20,3,'#ffb619');
        r(13,339,162,24,4,'#459da6',ink,4);
        for(let x=18;x<150;x+=32) p('M'+x+' 343l13 16h16l-13 -16Z',white);
      });
    }
    function tree(){
      p('M162 425Q193 373 176 304L72 218L86 198L184 267L176 107H201L213 274L304 203L337 214L226 314Q221 383 246 425Z','#653c3d','#382844',4);
      p('M173 422L188 364L185 298L107 236L194 290L206 376L205 422Z','#b0693a');
      p('M192 284L214 281L312 211L227 312L218 367Z','#452c44');
      let seed=79;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
      function clump(x,y,size,base,light,shine){
        c.save();c.translate(x,y);c.scale(size,size);
        const petal='M-81 20Q-102 -10 -77 -27Q-71 -60 -45 -56Q-18 -90 19 -71Q61 -80 66 -41Q111 -29 85 18Q87 59 47 56Q16 88 -18 63Q-51 76 -58 50Q-94 55 -81 20Z';
        p(petal,base,'#15564c',3);
        p('M-83 4Q-98 -14 -74 -29Q-67 -58 -44 -52Q-16 -85 18 -66Q54 -76 63 -35Q84 -33 87 -15Q69 -26 57 -7Q28 -19 19 3Q-7 -4 -22 24Q-43 5 -61 19Q-66 2 -83 4Z',light);
        p('M-74 -24Q-63 -57 -42 -48Q-13 -82 16 -63Q-4 -63 -11 -43Q-40 -44 -44 -25Q-57 -38 -74 -24Z',shine);
        for(let j=0;j<10;j++){
          const lx=rand()*118-65,ly=rand()*79-52;
          c.save();c.translate(lx,ly);c.rotate(rand()-.65);p('M-11 0Q-6 -10 11 0Q1 7 -11 0Z',j%2?light:shine);c.restore();
        }
        c.restore();
      }
      const low=kind==='blossom'?['#914556','#bf5561','#f98790']:['#136450','#248357','#58a640'], mid=kind==='blossom'?['#ad495c','#ec7c92','#f8b3a2']:['#157a52','#54a941','#87c943'], high=kind==='blossom'?['#c15b73','#ffa0aa','#ffe0c9']:['#328942','#8dcf38','#c2eb4d'];
      clump(181,216,1.1,...low);clump(314,186,.89,...low);clump(78,177,.82,...mid);
      clump(273,110,1.08,...mid);clump(179,155,1.12,...mid);
      clump(192,79,1,...high);clump(94,104,.84,...high);
    }
    function palm(){
      p('M182 535Q224 320 193 133L213 124Q242 333 231 535Z','#955141','#473042',4);
      p('M191 533Q226 328 199 153Q233 312 208 534Z','#df944b');
      for(let k=0;k<12;k++){
        const t=k/12,y=184+333*t,x=211+11*Math.sin(t*Math.PI)-4*t;
        c.save();c.translate(x,y);c.scale(.5+t*.5,1);
        p('M-19 -5L15 7L16 0L-20 -11Z','#764042'); p('M-16 -4L6 4L-16 0Z','#ffbb5a');c.restore();
      }
      function leaf(x,y,flip,rot,sw,sh,base,lit){
        c.save();c.translate(x,y);c.rotate(rot);c.scale(flip*sw,sh);
        p('M0 0Q55 -98 139 -55Q181 -29 205 25L177 6L148 -6L143 -20L142 -4L122 -9L110 -26L111 -9L94 -12L87 -33L84 -10L64 -8L60 -23L56 -7L33 -10L21 1Z',base,'#175950',2.5);
        p('M0 0Q77 -125 177 -13Q137 -53 93 -41Q50 -44 0 0Z',lit);
        p('M10 -7Q103 -77 188 5Q104 -64 10 -7Z','#bfeb58');
        c.restore();
      }
      leaf(201,137,-1,.06,.95,1,'#1c8454','#73c539');
      leaf(201,137,1,-.8,.71,.94,'#1a804f','#89c839');
      leaf(201,137,-1,.83,.78,.95,'#249040','#9ad13e');
      leaf(201,137,1,-.15,1.02,1,'#15865a','#65c638');
      leaf(201,137,-1,-.45,.98,.94,'#187556','#59ad3a');
      leaf(201,137,1,.39,.96,1,'#14704f','#48b344');
      leaf(201,137,-1,-.99,.8,.8,'#156952','#419c3e');
      leaf(201,137,1,.99,.87,1,'#228141','#78bc3d');
      o(201,146,15,16,'#694238','#364132');o(215,141,10,13,'#a06633','#364132');o(190,138,12,12,'#ca883e','#364132');
    }
    ({cone,barrier,warning,taxi,truck,tree,palm,blossom:tree})[kind]();
    sprites.set(key,canvas);return canvas;
  };
})();
