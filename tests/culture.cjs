'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
global.window=global;
const src=name=>fs.readFileSync(path.join(__dirname,'../src',name),'utf8');
vm.runInThisContext(src('culture.js'));
const cities=['Bengaluru','Kolkata','Mumbai','Delhi'],events=['checkpoint','deliveryPickup','deliveryDrop','perfectDrift','nitro','charged','deliveryMiss','touchdown','finish'];
let posts=0,signs=0,reactions=0;
for(const city of cities){
  const feed=RushCulture.session(city),items=RushCulture.posts(city);
  assert.equal(items.length,12);posts+=items.length;
  assert.equal(new Set(items.map(v=>v.text)).size,12);
  for(const {from,text} of items)assert.ok(from&&text&&!/https?:|@|www\./i.test(from+' '+text));
  items[0].text='change';assert.notEqual(RushCulture.posts(city)[0].text,'change');
  const posters=[...Array.from({length:6},(_,i)=>RushCulture.poster(city,i)),...Array.from({length:6},(_,i)=>RushCulture.poster(city,i,true))];
  signs+=posters.length;assert.equal(new Set(posters).size,12);
  assert.equal(RushCulture.poster(city,6),posters[0]);assert.equal(RushCulture.poster(city,-1),'');
  assert.equal(RushCulture.record(feed,'touchdown',{perfect:false}),false);
  for(const event of events){
    assert.equal(RushCulture.record(feed,event,{perfect:true}),true);
    assert.equal(RushCulture.record(feed,event,{perfect:true}),false);
  }
  assert.equal(RushCulture.record(feed,'unknown'),false);
  assert.equal(RushCulture.record(feed,'__proto__'),false);
  assert.equal(RushCulture.record(null,'finish'),false);
  assert.deepEqual(RushCulture.recent(feed).map(x=>x.event),events.slice().reverse());
  reactions+=RushCulture.recent(feed).length;
  for(const {from,text} of RushCulture.recent(feed))assert.ok(from&&text&&!/https?:|@|www\./i.test(from+' '+text));
  RushCulture.recent(feed)[0].text='change';assert.notEqual(RushCulture.recent(feed)[0].text,'change');
  assert.equal(RushCulture.recent(RushCulture.session(city)).length,0)
}
assert.deepEqual(RushCulture.posts('unknown'),[]);
assert.equal(RushCulture.poster('constructor',0),'');
assert.equal(RushCulture.record(RushCulture.session('unknown'),'finish'),false);
const html=src('index.html');
assert.equal((html.match(/id="cultureFeed"/g)||[]).length,1);
assert.ok(html.indexOf('culture.js')<html.indexOf('street-art.js'));
assert.ok(html.indexOf('culture.js')<html.indexOf('game.js'));
assert.ok(html.includes('culture.css'));
assert.equal((html.match(/id="gridMeme"/g)||[]).length,1);
assert.ok(src('game.js').includes("put('gridMeme',RushCulture.trackLine(run.city,run.route))"));
assert.ok(src('game.js').includes('RushCulture.recap'));
assert.ok(src('street-art.js').includes('RushCulture?.poster'));
console.log(`Culture assertions passed: ${posts} posts, ${signs} posters, ${reactions} reactions across ${cities.length} cities.`);
// DOM smoke test: the feed renders using text, not HTML injection.
class Element {
  constructor(tag){this.tagName=tag;this.children=[];this.className='';this.textContent=''}
  append(...children){this.children.push(...children)}
  set innerHTML(value){throw Error('Culture posts must not use HTML injection')}
}
global.document={createElement:tag=>new Element(tag)};
const list=RushCulture.list(RushCulture.posts('Kolkata'));
assert.equal(list.tagName,'ul');assert.equal(list.children.length,12);
assert.equal(list.children[0].children[0].tagName,'strong');
assert.match(list.children[0].children[1].textContent,/adda/);
const container=new Element('div'),feed=RushCulture.session('Kolkata');
RushCulture.recap(container,feed);assert.equal(container.children.length,0);
RushCulture.record(feed,'deliveryDrop');RushCulture.record(feed,'finish');
RushCulture.recap(container,feed);
assert.equal(container.children.length,1);assert.equal(container.children[0].tagName,'details');
assert.match(container.children[0].children[0].textContent,/2 race reactions/);
assert.match(container.children[0].children[1].textContent,/not live social posts/);
assert.equal(container.children[0].children[2].children.length,2);
const archive=RushCulture.archive(RushCulture.posts('Delhi').slice(6));
assert.equal(archive.tagName,'details');assert.equal(archive.children[1].children.length,6);
console.log('Street Feed rendering, archive and race recap DOM assertions passed.');
// Every actual route (including City Cup derivatives) gets its own original joke.
for(const file of ['physics.js','three-r180.js','traces.js','routes.js'])vm.runInThisContext(src(file));
const jokes=new Set();
assert.equal(RushRoutes.list.length,30);
for(const r of RushRoutes.list){
 const line=RushCulture.trackLine(r.city,r);
 assert.ok(line&&line.length<100,r.id);
 assert.ok(!/https?:|@|www\./i.test(line));
 assert.ok(!jokes.has(line),r.id);jokes.add(line);
 const session=RushCulture.session(r.city,r);
 assert.equal(session.track.text,line);
 assert.equal(RushCulture.trackLine(r.city,{...r,id:'cup-test',parentId:r.id}),line);
 assert.equal(RushCulture.trackLine('unknown',r),'');
 // Correct actual track quip appears in a local race recap only after an event.
 const node=new Element('div');RushCulture.recap(node,session);assert.equal(node.children.length,0);
 RushCulture.record(session,'checkpoint');RushCulture.recap(node,session);
 assert.equal(node.children[0].children[2].children[0].children[1].textContent,line);
}
assert.equal(jokes.size,30);
assert.equal(RushCulture.trackLine('Delhi',{city:'Delhi',id:'__proto__'}),'');
assert.equal(RushCulture.trackPost('Delhi',{city:'Mumbai',id:'sea'}),null);
console.log('30 unique route quips and City Cup parent-route fallback passed.');
