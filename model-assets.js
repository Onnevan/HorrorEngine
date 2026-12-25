import {visualBounds,hideHelpers,inspectSockets,socketPosition} from './sockets.js?v=2';
import {visualSource} from './entities.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
const loader=new GLTFLoader(),cache=new Map();
export function loadAsset(src){if(!cache.has(src))cache.set(src,new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Tiempo de carga agotado (30 s)')),30000);loader.loadAsync(src).then(g=>{clearTimeout(timer);let triangles=0,maxTexture=0;g.scene.traverse(o=>{if(!o.isMesh)return;triangles+=(o.geometry.index?.count??o.geometry.attributes.position?.count??0)/3;for(const m of [].concat(o.material||[]))for(const t of Object.values(m))if(t?.isTexture)maxTexture=Math.max(maxTexture,t.image?.width||0,t.image?.height||0)});if(triangles>1500000||maxTexture>8192)reject(new Error('Modelo demasiado pesado: '+Math.round(triangles)+' triángulos, textura máxima '+maxTexture+' px'));else resolve(g)},e=>{clearTimeout(timer);reject(e)})}).catch(e=>{cache.delete(src);throw e}));return cache.get(src)}
export async function assetSize(src){const g=await loadAsset(src);return visualBounds(g.scene).getSize(new T.Vector3())}
export async function fittedAsset(d){const g=await loadAsset(visualSource(d)),model=clone(g.scene),bounds=visualBounds(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());const wrapper=new T.Group();wrapper.add(model);model.position.sub(center);wrapper.scale.set(d.w/Math.max(.001,size.x),d.h/Math.max(.001,size.y),d.depth/Math.max(.001,size.z));hideHelpers(model);model.traverse(n=>{if(n.isSkinnedMesh)n.frustumCulled=false});if(d.navMode&&d.navMode!=='off')wrapper.position.y=d.navVisualOffset??0;if(g.animations.length)wrapper.userData.animationController=makeController(model,g.animations);return wrapper}

export async function attachVisual(d,parent,fallback,dimensions={}){if(!visualSource(d))return false;const model=await fittedAsset({...d,...dimensions});model.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});parent.add(model);if(d.type==='Luz'){const p=socketPosition(model,'SOCKET_LIGHT');if(p){const local=parent.worldToLocal(model.localToWorld(p));for(const l of parent.children)if(l.isLight){l.userData.socketOffset=local.clone();l.position.copy(local)}}}for(const m of fallback)m.visible=false;return true}

export async function assetSockets(src){return inspectSockets((await loadAsset(src)).scene)}
export {socketPosition};

export async function assetClips(src){return (await loadAsset(src)).animations.map(c=>({name:c.name,duration:c.duration}))}
function makeController(model,clips){const mixer=new T.AnimationMixer(model);let current=null;return {clips,play(name,opts={}){const clip=clips.find(c=>c.name===name);if(!clip)return false;const fade=Math.max(0,Number(opts.fade??.2)||0),next=mixer.clipAction(clip);if(current&&current!==next)current.fadeOut(fade);next.reset();next.enabled=true;next.setEffectiveWeight(1);next.setEffectiveTimeScale(Math.max(.01,Number(opts.speed??1)||1));next.setLoop(opts.loop?T.LoopRepeat:T.LoopOnce,opts.loop?Infinity:1);next.clampWhenFinished=true;next.play();if(fade&&current!==next)next.fadeIn(fade);current=next;return true},stop(){mixer.stopAllAction();current=null},tick(dt){mixer.update(dt)}}}
export function animationCommand(root,type,name,opts={}){let found=false;root?.traverse(o=>{const c=o.userData.animationController;if(c){if(type==='clipStop'){c.stop();found=true}else found=c.play(name,opts)||found}});return found}
export function tickAnimations(root,dt){root?.traverse(o=>o.userData.animationController?.tick(dt))}
