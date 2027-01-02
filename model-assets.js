import {repeatModel} from './module-array.js?v=6592';
import {readWithDrive} from './drive-demo.js?v=6569';
import {modelURL,modelBlob,storeModel} from './model-storage.js?v=6636';
import {visualBounds,hideHelpers,inspectSockets,socketPosition} from './sockets.js?v=3';
import {visualSource} from './entities.js?v=06234';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {prepareCPUTexturePreviews} from './ktx2-preview.js?v=6562';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {createModelPool,modelCost,modelResources,resizeModelTextures} from './model-resources.js?v=6564';
import {createImageDecodeQueue,installImageDecodeLimit,originalImageSize} from './model-decode.js?v=6564';
// Shared by storage, editor previews and runtime imports, even across module URLs.
const loader=new GLTFLoader();let activeLoads=0;const queue=[];const appleTouch=/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1);const loadLimit=appleTouch?1:2;
let ktxLoader,compressionSignature=null,compressedLoaded=false;
// Must run after renderer.init(), before loading any GLB. The transcoder
// selects ASTC/BC/ETC for the actual backend, not a user-agent guess.
export async function configureModelRenderer(renderer){
 const keys=['texture-compression-astc','texture-compression-etc2','texture-compression-etc1','texture-compression-s3tc','texture-compression-bc','texture-compression-pvrtc'];
 const features=keys.map(k=>{try{return !!renderer.hasFeature(k)}catch{return false}}),signature=JSON.stringify(features);
 if(compressionSignature===signature)return;
 if(compressionSignature!==null&&(compressedLoaded||activeLoads))throw Error('La GPU cambió sus formatos de textura; recarga HorrorEngine para volver a transcodificar los GLB.');
 try{if(features.some(Boolean)){
  const {KTX2Loader}=await import('three/addons/loaders/KTX2Loader.js');
  ktxLoader??=new KTX2Loader().setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.183.0/examples/jsm/libs/basis/').setWorkerLimit(appleTouch?1:2);
  ktxLoader.detectSupport(renderer);loader.setKTX2Loader(ktxLoader);
 }else loader.setKTX2Loader(null)}catch(e){loader.setKTX2Loader(null);console.warn('KTX2 no disponible, usando mapas de respaldo',e)}
 compressionSignature=signature;
}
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
export async function readModelBinary(src){
 const hash=typeof src==='string'&&src.startsWith('https://www.googleapis.com/drive/v3/files/')&&/#([a-f0-9]{64})\.glb$/i.exec(src)?.[1];
 if(hash)return new Blob([await driveBytes(src,hash)],{type:'model/gltf-binary'});
 if(src.startsWith('heglb:'))return modelBlob(src);
 const url=await modelURL(src),r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);return r.blob();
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
const mobileDevice=appleTouch||/Android/.test(navigator.userAgent);
const modelTextureLimit=mobileDevice?(location.pathname.endsWith('/play-016.html')?1024:2048):Infinity;
const imageDecodeQueue=createImageDecodeQueue(1);
if(mobileDevice)loader.register(parser=>{
 installImageDecodeLimit(parser,{queue:imageDecodeQueue,maxSize:modelTextureLimit,closeBitmap:!T.Cache.enabled});
 return {name:'HE_mobile_image_decode'};
});
function disposeRejectedAsset(g){
 const resources=modelResources(g.scene);
 const images=new Set([...resources.textures].map(t=>t.image));
 for(const r of resources.all)try{r.dispose?.()}catch{}
 if(!T.Cache.enabled)for(const im of images)try{im?.close?.()}catch{}
}
async function prepareAssetResource(src){
 const g=await queuedLoad(src);
 g.heOriginalCost=modelCost(g.scene,originalImageSize);if(g.heOriginalCost.compressedTextures)compressedLoaded=true;
 if(g.heOriginalCost.triangles>1500000||g.heOriginalCost.maxTexture>8192){disposeRejectedAsset(g);throw new Error('Modelo demasiado pesado: '+g.heOriginalCost.triangles+' triángulos, textura máxima '+g.heOriginalCost.maxTexture+' px')}
 if(Number.isFinite(modelTextureLimit))resizeModelTextures(g.scene,modelTextureLimit);
 return g;
}
const pool=globalThis.__heModelResourcePool??=createModelPool({limitBytes:(mobileDevice?256:768)*1048576,load:prepareAssetResource});
// Raw access is retained for consumers (e.g. weapons) which manage their own clones.
export function loadAsset(src){return pool.get(src,{pin:true})}
export function warmAsset(src){return pool.get(src)}
export function modelMemoryReport(){return {...pool.report(),decode:mobileDevice?imageDecodeQueue.stats():null}}
export function releaseAssetTree(root,discard=false){root?.traverse(o=>{o.userData.animationController?.stop();if(o.userData.moduleBatch)o.dispose()});pool.releaseTree(root,{discard})}
export function isManagedResource(r){return pool.isManaged(r)}
export async function assetStats(src){const g=await pool.get(src);return {...modelCost(g.scene),original:g.heOriginalCost,clips:g.animations.map(a=>a.name)}}
export async function assetSize(src){const g=await pool.get(src);return visualBounds(g.scene).getSize(new T.Vector3())}
async function fittedAssembly(d,isCurrent){
 const a=d.parametricAssembly,components=a?.components||{},roles=['base','shaft','capital'];
 if(roles.some(role=>!components[role]?.src))throw Error('El ensamblaje necesita basa, fuste y capitel.');
 const wrapper=new T.Group();wrapper.userData.parametricAssembly=true;
 const loaded=[];
 const socket=(holder,names)=>{for(const name of names){const p=socketPosition(holder,name);if(p){p.add(holder.position);return p}}return null};
 const align=(part,own,target)=>{if(own)part.position.add(target.clone().sub(own))};
 try{
  for(const role of roles){
   const src=components[role].src,g=await pool.get(src);
   if(!isCurrent()){pool.releaseTree(wrapper);return null}
   if(g.animations?.length)throw Error('Los ensamblajes arquitectónicos requieren GLB estáticos: '+role+' contiene animaciones.');
   const model=clone(g.scene),holder=new T.Group();holder.add(model);holder.updateMatrixWorld(true);
   const bounds=visualBounds(holder),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
   if(size.y<.001)throw Error('El componente '+role+' no tiene altura válida.');
   holder.position.set(-center.x,-bounds.min.y,-center.z);
   holder.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
   pool.retain(src,holder);wrapper.add(holder);loaded.push({role,src,model:holder,size});
  }
  const base=loaded[0],shaft=loaded[1],capital=loaded[2],total=Math.max(.2,Math.min(30,Number(a.height)||Number(d.h)||4));
  const baseTop=socket(base.model,['SOCKET_TOP','SOCKET_TOP_BASE','SOCKET_BASE_TOP']);
  const shaftBottom=socket(shaft.model,['SOCKET_BOTTOM','SOCKET_BOTTOM_SHAFT','SOCKET_SHAFT_BOTTOM']);
  const shaftTop=socket(shaft.model,['SOCKET_TOP','SOCKET_TOP_SHAFT','SOCKET_SHAFT_TOP']);
  const capitalBottom=socket(capital.model,['SOCKET_BOTTOM','SOCKET_BOTTOM_CAPITAL','SOCKET_CAPITAL_BOTTOM']);
  const baseSeat=baseTop?.y??base.size.y,capitalSeat=capitalBottom?.y??0;
  const shaftStart=shaftBottom?.y??0,shaftEnd=shaftTop?.y??shaft.size.y;
  const shaftSpan=Math.max(.001,shaftEnd-shaftStart),available=total-baseSeat-(capital.size.y-capitalSeat);
  if(available<.05)throw Error('La altura total debe superar la suma de la basa y el capitel.');
  base.model.position.y=0;
  if(components.shaft.mode==='repeat'){
   const count=Math.max(1,Math.min(128,Math.round(available/shaftSpan))),segment=available/count;
   shaft.model.visible=false;
   for(let i=0;i<count;i++){
    const part=clone(shaft.model);part.visible=true;const scaleY=segment/shaftSpan;part.scale.y=scaleY;
    const bottom=socket(part,['SOCKET_BOTTOM','SOCKET_BOTTOM_SHAFT','SOCKET_SHAFT_BOTTOM']);
    part.position.y=baseSeat+i*segment-(bottom?.y??0)*scaleY;
    part.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
    pool.retain(shaft.src,part);wrapper.add(part);
   }
  }else{
   const scaleY=available/shaftSpan;shaft.model.scale.y=scaleY;
   const bottom=socket(shaft.model,['SOCKET_BOTTOM','SOCKET_BOTTOM_SHAFT','SOCKET_SHAFT_BOTTOM']);
   shaft.model.position.y=baseSeat-(bottom?.y??0)*scaleY;
  }
  const shaftTopAfter=components.shaft.mode==='repeat'?baseSeat+available:baseSeat+available;
  const capBottom=socket(capital.model,['SOCKET_BOTTOM','SOCKET_BOTTOM_CAPITAL','SOCKET_CAPITAL_BOTTOM']);
  capital.model.position.y=shaftTopAfter-(capBottom?.y??0);
  // Assembly entity origin is the column foot/base plane, matching placement on floors.
  wrapper.position.y=0;
  wrapper.userData.assemblyDimensions={height:total,base:baseSeat,shaft:available,capital:capital.size.y-capitalSeat,sockets:{base:!!baseTop,shaftBottom:!!shaftBottom,shaftTop:!!shaftTop,capitalBottom:!!capitalBottom}};
  return wrapper;
 }catch(error){pool.releaseTree(wrapper);throw error}
}
export async function fittedAsset(d,isCurrent=()=>true){if(d.parametricAssembly)return fittedAssembly(d,isCurrent);if(!isCurrent())return null;const src=visualSource(d),g=await pool.get(src);if(!isCurrent())return null;const model=clone(g.scene);const wrapper=new T.Group(),orientation=new T.Group();wrapper.add(orientation);orientation.add(model);const angles=d.visual?.rotation||[0,0,0];orientation.rotation.set(...[0,1,2].map(i=>T.MathUtils.degToRad(Number(angles[i])||0)));const bounds=visualBounds(orientation),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());orientation.position.sub(center);const visualScale=Math.max(.01,Math.min(10,Number(d.visualScale)||1));const sx=d.w/Math.max(.001,size.x),sy=d.h/Math.max(.001,size.y),sz=d.depth/Math.max(.001,size.z),fit=d.moduleArray?'stretch':d.visual?.fit||'stretch';if(fit==='height'){wrapper.scale.setScalar(sy*visualScale);wrapper.position.y=d.h*(visualScale-1)/2}else if(fit==='bridge'){orientation.position.set(0,0,0);wrapper.scale.setScalar(visualScale)}else if(fit==='contain'||fit==='original'){const k=fit==='original'?1:Math.min(sx,sy,sz);wrapper.scale.setScalar(k*visualScale);wrapper.position.y=(size.y*k*visualScale-d.h)/2}else wrapper.scale.set(sx,sy,sz).multiplyScalar(visualScale);hideHelpers(model);model.traverse(n=>{if(n.isSkinnedMesh)n.frustumCulled=false});if(d.type==='Personaje'||d.type==='Enfermera'||(d.navMode&&d.navMode!=='off')){
 // Cache the fitted rest pose before independent cosmetic offsets or animation.
 wrapper.updateWorldMatrix(true,true);
 const v=new T.Vector3();let low=Infinity;
 wrapper.traverseVisible(mesh=>{
  if(!mesh.isMesh||!mesh.geometry.attributes.position)return;
  if(mesh.isSkinnedMesh)mesh.skeleton.update();
  const count=mesh.geometry.attributes.position.count;
  for(let i=0;i<count;i++){
   mesh.getVertexPosition(i,v);
   low=Math.min(low,v.applyMatrix4(mesh.matrixWorld).y);
  }
 });
 const base=Number.isFinite(low)?-low:-wrapper.position.y-(bounds.min.y+orientation.position.y)*wrapper.scale.y;
 if(Number.isFinite(base))wrapper.userData.navBase=base;
 wrapper.position.y+=d.navVisualOffset??0;
}if(g.animations.length){const controller=makeController(model,g.animations);wrapper.userData.animationController=controller;if(d.navInPlace!==false&&(d.type==='Personaje'||d.type==='Enfermera'||['idle','wander','patrol'].includes(d.navMode))){let bone=d.navBone?model.getObjectByName(d.navBone):null;if(!bone?.isBone)model.traverse(o=>{if(!bone&&o.isBone&&/^(root|rootmotion|root_motion|motion|hips|pelvis|mixamorighips)$/i.test(o.name.replace(/[:_ ]/g,'')))bone=o});if(bone?.isBone){const v=new T.Vector3(),base=model.position.clone();wrapper.updateWorldMatrix(true,true);const anchor=orientation.worldToLocal(bone.getWorldPosition(v)).clone();const tick=controller.tick.bind(controller);controller.tick=dt=>{model.position.copy(base);tick(dt);model.position.x=base.x;model.position.z=base.z;wrapper.updateWorldMatrix(true,true);const p=orientation.worldToLocal(bone.getWorldPosition(v));model.position.x=base.x+anchor.x-p.x;model.position.z=base.z+anchor.z-p.z}}}}if(d.moduleArray&&(g.animations.length||!repeatModel(T,wrapper,d)))wrapper.userData.arrayUnsupported=true;
 pool.retain(src,wrapper);return wrapper}

export async function fittedPreviewAsset(d,isCurrent=()=>true){
 const model=await fittedAsset(d,isCurrent);if(!model)return null;
 try{const g=await pool.get(visualSource(d));await prepareCPUTexturePreviews(g)}catch(e){console.warn('Miniatura de textura comprimida',e)}
 if(!isCurrent()){releaseAssetTree(model);return null}return model;
}
export async function attachVisual(d,parent,fallback,dimensions={},isCurrent=()=>true){if(!visualSource(d))return false;const model=await fittedAsset({...d,...dimensions},isCurrent);if(!model)return false;if(!isCurrent()){releaseAssetTree(model);return false}model.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});parent.add(model);if(d.type==='Luz'){const p=socketPosition(model,'SOCKET_LIGHT');if(p){const local=parent.worldToLocal(model.localToWorld(p));for(const l of parent.children)if(l.isLight){l.userData.socketOffset=local.clone();l.position.copy(local)}}}for(const m of fallback)m.visible=false;return true}

export async function assetSockets(src){return inspectSockets((await pool.get(src)).scene)}
export {socketPosition};

export async function assetClips(src){return (await pool.get(src)).animations.map(c=>({name:c.name,duration:c.duration}))}
function makeController(model,clips){
 const mixer=new T.AnimationMixer(model),layers=new Map(),byName=new Map(clips.map(c=>[c.name,c]));
 let current=null,onFinish=null,paused=false,mode='',duration=0,elapsed=0;
 mixer.addEventListener('finished',ev=>{
  if(ev.action===current){const fn=onFinish;onFinish=null;fn?.()}
 });
 function layer(clip,loop,reverse=false,restart=false){
  const action=mixer.clipAction(clip);
  if(!layers.has(action)||restart){
   const weight=layers.get(action)?.weight??0;
   action.reset().setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1);
   action.clampWhenFinished=true;
   if(reverse)action.time=clip.duration;
   action.setEffectiveWeight(weight).play();
   layers.set(action,{weight,start:weight,target:0,rate:1});
  }
  return action;
 }
 function transition(seconds){
  duration=Math.max(0,Number(seconds) || 0);elapsed=0;
  for(const entry of layers.values())entry.start=entry.weight;
  if(!duration)advance(0);
 }
 function advance(dt){
  elapsed+=dt;
  const u=duration?Math.min(1,elapsed/duration):1,f=mode==='motion'?1-(1-u)**3:u*u*(3-2*u);
  for(const [action,v] of layers){
   v.weight=v.start+(v.target-v.start)*f;
   if(u===1&&!v.target){action.stop();layers.delete(action);continue}
   action.setEffectiveWeight(v.weight);
   action.setEffectiveTimeScale(v.rate);
  }
 }
 function play(name,opts={}){
  const clip=byName.get(name);if(!clip)return false;
  const rate=Math.max(.01,Number(opts.speed??1)||1)*(opts.reverse?-1:1);
  if(current?.getClip()===clip&&opts.loop&&!opts.restart&&mode==='loop'&&current.isRunning()){
   layers.get(current).rate=rate;return true;
  }
  const next=layer(clip,opts.loop,opts.reverse,true);
  for(const [action,v] of layers)v.target=action===next?1:0;
  layers.get(next).rate=rate;
  next.clampWhenFinished=opts.hold!==false;
  mode=opts.loop?'loop':'once';current=next;paused=false;onFinish=opts.onFinish??null;
  transition(opts.fade??.2);return true;
 }
 function locomotion({idle,walk,run,ratio,rate,chaseRate,fade}){
  const stand=byName.get(idle),stride=byName.get(walk),sprint=byName.get(run);
  const base=stride||sprint||stand;
  if(!base)return false;
  if(!stand&&ratio===0){if(mode==='motion'){for(const v of layers.values())v.target=0;current=null;mode='';transition(fade)}return true}
  const t=stand?Math.min(1,ratio/.55):1;
  const fast=sprint&&stride?Math.min(1,Math.max(0,(ratio-1)/Math.max(.05,chaseRate-1))):0;
  const weights=new Map();
  function add(c,w){if(c&&w>0)weights.set(c,(weights.get(c)||0)+w)}
  add(stand,1-t);add(base,t*(1-fast));add(sprint,fast*t);
  const previous=[...layers.keys()].find(a=>a.getClip()===stride||a.getClip()===sprint);
  const phase=previous?(previous.time/previous.getClip().duration)%1:0;
  const entering=mode!=='motion';
  const empty=!layers.size;
  if(entering){mode='motion';onFinish=null;paused=false}
  for(const [c] of weights){
   const exists=layers.has(mixer.clipAction(c));
   const a=layer(c,true,false,entering&&current?.getClip()===c&&current.loop===T.LoopOnce);
   if(!exists&&c!==stand)a.time=phase*c.duration;
  }
  let best=-1,changed=entering;
  const period=base.duration*(1-fast)+(sprint?.duration||base.duration)*fast*chaseRate;
  for(const [action,v] of layers){
   const c=action.getClip(),w=weights.get(c)||0;
   if(w>best){best=w;current=action}
   if(w!==v.target)changed=true;
   v.target=w;
   if(w)v.rate=c===stand?1:rate*Math.max(.25,ratio)*c.duration/Math.max(.001,period);
  }
  if(changed)transition(empty?0:fade);
  return true;
 }
 return {clips,play,locomotion,pause(){paused=true},resume(){paused=false},
  seek(t){if(current){current.time=Math.max(0,Math.min(current.getClip().duration,Number(t)||0));mixer.update(0)}},
  speed(v){if(current){const l=layers.get(current);l.rate=Math.max(.01,Number(v)||1)*Math.sign(l.rate)}},
  stop(){onFinish=null;mixer.stopAllAction();layers.clear();current=null;mode='';paused=false},
  tick(dt){if(!paused){advance(dt);mixer.update(dt)}}};
}
export function animationCommand(root,type,name,opts={}){let found=false;root?.traverse(o=>{const c=o.userData.animationController;if(c){if(type==='locomotion')found=c.locomotion(opts)||found;else if(type==='clipStop'){c.stop();found=true}else if(type==='clipPause'){c.pause();found=true}else if(type==='clipResume'){c.resume();found=true}else if(type==='clipSeek'){c.seek(name);found=true}else if(type==='clipSpeed'){c.speed(name);found=true}else found=c.play(name,{...opts,reverse:type==='clipReverse'||opts.reverse})||found}});return found}
export function tickAnimations(root,dt){root?.traverse(o=>o.userData.animationController?.tick(dt))}

export function releaseScenery(src,model){releaseAssetTree(model,true)}
export function trimModels(sources,candidates=null){pool.trim(sources,candidates)}
