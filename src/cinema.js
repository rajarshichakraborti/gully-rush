/* The sky is the only distant static plane. All trackside features
   are placed in world space and pass the camera at their own depth. */
(()=>{
 'use strict';
 const loaded=Object.create(null),trees=Object.create(null);
 // Preserve each city's real skyline, bridge trusses and domes. The upper
 // blue sky is keyed out once at atlas resolution, not read back from GL.
 // Only the sky band is processed, leaving trees and boats below intact.
 let lastCity=-1,district=null;
 function cutout(img,i){
   if(lastCity===i&&district)return district;
   const w=img.width,h=Math.floor(img.height/4)-4;
   const cv=document.createElement('canvas');cv.width=w;cv.height=h;
   const g=cv.getContext('2d',{willReadFrequently:true});
   g.drawImage(img,0,i*img.height/4+2,w,h,0,0,w,h);
   const y0=Math.floor(h*(i===2?.43:.50)),rows=Math.floor(h*.79)-y0;
   const pic=g.getImageData(0,y0,w,rows),p=pic.data;
   const sat=t=>Math.max(0,Math.min(1,t));
   for(let y=0,k=0;y<rows;y++){
     const f=(y+y0)/h,base=sat((f-.64)*7),cap=sat(y/12);
     for(let x=0;x<w;x++,k+=4){
       const r=p[k],g=p[k+1],b=p[k+2];
       // Blue haze through the girders is part of the sky. Retain masonry
       // with a neutral or warm cast, including the domes in central Delhi.
       const solid=Math.max(sat((185-b)*.035),sat((157-g)*.034),sat((r-b+13)*.065)*sat((191-g)*.045));
       p[k+3]=255*cap*(base+(1-base)*solid);
     }
   }
   g.putImageData(pic,0,y0);g.clearRect(0,0,w,y0);
   lastCity=i;return district=cv
 }
 function paintedSky(g,w,h,city,weather,img,clouds,idx,left,sw){
   const dusk=weather==='Dusk'||weather==='Sunset',wet=weather==='Rain'||weather==='Monsoon',fog=weather==='Fog';
   const sun=dusk?.38:.62,flare=sun*w;
   const plate=cutout(img,idx);
   // The sun sits in the cloud gap at 72.3%, 69.6% of the source. Crop
   // around it for phone and ultra-wide layouts instead of stretching it.
   const aspect=w/h,reach=Math.min(.72,Math.max(.21,.53*aspect*clouds.height/clouds.width));
   const rise=Math.min(.72,Math.max(.34,reach/aspect*clouds.width/clouds.height));
   const cw=clouds.width,ch=clouds.height;
   g.save();
   if(dusk){g.translate(w,0);g.scale(-1,1)}
   g.drawImage(clouds,cw*(.723-.62*reach),ch*(.696-.60*rise),cw*reach,ch*rise,0,0,w,h);
   g.restore();
   function wash(blend,alpha,upper,mid,lower){
     const a=g.createLinearGradient(0,0,0,h);
     a.addColorStop(0,upper);a.addColorStop(.60,mid);a.addColorStop(1,lower);
     g.globalCompositeOperation=blend;g.globalAlpha=alpha;g.fillStyle=a;g.fillRect(0,0,w,h)
   }
   g.save();
   if(wet){
     wash('multiply',.89,'#567298','#81abbf','#879cab');
     wash('source-over',.31,'#253655','#8fa5b9','#e1edea');
   }else if(dusk){
     wash('multiply',.95,'#382774','#ff9f62','#a24260');
     wash('screen',.31,'#31185a','#b33b29','#ac5a33');
   }else{
     wash('screen',.69,city==='Delhi'?'#86a5d2':'#4f9cd1','#aabec4','#ffe8aa');
     wash('source-over',.12,'#3b92d9','#cde0ee','#ffecbe')
   }
   // Thin atmospheric extinction near the silhouette softens its edge,
   // with denser monsoon haze beneath the cloud shelf.
   wash('source-over',1,'#ffffff00',dusk?'#ffc68812':'#eae9de10',
     dusk?'#fa8c52':wet?'#c0d7e4':'#ffe8d7');
   g.globalAlpha=1;
   if(dusk||wet){
     // Tint only the city pixels. Source-atop retains sky cutouts.
     const key=dusk?'evening':'storm';
     if(plate.tone!==key){
       const tone=document.createElement('canvas');tone.width=plate.width;tone.height=plate.height;
       const c=tone.getContext('2d');c.drawImage(plate,0,0);
       c.globalCompositeOperation='source-atop';
       c.globalAlpha=dusk?.66:.39;c.fillStyle=dusk?'#34243f':'#394858';c.fillRect(0,0,tone.width,tone.height);
       plate.graded=tone;plate.tone=key
     }
     g.drawImage(plate.graded,left,0,sw,plate.height,0,h*.23,w,h*.77)
   }else g.drawImage(plate,left,0,sw,plate.height,0,h*.23,w,h*.77);
   const bloom=g.createRadialGradient(flare,.60*h,0,flare,.60*h,h*.78);
   bloom.addColorStop(0,wet?'#f8e7ca90':'#fffadb');
   bloom.addColorStop(.096,wet?'#ffc99164':'#ffdb89bf');
   bloom.addColorStop(.37,wet?'#f7dbad33':'#ffc1776a');bloom.addColorStop(1,'#ff865500');
   g.globalCompositeOperation='screen';g.fillStyle=bloom;g.fillRect(0,0,w,h);
   if(fog)wash('source-over',.76,'#c0c9d2','#fff6db','#d4cec7');
   g.restore()
 }
 const api=window.RushCinema={
   revision:0,
   clouds:()=>loaded.clouds||null,
   fronts:city=>loaded[city==='Kolkata'||city==='Mumbai'?'port':'fronts']||null,
   tree:kind=>trees[kind]||null,
   sky(g,width,height,city,weather){
     const img=loaded.panorama;
     if(!img)return false;
     const idx={Bengaluru:0,Kolkata:1,Mumbai:2,Delhi:3}[city]||0;
     const sh=img.height/4-3,sw=Math.min(img.width,sh*width/height*1.08);
     const left=(img.width-sw)*[.43,.50,.7,.4][idx];
     if(loaded.clouds&&width>0&&height>0){
       try{
         paintedSky(g,width,height,city,weather,img,loaded.clouds,idx,left,sw);
         return true
       }catch{/* Cross-origin or memory-constrained devices keep the panorama. */}
     }
     g.save();g.drawImage(img,left,idx*img.height/4+1.5,sw,sh,0,0,width,height);
     const sunset=weather==='Dusk',storm=weather==='Rain',fog=weather==='Fog';
     if(sunset||storm||fog){
       const light=g.createLinearGradient(0,0,0,height);
       light.addColorStop(0,sunset?'#2c2b65':storm?'#40536a':'#bbc3ca');
       light.addColorStop(.69,sunset?'#ec9872':storm?'#9aafc0':'#f3e4cf');
       light.addColorStop(1,sunset?'#433357':storm?'#4c5f6a':'#d9ccbf');
       g.globalCompositeOperation='multiply';g.fillStyle=light;g.fillRect(0,0,width,height);
       g.globalCompositeOperation='source-over';g.globalAlpha=fog?.74:storm?.46:.31;
       g.fillRect(0,0,width,height)
     }
     if(!storm&&!fog){
       const x=width*(sunset?.34:.74),y=height*(sunset?.65:.11);
       const bloom=g.createRadialGradient(x,y,0,x,y,height*.86);
       bloom.addColorStop(0,'#fffbe8');bloom.addColorStop(.051,'#fff6dc');bloom.addColorStop(.062,'#ffdb94bc');
       bloom.addColorStop(.25,'#ffbd745c');bloom.addColorStop(1,'#ffdda200');
       g.globalCompositeOperation='screen';g.globalAlpha=1;g.fillStyle=bloom;g.fillRect(0,0,width,height)
     }
     g.restore();return true
   }
 };
 if(typeof Image==='undefined')return;
 const images=['fronts','grove','panorama','port','clouds'];
 const load=async name=>{
   const photo=new Image();photo.decoding='async';
   await new Promise((ok,bad)=>{photo.onload=ok;photo.onerror=bad;photo.src='/gr-'+name+'.webp'});
   if(photo.decode)await photo.decode();
   if(name==='grove'){
     const splits=[0,.389,.607,1];
     ['rain','palm','broad'].forEach((key,i)=>{
       const start=Math.round(splits[i]*photo.width),end=Math.round(splits[i+1]*photo.width);
       trees[key]=arcadeArt.surface(end-start,photo.height,g=>g.drawImage(photo,-start,0))
     })
   }else loaded[name]=photo;
 };
 // Commit as one batch to avoid repeated garage repaints on slower links.
 api.ready=Promise.allSettled(images.map(load)).then(()=>{api.revision++});
})();
