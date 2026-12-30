import {readWithDrive} from './drive-demo.js?v=6549';
import {modelURL,modelBlob,storeModel} from './model-storage.js?v=1';
import {visualBounds,hideHelpers,inspectSockets,socketPosition} from './sockets.js?v=3';
import {visualSource} from './entities.js?v=06234';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
// Shared by storage, editor previews and runtime imports, even across module URLs.
const loader=new GLTFLoader(),cache=globalThis.__heModelCache??=new Map();let activeLoads=0;const queue=[];const appleTouch=/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1);const loadLimit=appleTouch?1:2;
// Drive stores immutable, self-contained GLBs. Read one range at a time on Safari.
const blockSize=4*1024*1024;
async function readBlock(url,start,end){
 for(let attempt=0;;attempt++){
  let privateRead=false;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),60000);
  try{
   const plain=attempt===2&&start===0;
   const signed=readWithDrive(url,plain?null:'bytes='+start+'-'+end,controller.signal);
   privateRead=!!signed;
   const r=await (signed||fetch(url.split('#')[0],{headers:plain?{}:{Range:'bytes='+start+'-'+end},signal:controller.signal,
    credentials:'omit',referrerPolicy:'origin',cache:'no-store'}));
   if(r.status!==200&&r.status!==206){
    const reason=(await r.json().catch(()=>null))?.error?.errors?.[0]?.reason;
    const err=Error((privateRead?'Drive con cuenta':'Drive público')+' HTTP '+r.status+(reason&&/^[\w-]+$/.test(reason)?' · '+reason:'')+' · bloque '+(1+Math.floor(start/blockSize)));
    err.permanent=r.status<500&&![400,408,416,429].includes(r.status)&&!['rateLimitExceeded','userRateLimitExceeded'].includes(reason);
    throw err;
   }
   const data=await r.arrayBuffer();
   if(!data.byteLength)throw Error('Drive devolvió un bloque vacío');
   return {full:r.status===200,data};
  }catch(e){
   if(e.permanent)throw e;
   if(attempt===2)throw Error((privateRead?'Drive con cuenta · ':'Drive público · ')+(controller.signal.aborted?'Tiempo agotado':e instanceof TypeError?'Fallo de red o acceso web':e.message)+' · '+(start/1048576).toFixed(1)+' MiB recibidos');
  }finally{clearTimeout(timer)}
  await new Promise(ok=>setTimeout(ok,800*(attempt+1)));
 }
}
function glbLength(data){
 if(data.byteLength<20)throw Error('Drive · GLB incompleto');
 const view=new DataView(data);
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2)throw Error('Drive · respuesta distinta de un GLB');
 const size=view.getUint32(8,true);
 if(size<20||size<data.byteLength)throw Error('Drive · longitud GLB incorrecta');
 return size;
}
async function matches(data,hash){
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',data));
 return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')===hash;
}
async function driveBytes(src,hash){
 const ref='heglb:'+hash;
 try{
  const local=await (await modelBlob(ref)).arrayBuffer();
  if(await matches(local,hash))return local;
 }catch{} // Missing or disabled browser storage must not block network loading.
 const url=src;
 let {data,full}=await readBlock(url,0,blockSize-1);
 const length=glbLength(data);
 if(!full&&data.byteLength<length){
  if(data.byteLength!==blockSize)throw Error('Drive · primer bloque incompleto');
  const bytes=new Uint8Array(length);
  bytes.set(new Uint8Array(data));
  for(let offset=blockSize;offset<length;offset+=blockSize){
   const end=Math.min(offset+blockSize,length)-1;
   const part=await readBlock(url,offset,end);
   if(part.full&&part.data.byteLength===length){bytes.set(new Uint8Array(part.data));break}
   if(part.data.byteLength!==end-offset+1)throw Error('Drive · bloque incompleto en '+offset);
   bytes.set(new Uint8Array(part.data),offset);
  }
  data=bytes.buffer;
 }
 if(data.byteLength!==length||!await matches(data,hash))throw Error('Drive · datos incompletos o modificados');
 try{await storeModel(new Blob([data],{type:'model/gltf-binary'}))}catch{} // Cache is optional.
 return data;
}
async function runLoad(src){
 const hash=typeof src==='string'&&src.startsWith('https://www.googleapis.com/drive/v3/files/')&&/#([a-f0-9]{64})\.glb$/i.exec(src)?.[1];
 if(hash){
  const bytes=await driveBytes(src,hash);
  try{return await loader.parseAsync(bytes,'')}
  catch(e){throw Error('GLB descargado · error al procesar '+(bytes.byteLength/1048576).toFixed(1)+' MiB · '+String(e.message||'texturas o geometría').split('https:')[0].slice(0,120))}
 }
 let timer;
 try{
  return await Promise.race([
   modelURL(src).then(url=>loader.loadAsync(url)),
   new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Tiempo de carga agotado (30 s): '+String(src).slice(0,100))),30000)})
  ]);
 }finally{clearTimeout(timer)}
}
function pump(){
 while(activeLoads<loadLimit&&queue.length){
  const {src,resolve,reject}=queue.shift();
  activeLoads++;
  runLoad(src).then(resolve,reject).finally(()=>{activeLoads--;pump()});
 }
}
function queuedLoad(src){return new Promise((resolve,reject)=>{queue.push({src,resolve,reject});pump()})}
export function loadAsset(src){
 if(!cache.has(src))cache.set(src,queuedLoad(src).then(g=>{
 let triangles=0,maxTexture=0;
 if((appleTouch||/Android/.test(navigator.userAgent))&&location.pathname.endsWith('/play-016.html')){
  const done=new Set();
  g.scene.traverse(o=>{if(!o.isMesh)return;
   for(const m of [].concat(o.material||[]))for(const t of Object.values(m)){
    if(!t?.isTexture||t.isCompressedTexture||t.isDataTexture||!t.source||done.has(t.source))continue;
    done.add(t.source);const image=t.image;
    if(!image?.width||!image.height||Math.max(image.width,image.height)<=1024)continue;
    try{
     const ratio=1024/Math.max(image.width,image.height),canvas=document.createElement('canvas');
     canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));
     canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);t.image=canvas;t.needsUpdate=true;
    }catch(e){console.warn('Textura original conservada',e)}
   }
  });
 }
 g.scene.traverse(o=>{if(!o.isMesh)return;triangles+=(o.geometry.index?.count??o.geometry.attributes.position?.count??0)/3;for(const m of [].concat(o.material||[]))for(const t of Object.values(m))if(t?.isTexture)maxTexture=Math.max(maxTexture,t.image?.width||0,t.image?.height||0)});if(triangles>1500000||maxTexture>8192)throw new Error('Modelo demasiado pesado: '+Math.round(triangles)+' triángulos, textura máxima '+maxTexture+' px');return g}).catch(e=>{cache.delete(src);throw e}));return cache.get(src)}
export async function assetStats(src){const g=await loadAsset(src);let triangles=0,meshes=0;g.scene.traverse(o=>{if(o.isMesh){meshes++;triangles+=Math.floor((o.geometry.index?.count??o.geometry.attributes.position?.count??0)/3)}});return {triangles,meshes,clips:g.animations.map(a=>a.name)}}
export async function assetSize(src){const g=await loadAsset(src);return visualBounds(g.scene).getSize(new T.Vector3())}
export async function fittedAsset(d,isCurrent=()=>true){if(!isCurrent())return null;const g=await loadAsset(visualSource(d));if(!isCurrent())return null;const model=clone(g.scene);const wrapper=new T.Group(),orientation=new T.Group();wrapper.add(orientation);orientation.add(model);const angles=d.visual?.rotation||[0,0,0];orientation.rotation.set(...[0,1,2].map(i=>T.MathUtils.degToRad(Number(angles[i])||0)));const bounds=visualBounds(orientation),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());orientation.position.sub(center);const visualScale=Math.max(.01,Math.min(10,Number(d.visualScale)||1));const sx=d.w/Math.max(.001,size.x),sy=d.h/Math.max(.001,size.y),sz=d.depth/Math.max(.001,size.z),fit=d.visual?.fit||'stretch';if(fit==='contain'||fit==='original'){const k=fit==='original'?1:Math.min(sx,sy,sz);wrapper.scale.setScalar(k*visualScale);wrapper.position.y=(size.y*k*visualScale-d.h)/2}else wrapper.scale.set(sx,sy,sz).multiplyScalar(visualScale);hideHelpers(model);model.traverse(n=>{if(n.isSkinnedMesh)n.frustumCulled=false});if(d.navMode&&d.navMode!=='off')wrapper.position.y=d.navVisualOffset??0;if(g.animations.length){const controller=makeController(model,g.animations);wrapper.userData.animationController=controller;if(d.navInPlace!==false&&(d.type==='Personaje'||d.type==='Enfermera'||['idle','wander','patrol'].includes(d.navMode))){let bone=d.navBone?model.getObjectByName(d.navBone):null;if(!bone?.isBone)model.traverse(o=>{if(!bone&&o.isBone&&/^(root|rootmotion|root_motion|motion|hips|pelvis|mixamorighips)$/i.test(o.name.replace(/[:_ ]/g,'')))bone=o});if(bone?.isBone){const v=new T.Vector3(),base=model.position.clone();wrapper.updateWorldMatrix(true,true);const anchor=orientation.worldToLocal(bone.getWorldPosition(v)).clone();const tick=controller.tick.bind(controller);controller.tick=dt=>{model.position.copy(base);tick(dt);model.position.x=base.x;model.position.z=base.z;wrapper.updateWorldMatrix(true,true);const p=orientation.worldToLocal(bone.getWorldPosition(v));model.position.x=base.x+anchor.x-p.x;model.position.z=base.z+anchor.z-p.z}}}}return wrapper}

export async function attachVisual(d,parent,fallback,dimensions={},isCurrent=()=>true){if(!visualSource(d))return false;const model=await fittedAsset({...d,...dimensions},isCurrent);if(!model)return false;model.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});parent.add(model);if(d.type==='Luz'){const p=socketPosition(model,'SOCKET_LIGHT');if(p){const local=parent.worldToLocal(model.localToWorld(p));for(const l of parent.children)if(l.isLight){l.userData.socketOffset=local.clone();l.position.copy(local)}}}for(const m of fallback)m.visible=false;return true}

export async function assetSockets(src){return inspectSockets((await loadAsset(src)).scene)}
export {socketPosition};

export async function assetClips(src){return (await loadAsset(src)).animations.map(c=>({name:c.name,duration:c.duration}))}
function makeController(model,clips){const mixer=new T.AnimationMixer(model);let current=null,onFinish=null;mixer.addEventListener('finished',ev=>{if(ev.action===current){const fn=onFinish;onFinish=null;fn?.()}});return {clips,play(name,opts={}){const clip=clips.find(c=>c.name===name);if(!clip)return false;const fade=Math.max(0,Number(opts.fade??.2)||0),next=mixer.clipAction(clip);if(current===next&&opts.loop&&next.isRunning()){next.setEffectiveTimeScale(Math.max(.01,Number(opts.speed??1)||1));return true}if(current&&current!==next)current.fadeOut(fade);next.reset();next.enabled=true;next.setEffectiveWeight(1);next.setEffectiveTimeScale(Math.max(.01,Number(opts.speed??1)||1)*(opts.reverse?-1:1));if(opts.reverse)next.time=clip.duration;onFinish=opts.onFinish??null;next.setLoop(opts.loop?T.LoopRepeat:T.LoopOnce,opts.loop?Infinity:1);next.clampWhenFinished=opts.hold!==false;next.play();if(fade&&current!==next)next.fadeIn(fade);current=next;return true},pause(){if(current)current.paused=true},resume(){if(current)current.paused=false},seek(t){if(current){current.time=Math.max(0,Math.min(current.getClip().duration,Number(t)||0));mixer.update(0)}},speed(v){if(current)current.setEffectiveTimeScale(Math.max(.01,Number(v)||1)*(current.timeScale<0?-1:1))},stop(){onFinish=null;mixer.stopAllAction();current=null},tick(dt){mixer.update(dt)}}}
export function animationCommand(root,type,name,opts={}){let found=false;root?.traverse(o=>{const c=o.userData.animationController;if(c){if(type==='clipStop'){c.stop();found=true}else if(type==='clipPause'){c.pause();found=true}else if(type==='clipResume'){c.resume();found=true}else if(type==='clipSeek'){c.seek(name);found=true}else if(type==='clipSpeed'){c.speed(name);found=true}else found=c.play(name,{...opts,reverse:type==='clipReverse'||opts.reverse})||found}});return found}
export function tickAnimations(root,dt){root?.traverse(o=>o.userData.animationController?.tick(dt))}

export function releaseScenery(src,model){
 cache.delete(src);
 const resources=new Set();
 model.traverse(o=>{
  if(!o.isMesh)return;
  resources.add(o.userData.lodOriginal||o.geometry);resources.add(o.geometry);
  for(const m of [].concat(o.material||[])){
   resources.add(m);for(const t of Object.values(m))if(t?.isTexture)resources.add(t);
  }
 });
 for(const r of resources)r?.dispose?.();
}
export function trimModels(sources,candidates=null){
 for(const src of candidates||cache.keys())if(!sources.has(src))cache.delete(src);
}

