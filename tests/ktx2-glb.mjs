import assert from 'node:assert/strict';
import {parseGLB,conversionPlan,compressGLB,inspectKTX2,encodingDimensions} from '../ktx2-glb.js';
const doc={asset:{version:'2.0'},buffers:[{byteLength:16}],bufferViews:[{buffer:0,byteOffset:0,byteLength:4},{buffer:0,byteOffset:4,byteLength:4},{buffer:0,byteOffset:8,byteLength:4}],images:[{name:'Albedo',bufferView:0,mimeType:'image/png'},{name:'Normal',bufferView:1,mimeType:'image/jpeg'},{name:'ORM',bufferView:2,mimeType:'image/png'}],textures:[{source:0,sampler:0},{source:1},{source:2}],materials:[{pbrMetallicRoughness:{baseColorTexture:{index:0},metallicRoughnessTexture:{index:2}},normalTexture:{index:1}}],samplers:[{wrapS:10497}],nodes:[{name:'Cabin'}]};
function makeGLB(doc,bin){
 const j=Buffer.from(JSON.stringify(doc)),padded=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)]),h=Buffer.alloc(20),bh=Buffer.alloc(8);
 h.writeUInt32LE(0x46546c67,0);h.writeUInt32LE(2,4);h.writeUInt32LE(28+padded.length+bin.length,8);h.writeUInt32LE(padded.length,12);h.writeUInt32LE(0x4e4f534a,16);bh.writeUInt32LE(bin.length,0);bh.writeUInt32LE(0x004e4942,4);return Buffer.concat([h,padded,bh,bin]);
}
function fakeKtx(srgb,transfer=srgb?2:1){const data=new Uint8Array(100);data.set([0xab,0x4b,0x54,0x58,0x20,0x32,0x30,0xbb,0x0d,0x0a,0x1a,0x0a]);const v=new DataView(data.buffer);v.setUint32(20,8,true);v.setUint32(24,8,true);v.setUint32(40,4,true);v.setUint32(48,80,true);data[92]=166;data[94]=transfer;return data}
const bin=Buffer.from(Array.from({length:16},(_,i)=>i)),input=makeGLB(doc,bin);
const result=await compressGLB(input,item=>({bytes:fakeKtx(item.srgb),preview:item.srgb?Uint8Array.of(1,2,3):undefined}));
const out=parseGLB(await result.blob.arrayBuffer());
assert.deepEqual([...out.bin.slice(0,16)],[...bin]);assert.deepEqual(out.doc.materials,doc.materials);assert.deepEqual(out.doc.nodes,doc.nodes);assert.deepEqual(out.doc.samplers,doc.samplers);
assert.equal(result.maps.length,3);assert.equal(result.maps.filter(m=>m.srgb).length,1);assert.equal(result.maps.filter(m=>m.role==='normal').length,1);
assert.ok(out.doc.extensionsUsed.includes('KHR_texture_basisu'));assert.equal(out.doc.extensionsRequired,undefined);
for(let i=0;i<3;i++){assert.equal(out.doc.textures[i].source,i);const image=out.doc.images[out.doc.textures[i].extensions.KHR_texture_basisu.source];const view=out.doc.bufferViews[image.bufferView];assert.equal(view.byteOffset%4,0);assert.equal(image.mimeType,'image/ktx2');assert.equal(inspectKTX2(out.bin.subarray(view.byteOffset,view.byteOffset+view.byteLength)).srgb,i===0);}
assert.equal(conversionPlan(out.doc,out.bin).items.length,0);
const ambiguous=structuredClone(doc);ambiguous.materials[0].occlusionTexture={index:0};assert.ok(conversionPlan(ambiguous,bin).skip.some(s=>s.texture===0));
await assert.rejects(compressGLB(input,item=>fakeKtx(!item.srgb)),/espacio de color/);
assert.deepEqual(encodingDimensions(4096,2048,2048),{width:2048,height:1024});
assert.deepEqual(encodingDimensions(5,3,1024),{width:4,height:4});
console.log('KTX2 GLB: original binary, texture indices, PBR roles, preview, fallback, mip and color validation OK');
