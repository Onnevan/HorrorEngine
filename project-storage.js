import {saveClip,storedClip} from './spatial-audio.js?v=6636';
import {driveRef,readWithDrive} from './drive-demo.js?v=6613';
import {storeModel,isModelRef,modelBlob,isTextureRef,textureBlob,storeTexture,isTextureField} from './model-storage.js?v=6636';
// Project snapshots: one atomic Git commit, assets stored as independent blobs.
const repo='Onnevan/HorrorEngine',api='https://api.github.com/repos/'+repo,manifest='projects/current.json';
const keys=['horror-world','horror-level','horror-levels','horror-active-scene','horror-draft-post','horror-post','horror-custom-models','horror-prefabs-v1','he-prefabs-v1','horror-themes-v1'];
export function snapshot(){const storage={};for(const k of keys){const v=localStorage.getItem(k);if(v!==null)storage[k]=k==='horror-active-scene'?v:JSON.parse(v)}storage['he-prefabs-v1']??=[];return {version:1,savedAt:new Date().toISOString(),storage}}
function validate(p){if(p?.version!==1||!p.storage||typeof p.storage!=='object')throw Error('Formato de proyecto inválido');const prefabs=p.storage['he-prefabs-v1'];if(prefabs!==undefined&&(!Array.isArray(prefabs)||prefabs.some(x=>!x||typeof x.id!=='string'||typeof x.name!=='string'||!x.entity||typeof x.entity.id!=='string'||(x.entities!==undefined&&(!Array.isArray(x.entities)||!x.entities.length||x.entities.some(d=>!d||typeof d.id!=='string'))))))throw Error('Biblioteca de prefabs inválida');const w=p.storage['horror-world'];if(!w?.scenes||typeof w.scenes!=='object'||Array.isArray(w.scenes))throw Error('Proyecto sin mundo válido');for(const m of Object.values(w.scenes))if(!m||!Array.isArray(m.objects)||!Array.isArray(m.levels)||!m.levels.length)throw Error('Escena inválida');return p}
const formatMiB=n=>(n/1048576).toFixed(2)+' MiB';
const byteSize=(k,v)=>v===null?0:2*(k.length+v.length); // approximate UTF-16 metadata, not browser quota
function quotaError(e){return e?.name==='QuotaExceededError'||e?.code===22||e?.code===1014||/quota|cuota/i.test(e?.message||'')}
export async function estimateStorage(){
 try{
  const {usage,quota}=await globalThis.navigator?.storage?.estimate?.()||{};
  if(Number.isFinite(usage)&&Number.isFinite(quota)&&quota>0)return {usage,quota,available:Math.max(0,quota-usage)};
 }catch{}
 return null;
}
export function storageMessage(info){return info?'Almacenamiento del navegador: '+formatMiB(info.usage)+' usados · '+formatMiB(info.available)+' disponibles (estimación global; localStorage tiene su propio límite)':'El navegador no informa de su cuota de almacenamiento';}
function serializeProject(p){
 validate(p);
 const old=Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]));
 const next=Object.fromEntries(keys.map(k=>[k,k in p.storage?(k==='horror-active-scene'?p.storage[k]:JSON.stringify(p.storage[k])):k==='he-prefabs-v1'?old[k]:null]));
 const sum=entries=>keys.reduce((n,k)=>n+byteSize(k,entries[k]),0);
 return {old,next,previousBytes:sum(old),incomingBytes:sum(next)};
}
export function projectStorageSize(p){
 const {previousBytes,incomingBytes}=serializeProject(p);
 return {previousBytes,incomingBytes,additionalBytes:Math.max(0,incomingBytes-previousBytes)};
}
export function restore(p){
 // Serialize before modifying storage. Free shrinking keys first, to avoid temporary quota spikes.
 const {old,next,previousBytes,incomingBytes}=serializeProject(p);
 const changed=keys.filter(k=>next[k]!==old[k]).sort((a,b)=>(byteSize(a,next[a])-byteSize(a,old[a]))-(byteSize(b,next[b])-byteSize(b,old[b])));
 const written=[],write=(k,v)=>v===null?localStorage.removeItem(k):localStorage.setItem(k,v);
 try{for(const k of changed){write(k,next[k]);written.push(k)}}
 catch(e){
  let recovered=true;
  // Remove only values written by this operation; leave preferences and unrelated data alone.
  try{for(const k of written)localStorage.removeItem(k);for(const k of written)write(k,old[k])}
  catch(rollback){recovered=false;console.error('No se pudo restaurar por completo la copia local',rollback)}
  const reason=quotaError(e)?'No hay espacio local suficiente':'No se pudo escribir el proyecto local: '+e.message;
  throw Error(reason+' · JSON local anterior '+formatMiB(previousBytes)+' · nuevo '+formatMiB(incomingBytes)+' (estimados). '+(recovered?'Copia anterior conservada.':'La restauración local no se completó; usa Recuperación local antes de volver a guardar.'));
 }
}
export function download(p){const u=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='HorrorEngine-project.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function b64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
const prefix='https://raw.githubusercontent.com/'+repo+'/main/projects/assets/';
function client(token){
 return async(path,body,method=body?'POST':'GET')=>{
  const headers={Accept:'application/vnd.github+json'};
  if(token)headers.Authorization='Bearer '+token;
  if(body)headers['Content-Type']='application/json';
  const r=await fetch(api+path,{method,headers,cache:'no-store',body:JSON.stringify(body)});
  if(r.ok)return r.json();
  const msg=(await r.json().catch(()=>({}))).message||r.statusText;
  const wait=r.headers.get('retry-after'),left=r.headers.get('x-ratelimit-remaining');
  const hint=wait?'Reintentar en '+wait+' s':left==='0'?'Cuota agotada':r.status===403?'Revisar acceso a Onnevan/HorrorEngine, Contents: Read and write y reglas de main':'';
  throw Error(['GitHub '+r.status,method+' '+path,msg,hint,r.headers.get('x-github-request-id')].filter(Boolean).join(' · '));
 };
}
async function mapStrings(v,fn,visited=new WeakSet(),key='',inTerrain=false){
 if(v&&typeof v==="object"){if(visited.has(v))return v;visited.add(v)}
 if(typeof v==='string')return fn(v,key,inTerrain);
 if(v&&typeof v==='object')for(const k of Object.keys(v))v[k]=await mapStrings(v[k],fn,visited,k,inTerrain||k==='terrainTiles');
 return v;
}
async function digest(bytes){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
async function bytesOf(url,large=false){
 if(isModelRef(url)||isTextureRef(url)){const blob=await (isTextureRef(url)?textureBlob(url):modelBlob(url));if(!large&&blob.size>=100*1024*1024)throw Error('Recurso de 100 MiB o más');return [new Uint8Array(await blob.arrayBuffer()),blob.type]}
 if(driveRef(url)||url.startsWith(prefix))return readAsset(url);
 const r=await fetch(url);
 if(!r.ok)throw Error('Recurso inaccesible '+r.status);
 const bytes=new Uint8Array(await r.arrayBuffer());
 if(!bytes.length||!large&&bytes.length>=100*1024*1024)throw Error('Recurso vacío o de 100 MiB o más');
 return [bytes,r.headers.get('content-type')||'application/octet-stream','local'];
}
// Owner reads and anonymous publication checks must stay independent.
async function readAsset(url,publicOnly=false){
 const drive=driveRef(url),name=drive?url.split('#').pop():url.slice(prefix.length);
 const hash=drive?.hash||name.slice(0,64);
 if(!/^[a-f0-9]{64}$/.test(hash))throw Error('Referencia sin hash válido');
 const failures=[];
 for(let round=0;round<3;round++){
  for(const owner of drive&&!publicOnly?[true,false]:[false]){
   const mode=owner?'Drive OAuth':drive?'Drive público':'GitHub';
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),120000);
   try{
    const req=owner?readWithDrive(url,null,ctrl.signal):fetch(url,{credentials:'omit',cache:'no-store',referrerPolicy:'origin',signal:ctrl.signal});
    if(!req)continue;
    const r=await req;
    if(!r.ok)throw Error('HTTP '+r.status);
    const bytes=new Uint8Array(await r.arrayBuffer());
    if(!bytes.length||await digest(bytes)!==hash)throw Error('SHA-256 incorrecto o descarga incompleta');
    return [bytes,r.headers.get('content-type')?.split(';')[0]||'application/octet-stream',mode];
   }catch(e){failures.push(mode+' '+(round+1)+': '+(ctrl.signal.aborted?'tiempo agotado':e.message))}
   finally{clearTimeout(timer)}
  }
  if(round<2)await new Promise(resolve=>setTimeout(resolve,500*2**round));
 }
 throw Error(name+' · '+failures.join(' · '));
}
// A project save verifies bytes as the owner. Public releases additionally require anonymous access.
export async function verifyDriveWrite(url,size,hash,publicOnly=false){
 const ref=driveRef(url);
 if(!ref||ref.hash!==hash)throw Error('Referencia de Drive incoherente');
 const [bytes]=await readAsset(url,publicOnly);
 if(bytes.length!==size)throw Error('Tamaño incorrecto en Drive: '+hash.slice(0,12));
}
export function usesDrive(value){
 if(typeof value==='string')return !!driveRef(value);
 return !!value&&typeof value==='object'&&Object.keys(value).some(k=>usesDrive(value[k]));
}
function remoteHash(url){
 const drive=driveRef(url);
 return drive?.hash||(url.startsWith(prefix)?url.slice(prefix.length,prefix.length+64):null);
}
function remoteMime(url,hint){
 const ext=url.split('#').pop().split('?')[0].split('.').pop().toLowerCase();
 return hint||({'glb':'model/gltf-binary','png':'image/png','jpg':'image/jpeg','jpeg':'image/jpeg','webp':'image/webp'})[ext]||'';
}
async function verifiedLocal(ref,read){
 try{
  const blob=await read(ref);
  if(await digest(new Uint8Array(await blob.arrayBuffer()))===ref.split(':')[1])return true;
 }catch{}
 return false;
}
export async function embed(p,linked=false,progress=()=>{}){
 const cache=new Map(),verifiedByHash=new Map(),copy=structuredClone(p);
 let downloads=0,reused=0;
 const info=linked?await estimateStorage():null;
 if(linked)progress(storageMessage(info));
 await mapStrings(copy.storage,async (url,key,inTerrain)=>{
  const drive=driveRef(url),github=url.startsWith(prefix);
  if(!drive&&!github&&!url.startsWith('blob:')&&!isModelRef(url)&&!isTextureRef(url))return url;
  const imageField=isTextureField(key,inTerrain),audioField=key==='audioData',cacheKey=(imageField?'image:':audioField?'audio:':'other:')+url;
  if(cache.has(cacheKey))return cache.get(cacheKey);
  const hash=remoteHash(url),mimeHint=remoteMime(url,p.media?.[url]);
  const candidate=linked&&(audioField&&hash&&/^[a-f0-9]{64}$/.test(hash)?'heaudio:'+hash:isModelRef(url)?url:isTextureRef(url)&&imageField?url:hash&&/^[a-f0-9]{64}$/.test(hash)?
   (mimeHint==='model/gltf-binary'?'heglb:'+hash:imageField&&/^image\/(png|jpeg|webp)$/.test(mimeHint)?'hetex:'+hash:null):null);
  if(candidate){
   if(!verifiedByHash.has(candidate))verifiedByHash.set(candidate,await verifiedLocal(candidate,candidate.startsWith('heaudio:')?r=>storedClip(r.split(':')[1]):isTextureRef(candidate)?textureBlob:modelBlob));
   if(verifiedByHash.get(candidate)){
    reused++;cache.set(cacheKey,candidate);progress('Recursos verificados · '+downloads+' descargados · '+reused+' reutilizados');return candidate;
   }
   if(isModelRef(url)||isTextureRef(url))throw Error('Recurso local dañado o ausente: '+url);
  }
  progress('Descargando y verificando recurso '+(downloads+1)+' · '+reused+' reutilizados');
  const [bytes,type]=await bytesOf(url,true);downloads++;
  const mime=(mimeHint||type).split(';')[0];
  const glb=bytes.length>=12&&new DataView(bytes.buffer,bytes.byteOffset).getUint32(0,true)===0x46546c67;
  if(linked&&(glb||imageField&&/^image\/(png|jpeg|webp)$/.test(mime)||audioField&&/^audio\//.test(mime))){
   let ref;
   try{
    ref=glb?await storeModel(new Blob([bytes],{type:'model/gltf-binary'}),{repair:!!candidate}):
     audioField?'heaudio:'+await saveClip(new Blob([bytes],{type:mime})):
     await storeTexture(new Blob([bytes],{type:mime}),{repair:!!candidate});
   }catch(e){
    if(quotaError(e))throw Error('Sin espacio para guardar el recurso de '+formatMiB(bytes.length)+'. '+storageMessage(await estimateStorage()));
    throw e;
   }
   if(!await verifiedLocal(ref,glb?modelBlob:audioField?r=>storedClip(r.split(':')[1]):textureBlob))throw Error('Recurso local dañado '+ref);
   verifiedByHash.set(ref,true);cache.set(cacheKey,ref);
  }else cache.set(cacheKey,'data:'+mime+';base64,'+b64(bytes));
  return cache.get(cacheKey);
 });
 if(linked){
  // Convert the staged audio marker into the existing local audio-key format.
  const fixAudio=v=>{if(!v||typeof v!=='object')return;if(typeof v.audioData==='string'&&/^heaudio:[a-f0-9]{64}$/.test(v.audioData)){v.audioKey=v.audioData.slice(8);delete v.audioData}for(const child of Object.values(v))fixAudio(child)};
  fixAudio(copy.storage);
  progress('Recursos verificados · '+downloads+' descargados · '+reused+' reutilizados');
 }
 return copy;
}
export function normalize(p){
 validate(p);
 const s=p.storage,w=s['horror-world'],ids=Object.keys(w.scenes);
 if(!ids.length)throw Error('El archivo no contiene ninguna escena. Si es una copia local vacía, abre el proyecto desde la nube.');
 const requested=s['horror-active-scene'];
 const active=typeof requested==='string'&&Object.hasOwn(w.scenes,requested);
 const id=active?requested:Object.hasOwn(w.scenes,w.initial)?w.initial:ids[0];
 const m=w.scenes[id];
 s['horror-active-scene']=id;
 for(const [key,field] of [['horror-level','objects'],['horror-levels','levels'],['horror-draft-post','post']]){
  if(active&&s[key]!=null)m[field]=s[key];
  else if(m[field]!=null)s[key]=m[field];
  else delete s[key];
 }
 return validate(p);
}
// Accept canonical project JSON, legacy recovery exports and plain world files.
export function parseProjectFile(text){
 let p;
 try{p=JSON.parse(text.replace(/^\uFEFF/,''))}catch{throw Error('El archivo no contiene un JSON válido')}
 if(p?.version===1&&p.storage)return normalize(p);
 if(p?.scenes&&typeof p.scenes==='object')return normalize({version:1,storage:{'horror-world':p}});
 if(p&&typeof p==='object'&&Object.hasOwn(p,'horror-world')){
  const storage={};
  try{for(const k of keys)if(Object.hasOwn(p,k))storage[k]=k==='horror-active-scene'||typeof p[k]!=='string'?p[k]:JSON.parse(p[k])}
  catch{throw Error('La copia local contiene datos inválidos')}
  return normalize({version:1,storage});
 }
 if(Array.isArray(p?.objects))throw Error('Es un JSON de una sola escena. Ábrelo con «Abrir JSON» en lugar de «Importar proyecto JSON».');
 throw Error('El archivo no es un proyecto completo de HorrorEngine');
}
export function hasLocalProject(s){
 return !!(Object.keys(s['horror-world']?.scenes||{}).length||s['horror-level']?.length||
 ['horror-custom-models','horror-prefabs-v1','he-prefabs-v1','horror-themes-v1'].some(k=>s[k]&&Object.keys(s[k]).length));
}
export async function inspect(token){
 const req=client(token);
 const head=(await req('/git/ref/heads/main')).object.sha;
 const base=(await req('/git/commits/'+head)).tree.sha;
 const index=await req('/git/trees/'+base+'?recursive=1');
 if(index.truncated)throw Error('Índice de GitHub incompleto');
 const files=new Map(index.tree.map(x=>[x.path,x.sha]));
 const version=[manifest,'levels/library.json'].map(k=>files.get(k)||'-').join('/');
 return {version,files,head,base};
}
export async function remote(token,state){
 const {head,files}=state||await inspect(token);
 const path=files.has(manifest)?manifest:'levels/library.json';
 const f=await client(token)('/contents/'+path+'?ref='+head);
 if(f.sha!==files.get(path))throw Error('Versión incoherente');
 let p;
 if(f.content)p=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(f.content),c=>c.charCodeAt(0))));
 else{
  const r=await fetch(f.download_url,{cache:'no-store'});
  if(!r.ok)throw Error('Descarga '+r.status);
  p=await r.json();
 }
 return normalize(path===manifest?p:{version:1,storage:{'horror-world':p}});
}
export async function verifyResources(project,progress=()=>{},remoteOnly=false){
 const refs=new Map();
 function walk(v,path){if(typeof v==='string'){if(isModelRef(v)||isTextureRef(v)||driveRef(v)||v.startsWith(prefix)||/^(blob|data):/.test(v)){if(!refs.has(v))refs.set(v,[]);refs.get(v).push(path)}}else if(v&&typeof v==='object')for(const k of Object.keys(v))walk(v[k],path+'.'+k)}
 walk(project.storage,'storage');
 const report={checkedAt:new Date().toISOString(),total:refs.size,ok:0,errors:[],resources:[]};let i=0;
 for(const [url,paths] of refs){progress('Verificando recurso '+(++i)+'/'+refs.size);const item={reference:url.startsWith('data:')?url.slice(0,40)+'…':url,paths};try{
 if(remoteOnly&&(isModelRef(url)||isTextureRef(url)||url.startsWith('blob:')))throw Error('Referencia local en proyecto remoto');
 const [bytes,type,source]=await bytesOf(url,true);if(!bytes.length)throw Error('Recurso vacío');
 const hash=await digest(bytes),expected=isModelRef(url)||isTextureRef(url)?url.split(':')[1]:driveRef(url)?.hash|| (url.startsWith(prefix)?url.slice(prefix.length,prefix.length+64):null);
 if(expected&&expected!==hash)throw Error('SHA-256 no coincide');
 Object.assign(item,{hash,type,source:source||"local",bytes:bytes.length,status:'ok'});report.ok++;
 }catch(e){item.status='error';item.error=e.message;report.errors.push(item)}report.resources.push(item);await new Promise(r=>setTimeout(r,0))}
 return report;
}
export async function upload(project,token,progress,expected,drive=null,previous=null,publicOnly=false,audit=null){
 if(!token||!expected)throw Error('Falta autenticación o versión base');
 const req=client(token),{head,base,files,version}=await inspect(token);
 if(expected!==version)throw Error('La nube cambió. Exporta una copia y revisa las escenas.');
 const p=normalize(structuredClone(project)),seen=new Map(),pending=new Map(),tree=[];
 p.media={};
 const checked=new Set();
 if(!publicOnly)for(const item of audit?.resources||[]){
  const ref=driveRef(item.reference);
  if(ref&&item.status==='ok'&&item.hash===ref.hash&&item.bytes>0)checked.add(item.reference);
 }
 async function verifyExisting(url){
  if(checked.has(url))return;
  if(!publicOnly)await drive?.ensure?.();
  progress((publicOnly?'Verificando acceso público · ':'Verificando Drive · ')+driveRef(url).hash.slice(0,12));
  await readAsset(url,publicOnly);
  checked.add(url);
 }
 const published=new Map();
 for(const url of Object.keys(previous?.media||{})){
  const ref=driveRef(url);
  if(ref)published.set(url.slice(url.lastIndexOf('#')+1),url)
 }
 await mapStrings(p.storage,async url=>{
  if(driveRef(url)){
   if(!seen.has(url)){await verifyExisting(url);seen.set(url,url)}
   if(project.media?.[url]||previous?.media?.[url])p.media[url]=project.media?.[url]||previous.media[url];
   return url
  }
  if(url.startsWith(prefix)){
   if(!p.media[url]&&!files.has('projects/assets/'+url.slice(prefix.length)))throw Error('Recurso ausente '+url);
   if(project.media?.[url])p.media[url]=project.media[url];
   return url;
  }
  if(!/^(blob|data):/.test(url)&&!isModelRef(url)&&!isTextureRef(url))return url;
  if(seen.has(url))return seen.get(url);
  const [bytes,type]=await bytesOf(url,!!drive),hash=await digest(bytes);
  if((isModelRef(url)||isTextureRef(url))&&url.split(':')[1]!==hash)throw Error('Recurso local dañado '+url);
  const ext=({'image/png':'png','image/jpeg':'jpg','image/webp':'webp','model/gltf+json':'gltf','audio/wav':'wav','audio/ogg':'ogg','audio/mpeg':'mp3','audio/mp4':'m4a','audio/flac':'flac','audio/aac':'aac'})[type.split(';')[0]]||'glb';
  const name=hash+'.'+ext,path='projects/assets/'+name;
  if(drive&&!files.has(path)){
   const existing=published.get(name);
   if(existing){
    await verifyExisting(existing);
    seen.set(url,existing);seen.set(existing,existing);p.media[existing]=type;return existing;
   }
   progress('Drive · '+name.slice(0,10)+' · '+(bytes.length/1048576).toFixed(1)+' MiB');
   const ref=await drive(name,bytes,type,progress);
   seen.set(url,ref);seen.set(ref,ref);p.media[ref]=type;return ref;
  }
  if(!files.has(path))pending.set(path,bytes);else await readAsset(prefix+name,true);
  seen.set(url,prefix+name);
  p.media[prefix+name]=type;
  return prefix+name;
 });
 const total=pending.size;
 const mib=n=>(n/1048576).toFixed(2)+' MiB';
 const ordered=[...pending].sort((a,b)=>b[1].length-a[1].length);
 for(const [path,bytes] of ordered){
  const label=path.split('/').pop();
  progress('Subiendo '+(total-pending.size+1)+'/'+total+' · '+label+' · '+mib(bytes.length));
  let sha;try{({sha}=await req('/git/blobs',{content:b64(bytes),encoding:'base64'}));}catch(e){throw Error('No se pudo subir '+label+' · tamaño original '+mib(bytes.length)+' · Base64 '+mib(Math.ceil(bytes.length/3)*4)+' · '+e.message+' · Proyecto local conservado; no se ha actualizado main.');}
  const check=await req('/git/blobs/'+sha);
  if(check.encoding!=='base64'||check.content.replace(/\s/g,'')!==b64(bytes))throw Error('Recurso subido incorrectamente: '+path);
  tree.push({path,mode:'100644',type:'blob',sha});
  pending.delete(path);
  if(pending.size)await new Promise(resolve=>setTimeout(resolve,1000));
 }
 progress('0 recursos pendientes · Creando árbol');
 for(const [path,value] of [[manifest,p],['levels/library.json',p.storage['horror-world']]]){
  tree.push({path,mode:'100644',type:'blob',content:JSON.stringify(value)});
 }
 const t=await req('/git/trees',{base_tree:base,tree});
 progress('Creando commit');
 const c=await req('/git/commits',{message:'HorrorEngine project snapshot '+p.savedAt,tree:t.sha,parents:[head]});
 progress('Actualizando main sin forzar');
 await req('/git/refs/heads/main',{sha:c.sha,force:false},'PATCH');
 const saved=await inspect(token);
 for(const item of tree)if(item.sha&&saved.files.get(item.path)!==item.sha)throw Error('No se confirmó el recurso '+item.path);
 if(saved.head!==c.sha){const committed=await req('/git/trees/'+t.sha+'?recursive=1');const expectedFiles=new Map(committed.tree.map(x=>[x.path,x.sha]));if([manifest,'levels/library.json'].some(k=>saved.files.get(k)!==expectedFiles.get(k)))throw Error('El proyecto remoto cambió tras publicar. Verifica la nube.');}
 return saved;
}
