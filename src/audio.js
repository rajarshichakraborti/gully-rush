// Gully Rush • Rush FM, local city arrangements and interactive driving sounds.
(() => {
  'use strict';
  let ctx, master, main, road, music, noise, stringWave, hornWave;
  let deck=null, tune=null, fetchTrack, decoding, playhead=0, started=0;
  let city='Bengaluru', variant='sport', preview=false, lastDuck=-1, lastSiren=0;
  let choice='rush', bg=.73, sfx=.88, commentary=true;
  const storeKey='rush-mix-v1';
  const bounded=v=>Number.isFinite(v)?Math.max(0,Math.min(v,1)):1;
  try{
    const saved=JSON.parse(localStorage.getItem(storeKey)||'{}');
    if(['rush','city','off'].includes(saved.station))choice=saved.station;
    if(typeof saved.bg==='number')bg=bounded(saved.bg);
    if(typeof saved.sfx==='number')sfx=bounded(saved.sfx);
    if(typeof saved.commentary==='boolean')commentary=saved.commentary
  }catch{}
  // Fixed commentary lines only, with an installed voice for the city's
  // language. When a matching on-device voice is absent, use captions.
  const calls={
    Bengaluru:{lang:'kn',lines:[
      ['Swalpa gap, guru!', 'ಸ್ವಲ್ಪ ಗ್ಯಾಪ್ ಗುರು!'],
      ['Metro kooda hinde!', 'ಮೆಟ್ರೋ ಕೂಡ ಹಿಂದೆ!'],
      ['Sakkat turn, maga!', 'ಸಕ್ಕತ್ ಟರ್ನ್ ಮಗಾ!'],
      ['Flyover mele flight-u!', 'ಫ್ಲೈಓವರ್ ಮೇಲೆ ಫ್ಲೈಟು!'],
      ['Sikkilla, guru!', 'ಸಿಕ್ಕಿಲ್ಲ ಗುರು!'],
      ['Ayyo! Police bandru!', 'ಅಯ್ಯೋ! ಪೊಲೀಸ್ ಬಂದ್ರು!'],
      ['Hinde nodu, maga!', 'ಹಿಂದೆ ನೋಡು ಮಗಾ!'],
      ['Filter coffee power!', 'ಫಿಲ್ಟರ್ ಕಾಫಿ ಪವರ್!'],
      ['Obba kadime!', 'ಒಬ್ಬ ಕಡಿಮೆ!'],
      ['Signal green, guru!', 'ಸಿಗ್ನಲ್ ಗ್ರೀನ್ ಗುರು!']
    ]},
    Kolkata:{lang:'bn',lines:[
      ['Uff! Ek chuler jonyo!', 'উফ! এক চুলের জন্য!'],
      ['Dada, eta rocket?', 'দাদা, এটা রকেট?'],
      ['Ki baank, boss!', 'কী বাঁক, বস!'],
      ['Dana gojiyechhe naki?', 'ডানা গজিয়েছে নাকি?'],
      ['Baah, kete porle!', 'বাহ, কেটে পড়লে!'],
      ['O dada! Police!', 'ও দাদা! পুলিশ!'],
      ['Pechhone dekho!', 'পেছনে দেখো!'],
      ['Phuchkar jhaal!', 'ফুচকার ঝাল!'],
      ['Ekjon kom!', 'একজন কম!'],
      ['Cholo, cha pore hobe!', 'চলো, চা পরে হবে!']
    ]},
    Mumbai:{lang:'mr',lines:[
      ['Arey, thodkyat!', 'अरे थोडक्यात!'],
      ['Local pan maage!', 'लोकल पण मागे!'],
      ['Jhakaas valan!', 'झकास वळण!'],
      ['Gaadi ki vimaan?', 'गाडी की विमान?'],
      ['Sutlo re baba!', 'सुटलो रे बाबा!'],
      ['Arey, police aale!', 'अरे, पोलीस आले!'],
      ['Maage bagh re!', 'मागे बघ रे!'],
      ['Vada pav power!', 'वडा पाव पॉवर!'],
      ['Ek kami!', 'एक कमी!'],
      ['Chal, Mumbai!', 'चल, मुंबई!']
    ]},
    Delhi:{lang:'hi',lines:[
      ['Baal baal bache!', 'बाल बाल बचे!'],
      ['Bhai, rocket hai kya?', 'भाई, रॉकेट है क्या?'],
      ['Kya mod liya!', 'क्या मोड़ लिया!'],
      ['Seedha runway pe!', 'सीधा रनवे पे!'],
      ['Chalaan bach gaya!', 'चालान बच गया!'],
      ['Oye, police aa gayi!', 'ओए, पुलिस आ गई!'],
      ['Peechhe dekh, yaar!', 'पीछे देख यार!'],
      ['Chhole bhature power!', 'छोले भटूरे पावर!'],
      ['Ek kam hua!', 'एक कम हुआ!'],
      ['Dilli, dil se!', 'दिल्ली, दिल से!']
    ]}
  };
  // Station breaks are chosen from actual checkpoints in the route data.
  const neighbourhoods={
    Bengaluru:[
      [/Frazer Town|Cooke Town/i,'Bun butter jam, guru!', 'ಬನ್ ಬಟರ್ ಜಾಮ್ ಗುರು!'],
      [/Ulsoor|Halasuru/i,'Halasuru kere bantu!', 'ಹಲಸೂರು ಕೆರೆ ಬಂತು!'],
      [/Silk Board/i,'Silk Board khaali ide!', 'ಸಿಲ್ಕ್ ಬೋರ್ಡ್ ಖಾಲಿ ಇದೆ!'],
      [/Indiranagar|Koramangala/i,'Ondu coffee aagali!', 'ಒಂದು ಕಾಫಿ ಆಗಲಿ!'],
      [/Maddur/i,'Maddur vade beka?', 'ಮದ್ದೂರು ವಡೆ ಬೇಕಾ?']
    ],
    Kolkata:[
      [/Howrah|Hooghly/i,'Dada, ektu chapun!', 'দাদা, একটু চাপুন!'],
      [/College Street/i,'Boi para eshe gechhe!', 'বইপাড়া এসে গেছে!'],
      [/Park Street|Esplanade/i,'Ekta double dim roll!', 'একটা ডাবল ডিম রোল!'],
      [/Gariahat|Shyambazar/i,'Dada, ektu side!', 'দাদা, একটু সাইড!'],
      [/Sector V|Sector 5/i,'Office shesh, cholo!', 'অফিস শেষ, চলো!']
    ],
    Mumbai:[
      [/Bandra|Worli|Sea Link/i,'Samudra bagh re!', 'समुद्र बघ रे!'],
      [/Marine|Chowpatty/i,'Chala, bhel khauya!', 'चला, भेळ खाऊया!']
    ],
    Delhi:[
      [/AIIMS|Munirka|IIT/i,'Bhai, signal mil gaya!', 'भाई, सिग्नल मिल गया!'],
      [/India Gate|Kartavya/i,'Kulfi khaate hain!', 'कुल्फी खाते हैं!'],
      [/Chirag|Nehru|Lajpat/i,'Bas, agla cut!', 'बस, अगला कट!']
    ]
  };
  // Event-specific rotations: caption + matching script, never a remote or recorded personal voice.
  const streetCalls={
    Bengaluru:{
      nearMiss:[['Ayyo, swalpa gap-u!', 'ಅಯ್ಯೋ, ಸ್ವಲ್ಪ ಗ್ಯಾಪು!'],['Sakkat escape, maga!', 'ಸಕ್ಕತ್ ಎಸ್ಕೇಪ್ ಮಗಾ!']],
      nitro:[['Banni guru, full speed!', 'ಬನ್ನಿ ಗುರು, ಫುಲ್ ಸ್ಪೀಡ್!'],['Maga, josh ide!', 'ಮಗಾ, ಜೋಶ್ ಇದೆ!'],["Coffee power, guru!","ಕಾಫಿ ಪವರ್ ಗುರು!"],["Build green, maga!","ಬಿಲ್ಡ್ ಗ್ರೀನ್ ಮಗಾ!"]],
      deliveryPickup:[['Order ready, guru!', 'ಆರ್ಡರ್ ರೆಡಿ ಗುರು!']],
      deliveryDrop:[['Parcel kottaytu, maga!', 'ಪಾರ್ಸೆಲ್ ಕೊಟ್ಟಾಯ್ತು ಮಗಾ!']],
      deliveryMiss:[['Ayyo, stop miss aaytu!', 'ಅಯ್ಯೋ, ಸ್ಟಾಪ್ ಮಿಸ್ ಆಯ್ತು!']],
      bump:[['Swalpa nodi, guru!', 'ಸ್ವಲ್ಪ ನೋಡಿ ಗುರು!']],
      perfectDrift:[['Sakkat control, maga!', 'ಸಕ್ಕತ್ ಕಂಟ್ರೋಲ್ ಮಗಾ!'],["Sakkat move, maga!","ಸಕ್ಕತ್ ಮೂವ್ ಮಗಾ!"],["Dose tara smooth-u!","ದೋಸೆ ಥರ ಸ್ಮೂತು!"]],
      touchdown:[["Ayyo, cinema landing-u!","ಅಯ್ಯೋ, ಸಿನಿಮಾ ಲ್ಯಾಂಡಿಂಗು!"]]
    },
    Kolkata:{
      nearMiss:[['O dada, alper jonno!', 'ও দাদা, অল্পের জন্য!'],['Ekdom gheshe gelo!', 'একদম ঘেঁষে গেল!']],
      nitro:[['Ebar chap dao, dada!', 'এবার চাপ দাও দাদা!'],['Byapok speed!', 'ব্যাপক স্পিড!'],["Phuchkar jhaal, dada!","ফুচকার ঝাল, দাদা!"],["Cha shesh, ebar race!","চা শেষ, এবার রেস!"]],
      deliveryPickup:[['Dada, order ready!', 'দাদা, অর্ডার রেডি!']],
      deliveryDrop:[['Baah! Parcel pouchhe gechhe!', 'বাহ! পার্সেল পৌঁছে গেছে!']],
      deliveryMiss:[['Arey, stop ta chole gelo!', 'আরে, স্টপটা চলে গেল!']],
      bump:[['Dada, dekhe chalao!', 'দাদা, দেখে চালাও!']],
      perfectDrift:[['Darun baank niyechho!', 'দারুণ বাঁক নিয়েছ!'],["Baah, ki sundor baank!","বাহ, কী সুন্দর বাঁক!"],["Mishtir moto smooth!","মিষ্টির মতো স্মুথ!"]],
      touchdown:[["Ek take-e landing, dada!","এক টেকে ল্যান্ডিং, দাদা!"]]
    },
    Mumbai:{
      nearMiss:[['Arey baap re, thodkyat!', 'अरे बाप रे, थोडक्यात!'],['Bagh re bhau!', 'बघ रे भाऊ!']],
      nitro:[['Kay bhau, jhakaas!', 'काय भाऊ, झकास!'],['Bhau, ek number!', 'भाऊ, एक नंबर!'],["Bhau, cutting power!","भाऊ, कटिंग पॉवर!"],["Express mode, bhau!","एक्सप्रेस मोड, भाऊ!"]],
      deliveryPickup:[['Bhau, parcel tayaar!', 'भाऊ, पार्सल तयार!']],
      deliveryDrop:[['Zala re bhau, delivery!', 'झालं रे भाऊ, डिलिव्हरी!']],
      deliveryMiss:[['Arey, thamba chukla!', 'अरे, थांबा चुकला!']],
      bump:[['Jara sambhalun, bhau!', 'जरा सांभाळून भाऊ!']],
      perfectDrift:[['Ek number valan!', 'एक नंबर वळण!'],["Makkhanasarkha valan!","मक्खनासारखं वळण!"],["Jhakaas control, bhau!","झकास कंट्रोल, भाऊ!"]],
      touchdown:[["Ekach take madhye landing!","एकाच टेकमध्ये लँडिंग!"]]
    },
    Delhi:{
      nearMiss:[['O bhai, baal baal!', 'ओ भाई, बाल बाल!'],['Arre yaar, gap dekha?', 'अरे यार, गैप देखा?']],
      nitro:[['Oye hoye, kya baat hai!', 'ओए होए, क्या बात है!'],['Bhagao bhai, full josh!', 'भगाओ भाई, फुल जोश!'],["Bhai, extra chutney!","भाई, एक्स्ट्रा चटनी!"],["Chai se bhi zyada josh!","चाय से भी ज़्यादा जोश!"]],
      deliveryPickup:[['Bhai, order taiyaar!', 'भाई, ऑर्डर तैयार!']],
      deliveryDrop:[['Kaam ho gaya, boss!', 'काम हो गया, बॉस!']],
      deliveryMiss:[['Arre, stop nikal gaya!', 'अरे, स्टॉप निकल गया!']],
      bump:[['Dekh ke, bhai!', 'देख के, भाई!']],
      perfectDrift:[['Kya control hai, yaar!', 'क्या कंट्रोल है, यार!'],["Oye, makkhan jaisa mod!","ओए, मक्खन जैसा मोड़!"],["Bhai, bilkul smooth!","भाई, बिल्कुल स्मूथ!"]],
      touchdown:[["Ek take mein landing, boss!","एक टेक में लैंडिंग, बॉस!"]]
    }
  };
  const rotations=new Map();
  const escapeCall={Bengaluru:['Daari siktu!', 'ದಾರಿ ಸಿಕ್ತು!'],Kolkata:['Phank peyechhi!', 'ফাঁক পেয়েছি!'],Mumbai:['Rasta mokla!', 'रस्ता मोकळा!'],Delhi:['Nikal gaye, bhai!', 'निकल गए भाई!']};
  const cueIndex={nearMiss:0,overdrive:1,perfectDrift:2,touchdown:3,escaped:4,pursuit:5,revenge:6,combo:7,knockout:8,checkpoint:9,slipPolice:10,nitro:11,bump:12,deliveryPickup:13,deliveryDrop:14,deliveryMiss:15};
  let speech=null,lastCall=-Infinity,lastIndex=-1;
  function stopSpeech(){
    if(!speech)return;
    speech=null;
    try{window.speechSynthesis.cancel()}catch{}
  }
  function sayLocal(text,lang){
    if(muted||!sfx||document.hidden||window.RushVoice?.playing?.()||typeof text!=='string'||!text.trim())return false;
    try{
      const ss=window.speechSynthesis;
      if(!ss||ss.speaking||ss.pending||ss.paused||!window.SpeechSynthesisUtterance)return false;
      const tag=String(lang||'').toLowerCase().replace('_','-'),base=tag.split('-')[0];
      if(!/^[a-z]{2,3}$/.test(base))return false;
      const voices=ss.getVoices().filter(v=>v.localService===true&&v.lang.toLowerCase().split(/[-_]/)[0]===base);
      const voice=voices.find(v=>v.lang.toLowerCase().replace('_','-')===tag)||voices.find(v=>/[-_]in$/i.test(v.lang))||voices[0];
      if(!voice)return false;
      const cue=new SpeechSynthesisUtterance(text.trim().slice(0,130));
      cue.voice=voice;cue.lang=voice.lang;cue.volume=.78*sfx;cue.rate=1.08;
      cue.onend=cue.onerror=()=>{if(speech===cue)speech=null};
      speech=cue;ss.speak(cue);return true
    }catch{speech=null;return false}
  }
  function comment(event,place=city,area){
    if(!commentary||!playing||document.hidden||!Object.hasOwn(cueIndex,event))return '';
    const local=calls[place]||calls.Delhi;
    const index=cueIndex[event],now=performance.now();
    const delivery=/^delivery/.test(event);
    if(!delivery&&now-lastCall<(index===lastIndex?18000:5200))return '';
    if(delivery&&now-lastCall<850)return '';
    lastCall=now;lastIndex=index;
    const stop=index===9&&area&&neighbourhoods[place]?.find(([match])=>match.test(area));
    const pool=streetCalls[place]?.[event],key=place+'/'+event;
    const cursor=rotations.get(key)||0;
    const chosen=pool?.length?pool[cursor%pool.length]:null;
    if(chosen)rotations.set(key,cursor+1);
    const [caption,line]=stop?stop.slice(1):index===10?(escapeCall[place]||escapeCall.Delhi):chosen||local.lines[index]||calls.Delhi.lines[0];
    sayLocal(line,local.lang);
    return caption
  }

  // Match the passing vehicle's side. The source sweeps from just ahead
  // to beside the rider with the falling pitch of a receding engine.
  let lastPass=-Infinity;
  function nearMiss(side){
    if(!road||!playing||muted||!sfx||document.hidden||!ctx||ctx.state!=='running')return;
    const time=ctx.currentTime;
    if(time-lastPass<.16)return;
    lastPass=time;
    const dir=side<0?-1:1;
    const rush=motor?.rush??.78;
    const length=.53-.18*rush;
    let out=road;
    if(ctx.createStereoPanner){
      const p=ctx.createStereoPanner();
      p.pan.setValueAtTime(.32*dir,time);
      p.pan.linearRampToValueAtTime(.96*dir,time+length*.21);
      p.pan.linearRampToValueAtTime(.58*dir,time+length);
      p.connect(out);out=p
    }
    hiss(out,time,2300+2050*rush,.31+.12*rush,length,285,length*.2);
    hiss(out,time+.026,850,.22,length*.94,115,length*.22);
    tone(out,time,'triangle',196+96*rush,.12,length,76,length*.72,length*.18);
    tone(out,time+.04,'sine',105,.11,length*.74,48,length*.53,.04);
    if(motor)motor.pass=time+1.4;
  }

  const regions={Bengaluru:[0,124],Kolkata:[3,116],Mumbai:[5,139],Delhi:[-2,132]};
  function preload(){
    if(!fetchTrack&&choice==='rush'&&bg&&!muted&&typeof fetch==='function'){
      fetchTrack=fetch('/drive-v100.mp3',{credentials:'omit',cache:'force-cache'})
        .then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).catch(()=>null)
    }
    if(ctx&&fetchTrack&&!decoding&&!tune){
      const ac=ctx;
      decoding=fetchTrack.then(data=>data?ac.decodeAudioData(data.slice(0)):null).then(buffer=>{
        if(!buffer||ac!==ctx)return;
        tune=buffer;
        if(choice==='rush'&&music){stopMusic();sync()}
      }).catch(()=>{})
    }
  }
  let muted = false, playing = false, timer = null, tick = 0, when = 0;
  let lastCoin = -1, chain = 0;
  // A collision can reach both split-screen views on the same frame.
  const lastImpact = new Map();
  const impactGap = {swipe:.11, contact:.074, bodywork:.095, penalty:.25};
  let step = 60 / (124 * 4);
  const hz = note => 440 * Math.pow(2, (note - 69) / 12);

  function bus(output, level) {
    const node = ctx.createGain();
    node.gain.value = level;
    node.connect(output);
    return node;
  }

  function unlock() {
    if (muted || document.hidden) return;
    try {
      if (!ctx || ctx.state === 'closed') {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        ctx = new Context();window.TrackEffects?.warm(ctx);
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -10;
        limiter.knee.value = 6;
        limiter.ratio.value = 5;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.13;
        limiter.connect(ctx.destination);
        master=bus(limiter,.84);
        main=bus(master,sfx);
        noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.85), ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const wave = values => ctx.createPeriodicWave(new Float32Array(values.length), new Float32Array(values));
        stringWave = wave([0, 1, .39, .3, .09, .15, .06, .07, .03, .02]);
        hornWave = wave([0, 1, .64, .52, .25, .09, .035]);
        ctx.onstatechange = sync;
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      sync();
    } catch (_) {
      // A game can run without an audio device.
      clearInterval(timer);
      timer = null;
      road = music = master = main = ctx = null;
    }
  }

  function env(out, at, length, vol, attack = .004) {
    const g = bus(out, 0);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + attack);
    g.gain.exponentialRampToValueAtTime(.0001, at + length);
    return g;
  }

  // A short portamento doubles as a drum membrane's pitch drop.
  function tone(out, at, shape, freq, vol, length, to = freq, glide = length * .8, attack = .004) {
    const osc = ctx.createOscillator();
    if (typeof shape === 'string') osc.type = shape;
    else osc.setPeriodicWave(shape);
    osc.frequency.setValueAtTime(freq, at);
    if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, at + glide);
    osc.connect(env(out, at, length, vol, attack));
    osc.start(at);
    osc.stop(at + length + .008);
  }

  function hiss(out, at, freq, vol, length, to = freq, attack = .003) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = .85;
    filter.frequency.setValueAtTime(freq, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    src.connect(filter);
    filter.connect(env(out, at, length, vol, attack));
    src.start(at, Math.random() * .1);
    src.stop(at + length + .008);
  }


  // The engine and road mix share an effects bus so blur, mute and pause fade it out too.
  // Tunings: crank frequency, volume, harmonic amplitudes. CVT and electric
  // drivelines use a continuous pitch curve rather than simulated shifts.
  const motors = {
    car:       [48, .113, [0, .37, .97, .51, .9, .31, .27, .19, .07]],
    bus:       [38, .123, [0, .58, 1, .42, .57, .20, .22, .16, .04, .09]],
    auto:      [54, .100, [0, .68, .49, 1, .28, .41, .23, .16, .10, .10]],
    bike:      [92, .082, [0, .86, 1, .62, .23, .40, .16, .06]],
    scooter:   [76, .083, [0, 1, .36, .53, .22, .13, .12]],
    electric: [118,.058,[0,1,.29,.10,.05]],
    erickshaw: [93, .049, [0, 1, .27, .09, .03]]
  };
  let motor;
  function stopMotor() {
    if (!motor) return;
    const end = ctx.currentTime + .065;
    motor.crank.stop(end);
    motor.wind.stop(end);
    motor = null;
  }
  function startMotor(ride, time) {
    const [base, level, partials] = motors[ride] || motors.auto;
    const crank = ctx.createOscillator(), wind = ctx.createBufferSource();
    const exhaust = bus(road, 0), air = bus(road, 0);
    const filter = ctx.createBiquadFilter();
    crank.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials)));
    crank.frequency.value = base * .7;
    crank.connect(exhaust);
    wind.buffer = noise;
    wind.loop = true;
    filter.type = 'bandpass';
    filter.frequency.value = 350;
    filter.Q.value = .58;
    wind.connect(filter);
    filter.connect(air);
    crank.start(time);
    wind.start(time);
    motor = {ride, base, level, crank, wind, filter, exhaust, air, last:time-.05,
      pass:time+1.1, gear:-1, shift:-1, continuous:ride==='electric'||ride==='erickshaw' || ride==='scooter'};
  }
  const shifts = [10, 23, 35, 47, 61, 78, 99, 128];
  function drive(speed, ride, nitro, airborne, driftAngle=0,pursuit=0) {
    if (!road || !playing || muted || document.hidden || !Number.isFinite(speed)) return;
    const t = ctx.currentTime;
    if(ride==='bike'&&variant==='electric')ride='electric';
    if(pursuit>0&&t>lastSiren){
      lastSiren=t+1.95;
      tone(road,t,'sine',530,.084,.46,820,.32,.05);
      tone(road,t+.32,'sine',810,.074,.48,505,.31,.05)
    }
    if (motor && motor.ride !== ride) {
      motor.exhaust.gain.setTargetAtTime(0, t, .01);
      motor.air.gain.setTargetAtTime(0, t, .01);
      stopMotor();
    }
    if (!motor) startMotor(ride, t);
    const m = motor;
    if (t - m.last < .03) return;
    m.last = t;
    window.TrackEffects?.drive(ctx,road,m,nitro,airborne?0:Math.abs(driftAngle)/36,ride==='car',window.RushCockpit?.enabled?.());
    const v = Math.min(139, Math.max(10, speed));
    const rush = m.rush = Math.sqrt((v-10)/129);
    let rev = 1 + rush * 1.2;
    if (!m.continuous) {
      let gear = Math.max(m.gear, 0);
      while (gear < shifts.length-2 && v >= shifts[gear+1]) ++gear;
      while (gear > 0 && v < shifts[gear]-1.5) --gear;
      if (m.gear !== -1 && m.gear !== gear) {
        m.shift = t;
        hiss(road,t,740,.12,.14,160);
      }
      m.gear = gear;
      rev = 1 + .48 * (v-shifts[gear]) / (shifts[gear+1]-shifts[gear]) + rush * .35;
    }
    const shaking = m.continuous ? 0 : .016*Math.sin(23*t)+.008*Math.sin(47*t);
    const pitch = m.base * (rev + shaking + (nitro ? .22 : 0) + (airborne ? .27 : 0));
    m.crank.frequency.setTargetAtTime(pitch, t, .073);
    m.exhaust.gain.setTargetAtTime(m.level * (t-m.shift < .085 ? .36 : 1) * (airborne ? .68 : 1),t,.035);
    m.wind.playbackRate.setTargetAtTime(.66 + rush * .61, t, .13);
    m.filter.frequency.setTargetAtTime(290 + rush * rush * 1030 + (nitro ? 640 : 0), t, .14);
    m.air.gain.setTargetAtTime(.035 + rush*rush*.107 + (airborne ? .038 : 0) + (nitro ? .044 : 0), t, .11);
    if(!airborne&&Math.abs(driftAngle)>=11&&t>=(m.skid||0)){
      const slip=Math.min(1,Math.abs(driftAngle)/38);
      hiss(road,t,1950+1000*slip,.045+.055*slip,.15,450);
      tone(road,t,'sine',610+310*slip,.018*slip,.14,755+275*slip,.10,.025);
      m.skid=t+.115
    }
    // A soft pass-by: sweeping tyre noise and a receding Doppler fundamental.
    if (t >= m.pass && !airborne) {
      const duration = .65 - .27*rush;
      hiss(road,t,1040+1080*rush,.14+.09*rush,duration,220,duration*.34);
      tone(road,t,'triangle',132+68*rush,.044,duration,65,duration*.78,duration*.33);
      m.pass = t + (3.4 - rush*2.1) * (.8 + .48*Math.random());
    }
  }

  // Original call and response in D, using the five notes of Bhupali.
  // Each tuple is a sixteenth-note position, pitch and optional bend in semitones.
  const phrases = [
    [[0,74],[3,78,-2],[6,81],[8,83,-2],[11,81],[14,78]],
    [[2,76],[4,74],[7,76,-2],[10,69],[13,71]],
    [[0,74,-3],[2,78],[5,76],[7,78],[10,81,-3],[14,83]],
    [[0,81],[3,78],[6,76],[8,74,-2]],
    [[2,81,-3],[4,83],[7,86,-3],[10,83],[12,81],[15,78]],
    [[1,76],[3,78,-2],[6,81],[10,76],[12,74,-3]],
    [[0,71],[3,74],[5,76,-2],[8,78],[11,81,-3],[14,76]],
    [[0,74],[6,69],[8,71],[10,74,-3],[13,76]],
    [[0,69],[6,74,-3],[10,76]],
    [[3,78,-2],[10,76],[12,74]],
    [[0,83],[3,81],[5,78],[8,76],[11,74],[14,69]],
    [[0,71],[4,74,-3],[7,78],[10,76],[12,74]]
  ];
  const order = [8,9,0,3, 0,1,2,3, 4,5,6,7, 0,1,10,11,
                 8,9,8,3, 6,7,0,1, 4,5,4,11, 2,3,10,11];

  // A different turnaround and texture closes every four bars on each station.
  const breaks={
    Bengaluru:[0,3,6,9,12,14,15],
    Mumbai:[0,2,4,7,8,10,12,15],
    Delhi:[0,5,6,8,12,13,14],
    Kolkata:[0,3,4,7,10,12,15]
  };
  const hooks={Bengaluru:[74,76,78,81,78,76,74],Kolkata:[71,74,78,81,83,81,78],Mumbai:[69,74,76,78,81,78,76,74],Delhi:[69,74,81,78,76,74,69]};
  function score(index, at) {
    const pitchOf=n=>hz(n+(regions[city]?.[0]||0));
    const b = (index >> 4) % 32;
    const i = index % 16;
    const fill = b % 4 === 3;
    const sparse = b >= 16 && b < 20;
    const root = [38, 35, 40, 33, 38, 35, 33, 38][b % 8];
    const t = at + (i % 2 ? .012 : 0);

    // Low dhol and the brighter, syncopated answer from the other head.
    if ([0, 6, 8].includes(i) || (i === 11 && !sparse) || (i === 14 && !fill)) {
      const v = i % 8 === 0 ? .43 : .28;
      tone(music,t,'sine',158,v,.28,55,.075);
      hiss(music,t,960,v * .28,.07,320);
    }
    if (i === 4 || i === 12 || (fill && i >= 13)) {
      const v = i % 4 ? .14 : .24;
      const pitch = fill && i >= 13 ? [245,294,330][i - 13] : 220;
      tone(music,t,'triangle',pitch * 1.42,v,.17,pitch,.024);
      tone(music,t,'sine',pitch * 2.1,v * .45,.09);
      hiss(music,t,2300,v * .8,.14,1000);
    }
    if (!sparse && (i === 3 || i === 7 || i === 10 || i === 15)) {
      tone(music,t,'sine',400,.095,.13,(i === 7 || i === 15) ? 294 : 370,.025);
    }
    if (i % 4 === 2 || (i % 2 && b >= 4 && !sparse)) {
      hiss(music,t,7500,i % 2 ? .024 : .052, i === 14 ? .135 : .062,5600);
    }

    if (i === 0 || i === 6 || i === 10 || (!sparse && (i === 3 || i === 14))) {
      const f = pitchOf(root + (i === 3 || i === 10 ? 12 : 0));
      tone(music,t,'triangle',f * 1.08,.23,i === 0 ? .55 : .29,f,.025);
    }
    // Off-beat drone on the fifth; leave room under the opening fanfare.
    if (b >= 2 && !sparse && (i === 2 || i === 10)) {
      tone(music,t,stringWave,pitchOf(57),.069,.17);
      tone(music,t,stringWave,pitchOf(62),.052,.19);
    }
    if(fill&&breaks[city]){
      const j=breaks[city].indexOf(i);
      if(j>=0){
        const f=pitchOf(hooks[city][j]),breath=city==='Kolkata',bell=city==='Bengaluru';
        tone(music,t,breath?'sine':stringWave,f*(breath?.92:1.025),.125,breath?.39:.21,f,.057,.01);
        if(bell)tone(music,t,'sine',f*2.02,.033,.34);
        if(city==='Mumbai'||city==='Delhi')tone(music,t,'triangle',city==='Mumbai'?248:335,.145,.135,city==='Mumbai'?108:144,.064);
      }
      return
    }
    const entry = phrases[order[b]].find(n => n[0] === i);
    if (entry) {
      const f = pitchOf(entry[1]);
      const start = pitchOf(entry[1] + (entry[2] || .18));
      tone(music,t,stringWave,start,.136,.42,f,.048);
      tone(music,t,'sine',f * 2.006,.041,.21);
      // A quiet sympathetic ring follows the plucked note.
      tone(music,t + step * 3,'sine',f * .998,.039,.36);
    }
  }

  function schedule() {
    if (!music) return;
    const now = ctx.currentTime;
    if (when < now) when = now + .01;
    while (when < now + .16) {
      score(tick++, when);
      when += step;
    }
  }
  const gain=()=>bg*(deck?.66:.52);
  function fadeOut(n){
    n.gain.setTargetAtTime(0,ctx.currentTime,.01);
    setTimeout(()=>n.disconnect(),115)
  }
  function stopMusic(){
    if(!music)return;
    clearInterval(timer);timer=null;
    if(deck){
      playhead=(playhead+Math.max(0,ctx.currentTime-started))%deck.loopEnd;
      deck.stop(ctx.currentTime+.052);deck=null
    }
    fadeOut(music);music=null
  }
  function sync() {
    if(!playing||muted||!sfx||!commentary||document.hidden)stopSpeech();
    if(muted||!sfx||document.hidden){window.RushVoice?.stopPlayback?.();window.RushAnnouncer?.stop?.()}
    if(!ctx||!master)return;
    const audible=!muted&&!document.hidden;
    const now=ctx.currentTime,active=audible&&ctx.state==='running';
    master.gain.setTargetAtTime(audible?.84:0,now,.012);
    main.gain.setTargetAtTime(sfx,now,.018);
    if(active&&playing&&sfx>0){
      if(!road)road=bus(main,.67)
    }else if(road){stopMotor();fadeOut(road);road=null}
    if(!active||!(playing||preview)||choice==='off'||bg===0){stopMusic();return}
    if(music)return;
    if(choice==='rush')preload();
    music=bus(master,0);
    if(choice==='rush'&&tune){
      deck=ctx.createBufferSource();deck.buffer=tune;deck.loop=true;
      deck.loopEnd=Math.min(40,tune.duration);deck.connect(music);
      started=now+.009;deck.start(started,playhead%deck.loopEnd)
    }else{
      step=60/(4*(regions[city]?.[1]||124));
      when=now+.025;schedule();timer=setInterval(schedule,40)
    }
    music.gain.setTargetAtTime(gain(),now,.04)
  }
  function mix(opts){
    if(opts.station&&['rush','city','off'].includes(opts.station)&&opts.station!==choice){
      stopMusic();choice=opts.station;tick=playhead=0
    }
    if(opts.bg!=null)bg=bounded(opts.bg);
    if(opts.sfx!=null)sfx=bounded(opts.sfx);
    if(typeof opts.commentary==='boolean')commentary=opts.commentary;
    try{localStorage.setItem(storeKey,JSON.stringify({bg,sfx,station:choice,commentary}))}catch{}
    sync();
    if(music){music.gain.cancelScheduledValues(ctx.currentTime);music.gain.setTargetAtTime(gain(),ctx.currentTime,.016)}
  }

  function fx(name) {
    if (muted || document.hidden) return;
    if (!ctx || ctx.state !== 'running') unlock();
    // Queue the first cue while a gesture-triggered resume is still resolving.
    if (!main || ctx.state === 'closed') return;
    const t = ctx.currentTime + .003;
    if (Object.hasOwn(impactGap,name)) {
      const delta = t-(lastImpact.get(name) ?? -1);
      if (delta >= 0 && delta < impactGap[name]) return;
      lastImpact.set(name,t);
    }
    if(music&&sfx>0&&t-lastDuck>.24&&['contact','penalty','overdrive','nitro','perfect','spin','smash'].includes(name)){
      lastDuck=t;music.gain.cancelScheduledValues(t);music.gain.setTargetAtTime(gain()*.53,t,.018);
      music.gain.setTargetAtTime(gain(),t+.16,.145)
    }
    const note = (s, p, v, d) => tone(main,t+s,'sine',hz(p),v,d);
    switch (name) {
      case 'coin': {
        if (t - lastCoin < .035) return;
        chain = t - lastCoin < .52 ? (chain + 1) % 5 : 0;
        lastCoin = t;
        const p = [81,83,86,88,90][chain];
        note(0,p,.175,.112);
        note(.038,p+7,.121,.18);
        note(0,p+12,.048,.066);
        break;
      }
      case 'spin':
        hiss(main,t,460,.28,.43,7100,.17);
        [76,83,88].forEach((p,i)=>note(.068*i,p,.115,.17));break;
      case 'perfect':
        tone(main,t,'sine',120,.36,.32,42,.072);
        [74,81,86,93].forEach((p,i)=>note(.055*i,p,.14,.27));break;
      case 'jump':
        tone(main,t,'triangle',260,.26,.33,880,.21);
        hiss(main,t,580,.09,.34,5400,.07);
        break;
      case 'land':
        tone(main,t,'sine',122,.34,.22,44,.084);
        hiss(main,t,530,.18,.14,145);
        break;
      case 'swipe':
        hiss(main,t,680,.23,.155,5200,.053);
        tone(main,t,'triangle',132,.075,.135,338,.084,.038);
        break;
      case 'contact':
        // Dry snap, then the low suspension kick and a short skid.
        hiss(main,t,3100,.24,.065,960,.001);
        tone(main,t,'triangle',303,.21,.125,131,.034,.002);
        tone(main,t+.009,'sine',151,.275,.215,58,.065);
        hiss(main,t+.022,1050,.115,.19,430,.019);
        break;
      case 'bodywork':
        // A heavier strike with two inharmonic metal resonances.
        tone(main,t,'triangle',173,.29,.24,53,.071,.002);
        hiss(main,t,1660,.26,.17,290,.002);
        tone(main,t+.004,'sine',967,.097,.195,908,.145);
        tone(main,t+.007,'sine',1647,.057,.126,1615,.089);
        hiss(main,t+.052,3100,.14,.12,1320);
        break;
      case 'penalty':
        tone(main,t,'sine',129,.23,.18,48,.063);
        hiss(main,t,460,.12,.1,160);
        tone(main,t+.050,hornWave,659,.113,.195,622,.11);
        tone(main,t+.185,hornWave,440,.125,.295,392,.18);
        break;
      case 'crash':
        tone(main,t,'triangle',220,.46,.64,33,.4);
        hiss(main,t,1700,.51,.67,85);
        for (let i=0; i<5; i++) {
          tone(main,t+i*.051,'triangle',540+i*130,.09,.18,113,.13);
          hiss(main,t+i*.054,4200,.16,.15,980);
        }
        tick = chain = 0;
        lastCoin = -1;
        break;
      case 'signal':
        tone(main,t,'sine',587,.15,.17);
        tone(main,t,'triangle',216,.13,.15,75,.06);
        break;
      case 'finishCam':
        tone(main,t,'triangle',230,.13,.65,56,.51,.052);
        hiss(main,t,2600,.056,.53,470);
        note(.27,76,.15,.44);note(.39,81,.12,.6);
        break;
      case 'lightsOut':
        tone(main,t,'sine',1175,.14,.28);
        tone(main,t,'triangle',75,.18,.37,224,.28);
        hiss(main,t,500,.13,.32,4400,.08);
        break;
      case 'roll':
      case 'start':
        stopMusic();playhead=0;
        tick = chain = 0;
        lastCoin = -1;
        if(name==='roll'){
          tone(main,t,'sine',146,.28,.68,48,.13);
          tone(main,t,'triangle',73,.09,.68,146,.47);
          hiss(main,t,570,.10,.52,4100,.12);
          break
        }
        [62,66,69,74].forEach((p,i) => tone(main,t+i*.068,stringWave,hz(p),.21,.32));
        break;
      case 'select':
        note(0,76,.135,.08);
        note(.041,81,.092,.10);
        break;
      case 'overdrive':
        [82,164,246].forEach((f,i)=>tone(main,t+.04*i,'triangle',f,.18,.68,f*3.8,.38));
        hiss(main,t,930,.36,.68,7500,.1);
        break;
      case 'nitro':
        hiss(main,t,220,.26,.72,6400,.17);
        tone(main,t,'triangle',90,.28,.65,520,.46);
        tone(main,t+.11,'sine',230,.19,.59,820,.39);
        break;
      case 'boost':
        hiss(main,t,245,.26,.66,6700,.19);
        [110,165,220].forEach(f => tone(main,t,'triangle',f,.14,.57,f*4,.42,.1));
        break;
      case 'record':
        [74,78,81,83,86,81,86].forEach((p,i) => {
          const offset = [0,.082,.164,.246,.38,.55,.66][i];
          tone(main,t+offset,stringWave,hz(p),.21,i === 6 ? .69 : .35);
          note(offset,p+12,.069,.25);
        });
        break;
      case 'horn':
        for (const delay of [0,.13]) for (const f of ({bus:[175,220],bike:[460,580],electric:[590,740],auto:[410,520],car:[335,420],scooter:[530,660],erickshaw:[470,590]}[motor?.ride]||[370,466])) {
          tone(main,t+delay,hornWave,f*.91,.18,delay ? .32 : .17,f,.017,.023);
        }
        break;
      case 'smash':
        hiss(main,t,1300,.36,.26,190);
        tone(main,t,'triangle',140,.29,.24,52,.09);
        for (let i=0; i<3; i++) hiss(main,t+i*.037,3700,.18,.095,810);
        break;
    }
  }

  document.addEventListener('visibilitychange', sync);
  window.rushAudio = {
    unlock, drive, preload, mix, nearMiss, comment, sayLocal, stopSpeech,
    duckLine(duration){
      if(!ctx||!music)return;
      const t=ctx.currentTime;
      music.gain.cancelScheduledValues(t);
      music.gain.setTargetAtTime(gain()*.33,t,.021);
      music.gain.setTargetAtTime(gain(),t+Math.max(.1,duration-.075),.115)
    },
    voiceBus(){
      if(muted||!sfx||document.hidden)return null;
      if(!ctx||ctx.state!=='running')unlock();
      return ctx&&main?{ctx,main}:null
    },
    levels:()=>({station:choice,bg,sfx,muted,commentary}),
    preview(on,place){
      preview=!!on;city=place||city;
      if(preview)unlock();
      sync()
    },
    mute(value) {
      muted = !!value;
      if (!muted && playing) unlock();
      else sync();
    },
    play(place,bike) {
      if(place){
        lastCall=lastPass=-Infinity;lastIndex=-1;
        if(commentary)try{window.speechSynthesis?.getVoices()}catch{}
      }
      city=place||city;variant=bike||variant;preview=false;playing=true;unlock()
    },
    pause() { preview=false;playing=false;sync() },
    fx
  };
})();
