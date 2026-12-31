// One cropped reflected view per scene, shared by visible coplanar panes.
// No per-window render targets and no recursive rendering.
export function reflectedCamera(T,camera,point,normal,coordinateSystem,reuse=null){
 camera.updateMatrixWorld(true);
 const eye=new T.Vector3().setFromMatrixPosition(camera.matrixWorld);
 const n=normal.clone().normalize();if(eye.clone().sub(point).dot(n)<0)n.negate();
 const mirror=reuse||camera.clone(false);mirror.near=camera.near;mirror.far=camera.far;mirror.layers.mask=camera.layers.mask;mirror.parent=null;mirror.coordinateSystem=coordinateSystem;
 const reflect=p=>p.clone().sub(n.clone().multiplyScalar(2*p.clone().sub(point).dot(n)));
 const dir=camera.getWorldDirection(new T.Vector3());
 mirror.position.copy(reflect(eye));mirror.up.set(0,1,0).transformDirection(camera.matrixWorld).reflect(n);
 mirror.lookAt(reflect(eye.clone().add(dir)));mirror.updateMatrixWorld(true);
 mirror.projectionMatrix.copy(camera.projectionMatrix);
 // Oblique near plane: discard the room behind the glass. Same convention
 // as Three r183's reflector for WebGPU and WebGL coordinate systems.
 const plane=new T.Plane().setFromNormalAndCoplanarPoint(n,point).applyMatrix4(mirror.matrixWorldInverse);
 const clip=new T.Vector4(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant),e=mirror.projectionMatrix.elements;
 const q=new T.Vector4((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
 const denom=clip.dot(q);if(Math.abs(denom)<1e-6)return null;
 clip.multiplyScalar(1/denom);e[2]=clip.x;e[6]=clip.y;e[10]=coordinateSystem===T.WebGPUCoordinateSystem?clip.z:clip.z+1;e[14]=clip.w;
 mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
 return {camera:mirror,normal:n};
}
export function planarResolution(w,h,max=320){
 const scale=Math.min(1,max/Math.max(1,w,h));return [Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale))]
}
export function chooseGlass(T,scene,camera,coordinateSystem,maxDistance=18){
 if(!camera.isPerspectiveCamera)return null;
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 const eye=new T.Vector3().setFromMatrixPosition(camera.matrixWorld),frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),coordinateSystem);
 const panes=[];let best=null;
 scene.traverseVisible(o=>{
  if(!o.isMesh||!o.userData.windowGlass||!o.material?.visible||o.material.reflectivity<=0||!frustum.intersectsObject(o))return;
  const point=new T.Vector3().setFromMatrixPosition(o.matrixWorld),normal=new T.Vector3(0,0,1).transformDirection(o.matrixWorld),delta=eye.clone().sub(point),dist=delta.length();
  if(dist>maxDistance||dist<.12||Math.abs(delta.dot(normal))<.06)return;
  const size=o.geometry.parameters||{},area=(size.width||1)*(size.height||1),score=area*Math.abs(delta.normalize().dot(normal))/(dist*dist);
  const item={object:o,point,normal,score};panes.push(item);if(!best||score>best.score)best=item;
 });
 if(!best||best.score<.00015)return null;
 const group=panes.filter(p=>Math.abs(p.normal.dot(best.normal))>.9999&&Math.abs(p.point.clone().sub(best.point).dot(best.normal))<.015).map(p=>p.object);
 return {...best,group};
}
// Fit the reflected frustum to the visible panes, including a guard band for
// reprojection between captures. Keep the oblique depth row unchanged.
export function cropGlass(T,mirror,group,w,h,screenW,screenH){
 const mvp=new T.Matrix4(),vp=new T.Matrix4().multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
 const p=new T.Vector4();
 let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
 for(const mesh of group){
  const g=mesh.geometry;if(!g.boundingBox)g.computeBoundingBox();
  const box=g.boundingBox;if(!box||box.isEmpty())return;
  const {min,max}=box;mvp.multiplyMatrices(vp,mesh.matrixWorld);
  for(let i=0;i<8;i++){
   p.set(i&1?max.x:min.x,i&2?max.y:min.y,i&4?max.z:min.z,1).applyMatrix4(mvp);
   if(p.w<=.001)return;
   const x=p.x/p.w,y=p.y/p.w;
   left=Math.min(left,x);right=Math.max(right,x);bottom=Math.min(bottom,y);top=Math.max(top,y)
  }
 }
 left=Math.max(-1,left);right=Math.min(1,right);bottom=Math.max(-1,bottom);top=Math.min(1,top);
 if(left>=right||bottom>=top)return;
 const halfX=Math.min(1,Math.max((right-left)*.58+.012,w/Math.max(1,screenW)*.75));
 const halfY=Math.min(1,Math.max((top-bottom)*.58+.012,h/Math.max(1,screenH)*.75));
 const cx=Math.max(halfX-1,Math.min(1-halfX,(left+right)*.5));
 const cy=Math.max(halfY-1,Math.min(1-halfY,(bottom+top)*.5));
 const e=mirror.projectionMatrix.elements;
 for(let k=0;k<16;k+=4){
  e[k]=(e[k]-cx*e[k+3])/halfX;
  e[k+1]=(e[k+1]-cy*e[k+3])/halfY
 }
 mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
}
export function createPlanarGlass(T,renderer,scene,camera,{interval=28,maxSize=896,idle=120,delay=1500}={}){
 const target=new T.RenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:true,samples:0});target.texture.name='HorrorEngine shared glass reflection';
 const matrix=new T.Matrix4(),size=new T.Vector2(),eye=new T.Vector3(),lastEye=new T.Vector3(),lastQuat=new T.Quaternion(),quat=new T.Quaternion();
 let reused=null,active=[],last=-Infinity,started=performance.now(),valid=false,disabled=false,lastPlane=null;
 function clear(){for(const o of active)delete o.userData.hePlanarGlass;active=[];valid=false;lastPlane=null}
 function update(enabled,now=performance.now()){
  if(!enabled||disabled||!camera.isPerspectiveCamera){clear();return false}
  if(now-started<delay||now-last<(valid?interval:Math.max(interval,125)))return valid;
  last=now;const pick=chooseGlass(T,scene,camera,renderer.coordinateSystem);
  if(!pick){clear();return false}
  camera.getWorldPosition(eye);camera.getWorldQuaternion(quat);
  const same=lastPlane&&Math.abs(pick.normal.dot(lastPlane.normal))>.9999&&Math.abs(pick.point.clone().sub(lastPlane.point).dot(lastPlane.normal))<.015;
  // Reproject cached capture while stationary; occasionally refresh for animation/light changes.
  renderer.getDrawingBufferSize(size);
  const [w,h]=planarResolution(size.x,size.y,maxSize);
  if(valid&&same&&active.length===pick.group.length&&pick.group.every(o=>active.includes(o))&&
     w===target.width&&h===target.height&&camera.projectionMatrix.equals(lastPlane.projection)&&
     eye.distanceToSquared(lastEye)<.000001&&Math.abs(quat.dot(lastQuat))>.9999999&&now-lastPlane.time<idle){
   for(const o of active)delete o.userData.hePlanarGlass;active=pick.group;for(const o of active)o.userData.hePlanarGlass=true;return true
  }
  const mirrored=reflectedCamera(T,camera,pick.point,pick.normal,renderer.coordinateSystem,reused);
  if(!mirrored){clear();return false}
  reused=mirrored.camera;
  cropGlass(T,reused,pick.group,w,h,size.x,size.y);
  if(target.width!==w||target.height!==h)target.setSize(w,h);
  const oldTarget=renderer.getRenderTarget(),oldMRT=renderer.getMRT(),oldClear=renderer.autoClear;
  const oldViewport=renderer.getViewport(new T.Vector4()),oldScissor=renderer.getScissor(new T.Vector4()),oldScissorTest=renderer.getScissorTest();
  const shadows=[];scene.traverseVisible(o=>{if(o.isLight&&o.shadow){shadows.push([o.shadow,o.shadow.autoUpdate,o.shadow.needsUpdate]);o.shadow.autoUpdate=false;o.shadow.needsUpdate=false}});
  const visibility=pick.group.map(o=>[o,o.visible]);for(const [o] of visibility)o.visible=false;
  try{
   renderer.setMRT(null);renderer.setRenderTarget(target);renderer.autoClear=true;renderer.setScissorTest(false);
   renderer.render(scene,mirrored.camera);
   matrix.multiplyMatrices(mirrored.camera.projectionMatrix,mirrored.camera.matrixWorldInverse);
   clear();active=pick.group;for(const o of active)o.userData.hePlanarGlass=true;
   lastEye.copy(eye);lastQuat.copy(quat);lastPlane={point:pick.point,normal:pick.normal,time:now,projection:camera.projectionMatrix.clone()};valid=true;
  }catch(error){clear();disabled=true;throw error}
  finally{
   for(const [o,v] of visibility)o.visible=v;
   for(const [s,a,n] of shadows){s.autoUpdate=a;s.needsUpdate=n}
   renderer.setMRT(oldMRT);renderer.setRenderTarget(oldTarget);renderer.autoClear=oldClear;
   renderer.setViewport(oldViewport);renderer.setScissor(oldScissor);renderer.setScissorTest(oldScissorTest);
  }
  return valid
 }
 return {target,matrix,update,clear,dispose(){clear();target.dispose()}};
}
