import {clothDefaults,buildClothTopology,createClothSolver,clothWeights,hasClothWeights,regionalCloth,projectClothLimits,projectClothPressure} from './cloth-core.js?v=6643';
const finite=(v,f)=>Number.isFinite(Number(v))?Number(v):f;
export const clothRows=d=>Array.isArray(d?.cloth)?d.cloth:[];
export const clothEnabled=d=>clothRows(d).some(c=>c.enabled!==false&&hasClothWeights(c));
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
export function geometryTopology(T,mesh,weld=true,weights=null){
 const attr=mesh.geometry.attributes.position,positions=new Float32Array(attr.count*3);
 for(let i=0;i<attr.count;i++){positions[3*i]=attr.getX(i);positions[3*i+1]=attr.getY(i);positions[3*i+2]=attr.getZ(i)}
 const ix=mesh.geometry.index,index=ix?Array.from({length:ix.count},(_,i)=>ix.getX(i)):null,groups=mesh.geometry.groups;
 mesh.updateWorldMatrix(true,false);const scale=mesh.getWorldScale(new T.Vector3()).toArray();
 if(!weights)return buildClothTopology(positions,index,groups,weld,scale);
 // At runtime build only the painted surface and two triangle rings needed by stretch/bend constraints.
 const marked=new Uint8Array(attr.count),neighbors=new Uint8Array(attr.count),keys=new Set();
 const key=i=>[0,1,2].map(j=>Math.round(positions[3*i+j]*scale[j]*100000)).join(',');
 for(let i=0;i<attr.count;i++)if(weights[i]){marked[i]=1;if(weld)keys.add(key(i))}
 if(weld)for(let i=0;i<attr.count;i++)if(!marked[i]&&keys.has(key(i)))marked[i]=1;
 const len=index?.length??attr.count,vertex=i=>index?index[i]:i;
 for(let i=0;i+2<len;i+=3){const a=vertex(i),b=vertex(i+1),c=vertex(i+2);if(marked[a]||marked[b]||marked[c])neighbors[a]=neighbors[b]=neighbors[c]=1}
 const ids=[],remap=new Int32Array(attr.count).fill(-1),local=[],localIndex=[],localGroups=[];
 function add(i){if(remap[i]<0){remap[i]=ids.length;ids.push(i);local.push(positions[3*i],positions[3*i+1],positions[3*i+2])}return remap[i]}
 for(let i=0;i+2<len;i+=3){const a=vertex(i),b=vertex(i+1),c=vertex(i+2);if(!neighbors[a]&&!neighbors[b]&&!neighbors[c])continue;
  const materialIndex=groups.find(g=>i>=g.start&&i<g.start+g.count)?.materialIndex??0,last=localGroups.at(-1);
  if(last?.materialIndex===materialIndex)last.count+=3;else localGroups.push({start:localIndex.length,count:3,materialIndex});
  localIndex.push(add(a),add(b),add(c));
 }
 for(let i=0;i<attr.count;i++)if(weights[i])add(i);
 const top=buildClothTopology(local,localIndex,localGroups,weld,scale);
 for(const node of top.nodes)node.members=node.members.map(i=>ids[i]);
 top.count=attr.count;return top;
}
export function capsulePose(T,root,c){
 const bone=c.bone?root.getObjectByName(c.bone):root;if(!bone||c.bone&&!bone.isBone)return null;
 const q=bone.getWorldQuaternion(new T.Quaternion()),center=bone.getWorldPosition(new T.Vector3());
 center.add(new T.Vector3(...[0,1,2].map(i=>finite(c.offset?.[i],0))).applyQuaternion(q));
 const e=new T.Euler(...[0,1,2].map(i=>finite(c.rotation?.[i],0)*Math.PI/180),'XYZ');q.multiply(new T.Quaternion().setFromEuler(e));
 const length=Math.max(0,finite(c.length,.45)),radius=Math.max(.005,finite(c.radius,.15)),half=new T.Vector3(0,length/2,0).applyQuaternion(q);
 return {a:center.clone().sub(half).toArray(),b:center.clone().add(half).toArray(),radius,length,center,q};
}
// The outward direction follows either the model root, a named bone or animated normals.
export function clothBackstopAxis(T,root,c){
 if(c.backstopSpace==='normal')return null;
 const folder=c.backstopSpace==='bone'&&c.backstopBone?root.getObjectByName(c.backstopBone):null;
 const target=folder?.isBone?folder:root;
 const axis=typeof c.backstopAxis==='string'?c.backstopAxis:'-Z';
 const sign=(axis.startsWith('-')?-1:1)*(c.backstopInvert?-1:1);
 const v=new T.Vector3(axis.endsWith('X')?sign:0,axis.endsWith('Y')?sign:0,axis.endsWith('Z')?sign:0);
 if(!v.lengthSq())v.set(0,0,-1);
 return v.applyQuaternion(target.getWorldQuaternion(new T.Quaternion())).normalize().toArray();
}
export function clothPressureDirection(T,root,c){
 const raw=Array.isArray(c.pressureVector)?c.pressureVector:clothDefaults.pressureVector;
 const v=new T.Vector3(...[0,1,2].map(i=>finite(raw[i],0)));
 if(v.lengthSq()<1e-10)return null;
 if(c.pressureSpace!=='world'){
  const bone=c.pressureSpace==='bone'&&c.pressureBone?root.getObjectByName(c.pressureBone):null;
  v.applyQuaternion((bone?.isBone?bone:root).getWorldQuaternion(new T.Quaternion()));
 }
 return v.normalize().toArray();
}
function regionalNormals(T,g,changed){
 if(!g.attributes.normal)g.computeVertexNormals();
 const pos=g.attributes.position,n=g.attributes.normal,ix=g.index,len=ix?.count??pos.count;
 const moved=new Set(changed),affected=new Set(),faces=[];
 const vertex=i=>ix?ix.getX(i):i;
 for(let i=0;i+2<len;i+=3){const a=vertex(i),b=vertex(i+1),c=vertex(i+2);if(moved.has(a)||moved.has(b)||moved.has(c)){affected.add(a);affected.add(b);affected.add(c)}}
 for(let i=0;i+2<len;i+=3){const a=vertex(i),b=vertex(i+1),c=vertex(i+2);if(affected.has(a)||affected.has(b)||affected.has(c))faces.push([a,b,c])}
 const ids=[...affected],saved=ids.map(i=>[n.getX(i),n.getY(i),n.getZ(i)]),map=new Map(ids.map((id,i)=>[id,i])),sum=new Float32Array(ids.length*3);
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),v=new T.Vector3();
 return {restore(){for(let i=0;i<ids.length;i++)n.setXYZ(ids[i],...saved[i]);n.needsUpdate=true},
 update(){sum.fill(0);for(const face of faces){
  a.fromBufferAttribute(pos,face[0]);b.fromBufferAttribute(pos,face[1]);c.fromBufferAttribute(pos,face[2]);v.subVectors(b,a).cross(c.sub(a));
  for(const j of face){const i=map.get(j);if(i===undefined)continue;sum[i*3]+=v.x;sum[i*3+1]+=v.y;sum[i*3+2]+=v.z}
 }for(let i=0;i<ids.length;i++){v.fromArray(sum,i*3).normalize();if(v.lengthSq()>0)n.setXYZ(ids[i],v.x,v.y,v.z)}n.needsUpdate=true}};
}
// CPU inverse skinning: edit only the instance's cloned bind-space vertices.
// The GPU still performs normal skeletal animation on the original mesh/material.
export function createClothInstance(T,root,mesh,config){
 const original=mesh.geometry,attr=original.attributes.position;

 const weights=clothWeights(config,attr.count);
 if(!weights||config.signature&&config.signature!==clothSignature(mesh))throw Error('La topología ha cambiado; vuelve a pintar los pesos');
 const source=geometryTopology(T,mesh,config.weld!==false,weights),budget=Math.max(16,Math.min(500,Math.round(Number(config.particles)||500)));
 const region=regionalCloth(source,weights,budget),topology=region.topology,active=region.active;
 const samples=region.samples.map(ids=>ids.map(i=>source.nodes[i].members[0]));
 const render=region.render.map(r=>({...r,members:source.nodes[r.source].members}));
 const changed=render.flatMap(r=>r.members);
 const morphs=original.morphAttributes.position||[];
 for(const a of morphs)for(const i of new Set([...changed,...samples.flat()])){const dx=a.getX(i)-(original.morphTargetsRelative?0:attr.getX(i)),dy=a.getY(i)-(original.morphTargetsRelative?0:attr.getY(i)),dz=a.getZ(i)-(original.morphTargetsRelative?0:attr.getZ(i));if(Math.hypot(dx,dy,dz)>1e-5)throw Error('Un morph target afecta a la región de tela; selecciona una zona sin deformación morph')} 

 const geometry=original.clone(),position=geometry.attributes.position;const originalCull=mesh.frustumCulled;
 const normals=regionalNormals(T,geometry,changed);
 const skin=mesh.isSkinnedMesh,si=original.attributes.skinIndex,sw=original.attributes.skinWeight;
 if(skin&&(!si||!sw))throw Error('Malla skinned sin pesos de esqueleto');
 const m=new T.Matrix4(),weighted=new T.Matrix4(),local=new T.Matrix4(),inverse=new T.Matrix4(),v=new T.Vector3(),world=new T.Vector3();
 const normalMatrix=new T.Matrix3(),normalV=new T.Vector3(),baseV=new T.Vector3();
 const normalAttr=original.attributes.normal||geometry.attributes.normal.clone();
 const directions=[],limitPoint=[0,0,0],limitBase=[0,0,0],renderDirection=[0,0,0];
 const limits=!!(config.maxDistanceEnabled||config.backstopEnabled),backstop=!!config.backstopEnabled,pressure=!!config.pressureEnabled;

 let boneMatrices=[],base=[],solver=null,acc=0,time=0,suspended=false,disposed=false,lastOrigin=null;
 const attrPart=(a,i,j)=>j===0?a.getX(i):j===1?a.getY(i):j===2?a.getZ(i):a.getW(i);
 function prepare(){
  root.updateWorldMatrix(true,true);mesh.updateMatrixWorld(true);
  if(skin)mesh.skeleton.bones.forEach((b,i)=>(boneMatrices[i]??=new T.Matrix4()).multiplyMatrices(b.matrixWorld,mesh.skeleton.boneInverses[i]));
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
 function readBase(indices){for(const i of indices){const xyz=[0,0,0];for(const j of samples[i]){const p=baseline(j);for(let k=0;k<3;k++)xyz[k]+=p[k]/samples[i].length}base[i]=xyz}}
 function readDirections(indices){
  if(!backstop)return;
  const axis=clothBackstopAxis(T,root,{...clothDefaults,...config});
  for(const i of indices){
   if(axis){directions[i]=axis;continue}
   const sum=[0,0,0];
   for(const j of samples[i]){
    normalV.fromBufferAttribute(normalAttr,j).applyMatrix3(normalMatrix.getNormalMatrix(matrix(j))).normalize();
    if(config.backstopInvert)normalV.negate();
    sum[0]+=normalV.x;sum[1]+=normalV.y;sum[2]+=normalV.z;
   }
   const len=Math.hypot(...sum);directions[i]=len>1e-8?sum.map(v=>v/len):null;
  }
 }

 prepare();readBase(topology.nodes.keys());
 solver=createClothSolver(topology,region.weights,base,config);
 mesh.geometry=geometry;mesh.frustumCulled=false;
 function reset(){solver.reset(base);acc=0}
 function update(dt,camera){
  if(disposed)return;const distance=Math.max(0,finite(config.distance,25));
  const origin=root.getWorldPosition(world);
  if(!root.visible||camera&&distance>0&&origin.distanceTo(camera)>distance){
   if(!suspended){for(const j of changed)position.setXYZ(j,attr.getX(j),attr.getY(j),attr.getZ(j));position.needsUpdate=true;normals.restore();suspended=true}
   return;
  }
  const step=1/30;
  const restart=suspended||lastOrigin&&lastOrigin.distanceTo(origin)>2;
  acc=Math.min(acc+Math.max(0,Math.min(.1,dt)),.1);
  if(!restart&&acc<step)return;
  prepare();readBase(solver.needed);
  if(restart){reset();suspended=false;acc=step}
  (lastOrigin??=new T.Vector3()).copy(origin);
  const capsules=(config.capsules||[]).map(c=>capsulePose(T,root,c)).filter(Boolean);
  readDirections(solver.needed);
  const pressureDirection=pressure&&acc>=step?clothPressureDirection(T,root,config):null;
  let stepped=false;while(acc>=step){time+=step;solver.step(step,base,capsules,time,directions,pressureDirection);acc-=step;stepped=true}
  if(!stepped)return;
  for(const r of render){
   const delta=[0,0,0];
   if(!r.direct)for(const [i,w] of r.blend){const factor=w*Math.min(1,r.weight/Math.max(.0001,region.weights[i]/255));for(let k=0;k<3;k++)delta[k]+=(solver.p[i][k]-base[i][k])*factor}
   if(backstop){renderDirection.fill(0);for(const [i,w] of r.blend){const n=directions[i];if(n)for(let k=0;k<3;k++)renderDirection[k]+=n[k]*w}}
   for(const j of r.members){
    inverse.copy(matrix(j));if(Math.abs(inverse.determinant())<1e-10)continue;
    if(r.direct)v.fromArray(solver.p[r.blend[0][0]]);
    else{v.set(attr.getX(j),attr.getY(j),attr.getZ(j)).applyMatrix4(inverse);v.x+=delta[0];v.y+=delta[1];v.z+=delta[2]}
    // Also clamp the high-resolution reconstruction: proxy blending cannot bypass the limits.
    if(limits||pressureDirection&&region.reduced&&config.pressureProjection>0&&!capsules.length){
     baseV.set(attr.getX(j),attr.getY(j),attr.getZ(j)).applyMatrix4(inverse);
     limitBase[0]=baseV.x;limitBase[1]=baseV.y;limitBase[2]=baseV.z;
     limitPoint[0]=v.x;limitPoint[1]=v.y;limitPoint[2]=v.z;
     if(pressureDirection&&region.reduced&&!capsules.length)projectClothPressure(limitPoint,limitBase,r.weight,config,pressureDirection);
     if(limits)projectClothLimits(limitPoint,limitBase,r.weight,config,backstop?renderDirection:null);v.fromArray(limitPoint);
    }
    v.applyMatrix4(inverse.invert());position.setXYZ(j,v.x,v.y,v.z);
   }
  }
  position.needsUpdate=true;normals.update();
 }
 function dispose(){if(disposed)return;disposed=true;if(mesh.geometry===geometry){mesh.geometry=original;mesh.frustumCulled=originalCull}geometry.dispose()}
 return {update,dispose,active,sourceActive:region.sourceActive,topology,mesh};
}
export function createClothRuntime(T,objects,roots,{warn=()=>{}}={}){
 const entries=[],pending=objects.filter(clothEnabled),reported=new Set();
 function refresh(){
  for(let i=pending.length-1;i>=0;i--){
   const d=pending[i],root=roots.get(d.id);if(!root?.children.length)continue;
   const meshes=clothMeshes(root);if(!meshes.length)continue;
   pending.splice(i,1);
   for(const c of clothRows(d)){if(c.enabled===false||!hasClothWeights(c))continue;
    const row=meshes.find(x=>x.key===c.mesh);try{if(!row)throw Error('No se encontró la malla '+c.mesh);entries.push(createClothInstance(T,root,row.mesh,{...clothDefaults,...c}))}catch(e){const key=d.id+':'+c.mesh;if(!reported.has(key)){reported.add(key);warn('Tela · '+d.name+': '+e.message)}}
   }
  }
 }
 refresh();
 return {tick(dt,camera){if(pending.length)refresh();for(const e of entries)e.update(dt,camera)},dispose(){for(const e of entries)e.dispose();entries.length=0;pending.length=0},get count(){return entries.length}}
}
