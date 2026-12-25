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
