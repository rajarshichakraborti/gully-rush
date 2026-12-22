/* Gully Rush v64. All obstacle timing and collision decisions are in metres and seconds. */
(() => {
  'use strict';
  const rides={
    car:{turn:6.2,air:1.13,hit:.48,charge:16,duration:6,pace:83,name:'Stunt taxi',perk:'Double points for a perfect landing'},
    bike:{turn:7.8,air:1.18,hit:.34,charge:18,duration:6,name:'Bike',perk:'Quick turns and longer jumps'},
    scooter:{turn:7,air:1.14,hit:.32,charge:19,duration:5,name:'Scooter',perk:'Pulls in coins from adjacent lanes',magnet:1.06},
    auto:{turn:5.9,air:1.09,hit:.44,charge:14,duration:6,name:'Auto',perk:'Rampage in just 14 coins'},
    erickshaw:{turn:5.3,air:1.11,hit:.425,charge:18,duration:10,name:'E-rickshaw',perk:'10 seconds of Rampage'},
    bus:{turn:4.7,air:1.04,hit:.50,charge:18,duration:8,name:'Bus',perk:'Smashes barriers and cones'}
  };
  const bikes=Object.freeze({
    sport:{name:'Sport',display:'Sport bike',perk:'Highest top speed',pace:85},
    delivery:{name:'Delivery',display:'Delivery rider',perk:'Wider coin pickup and 12-coin Rampage',magnet:1.03,charge:12,pace:79},
    electric:{name:'E-bike',display:'Electric bike',perk:'Double Nitro charge from coins',turn:8.25,pace:80},
    rapido:{name:'Bike taxi',display:'Rapido style',perk:'One close pass fills Nitro',turn:8.6,pace:80},
    splendor:{name:'Commuter',display:'Splendor style',perk:'Quick recovery after a hit',turn:8,pace:80}
  });
  const cities=['Bengaluru','Mumbai','Delhi','Kolkata'];
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  class Run{
    constructor(ride,city,seed,emit=()=>{},variant="sport"){
      this.ride=ride;this.variant=ride==='bike'&&Object.hasOwn(bikes,variant)?variant:'sport';
      this.spec=ride==='bike'?{...rides.bike,...bikes[this.variant]}:rides[ride];this.city=city;this.seed=seed>>>0;this.emit=emit;
      this.lane=0;this.x=0;this.air=0;this.height=0;this.lean=0;this.squash=0;
      this.d=0;this.t=0;this.v=30;this.n=0;this.items=[];this.straights=[];this.next=96;this.prev=0;
      this.zone=0;this.bonus=0;this.score=0;this.coins=0;this.bridges=0;this.smashes=0;
      this.power=0;this.charge=0;
      this.nitro=0;this.fuel=0;this.boosts=0;this.nitroBonus=0;this.cruise=30;this.surge=0;
      this.grace=0;this.over='';this.flash=0;this.warn='';this.buffer=0;
    }
    rand(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
    add(kind,lane,d,more={}){this.items.push({kind,d,lane,...more})}
    jump(){
      if(this.over)return;
      if(this.air>0){if(this.air<.16)this.buffer=.17;return}
      this.air=this.spec.air;this.buffer=0;this.emit('jump')
    }
    refuel(units){
      if(this.nitro<=0)this.fuel=Math.min(12,this.fuel+units);
    }
    fire(){
      if(this.over||this.fuel<12||this.nitro>0)return false;
      this.nitro=4;this.boosts++;this.fuel=0;this.emit('nitro');return true;
    }
    award(value){
      if(this.nitro>0){this.nitroBonus+=value;value*=2}
      this.bonus+=value;return value
    }
    coin(it){
      it.done=true;this.coins++;this.award(this.power>0?50:25);this.refuel(this.variant==='electric'?2:1);this.emit('coin',it.lane);
      if(this.power<=0&&++this.charge>=this.spec.charge){
        this.charge=0;this.power=this.spec.duration;this.emit('boost');
      }
    }
  }
  window.Gully={Run,rides,bikes,cities,clamp};
})();
