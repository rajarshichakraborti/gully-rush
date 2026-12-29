/* Street elevations and directions for Gully Rush. Each building occupies an
   existing shop slot. Signs, architecture and the minimap share route marks. */
(() => {
  'use strict';
  const {surface}=arcadeArt;
  const boards=new Map(),buildings=new Map(),courses=new WeakMap();
  // These are place names, so keep the spelling seen on local signs.
  const native={
    Bengaluru:'ಬೆಂಗಳೂರು',Mumbai:'मुंबई',Kolkata:'কলকাতা',Delhi:'दिल्ली',
    'Benniganahalli':'ಬೆನ್ನಿಗಾನಹಳ್ಳಿ','Tin Factory':'ಟಿನ್ ಫ್ಯಾಕ್ಟರಿ','KR Puram Bridge':'ಕೆ.ಆರ್. ಪುರ ಸೇತುವೆ','ITI Gate':'ಐಟಿಐ ಗೇಟ್','Bhattarahalli':'ಭಟ್ಟರಹಳ್ಳಿ',
    'Cooke Town':'ಕುಕ್ ಟೌನ್','Frazer Town':'ಫ್ರೇಜರ್ ಟೌನ್','Ulsoor Lake':'ಹಲಸೂರು ಕೆರೆ','Trinity Circle':'ಟ್ರಿನಿಟಿ ವೃತ್ತ','Victoria Layout':'ವಿಕ್ಟೋರಿಯಾ ಲೇಔಟ್','Ejipura':'ಈಜಿಪುರ','Sony World':'ಸೋನಿ ವರ್ಲ್ಡ್','Koramangala 5th Block':'ಕೋರಮಂಗಲ ೫ನೇ ಬ್ಲಾಕ್',
    Indiranagar:'ಇಂದಿರಾನಗರ','Domlur Flyover':'ದೊಮ್ಮಲೂರು ಮೇಲ್ಸೇತುವೆ','Embassy GolfLinks':'ಎಂಬೆಸಿ ಗಾಲ್ಫ್ ಲಿಂಕ್ಸ್',SOL55:'ಸೋಲ್ ೫೫',
    Shivajinagar:'ಶಿವಾಜಿನಗರ','Cubbon Road':'ಕಬ್ಬನ್ ರಸ್ತೆ','Lavelle Road':'ಲ್ಯಾವೆಲ್ ರಸ್ತೆ','Bar Spirit Forward':'ಬಾರ್ ಸ್ಪಿರಿಟ್ ಫಾರ್ವರ್ಡ್',
    Ragigudda:'ರಾಗಿಗುಡ್ಡ',Jayadeva:'ಜಯದೇವ','BTM Layout':'ಬಿಟಿಎಂ ಲೇಔಟ್','Silk Board':'ಸಿಲ್ಕ್ ಬೋರ್ಡ್','KR Puram':'ಕೆ.ಆರ್. ಪುರ',Mahadevapura:'ಮಹದೇವಪುರ',Doddanekundi:'ದೊಡ್ಡನೆಕ್ಕುಂದಿ',Marathahalli:'ಮಾರತಹಳ್ಳಿ',Kadubeesanahalli:'ಕಾಡುಬೀಸನಹಳ್ಳಿ',Devarabisanahalli:'ದೇವರಬೀಸನಹಳ್ಳಿ',Ecospace:'ಇಕೋಸ್ಪೇಸ್',Bellandur:'ಬೆಳ್ಳಂದೂರು',Iblur:'ಇಬ್ಬಲೂರು','Agara Lake':'ಅಗರ ಕೆರೆ','HSR Layout':'ಎಚ್‌ಎಸ್‌ಆರ್ ಲೇಔಟ್',
    Bommanahalli:'ಬೊಮ್ಮನಹಳ್ಳಿ',Garvebhavipalya:'ಗಾರೆಭಾವಿಪಾಳ್ಯ','Kudlu Gate':'ಕೂಡ್ಲು ಗೇಟ್',Singasandra:'ಸಿಂಗಸಂದ್ರ','Hosa Road':'ಹೊಸ ರಸ್ತೆ','Electronic City':'ಎಲೆಕ್ಟ್ರಾನಿಕ್ ಸಿಟಿ',
    Hebbal:'ಹೆಬ್ಬಾಳ','Esteem Mall':'ಎಸ್ಟೀಮ್ ಮಾಲ್',Kodigehalli:'ಕೊಡಿಗೇಹಳ್ಳಿ',Byatarayanapura:'ಬ್ಯಾಟರಾಯನಪುರ','Jakkur Cross':'ಜಕ್ಕೂರು ಕ್ರಾಸ್',Yelahanka:'ಯಲಹಂಕ','Kogilu Cross':'ಕೋಗಿಲು ಕ್ರಾಸ್','JP Nagar':'ಜೆ.ಪಿ. ನಗರ',Puttenahalli:'ಪುಟ್ಟೇನಹಳ್ಳಿ',Sarakki:'ಸಾರಕ್ಕಿ',Kadirenahalli:'ಕದಿರೇನಹಳ್ಳಿ','Rani Chennamma Circle':'ರಾಣಿ ಚೆನ್ನಮ್ಮ ವೃತ್ತ',Kamakya:'ಕಾಮಾಕ್ಯ',Kathriguppe:'ಕತ್ರಿಗುಪ್ಪೆ',Hosakerehalli:'ಹೊಸಕೆರೆಹಳ್ಳಿ',Nayandahalli:'ನಾಯಂಡಹಳ್ಳಿ',
    Kempapura:'ಕೆಂಪಾಪುರ',Veerannapalya:'ವೀರಣ್ಣನಪಾಳ್ಯ','Manyata Tech Park':'ಮಾನ್ಯತಾ ಟೆಕ್ ಪಾರ್ಕ್',Nagawara:'ನಾಗವಾರ','HBR Layout':'ಎಚ್‌ಬಿಆರ್ ಲೇಔಟ್',Hennur:'ಹೆಣ್ಣೂರು','Kalyan Nagar':'ಕಲ್ಯಾಣ ನಗರ',Banaswadi:'ಬಾಣಸವಾಡಿ',Horamavu:'ಹೊರಮಾವು','Ramamurthy Nagar':'ರಾಮಮೂರ್ತಿ ನಗರ','Kasturi Nagar':'ಕಸ್ತೂರಿ ನಗರ',
    Nagarbhavi:'ನಾಗರಭಾವಿ',Papareddypalya:'ಪಾಪರೆಡ್ಡಿಪಾಳ್ಯ','BDA Complex':'ಬಿಡಿಎ ಸಂಕೀರ್ಣ',Sumanahalli:'ಸುಮನಹಳ್ಳಿ','Chowdeshwari Nagar':'ಚೌಡೇಶ್ವರಿ ನಗರ','Kanteerava Studio':'ಕಂಠೀರವ ಸ್ಟುಡಿಯೋ',CMTI:'ಸಿಎಂಟಿಐ',Goraguntepalya:'ಗೊರಗುಂಟೆಪಾಳ್ಯ',Muthyalanagar:'ಮುತ್ತ್ಯಾಲನಗರ','BEL Circle':'ಬಿಇಎಲ್ ವೃತ್ತ','Kuvempu Circle':'ಕುವೆಂಪು ವೃತ್ತ','Bhadrappa Layout':'ಭದ್ರಪ್ಪ ಲೇಔಟ್','Hebbal Lake':'ಹೆಬ್ಬಾಳ ಕೆರೆ',
    'Bagalur Cross':'ಬಾಗಲೂರು ಕ್ರಾಸ್',Hunasamaranahalli:'ಹುಣಸಮಾರನಹಳ್ಳಿ',Bettahalasuru:'ಬೆಟ್ಟಹಲಸೂರು',Chikkajala:'ಚಿಕ್ಕಜಾಲ','Sadahalli Toll':'ಸಾದಹಳ್ಳಿ ಟೋಲ್','Trumpet Interchange':'ಟ್ರಂಪೆಟ್ ಜಂಕ್ಷನ್','Airport City':'ವಿಮಾನ ನಿಲ್ದಾಣ','KIA Terminal 2':'ಟರ್ಮಿನಲ್ ೨',
    Adugodi:'ಆಡುಗೋಡಿ',Madiwala:'ಮಡಿವಾಳ','Hosur Road':'ಹೊಸೂರು ರಸ್ತೆ','Bannerghatta Road':'ಬನ್ನೇರುಘಟ್ಟ ರಸ್ತೆ','Kanakapura Road':'ಕನಕಪುರ ರಸ್ತೆ','NICE Cloverleaf':'ನೈಸ್ ಕ್ಲೋವರ್ ಲೀಫ್','Mysuru Road':'ಮೈಸೂರು ರಸ್ತೆ','Magadi Road':'ಮಾಗಡಿ ರಸ್ತೆ','Tumakuru Road':'ತುಮಕೂರು ರಸ್ತೆ',
    Dobbaspet:'ದಾಬಸ್‌ಪೇಟೆ','Railway Overbridge':'ರೈಲ್ವೆ ಮೇಲ್ಸೇತುವೆ','Hulikunte Toll':'ಹುಲಿಕುಂಟೆ ಟೋಲ್',Doddaballapur:'ದೊಡ್ಡಬಳ್ಳಾಪುರ','Bypass Junction':'ಬೈಪಾಸ್ ಜಂಕ್ಷನ್','Nandi Hills Road':'ನಂದಿ ಬೆಟ್ಟ ರಸ್ತೆ',Devanahalli:'ದೇವನಹಳ್ಳಿ','NH 44 Junction':'ರಾ.ಹೆ. ೪೪ ಜಂಕ್ಷನ್','Vijayapura Road':'ವಿಜಯಪುರ ರಸ್ತೆ','Nalluru Toll':'ನಲ್ಲೂರು ಟೋಲ್','Hoskote Bypass':'ಹೊಸಕೋಟೆ ಬೈಪಾಸ್',Hoskote:'ಹೊಸಕೋಟೆ',
    Kengeri:'ಕೆಂಗೇರಿ',Kumbalgodu:'ಕುಂಬಳಗೋಡು','Kaniminike Toll':'ಕಣಿಮಿಣಿಕೆ ಟೋಲ್',Bidadi:'ಬಿಡದಿ',Ramanagara:'ರಾಮನಗರ',Channapatna:'ಚನ್ನಪಟ್ಟಣ',Maddur:'ಮದ್ದೂರು',Mandya:'ಮಂಡ್ಯ','Gananguru Toll':'ಗಣಂಗೂರು ಟೋಲ್',Srirangapatna:'ಶ್ರೀರಂಗಪಟ್ಟಣ',Mysuru:'ಮೈಸೂರು',Gokulam:'ಗೋಕುಲಂ',SAPA:'ಸಾಪಾ',
    'Chennai Expressway':'ಚೆನ್ನೈ ಎಕ್ಸ್‌ಪ್ರೆಸ್‌ವೇ',Malur:'ಮಾಲೂರು',Bagalur:'ಬಾಗಲೂರು',Hosur:'ಹೊಸೂರು','NH 844':'ರಾ.ಹೆ. ೮೪೪',Mudugadapalli:'ಮುದುಗಡಪಲ್ಲಿ',Anekal:'ಆನೇಕಲ್','Kunigal Road':'ಕುಣಿಗಲ್ ರಸ್ತೆ',Obalapura:'ಓಬಳಾಪುರ','Chico Square':'ಚಿಕೋ ಚೌಕ','Canopy Lane':'ಕ್ಯಾನಪಿ ಲೇನ್','Bakery Corner':'ಬೇಕರಿ ಕಾರ್ನರ್','Market Street':'ಮಾರುಕಟ್ಟೆ ಬೀದಿ','Garden Cross':'ಗಾರ್ಡನ್ ಕ್ರಾಸ್',
    Colaba:'कुलाबा','Nariman Point':'नरिमन पॉइंट','Marine Drive':'मरीन ड्राइव्ह',Chowpatty:'चौपाटी','Marine Lines':'मरीन लाइन्स',Fort:'फोर्ट',Bandra:'वांद्रे','Sea Link':'सागरी सेतू',Worli:'वरळी',Prabhadevi:'प्रभादेवी',Dadar:'दादर',Mahim:'माहीम',
    Munirka:'मुनिरका',JNU:'जेएनयू','IIT Delhi':'आईआईटी दिल्ली','Panchsheel Park':'पंचशील पार्क','Chirag Dilli':'चिराग दिल्ली','Savitri Cinema':'सावित्री सिनेमा','Nehru Place':'नेहरू प्लेस',Kalkaji:'कालकाजी','Modi Mill':'मोदी मिल','India Gate':'इंडिया गेट','Kartavya Path':'कर्तव्य पथ','Central Secretariat':'केन्द्रीय सचिवालय','Connaught Place':'कनॉट प्लेस','Barakhamba Road':'बाराखंभा रोड','Pragati Maidan':'प्रगति मैदान','Dhaula Kuan':'धौला कुआँ','Moti Bagh':'मोती बाग',AIIMS:'एम्स','South Extension':'साउथ एक्सटेंशन',Moolchand:'मूलचंद','Lajpat Nagar':'लाजपत नगर',Ashram:'आश्रम','Maharani Bagh':'महारानी बाग','Sarai Kale Khan':'सराय काले खाँ',
    'Allen Kitchen':'অ্যালেন কিচেন',Shobhabazar:'শোভাবাজার','Girish Park':'গিরিশ পার্ক','Central Avenue':'সেন্ট্রাল অ্যাভিনিউ',Bowbazar:'বৌবাজার',Esplanade:'ধর্মতলা','Park Street · Olypub':'পার্ক স্ট্রিট · অলিপাব','Salt Lake Stadium':'যুবভারতী ক্রীড়াঙ্গন',Broadway:'ব্রডওয়ে','City Centre Salt Lake':'সিটি সেন্টার','Central Park':'সেন্ট্রাল পার্ক',Karunamoyee:'করুণাময়ী','Salt Lake Sector V':'সল্টলেক সেক্টর ৫','Howrah Station':'হাওড়া স্টেশন','Howrah Bridge':'হাওড়া ব্রিজ',Burrabazar:'বড়বাজার','B.B.D. Bagh':'বি.বা.দী. বাগ','Jawaharlal Nehru Road':'জওহরলাল নেহরু রোড',
    Ultadanga:'উল্টোডাঙা','Lake Town Clock Tower':'লেক টাউন ঘড়ি','VIP Road':'ভিআইপি রোড',Baguiati:'বাগুইআটি',Teghoria:'তেঘরিয়া','Haldiram Crossing':'হলদিরাম মোড়',Mahishbathan:'মহিষবাথান','Major Arterial Road':'মেজর আর্টেরিয়াল রোড','Biswa Bangla Gate':'বিশ্ব বাংলা গেট','Eco Park':'ইকো পার্ক','Kolkata Centre for Creativity':'কলকাতা সেন্টার ফর ক্রিয়েটিভিটি','EM Bypass':'ই এম বাইপাস','Ruby Crossing':'রুবি মোড়','Rashbehari Avenue':'রাসবিহারী অ্যাভিনিউ',Gariahat:'গড়িয়াহাট','Skinny Mo’s Jazz Club':'স্কিনি মোজ জ্যাজ ক্লাব','Oudh 1590 · Deshapriya Park':'দেশপ্রিয় পার্ক'
  };
  function sign(name){
    if(boards.has(name))return boards.get(name);
    if(!native[name])return null;
    const cv=surface(360,144,g=>{
      g.fillStyle='#14233f';g.fillRect(0,0,360,144);
      g.fillStyle='#fffde2';g.fillRect(4,4,352,136);
      g.fillStyle='#046456';g.fillRect(8,8,344,128);
      g.fillStyle='#fffced';g.textAlign='center';g.textBaseline='middle';
      g.font='bold 46px system-ui,sans-serif';g.fillText(native[name],201,43,280);
      g.font='900 41px system-ui,sans-serif';g.fillText(name.toUpperCase(),201,104,280);
      g.fillRect(36,47,10,57);g.beginPath();g.moveTo(16,64);g.lineTo(41,31);
      g.lineTo(66,64);g.lineTo(54,64);g.lineTo(41,49);g.lineTo(28,64);g.fill()
    });
    boards.set(name,cv);return cv
  }
  // Original, deliberately compressed elevations. The broad side and narrow
  // street front in Three.js share this same lit or sunlit texture.
  function elevation(kind,dusk){
    const id=dusk?'night/'+kind:kind;
    if(buildings.has(id))return buildings.get(id);
    const cv=surface(280,490,g=>{
      g.scale(.7,.7);g.lineJoin='round';
      const ink='#1c284b',cream=dusk?'#f5b378':'#ffedbb',trim=dusk?'#f68f45':'#ffc979';
      const glass=dusk?'#ffca66':'#21587d',glass2=dusk?'#35275b':'#62bfcc';
      const red=dusk?'#873343':'#c34830',shade=dusk?'#40244b':'#833345',dark=dusk?'#181532':'#24314c';
      const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
      const oval=(c,x,y,w,h=w)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()};
      const poly=(c,...p)=>{g.fillStyle=c;g.beginPath();g.moveTo(p[0],p[1]);for(let k=2;k<p.length;k+=2)g.lineTo(p[k],p[k+1]);g.closePath();g.fill()};
      const line=(c,a,b,x,y,w=4)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.stroke()};
      function words(txt,x,y,sz,w=352,col=cream){
        g.fillStyle=col;g.textAlign='center';g.font='900 '+sz+'px system-ui,sans-serif';g.fillText(txt,x,y,w)
      }
      function ledge(y,x=0,w=400){
        rect(shade,x,y,w,22);rect(cream,x,y,w,10);rect(trim,x,y+10,w,5)
      }
      function arch(x,y,w,h,c){
        oval(c,x+w/2,y+w/2,w/2);rect(c,x,y+w/2,w,h-w/2)
      }
      function clock(y,r){
        oval(ink,200,y,r+8);oval('#ffecc0',200,y,r);
        for(let a=0;a<12;a++)oval(ink,200+.83*r*Math.sin(a*Math.PI/6),y+.83*r*Math.cos(a*Math.PI/6),r/22);
        line(ink,200,y,200-r*.54,y-r*.3,7);line(ink,200,y,200+r*.54,y-r*.56,5);oval(red,200,y,6)
      }
      function arcade(y,n=4){
        const size=384/n;
        for(let j=0;j<n;j++){
          const x=8+j*size;
          arch(x,y,size-4,146,cream);arch(x+8,y+10,size-20,139,ink);
          arch(x+12,y+16,size-28,132,j%3?glass:glass2);
          rect(ink,x+size/2-5,y+15,6,134);rect(ink,x+9,y+61,size-22,5);
          rect(shade,x,y+148,size-3,12)
        }
      }
      function balcony(y,col){
        rect(col,9,y,382,7);rect(col,9,y+14,382,4);
        for(let x=13;x<394;x+=16)rect(col,x,y,4,51);
        ledge(y+49)
      }
      function tree(x,y,r){
        rect('#673447',x-7,y,14,r*1.4);
        for(let j=0;j<5;j++){
          const a=j*2.5,cx=x+.6*r*Math.cos(a),cy=y+.45*r*Math.sin(a);
          oval(dusk?'#153050':'#156a55',cx,cy,r*.65);
          oval(dusk?'#327369':'#8ecf44',cx-7,cy-r*.17,r*.5,r*.42)
        }
      }
      function dome(x,y,r){
        oval(red,x,y,r,r*.85);oval(trim,x-r*.26,y,r*.57,r*.83);
        rect(shade,x-r,y,2*r,34);ledge(y-7,x-r-9,2*r+18);
        rect(ink,x-4,y-r-19,8,r*.26+11);oval('#ffcb33',x,y-r+3,9)
      }
      if(kind==='tower'){
        rect(red,0,324,400,376);arcade(385);
        rect(shade,100,112,200,588);rect(red,113,127,145,573);
        poly(ink,96,143,200,8,304,143);poly('#3b7776',96,143,200,8,171,143);
        for(const x of [101,283]){rect(cream,x,96,15,572);poly(ink,x-4,97,x+8,46,x+20,97)}
        for(const x of [132,177,222])arch(x,347,29,253,ink);
        for(const y of [138,328,572])ledge(y,84,232);clock(245,65)
      }else if(kind==='station'){
        rect(red,0,192,400,508);ledge(183);arcade(241,5);
        rect(red,86,92,228,121);poly(shade,67,107,200,22,333,107);
        poly(cream,84,105,200,36,316,105);poly(red,105,105,200,49,295,105);
        for(const x of [16,63,326,373]){rect(cream,x,159,11,272);oval(trim,x+5,155,12)}
        ledge(404);arcade(491,3);clock(146,61);
        rect('#21365f',12,422,376,64);words('হাওড়া  HOWRAH',200,467,42)
      }else if(kind==='gate'||kind==='gateway'){
        const sea=kind==='gateway',stone=dusk?'#b7544a':sea?'#e69e50':'#f8b97d';
        rect(stone,11,214,378,486);
        for(let x of [16,309]){
          rect(shade,x,193,75,507);rect(stone,x,191,56,506);
          if(sea){
            rect(stone,x-5,132,78,66);dome(x+35,127,36);
            for(let j=0;j<3;j++)arch(x+6+j*19,154,12,43,ink)
          }
        }
        if(!sea){rect(stone,62,121,276,85);rect(shade,139,98,122,23);ledge(122,52,296)}
        else for(let x=101;x<300;x+=25)rect(stone,x,177,19,31);
        ledge(198);ledge(324);ledge(354);arch(92,317,216,383,shade);
        arch(111,344,178,356,cream);arch(123,354,154,346,dark);
        for(const x of [28,328]){arch(x,414,43,162,shade);rect(cream,x,594,44,6)}
        words(sea?'GATEWAY OF INDIA':'INDIA',200,284,45,sea?234:308,shade)
      }else if(kind==='red' ||kind==='secretariat'){
        const gov=kind==='secretariat';
        rect(red,0,169,400,531);rect(shade,0,223,400,22);
        if(gov){rect(red,99,125,202,66);dome(200,123,84);dome(46,155,28);dome(354,155,28)}
        else{
          poly(cream,0,184,200,74,400,184);poly(red,41,173,200,96,359,173);
          oval(cream,200,136,24);oval(ink,200,136,12)
        }
        ledge(174);arcade(258,5);arcade(480,3);
        for(const x of [2,75,147,219,291,363]){
          rect(cream,x,201,25,223);rect(trim,x+15,201,10,223);rect(cream,x-3,210,32,18)
        }
        ledge(419);ledge(445)
      }else if(kind==='deco'||kind==='arcade'||kind==='chawl'){
        const deco=kind==='deco',arc=kind==='arcade',wall=arc?cream:deco?dusk?'#984466':'#fcaf7a':dusk?'#7a3a54':'#da7651';
        rect(wall,0,127,400,573);ledge(119);
        for(const y of [160,335,510]){
          if(arc)arcade(y,4);
          else{
            for(let j=0;j<5;j++){
              const x=j*76+18;
              rect(ink,x,y,64,124);rect(j%2?glass:glass2,x+5,y+4,54,103);
              rect(ink,x+29,y,5,87);rect(ink,x,y+30,64,5)
            }
            if(deco){
              oval(cream,47,y+115,46,30);oval(cream,353,y+115,46,30);rect(cream,47,y+85,306,60);
              for(const a of [99,116])rect('#15808c',20,y+a,360,8)
            }else{
              balcony(y+78,ink);
              for(const x of [36,238,305]){
                rect(x===36?'#ee3654':x===238?'#ffc045':'#23d5c0',x,y+84,49,53);
                rect(cream,x,y+121,49,6)
              }
            }
          }
        }
        if(deco){
          rect('#186577',166,66,68,614);
          for(let j=0;j<3;j++)rect(cream,176+j*19,41+j%2*32,10,224);
          for(let y=315;y<670;y+=83){oval(cream,200,y,25);oval(glass,200,y,18)}
        }
        if(arc){
          for(let x=0;x<380;x+=98){
            rect('#dab594',x,312,22,377);rect(cream,x-7,309,22,378);
            rect(cream,x-12,313,43,23)
          }
          rect('#137277',21,390,358,66);words('कनॉट प्लेस',200,438,45)
        }
      }else if(kind==='glass'||kind==='garden'){
        const frame=kind==='garden'?'#ba7e51':'#335979';
        rect(frame,8,84,384,616);rect(dark,84,35,265,51);
        for(let i=0;i<7;i++){
          const y=92+78*i;
          for(let j=0;j<8;j++){
            const x=j*46+18;
            rect((j+i*3)%5?glass2:glass,x,y,41,69);
            poly(dusk?'#26245955':'#cffeff73',x,y,x+40,y,x,y+48)
          }
          rect(dark,5,y+66,390,10);rect(cream,5,y+66,390,3)
        }
        for(const x of [14,104,287,379])rect(frame,x,62,10,613);
        if(kind==='garden'){
          for(let y=169;y<610;y+=156)for(let x=34;x<390;x+=72)tree(x,y,27);
          rect('#30254b',12,346,376,79);words('✈   TERMINAL   2',200,402,44)
        }
      }else if(kind==='bungalow'||kind==='bake'){
        rect(dusk?'#b45556':'#ffd57e',0,271,400,429);
        poly(shade,0,277,59,148,332,148,400,277);
        for(let i=0;i<19;i++)line(red,64+i*15,150,i*22,265,13);
        for(let i=0;i<4;i++)line('#f5844c',52-13*i,171+29*i,343+16*i,171+29*i,4);
        ledge(266);arcade(306,3);balcony(402,ink);
        for(const x of [17,150,282]){rect(ink,x,530,102,170);rect(glass,x+6,536,90,152)}
        if(kind==='bake'){
          rect('#153753',6,471,388,72);words('ಬೇಕರಿ   BAKERY',200,523,42);
          for(let x=0;x<400;x+=40)rect(x%80?cream:red,x,544,40,32)
        }
        if(kind==='bake'){tree(30,600,46);tree(370,600,47)}
        else{tree(28,473,63);tree(354,508,85)}
      }else if(kind==='para'){
        rect(dusk?'#91405d':'#f47768',0,117,400,583);
        ledge(113);ledge(146);
        for(const y of [183,365,540]){
          for(let j=0;j<3;j++){
            const x=19+j*127;
            arch(x,y,105,145,cream);arch(x+8,y+10,89,136,ink);oval(glass,x+52,y+56,38);
            for(let k=0;k<2;k++){
              rect('#065349',x+8+k*47,y+54,43,94);
              for(let h=0;h<9;h++)rect('#379c76',x+10+k*47,y+58+h*10,39,4)
            }
            rect(cream,x+49,y+18,6,37)
          }
          balcony(y+104,dark)
        }
      }else if(kind==='jazz'||kind==='oly'||kind==='sol'||kind==='bar'){
        const jazz=kind==='jazz',kol=jazz||kind==='oly';
        rect(dark,0,151,400,549);ledge(148);arcade(184,4);arcade(471,3);
        for(const y of [326,460])rect('#ff3956',0,y,400,11);
        words(jazz?'♫   JAZZ   ♫':kol?'OLYPUB':kind==='sol'?'SOL55':'SPIRIT FORWARD',200,394,60,362,'#ffde48');
        words(jazz?'জ্যাজ ক্লাব':kol?'পার্ক স্ট্রিট':kind==='sol'?'ಕೋರಮಂಗಲ':'ಲ್ಯಾವೆಲ್ ರಸ್ತೆ',200,442,38,350,'#67f1dd');
        for(let x=8;x<400;x+=21)oval('#fff5aa',x,327,4)
      }
      ledge(664);rect(ink,0,685,400,15)
    });
    buildings.set(id,cv);return cv
  }
  const landmarks={
    'Cooke Town':'bake','Cubbon Road':'red','Lavelle Road':'bungalow','Bar Spirit Forward':'bar',SOL55:'sol',
    'KIA Terminal 2':'garden','Bakery Corner':'bake',Colaba:'gateway','India Gate':'gate',
    'Central Secretariat':'secretariat','Connaught Place':'arcade','Howrah Station':'station',
    'Lake Town Clock Tower':'tower','Park Street · Olypub':'oly','Skinny Mo’s Jazz Club':'jazz'
  };
  function district(city,name){
    switch(city){
      case 'Bengaluru':
        if(/Airport City|KIA Terminal/.test(name))return 'garden';
        if(/Bellandur|Ecospace|Tech Park|GolfLinks|City|Puram|Factory|Silk Board|Indiranagar|Mahadevapura|Marathahalli|Domlur|Benniganahalli|Bagalur Cross/.test(name))return 'glass';
        if(/Shivajinagar|Cubbon|Victoria/.test(name))return 'red';
        return 'bungalow';
      case 'Kolkata':return /Salt Lake|VIP Road|Mahishbathan|Ruby|Major Arterial|Biswa Bangla|Eco Park|Bypass|Creativity/.test(name)?'glass':'para';
      case 'Mumbai':return /Bandra|Dadar|Mahim|Prabhadevi/.test(name)?'chawl':/Link|Worli|Point/.test(name)?'glass':'deco';
      case 'Delhi':return /Connaught/.test(name)?'arcade':/India Gate|Kartavya|Secretariat/.test(name)?'secretariat':/Nehru Place|AIIMS|Barakhamba/.test(name)?'glass':'red'
    }
  }
  function course(run,dusk){
    const route=run.route;
    if(!route?.places?.length||!route.length)return;
    let pair=courses.get(route);
    if(!pair){pair=[];courses.set(route,pair)}
    const slot=Number(Boolean(dusk));
    if(pair[slot])return pair[slot];
    const {city,places,marks,length}=route;
    const rows=[],last=Math.ceil(length/23),special=[];
    // One table per course, also shared by both cameras. Ground-fixed addresses
    // avoid the whole street changing texture as the player crosses a mark.
    for(let j=0;j<places.length;j++){
      const name=places[j],start=marks?.[j]??Math.round(j*length/places.length);
      const end=marks?.[j+1]??(j+1<places.length?Math.round((j+1)*length/places.length):length+275);
      const key=district(city,name);
      if(!key)return;
      const tile={name,front:elevation(key,dusk)};
      for(let i=Math.ceil(start/23);i<Math.ceil(end/23);i++)rows[i]=tile;
      if(landmarks[name]){
        let i=Math.min(last-1,Math.max(2,Math.round(start/23)));
        const blocked=n=>run.gaps?.some(g=>n*23>=g-84&&n*23<=g+115);
        if(blocked(i))while(i>2&&blocked(i))i--;
        special.push([i,name])
      }
    }
    for(const [i,name] of special){
      rows[i]={...rows[i],special:elevation(landmarks[name],dusk),name}
    }
    return pair[slot]=rows
  }
  window.LocalStreets={course,sign,nativeName:name=>native[name]||""}
})();
