'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
global.window=global;
const src=name=>fs.readFileSync(path.join(__dirname,'../src',name),'utf8');
vm.runInThisContext(src('culture.js'));
const cities=['Bengaluru','Kolkata','Mumbai','Delhi'],events=['checkpoint','deliveryPickup','deliveryDrop','perfectDrift','finish'];
let posts=0,signs=0,reactions=0;
for(const city of cities){
  const feed=RushCulture.session(city),items=RushCulture.posts(city);
  assert.equal(items.length,6);posts+=items.length;
  assert.equal(new Set(items.map(v=>v.text)).size,6);
  for(const {from,text} of items)assert.ok(from&&text&&!/https?:|@|www\./i.test(from+' '+text));
  items[0].text='change';assert.notEqual(RushCulture.posts(city)[0].text,'change');
  const posters=Array.from({length:6},(_,i)=>RushCulture.poster(city,i));
  signs+=posters.length;assert.equal(new Set(posters).size,6);
  assert.equal(RushCulture.poster(city,6),posters[0]);assert.equal(RushCulture.poster(city,-1),'');
  for(const event of events){
    assert.equal(RushCulture.record(feed,event),true);
    assert.equal(RushCulture.record(feed,event),false);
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
assert.equal(list.tagName,'ul');assert.equal(list.children.length,6);
assert.equal(list.children[0].children[0].tagName,'strong');
assert.match(list.children[0].children[1].textContent,/Dada/);
const container=new Element('div'),feed=RushCulture.session('Kolkata');
RushCulture.recap(container,feed);assert.equal(container.children.length,0);
RushCulture.record(feed,'deliveryDrop');RushCulture.record(feed,'finish');
RushCulture.recap(container,feed);
assert.equal(container.children.length,1);assert.equal(container.children[0].tagName,'details');
assert.match(container.children[0].children[0].textContent,/2 race reactions/);
assert.match(container.children[0].children[1].textContent,/not live social posts/);
assert.equal(container.children[0].children[2].children.length,2);
console.log('Street Feed rendering and race recap DOM assertions passed.');
