/* Small reusable textures and roadside accents. */
(() => {
 const cache={};
 function surface(w,h,fn){
  const a=document.createElement('canvas');a.width=w;a.height=h;fn(a.getContext('2d'));return a;
 }
 function money(){
  return surface(240,240,c=>{
   c.translate(120,120);
   function circle(r,y,paint,line,width=3){
    c.beginPath();c.arc(0,y,r,0,2*Math.PI);c.fillStyle=paint;c.fill();
    if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}
   }
   function grad(...cols){let g=c.createLinearGradient(-40,-95,40,96);cols.forEach((s,i)=>g.addColorStop(i/(cols.length-1),s));return g}
   circle(107,3,'#cb5c03','#9c4907',7);
   circle(103,-4,grad('#fffeba','#fff667','#ffbf02','#ffa905'),'#ffd30b',4);
   circle(81,-4,grad('#f59700','#ffb200','#ffdf02'),'#fff878',6);
   c.beginPath();c.arc(0,-2,77,Math.PI,1.97*Math.PI);c.strokeStyle='#df7105';c.lineWidth=6;c.stroke();
   const r=new Path2D('M-37-57H44L33-41H16Q22-36 23-29H44L33-13H23Q19 11-10 13L31 56H5L-37 10V-2H-19Q-1-2 2-13H-37L-27-29H2Q-3-41-19-41H-37Z');
   c.fillStyle='#e37a02';c.fill(r);c.translate(-2,-5);c.fillStyle='#fff487';c.fill(r);
   c.lineCap='round';c.beginPath();c.arc(0,0,93,3.48,4.32);c.strokeStyle='#fffed1';c.lineWidth=10;c.stroke()
  })
 }
 function asphalt(){
  return surface(512,512,c=>{
   let a=169;const rand=()=>((a=Math.imul(a,48271)>>>0)/4294967296);
   for(let i=0;i<14000;i++){
    c.fillStyle=rand()<.5?'#ffffff10':'#13162b14';
    c.fillRect(rand()*512,rand()*512,rand()*2.5,rand()*2)
   }
   for(let i=0;i<55;i++){
    c.fillStyle=rand()<.5?'#ffffff08':'#1916290d';
    c.fillRect(rand()*512,rand()*512,1+rand()*5,rand()*39)
   }
  })
 }
 window.arcadeArt={surface,money:money(),asphalt:asphalt()};
})();
