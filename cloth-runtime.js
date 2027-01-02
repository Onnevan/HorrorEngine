import {clothDefaults,buildClothTopology,createClothSolver,nodeWeights} from './cloth-core.js?v=6639';
const finite=(v,f)=>Number.isFinite(Number(v))?Number(v):f;
export const clothRows=d=>Array.isArray(d?.cloth)?d.cloth:[];
export const clothEnabled=d=>clothRows(d).some(c=>c.enabled!==false&&c.weights?.some(w=>w>0));
export function clothMeshes(root){
 const rows=[],counts=new Map();
 root?.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||!o.visible||o.userData.bridgeFallback||o.userData.clothHelper||o.userData.colliderOutline||!o.geometry?.attributes.position||/^(COLLIDER_|TRIGGER_|SOCKET_)/i.test(o.name))return;
  for(let n=o;n&&n!==root;n=n.parent)if(!n.visible||n.userData.clothHelper||/^(COLLIDER_|TRIGGER_|SOCKET_)/i.test(n.name))return;
  const name=o.name||'Malla',i=counts.get(name)||0;counts.set(name,i+1);
  rows.push({key:name+'#'+i,mesh:o,name,count:o.geometry.attributes.position.count});
 });
 return rows;
}
export function clothSignature(mesh){
 const g=mesh.geometry,p=g.attributes.position,ix=g.index;let h=2166136261;
 const add=n=>{h=Math.imul(h^(n|0),16777619)};
 add(p.count);for(let i=0;i<p.count;i++){add(Math.round(p.getX(i)*1e5));add(Math.round(p.getY(i)*1e5));add(Math.round(p.getZ(i)*1e5))}
 if(ix)for(let i=0;i<ix.count;i++)add(ix.getX(i));return (h>>>0).toString(16);
}
export function geometryTopology(T,mesh,weld=true){
 const attr=mesh.geometry.attributes.position,positions=new Float32Array(attr.count*3);
 for(let i=0;i<attr.count;i++){positions[3*i]=attr.getX(i);positions[3*i+1]=attr.getY(i);positions[3*i+2]=attr.getZ(i)}
 const ix=mesh.geometry.index,index=ix?Array.from({length:ix.count},(_,i)=>ix.getX(i)):null;
 mesh.updateWorldMatrix(true,false);const scale=mesh.getWorldScale(new T.Vector3()).toArray();
 return buildClothTopology(positions,index,mesh.geometry.groups,weld,scale);
}
export function capsulePose(T,root,c){
 const bone=c.bone?root.getObjectByName(c.bone):root;if(!bone||c.bone&&!bone.isBone)return null;
 const q=bone.getWorldQuaternion(new T.Quaternion()),center=bone.getWorldPosition(new T.Vector3());
 center.add(new T.Vector3(...[0,1,2].map(i=>finite(c.offset?.[i],0))).applyQuaternion(q));
 const e=new T.Euler(...[0,1,2].map(i=>finite(c.rotation?.[i],0)*Math.PI/180),'XYZ');q.multiply(new T.Quaternion().setFromEuler(e));
 const length=Math.max(0,finite(c.length,.45)),radius=Math.max(.005,finite(c.radius,.15)),half=new T.Vector3(0,length/2,0).applyQuaternion(q);
 return {a:center.clone().sub(half).toArray(),b:center.clone().add(half).toArray(),radius,length,center,q};
}
// CPU inverse skinning: edit only the instance's cloned bind-space vertices.
// The GPU still performs normal skeletal animation on the original mesh/material.
export function createClothInstance(T,root,mesh,config){
 const original=mesh.geometry,attr=original.attributes.position;
 if(attr.count>4096)throw Error('Malla demasiado densa (máximo 4096 vértices de origen; usa una prenda low poly)');
 if(mesh.geometry.morphAttributes.position?.length)throw Error('La tela de esta versión no admite morph targets');
 if(config.weights?.length!==attr.count||config.signature&&config.signature!==clothSignature(mesh))throw Error('La topología ha cambiado; vuelve a pintar los pesos');
 const topology=geometryTopology(T,mesh,config.weld!==false),mass=nodeWeights(topology,config.weights);
 const active=mass.filter(w=>w>0).length;if(!active)throw Error('Pinta al menos un vértice libre');
 if(active>500)throw Error('Demasiados vértices simulados (máximo 500 por prenda)');
 const geometry=original.clone(),position=geometry.attributes.position;const originalCull=mesh.frustumCulled;
 const skin=mesh.isSkinnedMesh,si=original.attributes.skinIndex,sw=original.attributes.skinWeight;
 if(skin&&(!si||!sw))throw Error('Malla skinned sin pesos de esqueleto');
 const m=new T.Matrix4(),weighted=new T.Matrix4(),local=new T.Matrix4(),inverse=new T.Matrix4(),v=new T.Vector3(),world=new T.Vector3();
 let boneMatrices=[],base=[],solver=null,acc=0,time=0,suspended=false,disposed=false,lastOrigin=null;
 const attrPart=(a,i,j)=>j===0?a.getX(i):j===1?a.getY(i):j===2?a.getZ(i):a.getW(i);
 function prepare(){
  root.updateWorldMatrix(true,true);mesh.updateMatrixWorld(true);
  if(skin)boneMatrices=mesh.skeleton.bones.map((b,i)=>new T.Matrix4().multiplyMatrices(b.matrixWorld,mesh.skeleton.boneInverses[i]));
 }
 function matrix(i){
  if(!skin)return m.copy(mesh.matrixWorld);
  const el=weighted.elements;el.fill(0);let total=0;
  for(let j=0;j<4;j++){const w=attrPart(sw,i,j),b=boneMatrices[attrPart(si,i,j)];if(!w||!b)continue;total+=w;for(let k=0;k<16;k++)el[k]+=b.elements[k]*w}
  if(total<1e-8)return m.copy(mesh.matrixWorld);
  if(Math.abs(total-1)>1e-6)for(let k=0;k<16;k++)el[k]/=total;
  local.copy(mesh.bindMatrixInverse).multiply(weighted).multiply(mesh.bindMatrix);
  return m.copy(mesh.matrixWorld).multiply(local);
 }
 function baseline(i){return v.set(attr.getX(i),attr.getY(i),attr.getZ(i)).applyMatrix4(matrix(i)).toArray()}
 function readBase(indices){for(const i of indices)base[i]=baseline(topology.nodes[i].members[0])}
 prepare();base=topology.nodes.map(n=>baseline(n.members[0]));
 solver=createClothSolver(topology,config.weights,base,config);
 mesh.geometry=geometry;mesh.frustumCulled=false;
 function reset(){solver.reset(base);acc=0}
 function update(dt,camera){
  if(disposed)return;const distance=Math.max(0,finite(config.distance,25));
  const origin=root.getWorldPosition(world);
  if(!root.visible||camera&&distance>0&&origin.distanceTo(camera)>distance){
   if(!suspended){for(const i of solver.active)for(const j of topology.nodes[i].members)position.setXYZ(j,attr.getX(j),attr.getY(j),attr.getZ(j));position.needsUpdate=true;geometry.computeVertexNormals();suspended=true}
   return;
  }
  prepare();readBase(solver.needed);
  if(suspended||lastOrigin&&lastOrigin.distanceTo(origin)>2){reset();suspended=false}
  lastOrigin=origin.clone();
  const capsules=(config.capsules||[]).map(c=>capsulePose(T,root,c)).filter(Boolean);
  acc=Math.min(acc+Math.max(0,Math.min(.1,dt)),.1);
  const step=1/30;
  while(acc>=step){time+=step;solver.step(step,base,capsules,time);acc-=step}
  for(const i of solver.active)for(const j of topology.nodes[i].members){
   inverse.copy(matrix(j));if(Math.abs(inverse.determinant())<1e-10)continue;inverse.invert();
   v.fromArray(solver.p[i]).applyMatrix4(inverse);position.setXYZ(j,v.x,v.y,v.z);
  }
  position.needsUpdate=true;geometry.computeVertexNormals();
 }
 function dispose(){if(disposed)return;disposed=true;if(mesh.geometry===geometry){mesh.geometry=original;mesh.frustumCulled=originalCull}geometry.dispose()}
 return {update,dispose,active,topology,mesh};
}
export function createClothRuntime(T,objects,roots,{warn=()=>{}}={}){
 const entries=[],pending=objects.filter(clothEnabled),reported=new Set();
 function refresh(){
  for(let i=pending.length-1;i>=0;i--){
   const d=pending[i],root=roots.get(d.id);if(!root?.children.length)continue;
   const meshes=clothMeshes(root);if(!meshes.length)continue;
   pending.splice(i,1);
   for(const c of clothRows(d)){if(c.enabled===false||!c.weights?.some(w=>w>0))continue;
    const row=meshes.find(x=>x.key===c.mesh);try{if(!row)throw Error('No se encontró la malla '+c.mesh);entries.push(createClothInstance(T,root,row.mesh,{...clothDefaults,...c}))}catch(e){const key=d.id+':'+c.mesh;if(!reported.has(key)){reported.add(key);warn('Tela · '+d.name+': '+e.message)}}
   }
  }
 }
 refresh();
 return {tick(dt,camera){if(pending.length)refresh();for(const e of entries)e.update(dt,camera)},dispose(){for(const e of entries)e.dispose();entries.length=0;pending.length=0},get count(){return entries.length}}
}
