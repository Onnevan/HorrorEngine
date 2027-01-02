import assert from 'node:assert/strict';
import {embed,restore,snapshot,estimateStorage,projectStorageSize} from '../project-storage.js';
import {portable} from '../spatial-audio.js';
import {textureBlob,modelBlob,isTextureRef,isModelRef,migrateLegacyModels} from '../model-storage.js';
const dbs=new Map();
globalThis.indexedDB={open(name){
 const data=dbs.get(name)||new Map();dbs.set(name,data);
 const req={result:{transaction(){
  const tx={objectStore:()=>({getKey:k=>({result:data.has(k)?k:undefined}),get:k=>({result:data.get(k)}),put:(v,k)=>{data.set(k,v);return {result:k}}})};
  queueMicrotask(()=>tx.oncomplete());return tx;
 },close(){}}};queueMicrotask(()=>req.onsuccess());return req;
}};
globalThis.FileReader=class{async readAsDataURL(blob){this.result='data:'+blob.type+';base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');this.onload()}};
const local=new Map();
let cap=Infinity;
globalThis.localStorage={getItem:k=>local.get(k)??null,setItem(k,v){
 const n=[...local].filter(([key])=>key!==k).reduce((sum,[key,val])=>sum+key.length+val.length,0)+k.length+v.length;
 if(n>cap)throw new DOMException('Quota exceeded','QuotaExceededError');local.set(k,v);
},removeItem:k=>local.delete(k)};
Object.defineProperty(globalThis.navigator,'storage',{value:{estimate:async()=>({usage:200,quota:1000})},configurable:true});
assert.deepEqual(await estimateStorage(),{usage:200,quota:1000,available:800});

const image=new Uint8Array([137,80,78,71,1,2,3]),sound=new Uint8Array([1,4,8]),glb=new Uint8Array(20);
const view=new DataView(glb.buffer);view.setUint32(0,0x46546c67,true);view.setUint32(4,2,true);view.setUint32(8,20,true);
const hash=async b=>Buffer.from(await crypto.subtle.digest('SHA-256',b)).toString('hex');
const assets=new Map(),add=async(bytes,type,ext)=>{
 const url='https://raw.githubusercontent.com/Onnevan/HorrorEngine/main/projects/assets/'+await hash(bytes)+'.'+ext;
 assets.set(url,{bytes,type});return url;
};
const imageURL=await add(image,'image/png','png'),audioURL=await add(sound,'audio/mpeg','mp3'),modelURL=await add(glb,'model/gltf-binary','glb');
const nativeFetch=fetch;let downloads=0;
globalThis.fetch=async (url,options)=>{
 if(assets.has(url)){downloads++;const {bytes,type}=assets.get(url);return new Response(bytes,{headers:{'Content-Type':type}})}
 return nativeFetch(url,options);
};
const scene={levels:[{id:'floor'}],objects:[
 {id:'wall',type:'Pared',material:'custom_a',textureImage:imageURL,textureNormal:imageURL},
 {id:'image',type:'Imagen',imageData:imageURL},
 {id:'terrain',terrainTiles:[{map:imageURL,normal:imageURL}]},
 {id:'model',type:'GLB',src:modelURL},
 {id:'sound',type:'Sonido',audioData:audioURL}
]};
const project={version:1,storage:{'horror-world':{scenes:{main:scene},initial:'main'},'horror-active-scene':'main','horror-level':scene.objects},
 media:Object.fromEntries([...assets].map(([url,v])=>[url,v.type]))};
const linked=await portable(await embed(project,true),true);
assert.equal(downloads,3);
const o=linked.storage['horror-level'],ref=o[0].textureImage;
assert.ok(isTextureRef(ref));assert.equal(o[0].textureNormal,ref);assert.equal(o[1].imageData,ref);
assert.equal(o[2].terrainTiles[0].map,ref);assert.equal(o[2].terrainTiles[0].normal,ref);
assert.ok(isModelRef(o[3].src));assert.equal(o[4].audioKey,await hash(sound));assert.ok(!o[4].audioData);
assert.deepEqual(new Uint8Array(await (await textureBlob(ref)).arrayBuffer()),image);
assert.deepEqual(new Uint8Array(await (await modelBlob(o[3].src)).arrayBuffer()),glb);
assert.equal(dbs.get('horror-model-storage').size,2);
assert.equal(dbs.get('horror-sounds').size,1);
assert.ok(!JSON.stringify(linked.storage).includes('base64,'));
assert.deepEqual((await portable(await embed(project,true),true)).storage,linked.storage);
assert.equal(downloads,3,'second sync must reuse verified models, textures and audio');
dbs.get('horror-model-storage').set(ref,new Blob(['corrupt'],{type:'image/png'}));
const repaired=await portable(await embed(project,true),true);
assert.equal(downloads,4,'corrupt cache must be downloaded again');
assert.deepEqual(new Uint8Array(await (await textureBlob(repaired.storage['horror-level'][0].textureImage)).arrayBuffer()),image);
const exported=await portable(linked);assert.match(exported.storage['horror-level'][0].textureImage,/^data:image\/png;base64,/);
assert.match(exported.storage['horror-level'][4].audioData,/^data:audio\/mpeg;base64,/);
restore(linked);assert.deepEqual(snapshot().storage['horror-level'],o);
const baseline=new Map(local),bad=structuredClone(linked);bad.storage['horror-world'].extra='X'.repeat(10000);bad.storage['horror-level']=[];
cap=[...local].reduce((n,[k,v])=>n+k.length+v.length,0)+100;
assert.throws(()=>restore(bad),/No hay espacio local suficiente.*Copia anterior conservada/);
assert.deepEqual(new Map(local),baseline);
assert.ok(projectStorageSize(bad).incomingBytes>projectStorageSize(linked).incomingBytes);
cap=Infinity;const original=exported.storage['horror-level'][0].textureImage;
local.set('horror-level',JSON.stringify([{id:'legacy',textureImage:original,imageData:original,other:original}]));
assert.equal(await migrateLegacyModels(),true);
const legacy=JSON.parse(local.get('horror-level'))[0];assert.equal(legacy.textureImage,ref);assert.equal(legacy.imageData,ref);assert.equal(legacy.other,original);
console.log('Mobile project sync: binary albedo/PBR/images/GLB/audio, deduplication, verified reuse, corrupt-cache repair, portable export, migration and quota rollback OK');
