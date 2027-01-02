// Conservative shadow cache: moving casters invalidate only lights within reach.
// Periodic full refresh catches external visibility, material and topology changes.
// Reserve albedo, normal, packed AO/roughness and one renderer binding.
// A second sky depth texture (baked or dynamic) also shares the fragment stage.
export function shadowSlots(limits,secondSky=false){
 if(!limits)return Infinity;
 const slots=Math.min(limits.maxSampledTexturesPerShaderStage??16,limits.maxSamplersPerShaderStage??16);
 return Math.max(0,slots-4-Number(secondSky));
}
export function shadowBudget(T,scene,camera,flashlight,skyFade=null,maxMaps=Infinity){
 const lights=[],casters=[],state=new WeakMap(),previous=new WeakMap();
 const q=new T.Vector3(),target=new T.Vector3();let mode='balanced',scan=-Infinity,stats='',dirty=true;
 // Shift only the orthographic projection. The celestial direction and depth range stay fixed.
 const eye=new T.Vector3();
 let skyWidth=40;
 function focusSky(l,s,poseChanged,now){
  if(!l.isDirectionalLight||!l.userData?.skyLight)return false;
  const shadow=l.shadow,c=shadow.camera;
  if(!c?.isOrthographicCamera)return false;
  const base=s.sky??={width:c.right-c.left,bias:shadow.bias,normal:shadow.normalBias};
  const width=skyWidth&&skyWidth<base.width?skyWidth:base.width;
  if(skyFade?.filter){
   if(!skyFade.baked)shadow.filterNode=skyFade.filter;
   skyFade.scale.value=width<base.width?1/width:0;
  }else if(skyFade){
   if(!base.cascade){
    // Clone before narrowing the primary camera. The proxy never enters the scene.
    const far=new T.Object3D();
    far.name='Sky distance';far.castShadow=true;far.target=l.target;
    far.shadow=shadow.clone();
    far.shadow.mapSize.set(512,512);
    far.shadow.autoUpdate=false;
    far.shadow.normalBias=Math.min(.18,Math.max(base.normal,base.width/1024));
    base.cascade={far,scale:skyFade.install(l,far),last:-Infinity};
   }
   const layer=base.cascade;
   layer.scale.value=width<base.width?1/width:0;
   if(poseChanged||!base.focused||now-layer.last>=1000){
    if(poseChanged||width<base.width){
     layer.far.matrixWorld.copy(l.matrixWorld);
     layer.far.shadow.needsUpdate=true;
     layer.last=now;
    }
   }
  }
  let x=0,y=0;
  if(width<base.width){
   if(poseChanged||!base.focused)shadow.updateMatrices(l);
   camera.getWorldPosition(eye).applyMatrix4(c.matrixWorldInverse);
   // Move in whole texel blocks with hysteresis so small head movements cannot shimmer.
   const step=width/shadow.mapSize.x*64;
   const snap=(v,old)=>width===base.current&&Math.abs(v-old)<step*.75?old:Math.round(v/step)*step;
   x=snap(eye.x,base.x);y=snap(eye.y,base.y);
  }
  if(base.current===width&&base.x===x&&base.y===y)return false;
  Object.assign(base,{current:width,x,y,focused:width<base.width});
  const r=width/2;
  Object.assign(c,{left:x-r,right:x+r,bottom:y-r,top:y+r});
  c.updateProjectionMatrix();
  shadow.normalBias=base.focused?Math.min(base.normal,Math.max(.018,width/shadow.mapSize.x*.9)):base.normal;
  shadow.bias=base.focused?base.bias*Math.max(.25,width/base.width):base.bias;
  return true;
 }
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
 return {setSkyWidth(value){if([0,24,40,64].includes(value))skyWidth=value},invalidate(){dirty=true},setMode(v){mode=v;dirty=true;for(const l of lights)state.get(l).last=-Infinity},get skyStatus(){
  const l=lights.find(o=>o.userData?.skyLight&&o.castShadow&&visible(o));
  if(!l)return 'Sin sombras de sol o luna';
  const base=state.get(l)?.sky,far=base?.cascade?.far.shadow;
  if(!l.shadow.map?.depthTexture)return 'Mapa solar/lunar pendiente';
  if(!base?.focused)return 'Terreno completo · mapa único';
  if(skyFade?.baked)return 'Cercano 1024 + estático 768 px · '+skyFade.baked.meshes+' mallas';
  if(!far)return 'Mapa único · fundido a distancia';
  return far.map?.depthTexture?'Dos mapas · 1024 + 512 px':'Mapa lejano pendiente';
 },get stats(){return stats},tick(now,cap=Infinity,pressure=0,stagger=false){
  const deferred=stagger?[]:null;
  if(now-scan>1000){
   refresh(now);
   if(Number.isFinite(cap)||lights.length>maxMaps){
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
  let bound=0,active=0,updates=0,dynamicCount=0;for(let i=0;i<lights.length;i++){const l=lights[i];
   const s=state.get(l);
   // Only eligible lights consume the budget. Keep cached maps for reuse.
   const inactive=!visible(l)||l.intensity===0||(l===flashlight&&l.userData.lampActive===false);
   // Keep the spotlight shader variant warm without rendering its map while off.
   if(bound>=maxMaps||(lights.length>maxMaps&&inactive&&l!==flashlight)){
    l.castShadow=false;continue;
   }
   if(l===flashlight&&inactive&&mode!=='full'){
    bound++;
    l.castShadow=true;l.shadow.autoUpdate=false;
    // Keep a valid depth texture for newly visible materials, even at zero power.
    l.shadow.needsUpdate=!l.shadow.map?.depthTexture;
    s.last=-Infinity;continue;
   }
   if(mode!=='full'&&Number.isFinite(cap)&&(inactive||active>=cap)){
    if(l.castShadow)l.castShadow=false;
    continue;
   }
   bound++;
   if(!l.castShadow){l.castShadow=true;s.last=-Infinity}
   if(!visible(l))continue;if(l===flashlight&&l.userData.lampActive===false){l.shadow.autoUpdate=false;continue}
   active++;q.setFromMatrixPosition(l.matrixWorld);if(l.target)l.target.getWorldPosition(target);else target.set(0,0,0);
   const changed=!s.poseReady||!s.pos.equals(q)||!s.target.equals(target)||s.angle!==l.angle||s.distance!==l.distance;
   if(changed){s.pos.copy(q);s.target.copy(target);s.angle=l.angle;s.distance=l.distance;s.poseReady=true}
   const shifted=focusSky(l,s,changed,now);
   if(mode==='full'){l.shadow.autoUpdate=s.auto;l.shadow.needsUpdate=true;updates++;continue}
   l.shadow.autoUpdate=false;const dynamic=moving.some(a=>affects(l,a));if(dynamic||changed)dynamicCount++;
   if(s.auditAt===null)s.auditAt=now+500+(i%8)*62.5;const auditDue=now>=s.auditAt;if(auditDue)s.auditAt=now+1000;if(dynamic||changed||auditDue)s.pending=true;
   if(shifted||dirty||s.last===-Infinity||s.pending&&(l===flashlight||now-s.last>=pressure*40)){
    if(deferred&&!shifted&&!dirty&&l!==flashlight&&s.last!==-Infinity&&l.shadow.map?.depthTexture){
     deferred.push({l,s});continue
    }
    s.pending=false;l.shadow.needsUpdate=true;s.last=now;updates++
   }
  }
  if(deferred?.length){
   deferred.sort((a,b)=>a.s.last-b.s.last);
   for(let i=0;i<Math.min(2,deferred.length);i++){
    const {l,s}=deferred[i];s.pending=false;l.shadow.needsUpdate=true;s.last=now;updates++
   }
  }
  dirty=false;stats=active+'/'+lights.length+' luces | '+updates+' solicitadas/frame | '+dynamicCount+' fluidas';
 }};
}

// Static directional depth, rasterized on the CPU once per level.
// Light-view distances in metres, RG stores unsigned 16-bit depth.
function triangle(z,n,a,b,c){
 const ux=b.x-a.x,uy=b.y-a.y,vx=c.x-a.x,vy=c.y-a.y,det=ux*vy-uy*vx;
 if(Math.abs(det)<1e-8)return;
 const x0=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x))),x1=Math.min(n-1,Math.floor(Math.max(a.x,b.x,c.x)));
 const y0=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y))),y1=Math.min(n-1,Math.floor(Math.max(a.y,b.y,c.y)));
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const u=((x-a.x)*vy-(y-a.y)*vx)/det,v=(ux*(y-a.y)-uy*(x-a.x))/det;
  if(u<-.00001||v<-.00001||u+v>1.00001)continue;
  const depth=a.z+u*(b.z-a.z)+v*(c.z-a.z),i=y*n+x;
  if(depth>0&&depth<z[i])z[i]=depth;
 }
}
export async function bakeSky(T,S,scene,objects,roots,exclude,scale){
 let sun;
 scene.updateMatrixWorld(true);
 scene.traverseVisible(o=>{if(o.isDirectionalLight&&o.userData.skyLight&&o.castShadow)sun=o});
 if(!sun)return null;
 const shadow=sun.shadow,cam=shadow.camera;
 shadow.updateMatrices(sun);
 const view=cam.matrixWorldInverse.clone(),width=cam.right-cam.left,far=cam.far,n=768;
 const z=new Float32Array(n*n).fill(far),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 const mat=new T.Matrix4(),meshes=[];
 const targets=new Set();
 for(const d of objects)for(const r of d.logic||[])for(const action of [...(r.yes||[]),...(r.no||[])])targets.add(action.target||d.id);
 for(const d of objects){
  if(d.type==='Puerta'||d.parentId||d.physicsDynamic||d.healthEnabled||d.idleClip||d.outdoorKind==='animal'||targets.has(d.id)||exclude(d))continue;
  const root=roots.get(d.id);
  if(!root?.parent)continue;
  root.traverseVisible(m=>{
   if(!m.isMesh||m.isInstancedMesh||m.isSkinnedMesh||m.morphTargetInfluences?.length||!(m.userData.originalShadow??m.castShadow)||!m.geometry?.attributes.position)return;
   if([].concat(m.material).some(x=>!x?.visible||x.opacity<.99||x.alphaTest>0||x.alphaMap||(x.transparent&&d.outdoorKind==='tree')))return;
   meshes.push(m);
  });
 }
 let deadline=performance.now()+7,total=0;
 for(const mesh of meshes){
  const g=mesh.geometry,p=g.attributes.position,index=g.index;
  mat.multiplyMatrices(view,mesh.matrixWorld);
  const read=(out,i)=>{
   out.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(mat);
   out.x=(out.x/width+.5)*n-.5;out.y=(out.y/width+.5)*n-.5;out.z=-out.z;
  };
  const end=Math.min(index?.count??p.count,g.drawRange.start+g.drawRange.count);
  for(let i=g.drawRange.start;i+2<end;i+=3){
   read(a,i);read(b,i+1);read(c,i+2);triangle(z,n,a,b,c);
   if(++total%4096===0&&performance.now()>deadline){
    await new Promise(resolve=>requestAnimationFrame(resolve));deadline=performance.now()+7;
   }
  }
 }
 if(!total||!z.some(d=>d<far))return null;
 const pixels=new Uint8Array(n*n*4);
 for(let i=0;i<z.length;i++){
  const d=Math.round(z[i]*65535/far);
  pixels[4*i]=d>>8;pixels[4*i+1]=d&255;pixels[4*i+3]=255;
 }
 const map=new T.DataTexture(pixels,n,n);
 map.magFilter=map.minFilter=T.NearestFilter;map.generateMipmaps=false;map.needsUpdate=true;
 const q=S.uniform(view).mul(S.vec4(S.positionWorld,1));
 const uv=q.xy.div(width).add(.5);
 const packed=S.texture(map,uv);
 const depth=packed.r.mul(256).add(packed.g).mul(far/257);
 const gap=q.z.negate().sub(depth);
 const bias=Math.max(.035,Math.min(.13,width/n*.45));
 const edge=uv.min(uv.oneMinus());
 const weight=S.smoothstep(0,.025,edge.x.min(edge.y));
 const distant=S.smoothstep(bias,bias*2.5,gap).mul(weight).mul(.87).oneMinus();
 const distance=S.positionWorld.sub(S.cameraPosition).length().mul(scale);
 const blend=S.smoothstep(.30,.445,distance);
 const preview=S.uniform(0);
 const fade=preview.equal(1).select(S.float(1),blend);
 const farLight=preview.equal(2).select(S.float(1),distant);
 shadow.shadowNode=S.mix(S.shadow(sun,shadow),farLight,fade);
 return {map,preview,meshes:meshes.length};
}
