/* Mirror the eye, including camera roll and the asymmetric projection, across
   the actual road plane. All street geometry is shared with the main pass.
   The roughness filter in pavement.js supplies the ripples and dry islands. */
(()=>{
 'use strict';
 window.RushReflection=(T,renderer,road,paving)=>{
   if(!paving?.reflection||!renderer.setRenderTarget||!T.WebGLRenderTarget||!renderer.capabilities?.isWebGL2)return;
   const mirror=new T.PerspectiveCamera(),target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,stencilBuffer:false});
   target.texture.colorSpace=T.SRGBColorSpace;
   target.texture.generateMipmaps=false;
   const hidden=[],original=new T.Matrix3(),flip=new T.Matrix3().set(1,0,0,0,-1,1,0,0,1);
   let broken=false;
   return {
    draw(scene,eye,w,h,wet,night,low){
      const uniforms=paving.reflection;
      uniforms.amount.value=0;
      if(broken||wet<.02&&night<.12)return;
      let reflected=false;const backdrop=scene.background,auto=scene.matrixWorldAutoUpdate,vis=road.visible;
      try {
        const factor=Math.min(.43,665/Math.max(w,h));
        target.setSize(Math.max(1,Math.round(w*factor)),Math.max(1,Math.round(h*factor)));
        mirror.position.copy(eye.position);mirror.position.y*=-1;
        mirror.rotation.set(0,0,-eye.rotation.z);
        mirror.near=eye.near;mirror.far=eye.far;mirror.layers.mask=eye.layers.mask;
        mirror.projectionMatrix.copy(eye.projectionMatrix);
        mirror.projectionMatrix.elements[9]*=-1;
        mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
        mirror.updateMatrixWorld();
        road.visible=false;
        // Never reflect the HUD, transparent spray, flares or race labels.
        for(const o of scene.children){
          if(!o.visible||!o.isMesh)continue;
          if((low&&(!o.isInstancedMesh&&o.name!=="player"&&o.name!=="traffic"||o.position.z< -64))||o.renderOrder>0||o.material?.transparent||o.userData?.noMirror||o.position.z < -154){
            o.visible=false;hidden.push(o)
          }
        }
        // Rays from the mirrored eye see the same orientation of the sky as
        // the direct pass. Flip screen y before the roll and lens shift.
        if(backdrop?.isTexture&&backdrop.matrix){
          original.copy(backdrop.matrix);reflected=true;backdrop.matrix.multiply(flip)
        }else scene.background=scene.fog.color;
        renderer.setRenderTarget(target);
        renderer.render(scene,mirror);
        uniforms.map.value=target.texture;
        uniforms.frame.value.set(1/w,1/h);
        uniforms.amount.value=Math.min(1,wet*1.48+.31*night)
      } catch(e) {
        broken=true;target.dispose();console.warn('Road reflection disabled',e)
      } finally {
        if(backdrop?.isTexture&&backdrop.matrix&&reflected)backdrop.matrix.copy(original);scene.background=backdrop;scene.matrixWorldAutoUpdate=auto;
        for(const o of hidden)o.visible=true;
        hidden.length=0;road.visible=vis;renderer.setRenderTarget(null)
      }
    },
    dispose(){target.dispose()}
   }
 };
})();
