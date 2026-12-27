
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Original roots remain available for collision, raycasts and logic.
export function staticBatch(T,scene,objects,roots){
 const batches=[],byId=new Map(),groups=new Map();
 scene.updateMatrixWorld(true);
 for(const d of objects){
 if(!['Pared','Suelo','Techo'].includes(d.type)||d.terrain||d.visual||d.src)continue;
 const root=roots.get(d.id);if(!root?.visible)continue;
 for(const m of root.children){
 if(!m.isMesh||m.isSkinnedMesh||!m.visible||Array.isArray(m.material)||!m.material?.visible||m.material.transparent||m.geometry.morphAttributes.position)continue;
 const key=[m.material.uuid,m.castShadow,m.receiveShadow,Math.floor(d.x/12),Math.floor(d.z/12),d.level||'base'].join('|');
 if(!groups.has(key))groups.set(key,[]);groups.get(key).push({m,id:d.id});
 }}
 for(const entries of groups.values()){
 if(entries.length<2)continue;
 const copies=[];let merged;
 try{for(const {m} of entries){let g=m.geometry.clone();if(g.index){const n=g.toNonIndexed();g.dispose();g=n}g.applyMatrix4(m.matrixWorld);copies.push(g)}merged=mergeGeometries(copies,false)}catch(e){console.warn('Batch omitido',e)}finally{for(const g of copies)g.dispose()}
 if(!merged)continue;
 const first=entries[0].m,mesh=new T.Mesh(merged,first.material);mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;mesh.name='Arquitectura agrupada';merged.computeBoundingSphere();scene.add(mesh);
 const hidden=first.material.clone();hidden.visible=false;
 const batch={mesh,hidden,entries,active:true};batches.push(batch);
 for(const e of entries){e.material=e.m.material;e.cast=e.m.castShadow;e.m.material=hidden;e.m.castShadow=false;if(!byId.has(e.id))byId.set(e.id,new Set());byId.get(e.id).add(batch)}
 }
 function release(b){if(!b.active)return;b.active=false;for(const e of b.entries){e.m.material=e.material;e.m.castShadow=e.cast}scene.remove(b.mesh);b.mesh.geometry.dispose();b.hidden.dispose()}
 return {release(id){for(const b of byId.get(id)||[])release(b)},disable(){for(const b of batches)release(b)},get stats(){const a=batches.filter(b=>b.active);return a.reduce((n,b)=>n+b.entries.length,0)+' piezas → '+a.length+' lotes'}};
}

// Instancing is limited to loaded, rigid interior props. Keep logical roots
// and their meshes for collision and raycasting; only suppress their draw.
export function staticInstances(T,scene,objects,roots,{isAgent=()=>false,visualSource=()=>false,outdoor=false}={}){
 const groups=new Map(),batches=[],byId=new Map(),dirtyBatches=new Set();
 scene.updateMatrixWorld(true);
 const inverse=new T.Matrix4().copy(scene.matrixWorld).invert();
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 function supportedTransform(matrix){
  const e=matrix.elements;
  if(!e.every(Number.isFinite)||matrix.determinant()<=0)return false;
  a.set(e[0],e[1],e[2]);b.set(e[4],e[5],e[6]);c.set(e[8],e[9],e[10]);
  if(Math.min(a.length(),b.length(),c.length())<1e-8)return false;
  a.normalize();b.normalize();c.normalize();
  // Instanced normal transforms assume orthogonal axes; skip sheared models.
  return Math.max(Math.abs(a.dot(b)),Math.abs(a.dot(c)),Math.abs(b.dot(c)))<1e-5;
 }
 for(const d of objects){
  if(!['GLB','Mesa','Caja'].includes(d.type)||d.terrain||(outdoor?!['tree','scatter'].includes(d.outdoorKind):!!d.outdoorKind)||isAgent(d)||!visualSource(d))continue;
  const root=roots.get(d.id);if(!root?.visible||root.parent!==scene)continue;
  let dynamic=false;
  root.traverse(n=>{if(n.userData.animationController||n.isSkinnedMesh||n.isInstancedMesh||n.isLOD||n.morphTargetInfluences?.length||n.isLight)dynamic=true});
  if(dynamic)continue;
  // Do not traverse hidden subtrees (e.g. asset sockets/helpers).
  root.traverseVisible(m=>{
   if(!m.isMesh||m.isSkinnedMesh||m.isInstancedMesh||Array.isArray(m.material)||!m.material?.visible||m.material.transparent||m.material.transmission>0||m.material.transmissionNode||m.customDepthMaterial||m.customDistanceMaterial||m.geometry.isInstancedBufferGeometry||Object.keys(m.geometry.morphAttributes||{}).length) return;
   if(!m.frustumCulled||m.layers.mask!==root.layers.mask||m.renderOrder!==0||m.material.isShaderMaterial||m.material.isNodeMaterial) return;
   const matrix=new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld);
   if(!supportedTransform(matrix))return;
   const key=JSON.stringify([m.geometry.uuid,m.material.uuid,m.castShadow,m.receiveShadow,m.layers.mask,Math.floor(d.x/(outdoor?32:12)),Math.floor(d.z/(outdoor?32:12)),d.level||'base']);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push({m,id:d.id,matrix});
  });
 }
 for(const entries of groups.values()){
  if(new Set(entries.map(e=>e.id)).size<2)continue;
  const first=entries[0].m;let mesh,hidden;
  try{
   mesh=new T.InstancedMesh(first.geometry,first.material,entries.length);
   mesh.name='Modelos instanciados';mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;
   mesh.layers.mask=first.layers.mask;
   entries.forEach((e,i)=>{mesh.setMatrixAt(i,e.matrix);e.slot=i});
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();
   hidden=first.material.clone();hidden.visible=false;
  }catch(e){mesh?.dispose();hidden?.dispose();console.warn('Instancing omitido',e);continue}
  scene.add(mesh);
  const batch={mesh,hidden,entries,active:true};batches.push(batch);if(outdoor)dirtyBatches.add(batch);
  for(const e of entries){
   e.material=e.m.material;e.cast=e.m.castShadow;
   e.m.material=hidden;e.m.castShadow=false;
   if(!byId.has(e.id))byId.set(e.id,new Set());
   byId.get(e.id).add(batch);
  }
 }
 function release(batch){
  if(!batch.active)return;
  batch.active=false;dirtyBatches.delete(batch);
  for(const e of batch.entries){e.m.material=e.material;e.m.castShadow=e.cast}
  scene.remove(batch.mesh);
  // Geometry/material belong to the cached GLB and must not be disposed.
  batch.mesh.dispose();batch.hidden.dispose();
 }
 return {
  markDirty(id){for(const b of byId.get(id)||[])if(b.active)dirtyBatches.add(b)},
  tick({all=true,budgetMs=Infinity}={}){
   if(!outdoor)return;
   if(all)for(const b of batches)if(b.active)dirtyBatches.add(b);
   const deadline=performance.now()+budgetMs;
   for(const b of dirtyBatches){
    if(performance.now()>=deadline)break;dirtyBatches.delete(b);
    if(!b.active)continue;
    let count=0,changed=false;
    for(const e of b.entries){
     if(!e.m.visible||!roots.get(e.id)?.visible){e.slot=-1;continue}
     if(e.slot!==count){b.mesh.setMatrixAt(count,e.matrix);changed=true}
     e.slot=count++;
    }
    if(count!==b.mesh.count||changed){
     b.mesh.count=count;b.mesh.instanceMatrix.needsUpdate=true;
    }
   }
  },
  release(id){for(const b of byId.get(id)||[])release(b)},
  disable(){for(const b of batches)release(b)},
  get stats(){const active=batches.filter(b=>b.active);return active.reduce((n,b)=>n+b.entries.length,0)+' mallas → '+active.length+' instancias agrupadas'},
 };
}
