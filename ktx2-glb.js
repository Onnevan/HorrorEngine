// Lossless GLB container rewrite: append optional Basis Universal images,
// retaining the original buffers, material/texture indices, and PNG/JPEG fallback.
const MAGIC=0x46546c67,JSON_CHUNK=0x4e4f534a,BIN_CHUNK=0x004e4942,EXT='KHR_texture_basisu';
const KTX_ID=[0xab,0x4b,0x54,0x58,0x20,0x32,0x30,0xbb,0x0d,0x0a,0x1a,0x0a];
const align4=n=>Math.ceil(n/4)*4;
export function parseGLB(input){
 const bytes=input instanceof Uint8Array?input:new Uint8Array(input),v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length<20||v.getUint32(0,true)!==MAGIC||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.length)throw Error('GLB 2.0 inválido');
 let doc,bin;for(let i=12;i<bytes.length;){
  if(i+8>bytes.length)throw Error('Chunk GLB incompleto');
  const len=v.getUint32(i,true),type=v.getUint32(i+4,true);i+=8;
  if(len%4||i+len>bytes.length)throw Error('Longitud de chunk GLB inválida');
  const part=bytes.subarray(i,i+len);if(type===JSON_CHUNK&&!doc)doc=JSON.parse(new TextDecoder().decode(part));else if(type===BIN_CHUNK&&!bin)bin=part;else throw Error('GLB con chunks no admitidos para convertir');i+=len;
 }
 if(!doc||!bin||doc.buffers?.length!==1||doc.buffers[0].uri||doc.buffers[0].byteLength>bin.length)throw Error('Se requiere un GLB autocontenido con un único buffer');
 return {doc,bin};
}
const colorSlots=new Set(['baseColorTexture','emissiveTexture','diffuseTexture','specularColorTexture','sheenColorTexture','specularGlossinessTexture']);
const normalSlots=new Set(['normalTexture','clearcoatNormalTexture']);
const linearSlots=new Set(['metallicRoughnessTexture','occlusionTexture','clearcoatTexture','clearcoatRoughnessTexture','iridescenceTexture','iridescenceThicknessTexture','sheenRoughnessTexture','transmissionTexture','thicknessTexture','specularTexture','anisotropyTexture','bumpTexture']);
export function conversionPlan(doc,bin){
 const roles=new Map(),skip=[];function visit(o){
  if(!o||typeof o!=='object')return;
  for(const [key,value] of Object.entries(o)){if(key==='extras')continue;
   if(/Texture$/.test(key)&&Number.isInteger(value?.index)){const role=colorSlots.has(key)?'color':normalSlots.has(key)?'normal':linearSlots.has(key)?'linear':'unknown';if(!roles.has(value.index))roles.set(value.index,new Set());roles.get(value.index).add(role)}
   else visit(value);
  }
 }
 for(const m of doc.materials||[])visit(m);
 const groups=new Map();for(const [ti,set] of roles){
  const t=doc.textures?.[ti];if(!t)continue;
  if(t.extensions?.[EXT]){skip.push({texture:ti,reason:'Ya está comprimida'});continue}
  if(Object.values(t.extensions||{}).some(e=>Number.isInteger(e?.source))){skip.push({texture:ti,reason:'Fuente de textura alternativa'});continue}
  if(set.has('unknown')||set.size!==1){skip.push({texture:ti,reason:'Usos de color incompatibles o no reconocidos'});continue}
  const role=[...set][0],image=doc.images?.[t.source],view=doc.bufferViews?.[image?.bufferView],offset=view?.byteOffset||0;
  if(!image||!['image/png','image/jpeg'].includes(image.mimeType)||!view||view.buffer!==0||offset+view.byteLength>bin.length){skip.push({texture:ti,reason:'No es PNG/JPEG embebido'});continue}
  const key=t.source+':'+role;let item=groups.get(key);
  if(!item){item={source:t.source,role,srgb:role==='color',normal:role==='normal',name:image.name||'Mapa '+(t.source+1),mime:image.mimeType,bytes:bin.subarray(offset,offset+view.byteLength),textures:[]};groups.set(key,item)}
  item.textures.push(ti);
 }
 return {items:[...groups.values()],skip};
}
export function inspectKTX2(bytes){
 if(!(bytes instanceof Uint8Array))bytes=new Uint8Array(bytes);
 if(bytes.length<80||!KTX_ID.every((n,i)=>bytes[i]===n))throw Error('El codificador no devolvió KTX2');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),width=v.getUint32(20,true),height=v.getUint32(24,true),levels=v.getUint32(40,true),dfd=v.getUint32(48,true);
 if(!width||!height||!levels||dfd+15>=bytes.length)throw Error('Cabecera KTX2 inválida');
 return {width,height,levels,srgb:bytes[dfd+14]===2,transfer:bytes[dfd+14],colorModel:bytes[dfd+12],bytes:bytes.length};
}
export function encodingDimensions(w,h,maxSize){
 const scale=Math.min(1,maxSize/Math.max(w,h)),round=n=>Math.max(4,Math.min(maxSize,Math.round(n/4)*4));
 return {width:round(w*scale),height:round(h*scale)};
}
export async function compressGLB(input,encode,{onProgress=()=>{},signal}={}){
 const {doc,bin}=parseGLB(input),{items,skip}=conversionPlan(doc,bin);if(!items.length)throw Error('No hay mapas PNG/JPEG nuevos compatibles para comprimir');
 const chunks=[bin],maps=[];let offset=bin.length;doc.bufferViews??=[];doc.images??=[];
 for(const [i,item] of items.entries()){
  signal?.throwIfAborted();onProgress({index:i,total:items.length,name:item.name});
  const result=await encode(item);signal?.throwIfAborted();
  const raw=result?.bytes??result,bytes=raw instanceof Uint8Array?raw:new Uint8Array(raw),meta=inspectKTX2(bytes);
  if(meta.colorModel!==166||meta.srgb!==item.srgb||meta.transfer!==(item.srgb?2:1)||meta.width%4||meta.height%4||meta.levels!==Math.floor(Math.log2(Math.max(meta.width,meta.height)))+1)throw Error('KTX2 no válido para el espacio de color o mipmaps de '+item.name);
  const alignment=align4(offset)-offset;if(alignment){chunks.push(new Uint8Array(alignment));offset+=alignment}
  const view=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length})-1;chunks.push(bytes);offset+=bytes.length;
  const extras={heFallbackIndex:item.source};
  if(result?.preview instanceof Uint8Array&&result.preview.length){const padding=align4(offset)-offset;if(padding){chunks.push(new Uint8Array(padding));offset+=padding}extras.hePreviewBufferView=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:result.preview.length})-1;chunks.push(result.preview);offset+=result.preview.length}
  const source=doc.images.push({name:item.name+' KTX2',mimeType:'image/ktx2',bufferView:view,extras})-1;
  for(const ti of item.textures){const t=doc.textures[ti];t.extensions??={};t.extensions[EXT]={source}}
  maps.push({name:item.name,role:item.role,...meta});
 }
 doc.extensionsUsed=[...new Set([...(doc.extensionsUsed||[]),EXT])];doc.buffers[0].byteLength=offset;
 const pad=align4(offset)-offset;if(pad)chunks.push(new Uint8Array(pad));
 const json=new TextEncoder().encode(JSON.stringify(doc)),jsonPadded=new Uint8Array(align4(json.length)).fill(0x20);jsonPadded.set(json);
 const total=12+8+jsonPadded.length+8+offset+pad;if(total>0xffffffff)throw Error('GLB superior a 4 GiB');
 const header=new Uint8Array(20),hv=new DataView(header.buffer);hv.setUint32(0,MAGIC,true);hv.setUint32(4,2,true);hv.setUint32(8,total,true);hv.setUint32(12,jsonPadded.length,true);hv.setUint32(16,JSON_CHUNK,true);
 const bh=new Uint8Array(8),bv=new DataView(bh.buffer);bv.setUint32(0,offset+pad,true);bv.setUint32(4,BIN_CHUNK,true);
 return {blob:new Blob([header,jsonPadded,bh,...chunks],{type:'model/gltf-binary'}),maps,skip};
}
