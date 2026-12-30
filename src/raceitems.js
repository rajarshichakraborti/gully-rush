// Race props use the same bottom-centre anchor as the vehicle sprites.
// The two tokens float above the road. Their shadows are projected separately.
(() => {
  'use strict';
  const sizes = {bolt:[180,180], pulse:[180,180], hole:[324,120], pad:[336,160], ramp:[376,160], finish:[900,400], 'delivery-pick':[256,360], 'delivery-drop':[256,360]};
  const cache = new Map();
  window.raceItem = kind => {
    if (cache.has(kind)) return cache.get(kind);
    const [w,h] = sizes[kind], canvas = document.createElement('canvas');
    const resolution = kind === 'finish' ? 1.5 : 2;
    canvas.width = w * resolution; canvas.height = h * resolution;
    const c = canvas.getContext('2d');
    c.scale(resolution,resolution); c.lineJoin = c.lineCap = 'round';
    const ink='#111c3a', ivory='#fffde2';
    const paint = (path,fill,stroke,width=3) => {
      if (fill) { c.fillStyle=fill; c.fill(path); }
      if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(path); }
    };
    const p = (d,...args) => paint(new Path2D(d),...args);
    function box(x,y,width,height,radius,...args) {
      const path=new Path2D(); path.roundRect(x,y,width,height,radius); paint(path,...args);
    }
    function dot(x,y,r,...args) {
      const path=new Path2D(); path.arc(x,y,r,0,Math.PI*2); paint(path,...args);
    }
    function gradient(y1,y2,...colours) {
      const g=c.createLinearGradient(0,y1,0,y2);
      colours.forEach((col,i)=>g.addColorStop(i/(colours.length-1),col));return g;
    }
    function mirror(fn) {
      fn();c.save();c.translate(w,0);c.scale(-1,1);fn();c.restore();
    }
    function token(bolt) {
      const dark=bolt?'#12329b':'#4b148d',rim=bolt?'#6affff':'#ff9aff';
      // A faceted enamel badge, with a dark keyline to stand out against a light skyline.
      const rimPath='M80 8Q90 3 100 8L156 39Q166 45 166 57V122Q166 133 155 139L100 170Q90 176 80 170L25 139Q14 133 14 122V57Q14 45 24 39Z';
      p(rimPath,gradient(7,173,ivory,rim,dark),ink,7);
      p('M90 15L156 52V124L90 162L24 124V52Z',gradient(16,164,rim,bolt?'#0087ff':'#ae2cfd',dark),ivory,3);
      p('M90 25L148 57V117L90 151L32 117V57Z',gradient(26,141,dark,bolt?'#0051df':'#7612c9',bolt?'#05e1ff':'#ff48dd'),dark,4);
      p('M30 100L102 32L129 46L52 130L30 118Z','#ffffff28');
      if (bolt) {
        p('M91 22H133L101 73H135L56 158L78 101H46Z',dark,ink,6);
        p('M90 18H131L99 69H133L56 151L77 96H45Z',gradient(19,143,'#fffef0','#f2ffff','#84faff'),dark,4);
        p('M80 96H96L62 143Z','#48edff');
        p('M51 91L93 24H120',null,'white',4);
      } else {
        // Chrome air horn and three concentric sound strokes.
        p('M41 78H61L99 49V127L61 100H41Z',ivory,dark,6);
        box(38,76,25,26,6,gradient(76,102,'#ffffff','#ffe491','#ffa932'),ink,4);
        p('M65 81L92 63V113L65 96Z',gradient(69,111,'white',ivory,'#ffa3ef'));
        box(93,46,10,84,5,'#ffef82',dark,4);
        p('M116 75Q126 88 116 101M128 63Q149 87 128 113',null,dark,15);
        p('M116 75Q126 88 116 101M128 63Q149 87 128 113',null,ivory,8);
      }
      p('M33 26L38 40L52 44L38 48L33 63L29 48L15 44L29 40Z','white');
      dot(47,30,3,'white');
    }
    function pothole() {
      const outline='M22 58L54 39L48 29L94 25L116 12L150 17L176 10L227 21L240 17L279 31L273 42L305 57L285 75L251 77L232 98L184 96L150 109L115 97L78 101L69 84L35 79L42 70Z';
      p('M81 47L25 37L35 28L4 17M248 46L282 18L304 18L314 7M98 83L50 96L55 106L13 117M230 84L290 91L275 97L316 107',null,'#212235',6);
      p(outline,'#bb3926','#311e34',10);
      p(outline,gradient(12,109,'#ffd54a','#ff7122','#eb4711'),'#ffac32',4);
      p('M36 58L96 33L114 20L138 26L181 19L219 30L245 27L281 51L294 58L251 69L226 89L183 87L149 98L122 87L88 90L78 77L52 73L62 66Z',gradient(21,101,'#8a4a47','#33253a','#14182c'),'#522432',4);
      p('M51 59L89 50L106 38L126 43L139 35L191 32L224 46L248 44L285 61L234 70L224 81L179 80L149 93L119 83L91 85L83 69Z','#0b1120');
      p('M133 28L115 39L119 24M224 30L217 42L205 27M94 35L85 49L83 39','#321c29');
      p('M57 79L69 82L79 97L107 93M171 100L188 93L222 95M261 74L282 72L296 61',null,'#ffdf52',5);
      for(const [x,y,s] of [[11,71,8],[28,89,6],[76,11,7],[47,108,4],[221,111,5],[306,81,10],[262,103,6],[288,35,5],[191,6,4]]){
        c.save();c.translate(x,y);c.scale(s,s);
        p('M-1 0L-.45 -.65L.58 -.7L1 .11L.33 .64L-.64 .52Z','#59465a','#221e35',.36);
        p('M-1 0L-.45 -.65L.58 -.7L.27 -.12Z','#e89d5c');c.restore();
      }
    }
    function pad() {
      p('M63 4H273L332 148L325 157H11L4 148Z',gradient(4,157,'#00ffd1','#00bf75','#006d53'),ink,6);
      p('M68 10H268L321 146H15Z',gradient(10,146,'#006567','#00965c','#00555b'),'#baffb5',4);
      mirror(()=>{
        p('M77 13L29 142H44L87 13Z','#00fb92');
        p('M67 20L21 142',null,ivory,3);
      });
      for(let i=0;i<3;i++){
        c.save();c.translate(168,[17,50,93][i]);c.scale(.76+i*.12,.69+i*.155);
        p('M-107 29L0 0L107 29V50L0 23L-107 50Z',gradient(1,50,'#fffdda','#b8ff65','#68ff25'),'#004f4c',5);
        p('M-103 31L0 3L103 31',null,'white',5);
        c.restore();
      }
    }
    function ramp() {
      p('M59 5H317L372 145V156H4V145Z',gradient(5,150,'#ffcd1e','#ff6426','#a22727'),ink,6);
      p('M64 11H312L350 137H26Z',gradient(10,137,'#d83914','#fa5112','#ff8b0e'),'#ffec58',4);
      for(let y=20;y<=128;y+=13){
        let x=70-y*.267;
        p('M'+x+' '+y+'H'+(w-x),null,'#9e12264f',3);
      }
      mirror(()=>{
        p('M57 5H84L47 146H4Z','#fff0ad',ink,4);
        for(let i=0;i<4;i++) {
          const y=[9,33,63,102][i],x=59-y*.38,l=21+y*.127;
          p('M'+x+' '+y+'l'+l+' 1l-4 '+(10+i*2)+'l-'+(l+3)+' 3Z','#ff3020');
        }
        p('M90 14L59 133',null,'#ffcb35',5);
        box(12,145,46,9,3,'#ffe342');
      });
      for(let i=0;i<2;i++){
        c.save();c.translate(188,i?66:15);c.scale(i?1:.82,i?1:.78);
        p('M-102 37L0 0L102 37L112 69L0 33L-112 69Z','#76192c',ink,7);
        p('M-102 32L0 -3L102 32L112 64L0 27L-112 64Z',gradient(0,64,'#ffffdb','#ffe923','#ffc400'),'#af300c',4);
        p('M-105 42L-101 32L0 -3L101 32L105 42L0 8Z',ivory);
        c.restore();
      }
      box(62,145,252,9,1,ink);
      for(let x=74;x<309;x+=26)box(x,146,13,4,1,'#ffb535');
    }
    function finish() {
      mirror(()=>{
        box(29,61,47,328,6,'#273953',ink,7);
        box(34,66,8,311,3,'#a6c7df');
        for(let i=0;i<7;i++){
          const y=122+35*i;
          p('M43 '+y+'l25 16l-25 18',null,'#748fac',5);
          box(44,y+9,17,10,3,'#ffcd12');
        }
        box(10,331,86,63,9,gradient(331,394,'#8198ab','#254260'),ink,6);
        box(16,337,74,22,3,'#ffee88');
        for(let i=0;i<3;i++)p('M'+(17+24*i)+' 359l11-22h12l-11 22Z',ink);
        box(6,377,94,19,5,'#2a3650',ink,5);
      });
      box(4,23,892,108,12,'#ef4817',ink,8);
      box(10,27,880,95,8,'#ffc519');
      box(16,34,868,82,3,ink);
      for(let j=0;j<3;j++)for(let i=0;i<32;i++){
        if((i+j)%2===0)box(18+i*27,34+j*27,27,27,0,ivory);
      }
      p('M233 6H667L621 139H279Z',gradient(6,139,'#fff18a','#ffab00','#f0590d'),ink,8);
      p('M246 16H654L614 127H286Z',gradient(18,126,'#324567','#131d39'),ink,4);
      // Draw the headline as lettering so the board doesn't depend on installed fonts.
      const glyphs={
        F:'M0 0H51V16H19V31H45V47H19V75H0Z',
        I:'M0 0H20V75H0Z',
        N:'M0 0H19L40 40V0H58V75H39L18 35V75H0Z',
        S:'M0 10L9 0H54V16H20V28H45L55 38V64L44 75H0V58H35V46H10L0 35Z',
        H:'M0 0H19V29H39V0H58V75H39V46H19V75H0Z'
      };
      c.save();c.translate(311,33);c.transform(1,0,-.12,1,0,0);
      for(const [ch,advance] of [['F',58],['I',27],['N',65],['I',27],['S',62],['H',65]]){
        p(glyphs[ch],gradient(0,75,'white','#fffdf4','#ffdf67'));c.translate(advance,0);
      }
      c.restore();
      mirror(()=>{
        for(let x=32;x<=224;x+=32)dot(x,19,6,'#fff7bb',ink,2);
        p('M268 30L289 60L285 90Z','#ff8727');
      });
    }
    function delivery(pick){
      const accent=pick?'#5bffb8':'#ffd064',dark=pick?'#075448':'#79501b';
      // Fixed roadside board; shape and text distinguish it without colour.
      box(109,142,38,210,6,'#ced9db',ink,5);
      box(94,328,68,25,5,'#454f60',ink,5);
      box(8,9,240,185,18,ink,accent,9);
      box(19,20,218,160,11,dark,ivory,2);
      p('M85 45L128 28L171 45V103L128 123L85 103Z',accent,ink,5);
      p('M85 45L128 65L171 45M128 65V123',null,ink,4);
      c.fillStyle=ivory;c.textAlign='center';c.textBaseline='middle';
      c.font='900 34px system-ui,sans-serif';c.fillText(pick?'PICK UP':'DROP OFF',128,151,204);
      p('M100 207H156L128 237Z',accent,ink,3);
    }
    if(kind==='delivery-pick'||kind==='delivery-drop')delivery(kind==='delivery-pick');
    else if(kind==='bolt'||kind==='pulse')token(kind==='bolt');
    else ({pad,ramp,finish,hole:pothole})[kind]();
    cache.set(kind,canvas);
    return canvas;
  };
})();

