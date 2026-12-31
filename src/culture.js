/* Fictional Gully Rush street chatter. No accounts, network or personal data. */
(() => {
  'use strict';
  const cities={
    Bengaluru:{
      posts:[
        ["Peak-hour support desk","Silk Board ETA: emotionally, I am already there."],
        ["Bangalore weather club","Packed sunscreen. Needed an umbrella. Wore a hoodie home."],
        ["Indiranagar group chat","Plan A: breakfast. Plan B: book a table for breakfast next weekend."],
        ["ORR stand-up","Yesterday: stuck in traffic. Today: stuck in traffic. Blocker: traffic."],
        ["Auto-meter committee","Meter? The debate has a sprint backlog now, guru."],
        ["Darshini fandom","One by two coffee. Fully shared subscription, no premium plan."],
        ['Filter coffee crew','Swalpa adjust maadi. Coffee first, sprint review later.'],
        ['Indiranagar pit stop','One signal away is a unit of time, not distance.'],
        ['Cloud kitchen radio','Order packed, helmet on. Koramangala, your dose is on the way!'],
        ['Metro regular','Purple Line arrived before our group chat decided where to eat.'],
        ['Weekend cricket club','Rain stopped play. Filter coffee did not.'],
        ['Office gully','Deployed on Friday. Now the only thing in production is traffic.']
      ],
      reactions:{
        nitro:["Office gully","Maga, the build is green. Nitro deployed."],
        charged:["Darshini crew","Coffee meter full. Time to concentrate."],
        deliveryMiss:["Kitchen crew","Ayyo, wrong bay! Order status: re-routing."],
        touchdown:["Flyover chat","Sakkat landing! Even the stand-up meeting applauded."],
        checkpoint:['Signal-side adda','Sakkath! Another checkpoint ticked off.'],
        deliveryPickup:['Kitchen crew','Parcel secured. Bisi bisi, handle with care!'],
        deliveryDrop:['Food run desk','Delivered! Full marks for getting dinner there.'],
        perfectDrift:['Garage crew','Ayyo, that clean drift deserves a fresh filter coffee.'],
        finish:['Gully scoreboard','Finish line, maga! Take a breather.']
      },
      posters:['FILTER KAAPI','GULLY CRICKET','WEEKEND ADDA','METRO + MIX','DOSE RUN','RAIN OR SHINE',"SWALPA ADJUST","PEAK HOUR CLUB","KAAPI BREAK","DOSA DEBATE","AUTO METER?","MONSOON MVP"]
    },
    Kolkata:{
      posts:[
        ["Para meme desk","The adda agenda: football, politics, fish. Actual duration: until the tea runs out."],
        ["Phuchka pressure group","Jhaal kom, please. Also, ekta extra tok jol."],
        ["Puja logistics","Five pandals in one evening? The group chat just opened a spreadsheet."],
        ["College Street bargain club","Budget: one book. Checkout: entire intellectual personality upgrade."],
        ["Rainy-day adda","Brishti outside, khichuri inside. Every other plan cancelled."],
        ["Derby discussion desk","Final whistle was yesterday. The para analysis is still live."],
        ['Para adda','Dada, cha ta ready. The debate is still in extra time.'],
        ['North Kolkata food desk','Phuchka now, mishti later. The route planner is doing overtime.'],
        ['Para football club','Sunday derby: the whole lane is already discussing the starting eleven.'],
        ['Book fair crew','Bought one book. Came home with seven and a very optimistic tote bag.'],
        ['Tram bell corner','That old tram bell still sounds like the city waking up.'],
        ['Pandal workshop','Puja lights testing tonight. Everyone has an opinion on the playlist.']
      ],
      reactions:{
        nitro:["Para radio","Phuchkar jhaal has entered the nitro tank."],
        charged:["Cha corner","Battery full, cha finished. Cholo!"],
        deliveryMiss:["Food run desk","Arre dada, the parcel still needs its stop."],
        touchdown:["Para sports club","Ki landing! The para scoreboard approves."],
        checkpoint:['Para radio','Darun! Another corner of the city in the books.'],
        deliveryPickup:['North Kolkata kitchen','Gorom singara secured. Ektu shabdhane!'],
        deliveryDrop:['Food run desk','Parcel delivered. Ek cup cha for the road?'],
        perfectDrift:['Garage adda','Ki sundor control! Clean drift, no drama.'],
        finish:['Para scoreboard','Shabash! Time for cha and a good adda.']
      },
      posters:['PARA DERBY','CHA + ADDA','BOOK MELA','PUJA LIGHTS','PHUCHKA BREAK','GULLY FOOTBALL',"EK CUP CHA","PARA ADDA LIVE","DERBY DEBATE","EXTRA TOK JOL","BONGO BOOK CLUB","PUJA COUNTDOWN"]
    },
    Mumbai:{
      posts:[
        ["Local train group chat","In Mumbai, “almost there” may include two train changes and a cutting chai."],
        ["Monsoon helpdesk","Today’s dress code: outfit, raincoat, spare outfit."],
        ["Auto queue","Bhau, destination negotiation has entered round three."],
        ["Dabba committee","Forgot the meeting. Never forgot the lunch dabba."],
        ["Film set chai","The plot twist is that the spot dada has the best snacks."],
        ["Mumbai rent meme desk","Wanted: sea-facing apartment. Found: sea-facing phone wallpaper."],
        ['Local train regular','Reached the platform just in time. The group chat is still asking ETA.'],
        ['Cutting chai crew','Bhau, one cutting and one vada pav. That is the plan.'],
        ['Dabba dispatch','Lunch boxes sorted. Every stop needs its own little clock.'],
        ['Bandra film club','Our short film is ready. The interval snacks have a bigger budget.'],
        ['Monsoon watch','Umbrella, raincoat, spare socks. Mumbai starter pack.'],
        ['Gully cricket club','Six into the next building means somebody has to fetch the ball.']
      ],
      reactions:{
        nitro:["Local train regular","Express mode engaged, bhau."],
        charged:["Cutting chai crew","Full charge, just like the morning chai queue."],
        deliveryMiss:["Dabba desk","Wrong station, bhau. Recheck the delivery stop."],
        touchdown:["Film club","One-take landing. No retake needed!"],
        checkpoint:['Station-side radio','Mast! Next checkpoint on the board.'],
        deliveryPickup:['Dabba desk','Dabba packed. Sambhal ke, bhau!'],
        deliveryDrop:['Dabba desk','Parcel delivered. Proper Mumbai timing!'],
        perfectDrift:['Garage crew','Ekdum solid control, bhau. Clean drift!'],
        finish:['Gully scoreboard','Race complete. Cutting chai break, boss.']
      },
      posters:['CUTTING CHAI','DABBA EXPRESS','LOCAL CLUB','GULLY CINEMA','MONSOON MIX','VADA PAV STOP',"CUTTING BREAK","BHAU EXPRESS","DABBA CLUB","LOCAL MODE","RAIN CHECK","FILMY GULLY"]
    },
    Delhi:{
      posts:[
        ["Momo committee","Bhai, order six. Eat five while deciding the fifth should count as a starter."],
        ["Metro group chat","Everyone is five minutes away. Everyone is on a different line."],
        ["Winter fog newsroom","Visibility: zero. Chai cravings: maximum."],
        ["Colony parking group","Parking spot found. Entire family group has been informed."],
        ["CP weekend plan","Meet at a block. Which block? The group chat has entered a circular discussion."],
        ["North Campus debate club","The assignment can wait. The chai pe charcha cannot."],
        ['Colony cricket club','Bhai, the boundary is the parked scooter. Everyone agreed before the match.'],
        ['Momo corner','Steamed or fried? This debate has outlasted three seasons.'],
        ['Metro regular','One more interchange and I deserve a plate of chole bhature.'],
        ['North Campus crew','Assignment due tonight, chai discussion scheduled for right now.'],
        ['Winter street radio','Fog outside, hot parathas inside. The correct winter strategy.'],
        ['Market film club','Our poster is done. Casting is basically whoever comes to the chai stall.']
      ],
      reactions:{
        nitro:["Momo corner","Full josh, bhai! Extra chutney mode."],
        charged:["Winter chai crew","Charge full. Chai break can wait."],
        deliveryMiss:["Food run desk","Arre yaar, wrong stop! Check the delivery bay."],
        touchdown:["Colony cricket club","Perfect landing, bhai. Colony crowd is impressed."],
        checkpoint:['Market radio','Badhiya, bhai! Checkpoint clear.'],
        deliveryPickup:['Momo corner','Parcel ready. Keep it upright, boss.'],
        deliveryDrop:['Food run desk','Ho gaya! Another delivery checked off.'],
        perfectDrift:['Garage crew','Kya control hai, bhai! Clean drift.'],
        finish:['Colony scoreboard','Race done. Chalo, chai pe charcha.']
      },
      posters:['MOMO DEBATE','COLONY CRICKET','METRO CLUB','CAMPUS CHAI','WINTER DHABA','GULLY CINEMA',"BHAI CHAI","MOMO LEAGUE","METRO MOOD","FULL JOSH","FOG MODE","CP CIRCLE"]
    }
  };
  // Original local quips; route keys are from RushRoutes, not external social posts.
  const trackMemes={
  "Bengaluru": {
    "bridge": "Tin Factory: “one signal away” is a whole chapter.",
    "cooke": "Cooke Town bakery first, Koramangala plan later.",
    "sol55": "Indiranagar brunch plans have entered the group chat.",
    "bsf": "Shivajinagar snacks are the real pit-stop strategy.",
    "double": "Silk Board moving? Screenshot this rare game moment.",
    "east": "Bellandur stand-up: traffic is today’s blocker.",
    "fly": "Electronic City sprint: production traffic, literally.",
    "hebbal": "Hebbal exit plan needs its own project manager.",
    "south": "JP Nagar detour or coffee? Yes, guru.",
    "north": "Manyata traffic: pending review since morning.",
    "west": "West side: bun, coffee and one more flyover.",
    "airport": "Airport ETA: add a snack buffer, maga.",
    "hosur": "Madiwala to E-City: this commute has a backlog.",
    "nice": "NICE Road: the name is doing some heavy lifting.",
    "full": "ORR full loop: the original never-ending sprint.",
    "satellite": "Ring-road detour powered by chai and optimism.",
    "sapa": "Maddur vade is the unofficial halfway reward.",
    "concept": "Future ring road: the ultimate roadmap meme.",
    "square": "Bakery Corner, two dogs, zero meeting invites."
  },
  "Mumbai": {
    "marine": "Marine Drive evening plan: sea breeze and bhel.",
    "sea": "Bandra to Worli: today’s sea-facing upgrade."
  },
  "Delhi": {
    "outer-del": "Munirka to Chirag Dilli: momo debate unlocked.",
    "gate": "India Gate evening: kulfi plan confirmed.",
    "ring-del": "Dhaula Kuan: the group chat is five minutes away."
  },
  "Kolkata": {
    "kol-north": "North Kolkata run: ekstra tok jol, please!",
    "kol-saltlake": "Salt Lake blocks: the adda needs a navigation pin.",
    "howrah": "Howrah to Park Street: the roll is calling, dada.",
    "kol-vip": "Baguiati ETA: cha first, calculation later.",
    "kol-newtown": "Sector V sprint: office done, adda pending.",
    "kol-south": "Gariahat plans: one shopping bag became four."
  }
};
  const known=city=>Object.hasOwn(cities,city);
  const copy=([from,text])=>({from,text});
  function posts(city){return known(city)?cities[city].posts.map(copy):[]}
  function poster(city,id,evening=false){
    if(!known(city)||!Number.isInteger(id)||id<0)return '';
    const signs=cities[city].posters;
    return signs[id%6+(evening?6:0)]
  }
  function trackLine(city,route){
    if(!known(city)||!route||route.city!==city)return '';
    const map=trackMemes[city],id=route.parentId||route.id;
    return Object.hasOwn(map,id)?map[id]:''
  }
  function trackPost(city,route){
    const text=trackLine(city,route);
    return text?{from:'Track-side meme',text}:null
  }
  function session(city,route){return {city,track:trackPost(city,route),seen:new Set(),entries:[]}}
  function record(feed,event,value){
    if(event==='touchdown'&&!value?.perfect)return false;
    if(!feed||!known(feed.city)||feed.seen.has(event))return false;
    const reactions=cities[feed.city].reactions;
    if(!Object.hasOwn(reactions,event))return false;
    feed.seen.add(event);
    feed.entries.push({...copy(reactions[event]),event});
    return true
  }
  function recent(feed){return feed?feed.entries.slice().reverse().map(entry=>({...entry})):[]}
  function list(items){
    const root=document.createElement('ul');root.className='cultureList';
    for(const item of items){
      const li=document.createElement('li'),from=document.createElement('strong'),body=document.createElement('span');
      from.textContent=item.from;body.textContent=item.text;li.append(from,body);root.append(li)
    }
    return root
  }
  function recap(parent,feed){
    const entries=recent(feed);
    if(!entries.length)return;
    const section=document.createElement('details'),summary=document.createElement('summary');
    section.className='cultureRecap';summary.textContent='Street Feed · '+entries.length+' race reaction'+(entries.length===1?'':'s');
    const note=document.createElement('small');note.textContent='Fictional in-game reactions, not live social posts.';
    section.append(summary,note,list(feed.track?[feed.track,...entries]:entries));parent.append(section)
  }
  function archive(items){
    const details=document.createElement('details'),summary=document.createElement('summary');
    details.className='cultureRecap';summary.textContent='More street memes · '+items.length;
    details.append(summary,list(items));return details
  }
  window.RushCulture={posts,poster,trackLine,trackPost,session,record,recent,list,recap,archive};
})();
