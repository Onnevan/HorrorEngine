import {visualSource} from './entities.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const loader=new GLTFLoader(),cache=new Map();
export function loadAsset(src){if(!cache.has(src))cache.set(src,loader.loadAsync(src).catch(e=>{cache.delete(src);throw e}));return cache.get(src)}
export async function assetSize(src){const g=await loadAsset(src);return new T.Box3().setFromObject(g.scene).getSize(new T.Vector3())}
export async function fittedAsset(d){const g=await loadAsset(visualSource(d)),model=g.scene.clone(true),bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());const wrapper=new T.Group();wrapper.add(model);model.position.sub(center);wrapper.scale.set(d.w/Math.max(.001,size.x),d.h/Math.max(.001,size.y),d.depth/Math.max(.001,size.z));return wrapper}

export async function attachVisual(d,parent,fallback,dimensions={}){if(!visualSource(d))return false;const model=await fittedAsset({...d,...dimensions});model.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});parent.add(model);for(const m of fallback)m.visible=false;return true}
