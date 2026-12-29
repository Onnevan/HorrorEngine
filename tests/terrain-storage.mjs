import assert from 'node:assert/strict';
import {storeTexture,textureBlob,textureURL,isTextureRef,portableModels} from '../model-storage.js?v=6551';
import {embed,upload,inspect} from '../project-storage.js';
import {portable} from '../spatial-audio.js';
const blobs=new Map();
globalThis.indexedDB={open(){
 const req={result:{
  transaction(){
   const tx={objectStore:()=>({
    getKey:k=>({result:blobs.has(k)?k:undefined}),
    get:k=>({result:blobs.get(k)}),
    put:(v,k)=>{blobs.set(k,v);return {result:k}}
   })};
   queueMicrotask(()=>tx.oncomplete());return tx;
  },close(){}
 }};
 queueMicrotask(()=>req.onsuccess());return req;
}};
globalThis.FileReader=class{
 async readAsDataURL(blob){this.result='data:'+blob.type+';base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');this.onload()}
};
const png=new Blob(['texture-bytes'],{type:'image/png'});
const ref=await storeTexture(png);assert.ok(isTextureRef(ref));
assert.equal(await storeTexture(png),ref);assert.equal(blobs.size,1);
assert.equal(await (await textureBlob(ref)).text(),'texture-bytes');
assert.match(await textureURL(ref),/^blob:/);
const scene={objects:[{id:'terrain',terrain:true,terrainTiles:[{id:'user-1',map:ref,normal:ref,roughnessMap:ref}]}],levels:[{id:'base'}]};
const project={version:1,storage:{'horror-world':{scenes:{main:scene},initial:'main'},'horror-active-scene':'main','horror-level':scene.objects}};
const embedded=await portable(project);
const tile=embedded.storage['horror-level'][0].terrainTiles[0];assert.match(tile.map,/^data:image\/png/);
assert.equal(tile.map,tile.normal);
const restored=await portable(embedded,true);
assert.equal(restored.storage['horror-level'][0].terrainTiles[0].map,ref);
assert.equal((await portable(project,false,true)).storage['horror-level'][0].terrainTiles[0].map,ref);
assert.match((await embed(project)).storage['horror-level'][0].terrainTiles[0].map,/^data:image\/png/);
const unrelated={map:tile.map};assert.equal((await portableModels(unrelated,true)).map,tile.map);
// Verify cloud upload handles the local reference as a real image, deduplicated.
let header='old',tree,blobCount=0;const nativeFetch=fetch;
globalThis.fetch=async (url,options={})=>{
 if(url.startsWith('data:')||url.startsWith('blob:'))return nativeFetch(url);
 const path=new URL(url).pathname.split('HorrorEngine')[1],body=options.body&&JSON.parse(options.body),ok=Response.json.bind(Response);
 if(path==='/git/ref/heads/main')return ok({object:{sha:header}});
 if(path==='/git/commits/'+header)return ok({tree:{sha:'base'}});
 if(path==='/git/trees/base')return ok({tree:header==='old'?[]:tree.map(x=>({path:x.path,sha:x.sha||'manifest'}))});
 if(path==='/git/blobs'){blobCount++;assert.equal(body.content,Buffer.from('texture-bytes').toString('base64'));return ok({sha:'blob'})}
 if(path==='/git/blobs/blob')return ok({encoding:'base64',content:Buffer.from('texture-bytes').toString('base64')});
 if(path==='/git/trees'){tree=body.tree;return ok({sha:'next-tree'})}
 if(path==='/git/commits')return ok({sha:'next'});
 if(path==='/git/refs/heads/main'){header=body.sha;return ok({})}
 throw Error(path);
};
const base=(await inspect('token')).version;await upload(project,'token',()=>{},base);
assert.equal(blobCount,1);
assert.equal(tree.filter(x=>x.path.endsWith('.png')).length,1);
const saved=JSON.parse(tree.find(x=>x.path==='projects/current.json').content);
assert.match(saved.storage['horror-level'][0].terrainTiles[0].map,/projects\/assets\/.+\.png$/);
console.log('Terrain textures IndexedDB, portable JSON and cloud upload: OK');
