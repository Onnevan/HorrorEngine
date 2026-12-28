// Conservative shadow cache: moving casters invalidate only lights within reach.
// Periodic full refresh catches external visibility, material and topology changes.
export function shadowBudget(T,scene,camera,flashlight){
 const lights=[],casters=[],state=new WeakMap(),previous=new WeakMap();
 const q=new T.Vector3(),target=new T.Vector3();let mode='balanced',scan=-Infinity,stats='',dirty=true;
 function visible(o){for(let a=o;a;a=a.parent){if(!a.visible)return false;if(a===scene)return true}return false}
 function refresh(now){const oldCasters=new Set(casters);lights.length=0;casters.length=0;let changedTopology=false;scene.traverse(o=>{if(o.isMesh&&o.castShadow){casters.push(o);if(!oldCasters.delete(o))changedTopology=true}if(!o.isLight||!o.shadow)return;if(!state.has(o))state.set(o,{original:o.castShadow,auto:o.shadow.autoUpdate,last:-Infinity,auditAt:null,pos:new T.Vector3(),target:new T.Vector3(),poseReady:false});if(state.get(o).original)lights.push(o)});scan=now;dirty=dirty||changedTopology||oldCasters.size>0}
 function bounds(o,matrix){
  if(o.isInstancedMesh&&!o.boundingSphere)o.computeBoundingSphere();
  if(!o.geometry?.boundingSphere)o.geometry?.computeBoundingSphere();
  const sphere=o.isInstancedMesh?o.boundingSphere:o.geometry?.boundingSphere;
  if(!sphere||!Number.isFinite(sphere.radius))return null;
  const deform=o.isSkinnedMesh||o.morphTargetInfluences?.length;
  return {center:sphere.center.clone().applyMatrix4(matrix),radius:sphere.radius*matrix.getMaxScaleOnAxis()*(deform?2:1)+(deform?2:0)};
 }
 // A spherical range is deliberately more conservative than a spotlight cone.
 function affects(l,a){return l.isDirectionalLight||!l.distance||!Number.isFinite(a.radius)||a.center.distanceToSquared(q)<=(l.distance+a.radius)**2}
 return {invalidate(){dirty=true},setMode(v){mode=v;dirty=true;for(const l of lights)state.get(l).last=-Infinity},get stats(){return stats},tick(now,cap=Infinity,pressure=0){
  if(now-scan>1000){
   refresh(now);
   if(Number.isFinite(cap)){
    const score=l=>l===flashlight?-2:l.isDirectionalLight?-1:q.setFromMatrixPosition(l.matrixWorld).distanceToSquared(camera.position);
    lights.sort((a,b)=>score(a)*(a.castShadow?.75:1)-score(b)*(b.castShadow?.75:1));
   }
  }
  if(mode==='off'){for(const l of lights)if(l.castShadow)l.castShadow=false;stats='0/'+lights.length+' luces | sombras desactivadas';return}
  scene.updateMatrixWorld(true);
  const moving=[];
  if(mode!=='full')for(const o of casters){
   const v=o.castShadow&&visible(o),old=previous.get(o),matrix=o.matrixWorld,count=o.isInstancedMesh?o.count:0;
   const changed=!old||old.visible!==v||old.count!==count||!old.matrix.equals(matrix),deform=o.isSkinnedMesh||o.morphTargetInfluences?.length;
   if(!dirty&&changed&&old?.visible){const a=bounds(o,old.matrix);if(a)moving.push(a);else dirty=true}
   if(!dirty&&v&&(changed||deform)){const a=bounds(o,matrix);if(a)moving.push(a);else dirty=true}
   if(changed){if(old){old.matrix.copy(matrix);old.visible=v;old.count=count}else previous.set(o,{visible:v,matrix:matrix.clone(),count})}
  }
  let active=0,updates=0,dynamicCount=0;for(let i=0;i<lights.length;i++){const l=lights[i];
   const s=state.get(l);
   // Only eligible lights consume the budget. Keep cached maps for reuse.
   const inactive=!visible(l)||l.intensity===0||(l===flashlight&&l.userData.lampActive===false);
   if(mode!=='full'&&Number.isFinite(cap)&&(inactive||active>=cap)){
    if(l.castShadow)l.castShadow=false;
    continue;
   }
   if(!l.castShadow){l.castShadow=true;s.last=-Infinity}
   if(!visible(l))continue;if(l===flashlight&&l.userData.lampActive===false){l.shadow.autoUpdate=false;continue}
   active++;q.setFromMatrixPosition(l.matrixWorld);if(l.target)l.target.getWorldPosition(target);else target.set(0,0,0);
   const changed=!s.poseReady||!s.pos.equals(q)||!s.target.equals(target)||s.angle!==l.angle||s.distance!==l.distance;
   if(changed){s.pos.copy(q);s.target.copy(target);s.angle=l.angle;s.distance=l.distance;s.poseReady=true}
   if(mode==='full'){l.shadow.autoUpdate=s.auto;l.shadow.needsUpdate=true;updates++;continue}
   l.shadow.autoUpdate=false;const dynamic=moving.some(a=>affects(l,a));if(dynamic||changed)dynamicCount++;
   if(s.auditAt===null)s.auditAt=now+500+(i%8)*62.5;const auditDue=now>=s.auditAt;if(auditDue)s.auditAt=now+1000;if(dynamic||changed||auditDue)s.pending=true;
   if(dirty||s.last===-Infinity||s.pending&&(l===flashlight||now-s.last>=pressure*40)){
    s.pending=false;l.shadow.needsUpdate=true;s.last=now;updates++
   }
  }
  dirty=false;stats=active+'/'+lights.length+' luces | '+updates+' solicitadas/frame | '+dynamicCount+' fluidas';
 }};
}
