import assert from 'node:assert/strict';
import {createImageDecodeQueue,installImageDecodeLimit,originalImageSize} from '../model-decode.js';
import {modelCost} from '../model-resources.js';
const queue=createImageDecodeQueue(1),cache=new Map();
let active=0,peak=0,decoded=0,closed=0,draws=0;
const parser={async loadImageSource(i){
 if(cache.has(i)){const t=cache.get(i);return {source:t.source,get image(){return this.source.data},set image(v){this.source.data=v}}}
 active++;peak=Math.max(peak,active);decoded++;
 await new Promise(r=>setTimeout(r,3));active--;
 if(i===99)throw Error('invalid image');
 const image={width:i===2?512:4096,height:i===2?256:2048,close(){closed++}};
 const t={source:{data:image},isCompressedTexture:i===3,get image(){return this.source.data},set image(v){this.source.data=v}};cache.set(i,t);return t;
}};
assert.equal(installImageDecodeLimit(parser,{queue,maxSize:1024,makeCanvas:()=>({getContext:()=>({drawImage(){draws++}})})}),true);
const results=await Promise.allSettled([0,0,1,99,2,3].map(i=>parser.loadImageSource(i)));
const [a,b,c,,d,e]=results.map(r=>r.value);
assert.equal(results[3].status,'rejected');assert.equal(peak,1);assert.equal(decoded,5);
assert.equal(a.image,b.image);assert.equal(a.image.width,1024);assert.equal(a.image.height,512);
assert.equal(c.image.width,1024);assert.equal(d.image.width,512);assert.equal(e.image.width,4096);
assert.equal(closed,2);assert.equal(draws,2);assert.deepEqual(originalImageSize(a.image),{width:4096,height:2048});
a.isTexture=true;a.generateMipmaps=true;
const root={traverse(fn){fn({isMesh:true,material:{map:a}})}};
assert.equal(modelCost(root).maxTexture,1024);assert.equal(modelCost(root,originalImageSize).maxTexture,4096);
assert.ok(modelCost(root,originalImageSize).textureBytes>modelCost(root).textureBytes*15);
assert.equal(queue.stats().peak,1);
assert.equal(queue.stats().completed,6);
console.log('Mobile GLB decode: sequential image processing, source-cache clones, original dimensions, compressed textures and failure recovery OK');
