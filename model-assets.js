import {visualBounds,hideHelpers,inspectSockets,socketPosition} from './sockets.js?v=1';
import {visualSource} from './entities.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const loader=new GLTFLoader(),cache=new Map();
export function loadAsset(src){if(!cache.has(src))cache.set(src,loader.loadAsync(src).catch(e=>{cache.delete(src);throw e}));return cache.get(src)}
export async function assetSize(src){const g=await loadAsset(src);return visualBounds(g.scene).getSize(new T.Vector3())}
export async function fittedAsset(d){const g=await loadAsset(visualSource(d)),model=g.scene.clone(true),bounds=visualBounds(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());const wrapper=new T.Group();wrapper.add(model);model.position.sub(center);wrapper.scale.set(d.w/Math.max(.001,size.x),d.h/Math.max(.001,size.y),d.depth/Math.max(.001,size.z));hideHelpers(model);return wrapper}

export async function attachVisual(d,parent,fallback,dimensions={}){if(!visualSource(d))return false;const model=await fittedAsset({...d,...dimensions});model.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});parent.add(model);if(d.type==='Luz'){const p=socketPosition(model,'SOCKET_LIGHT');if(p){const local=parent.worldToLocal(model.localToWorld(p));for(const l of parent.children)if(l.isLight){l.userData.socketOffset=local.clone();l.position.copy(local)}}}for(const m of fallback)m.visible=false;return true}

export async function assetSockets(src){return inspectSockets((await loadAsset(src)).scene)}
export {socketPosition};
