/* Fictional Gully Rush street chatter. No accounts, network or personal data. */
(() => {
  'use strict';
  const cities={
    Bengaluru:{
      posts:[
        ['Filter coffee crew','Swalpa adjust maadi. Coffee first, sprint review later.'],
        ['Indiranagar pit stop','One signal away is a unit of time, not distance.'],
        ['Cloud kitchen radio','Order packed, helmet on. Koramangala, your dose is on the way!'],
        ['Metro regular','Purple Line arrived before our group chat decided where to eat.'],
        ['Weekend cricket club','Rain stopped play. Filter coffee did not.'],
        ['Office gully','Deployed on Friday. Now the only thing in production is traffic.']
      ],
      reactions:{
        checkpoint:['Signal-side adda','Sakkath! Another checkpoint ticked off.'],
        deliveryPickup:['Kitchen crew','Parcel secured. Bisi bisi, handle with care!'],
        deliveryDrop:['Food run desk','Delivered! Full marks for getting dinner there.'],
        perfectDrift:['Garage crew','Ayyo, that clean drift deserves a fresh filter coffee.'],
        finish:['Gully scoreboard','Finish line, maga! Take a breather.']
      },
      posters:['FILTER KAAPI','GULLY CRICKET','WEEKEND ADDA','METRO + MIX','DOSE RUN','RAIN OR SHINE']
    },
    Kolkata:{
      posts:[
        ['Para adda','Dada, cha ta ready. The debate is still in extra time.'],
        ['North Kolkata food desk','Phuchka now, mishti later. The route planner is doing overtime.'],
        ['Para football club','Sunday derby: the whole lane is already discussing the starting eleven.'],
        ['Book fair crew','Bought one book. Came home with seven and a very optimistic tote bag.'],
        ['Tram bell corner','That old tram bell still sounds like the city waking up.'],
        ['Pandal workshop','Puja lights testing tonight. Everyone has an opinion on the playlist.']
      ],
      reactions:{
        checkpoint:['Para radio','Darun! Another corner of the city in the books.'],
        deliveryPickup:['North Kolkata kitchen','Gorom singara secured. Ektu shabdhane!'],
        deliveryDrop:['Food run desk','Parcel delivered. Ek cup cha for the road?'],
        perfectDrift:['Garage adda','Ki sundor control! Clean drift, no drama.'],
        finish:['Para scoreboard','Shabash! Time for cha and a good adda.']
      },
      posters:['PARA DERBY','CHA + ADDA','BOOK MELA','PUJA LIGHTS','PHUCHKA BREAK','GULLY FOOTBALL']
    },
    Mumbai:{
      posts:[
        ['Local train regular','Reached the platform just in time. The group chat is still asking ETA.'],
        ['Cutting chai crew','Bhau, one cutting and one vada pav. That is the plan.'],
        ['Dabba dispatch','Lunch boxes sorted. Every stop needs its own little clock.'],
        ['Bandra film club','Our short film is ready. The interval snacks have a bigger budget.'],
        ['Monsoon watch','Umbrella, raincoat, spare socks. Mumbai starter pack.'],
        ['Gully cricket club','Six into the next building means somebody has to fetch the ball.']
      ],
      reactions:{
        checkpoint:['Station-side radio','Mast! Next checkpoint on the board.'],
        deliveryPickup:['Dabba desk','Dabba packed. Sambhal ke, bhau!'],
        deliveryDrop:['Dabba desk','Parcel delivered. Proper Mumbai timing!'],
        perfectDrift:['Garage crew','Ekdum solid control, bhau. Clean drift!'],
        finish:['Gully scoreboard','Race complete. Cutting chai break, boss.']
      },
      posters:['CUTTING CHAI','DABBA EXPRESS','LOCAL CLUB','GULLY CINEMA','MONSOON MIX','VADA PAV STOP']
    },
    Delhi:{
      posts:[
        ['Colony cricket club','Bhai, the boundary is the parked scooter. Everyone agreed before the match.'],
        ['Momo corner','Steamed or fried? This debate has outlasted three seasons.'],
        ['Metro regular','One more interchange and I deserve a plate of chole bhature.'],
        ['North Campus crew','Assignment due tonight, chai discussion scheduled for right now.'],
        ['Winter street radio','Fog outside, hot parathas inside. The correct winter strategy.'],
        ['Market film club','Our poster is done. Casting is basically whoever comes to the chai stall.']
      ],
      reactions:{
        checkpoint:['Market radio','Badhiya, bhai! Checkpoint clear.'],
        deliveryPickup:['Momo corner','Parcel ready. Keep it upright, boss.'],
        deliveryDrop:['Food run desk','Ho gaya! Another delivery checked off.'],
        perfectDrift:['Garage crew','Kya control hai, bhai! Clean drift.'],
        finish:['Colony scoreboard','Race done. Chalo, chai pe charcha.']
      },
      posters:['MOMO DEBATE','COLONY CRICKET','METRO CLUB','CAMPUS CHAI','WINTER DHABA','GULLY CINEMA']
    }
  };
  const known=city=>Object.hasOwn(cities,city);
  const copy=([from,text])=>({from,text});
  function posts(city){return known(city)?cities[city].posts.map(copy):[]}
  function poster(city,id){
    if(!known(city)||!Number.isInteger(id)||id<0)return '';
    const signs=cities[city].posters;
    return signs[id%signs.length]
  }
  function session(city){return {city,seen:new Set(),entries:[]}}
  function record(feed,event){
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
    section.append(summary,note,list(entries));parent.append(section)
  }
  window.RushCulture={posts,poster,session,record,recent,list,recap};
})();
