/* Show a retry path even if a browser cannot initialise the renderer. */
(function(){
  'use strict';
  var boot=document.getElementById('boot');
  function failed(){
    if(!boot||!boot.isConnected)return;
    boot.classList.add('failed');
    document.getElementById('bootStatus').textContent='The game couldn’t start. Try reloading.';
  }
  window.addEventListener('error',failed);
  window.addEventListener('load',function(){
    if(boot&&boot.isConnected)failed();
    window.removeEventListener('error',failed);
  },{once:true});
  function add(obj,key,fn){
    if(obj&&!obj[key])Object.defineProperty(obj,key,{value:fn,configurable:true,writable:true})
  }
  // Some WebViews support Canvas but lack the newer convenience methods.
  add(Object,'hasOwn',function(obj,key){return Object.prototype.hasOwnProperty.call(obj,key)});
  add(Array.prototype,'at',function(n){
    var i=Math.trunc(Number(n)||0);return this[i<0?this.length+i:i]
  });
  function rounded(x,y,w,h,r){
    if(w<0){x+=w;w=-w}
    if(h<0){y+=h;h=-h}
    var rad=Math.max(0,Math.min(Number(Array.isArray(r)?r[0]:r)||0,w*.5,h*.5));
    this.moveTo(x+rad,y);
    this.arcTo(x+w,y,x+w,y+h,rad);this.arcTo(x+w,y+h,x,y+h,rad);
    this.arcTo(x,y+h,x,y,rad);this.arcTo(x,y,x+w,y,rad);this.closePath()
  }
  add(window.CanvasRenderingContext2D&&CanvasRenderingContext2D.prototype,'roundRect',rounded);
  add(window.Path2D&&Path2D.prototype,'roundRect',rounded);
})();
