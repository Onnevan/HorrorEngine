// Persistent, content-addressed GLB storage. Scene JSON contains only heglb: references.
const prefix='heglb:',dbName='horror-model-storage',storeName='models';
const refPattern=/^heglb:[a-f0-9]{64}$/;
export function isModelRef(value){return typeof value==='string'&&refPattern.test(value)}
function openDB(){return new Promise((resolve,reject)=>{
 const request=indexedDB.open(dbName,1);
 request.onupgradeneeded=()=>request.result.createObjectStore(storeName);
 request.onsuccess=()=>resolve(request.result);
 request.onerror=()=>reject(request.error||Error('No se puede abrir IndexedDB de modelos'));
 request.onblocked=()=>reject(Error('IndexedDB de modelos bloqueada'));
})}
async function transaction(mode,operation){
 const db=await openDB();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(storeName,mode),request=operation(tx.objectStore(storeName));
  tx.oncomplete=()=>resolve(request.result);
  tx.onerror=tx.onabort=()=>reject(tx.error||request.error||Error('Error de almacenamiento de modelos'));
 })}finally{db.close()}
}
async function checkGLB(blob){
 if(!(blob instanceof Blob)||blob.size<20)throw Error('Archivo GLB vacío o inválido');
 const h=new DataView(await blob.slice(0,12).arrayBuffer());
 if(h.getUint32(0,true)!==0x46546c67||h.getUint32(4,true)!==2||h.getUint32(8,true)!==blob.size)throw Error('Archivo GLB inválido');
}
export async function storeModel(blob,{repair=false}={}){
 await checkGLB(blob);
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
 const ref=prefix+hash;
 // Atomic transaction completion, not just request success: never reference an uncommitted blob.
 if(repair||!await transaction('readonly',s=>s.getKey(ref)))await transaction('readwrite',s=>s.put(blob.slice(0,blob.size,'model/gltf-binary'),ref));
 return ref;
}
export async function modelBlob(ref){
 if(!isModelRef(ref))throw Error('Referencia GLB local inválida');
 const blob=await transaction('readonly',s=>s.get(ref));
 if(!blob)throw Error('GLB local no encontrado. Importa una copia del proyecto o vuelve a importar el modelo: '+ref.slice(0,23));
 return blob;
}
const urls=new Map();
export async function modelURL(src){
 if(!isModelRef(src))return src;
 if(!urls.has(src))urls.set(src,modelBlob(src).then(b=>URL.createObjectURL(b)).catch(e=>{urls.delete(src);throw e}));
 return urls.get(src);
}
// Terrain maps use the same content-addressed IndexedDB store, with a
// separate namespace so no texture can be mistaken for a GLB.
const texturePrefix='hetex:',texturePattern=/^hetex:[a-f0-9]{64}$/;
export function isTextureRef(value){return typeof value==='string'&&texturePattern.test(value)}
export async function storeTexture(blob,{repair=false}={}){
 if(!(blob instanceof Blob)||!blob.size||!/^image\/(png|jpeg|webp)$/.test(blob.type))throw Error('Mapa de textura inválido');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
 const ref=texturePrefix+hash;
 if(repair||!await transaction('readonly',s=>s.getKey(ref)))await transaction('readwrite',s=>s.put(blob,ref));
 return ref;
}
export async function textureBlob(ref){
 if(!isTextureRef(ref))throw Error('Referencia de textura inválida');
 const blob=await transaction('readonly',s=>s.get(ref));
 if(!blob)throw Error('Textura local no encontrada. Importa una copia del proyecto o el material: '+ref.slice(0,22));
 return blob;
}
const textureURLs=new Map();
export async function textureURL(src){
 if(!isTextureRef(src))return src;
 if(!textureURLs.has(src))textureURLs.set(src,textureBlob(src).then(b=>URL.createObjectURL(b)).catch(e=>{textureURLs.delete(src);throw e}));
 return textureURLs.get(src);
}
function dataURL(blob){return new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>no(reader.error);reader.readAsDataURL(blob)})}
function isEmbeddedModel(value,key){
 return typeof value==='string'&&['src','path'].includes(key)&&/^data:(?:model\/gltf-binary|application\/(?:octet-stream|gltf-buffer)|);base64,/i.test(value);
}
// Only fields whose consumers understand binary image references are migrated.
export function isTextureField(key,inTerrain=false){
 return ['textureImage','textureNormal','textureRoughness','textureAlpha','imageData'].includes(key)||
  inTerrain&&['map','normal','roughnessMap','ao','height'].includes(key);
}
// Converts portable model data to durable refs on import and expands refs when exporting.
// A remote URL remains untouched. Non-GLB binary strings are preserved.
export async function portableModels(value,importing=false,{keepRefs=false}={}){
 const seen=new Map();
 async function visit(v,key,inTerrain=false){
  if(typeof v==='string'){
   if(isTextureRef(v)){
    if(!seen.has(v))seen.set(v,textureBlob(v).then(b=>importing||keepRefs?v:dataURL(b)));
    return seen.get(v);
   }
   if(importing&&isTextureField(key,inTerrain)&&/^data:image\/(png|jpeg|webp);base64,/i.test(v)){
    if(!seen.has(v))seen.set(v,fetch(v).then(r=>r.blob()).then(storeTexture));
    return seen.get(v);
   }
   if(isModelRef(v)){
    if(!seen.has(v))seen.set(v,modelBlob(v).then(b=>importing||keepRefs?v:dataURL(b)));
    return seen.get(v);
   }
   if(importing&&isEmbeddedModel(v,key)){
    if(!seen.has(v))seen.set(v,(async()=>{
     const r=await fetch(v),blob=await r.blob();
     if(blob.size<4||new DataView(await blob.slice(0,4).arrayBuffer()).getUint32(0,true)!==0x46546c67)return v;
     return storeModel(blob);
    })());
    return seen.get(v);
   }
   return v;
  }
  if(v&&typeof v==='object')for(const k of Object.keys(v))v[k]=await visit(v[k],k,inTerrain||k==='terrainTiles');
  return v;
 }
 return visit(value,'');
}

// Migrate old embedded GLBs and supported images in localStorage. Keep all original
// values until their binary transactions have completed. Existing URLs remain unchanged.
export async function migrateLegacyModels(){
 const keys=['horror-world','horror-level','horror-levels','horror-custom-models','horror-prefabs-v1','he-prefabs-v1','horror-themes-v1','horror-draft-post','horror-post'];
 const before=Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]));
 if(!Object.values(before).some(v=>v&&/data:(?:model\/gltf-binary|application\/(?:octet-stream|gltf-buffer)|image\/(?:png|jpeg|webp)|);base64,/i.test(v)))return false;
 const parsed={};for(const k of keys)if(before[k]!==null)parsed[k]=JSON.parse(before[k]);
 const converted=await portableModels(parsed,true);
 if(keys.some(k=>localStorage.getItem(k)!==before[k]))throw Error('Otro editor ha cambiado el proyecto; no se migraron los recursos');
 const written=[];
 try{for(const k of Object.keys(converted)){const next=JSON.stringify(converted[k]);if(next!==before[k]){localStorage.setItem(k,next);written.push(k)}}}
 catch(e){for(const k of written)localStorage.setItem(k,before[k]);throw e}
 return written.length>0;
}
