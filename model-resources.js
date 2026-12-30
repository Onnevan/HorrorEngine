// Cost estimates and explicit ownership for shared imported GLB resources.
// Estimates are not driver telemetry: render targets, CPU images, and shader
// allocations are outside this model-only budget.
const MiB=1048576;
export function modelResources(root){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 root?.traverse(o=>{if(!o.isMesh)return;
  if(o.geometry)geometries.add(o.geometry);
  for(const m of [].concat(o.material||[])){if(!m)continue;materials.add(m);for(const t of Object.values(m))if(t?.isTexture)textures.add(t)}
 });
 return {geometries,materials,textures,all:new Set([...geometries,...materials,...textures])};
}
export function textureBytes(t,originalSize){
 const im=originalSize||t.image;if(t.isCompressedTexture&&t.mipmaps?.length)return t.mipmaps.reduce((n,m)=>n+(m.data?.byteLength||0),0);
 if(!im?.width||!im?.height)return 0;
 // glTF textures are usually uploaded in 4-channel 8-bit formats.
 let w=im.width,h=im.height,n=0;const bpp=t.isDataTexture&&im.data?im.data.byteLength/(w*h):4;
 do{n+=w*h*bpp;if(t.generateMipmaps===false||(w===1&&h===1))break;w=Math.max(1,w>>1);h=Math.max(1,h>>1)}while(true);
 return n;
}
export function modelCost(root,originalSize=()=>null){
 const r=modelResources(root),arrays=new Set();let geometryBytes=0,triangles=0,meshes=0,maxTexture=0;
 for(const g of r.geometries){
  for(const a of [g.index,...Object.values(g.attributes||{}),...Object.values(g.morphAttributes||{}).flat()]){
   const arr=a?.array||a?.data?.array;if(arr&&!arrays.has(arr)){arrays.add(arr);geometryBytes+=arr.byteLength}
  }
 }
 root?.traverse(o=>{if(o.isMesh){meshes++;triangles+=Math.floor((o.geometry?.index?.count??o.geometry?.attributes?.position?.count??0)/3)}});
 let textureMemory=0;for(const t of r.textures){const im=originalSize(t.image)||t.image;textureMemory+=textureBytes(t,im);maxTexture=Math.max(maxTexture,im?.width||0,im?.height||0)}
 return {triangles,meshes,materials:r.materials.size,textures:r.textures.size,compressedTextures:[...r.textures].filter(t=>t.isCompressedTexture).length,maxTexture,geometryBytes,textureBytes:textureMemory,bytes:geometryBytes+textureMemory};
}
export function createModelPool({limitBytes=256*MiB,load,dispose=r=>r.dispose?.(),schedule=fn=>setTimeout(fn,0)}){
 const entries=new Map(),instances=new WeakMap(),owners=new WeakMap(),imageOwners=new WeakMap(),managed=new WeakSet();let clock=0,queued=false,evictions=0;
 const touch=e=>{e.last=++clock;e.discard=false};
 function drop(e){
  if(e.pending||e.refs||e.pinned||entries.get(e.src)!==e)return false;
  entries.delete(e.src);evictions++;
  for(const r of e.resources||[]){const n=(owners.get(r)||1)-1;if(n)owners.set(r,n);else{owners.delete(r);try{dispose(r)}catch(err){console.warn('GLB dispose',err)}}}
  for(const image of e.images||[]){const n=(imageOwners.get(image)||1)-1;if(n)imageOwners.set(image,n);else{imageOwners.delete(image);try{image.close?.()}catch{}}}
  return true;
 }
 function sweep(){
  queued=false;
  for(const e of entries.values())if(e.discard)drop(e);
  let bytes=[...entries.values()].reduce((n,e)=>n+(e.cost?.bytes||0),0);
  const idle=[...entries.values()].filter(e=>!e.pending&&!e.refs&&!e.pinned).sort((a,b)=>a.last-b.last);
  for(const e of idle){if(bytes<=limitBytes)break;if(drop(e))bytes-=e.cost?.bytes||0}
 }
 function request(){if(!queued){queued=true;schedule(sweep)}}
 function get(src,{pin=false}={}){
  let e=entries.get(src);
  if(!e){
   e={src,pending:true,refs:0,pinned:false,discard:false};entries.set(src,e);
   e.promise=Promise.resolve().then(()=>load(src)).then(g=>{
    e.pending=false;const resourceSet=modelResources(g.scene);e.resources=resourceSet.all;e.images=new Set([...resourceSet.textures].map(t=>t.image).filter(im=>im&&typeof im==='object'));e.cost=modelCost(g.scene);e.original=g.heOriginalCost||e.cost;
    for(const r of e.resources){managed.add(r);owners.set(r,(owners.get(r)||0)+1)}
    for(const image of e.images)imageOwners.set(image,(imageOwners.get(image)||0)+1);
    request();return g;
   },err=>{entries.delete(src);throw err});
  }
  touch(e);if(pin)e.pinned=true;return e.promise;
 }
 function retain(src,root){const e=entries.get(src);if(!e||e.pending||instances.has(root))return;instances.set(root,e);e.refs++;touch(e)}
 function releaseTree(root,{discard=false}={}){
  root?.traverse(o=>{const e=instances.get(o);if(!e)return;instances.delete(o);e.refs=Math.max(0,e.refs-1);e.last=++clock;if(discard)e.discard=true});
  request();
 }
 function trim(keep,candidates=null){for(const src of candidates||entries.keys()){const e=entries.get(src);if(e&&!keep.has(src))e.discard=true}request()}
 function report(){
  const rows=[...entries.values()].filter(e=>e.cost).map(e=>({src:e.src,...e.cost,original:e.original,instances:e.refs,pinned:e.pinned,discard:e.discard})).sort((a,b)=>b.bytes-a.bytes);
  const total=rows.reduce((n,r)=>n+r.bytes,0),active=rows.filter(r=>r.instances||r.pinned).reduce((n,r)=>n+r.bytes,0);
  return {limitBytes,total,active,idle:total-active,pending:[...entries.values()].filter(e=>e.pending).length,evictions,rows};
 }
 return {get,retain,releaseTree,trim,report,isManaged:r=>managed.has(r),sweep};
}
// Downsample decoded images once per unique image. Never modify the GLB on disk;
// all textures referencing the same image receive the same resized pixels.
export function resizeModelTextures(root,maxSize,makeCanvas=()=>document.createElement('canvas')){
 const {textures}=modelResources(root),resized=new Map(),replaced=new Set();
 for(const t of textures){
  if(t.isCompressedTexture||t.isDataTexture||!t.source)continue;
  const image=t.image;if(!image?.width||!image.height||Math.max(image.width,image.height)<=maxSize)continue;
  if(!resized.has(image)){
   try{const ratio=maxSize/Math.max(image.width,image.height),canvas=makeCanvas();canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);resized.set(image,canvas)}
   catch(e){resized.set(image,null);console.warn('Textura original conservada',e)}
  }
  const canvas=resized.get(image);if(canvas){t.image=canvas;t.needsUpdate=true;replaced.add(image)}
 }
 // A decoded ImageBitmap can hold substantial CPU memory independently of the texture.
 const stillUsed=new Set([...textures].map(t=>t.image));
 for(const image of replaced)if(!stillUsed.has(image))try{image.close?.()}catch{}
}
export const formatMiB=bytes=>(bytes/MiB).toLocaleString('es-ES',{maximumFractionDigits:1})+' MiB';
export function modelCostLabel(s){return s.triangles.toLocaleString('es-ES')+' triángulos · '+s.textures+' mapas'+(s.compressedTextures?' ('+s.compressedTextures+' KTX2)':'')+' · '+s.maxTexture+' px · '+formatMiB(s.bytes)+' estimados'+(s.original?.bytes>s.bytes?' (original '+s.original.maxTexture+' px, '+formatMiB(s.original.bytes)+')':'')}
