import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {stagedMaterials} from '../progressive-boot.js';

// Minimal canvas for the CPU texture generator. Retain the pixels for channel checks.
globalThis.document={createElement(type){
 assert.equal(type,'canvas');
 return {getContext(){return {
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData:im=>{this.pixels=im.data}
 }}};
}};
globalThis.fetch=async path=>({ok:true,json:async()=>JSON.parse(await readFile(new URL('../'+path,import.meta.url)))});
const T=await import('three');
const {material}=await import('../visuals.js');
for(const [type,id] of [['Suelo','suelo_damero'],['Bóveda','techo_casetonado']]){
 const d={type,material:id,textureTileU:2,textureTileV:2};
 const staged=stagedMaterials(T,material,x=>x.material,()=>({}));
 const preview=staged.material(d);staged.refine();
 for(const m of [material(d),preview]){
  assert(m.aoMap?.isTexture);
  assert.equal(m.aoMap,m.roughnessMap);
  assert.equal(m.aoMap.colorSpace,T.NoColorSpace);
  assert(m.aoMap.repeat.equals(m.map.repeat));
  assert.equal(new Set(Object.values(m).filter(x=>x?.isTexture)).size,3);
  const a=m.aoMap.image.pixels;
  assert(a[0]>=165&&a[3]===255);
  assert(a.some((v,i)=>i%4===0&&v!==a[i+1]));
 }
}
console.log('Packed AO and roughness passed for immediate and progressive materials');
