// CPU thumbnails never read back the GPU or expand GPU-compressed mipmaps.
// Converted GLBs include a small PNG preview; imported optional Basis assets
// may use their ordinary embedded fallback instead.
const previews=new WeakMap(),jobs=new WeakMap();
export const cpuTexturePreview=texture=>previews.get(texture);
async function decode(parser,texture){
 const json=parser.json,ti=parser.associations.get(texture)?.textures,info=json.textures?.[ti];
 const source=json.images?.[info?.extensions?.KHR_texture_basisu?.source],fallback=json.images?.[texture.userData?.heFallbackIndex??source?.extras?.heFallbackIndex??info?.source];
 const small=texture.userData?.hePreviewBufferView??source?.extras?.hePreviewBufferView;
 const view=small??fallback?.bufferView;if(!Number.isInteger(view))return;
 const buffer=await parser.getDependency('bufferView',view);
 const blob=new Blob([buffer],{type:small!==undefined?'image/png':fallback.mimeType||'image/png'});
 const image=await createImageBitmap(blob);try{
  const c=document.createElement('canvas'),scale=Math.min(1,128/Math.max(image.width,image.height));c.width=Math.max(1,Math.round(image.width*scale));c.height=Math.max(1,Math.round(image.height*scale));c.getContext('2d').drawImage(image,0,0,c.width,c.height);previews.set(texture,c);
 }finally{image.close()}
}
export async function prepareCPUTexturePreviews(g){
 if(!g?.parser)return;
 const maps=new Set();g.scene.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material||[]))if(m?.map?.isCompressedTexture)maps.add(m.map)});
 for(const t of maps){if(!jobs.has(t))jobs.set(t,decode(g.parser,t).catch(e=>console.warn('Miniatura KTX2',e)));await jobs.get(t)}
}
