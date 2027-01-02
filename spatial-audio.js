import {createAudioCache,audioKey} from './audio-preload.js?v=6572';
import {publishedAudioHash,audioStreamCandidate,audioStreamURL,preferAudioStream,createMediaStream,disposeMediaStream} from './audio-stream.js?v=6572';
import {portableModels} from './model-storage.js?v=6636';
// Store imported audio separately so scene history only contains lightweight references.
let db;
function store(key,file){
 db??=new Promise((resolve,reject)=>{
  const req=indexedDB.open('horror-sounds',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('clips');
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>{db=null;reject(req.error)};
  req.onblocked=()=>{db=null;reject(Error('Biblioteca de audio local bloqueada'))};
 });
 return db.then(database=>new Promise((resolve,reject)=>{
  const tx=database.transaction('clips',file?'readwrite':'readonly'),clips=tx.objectStore('clips');
  const req=file?clips.put(file,key):clips.get(key);
  tx.oncomplete=()=>resolve(req.result);
  tx.onabort=()=>reject(tx.error||req.error||Error('No se pudo guardar el audio local'));
 }));
}
export async function saveClip(blob){
 const bytes=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
 const key=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
 await store(key,blob);
 return key;
}
export async function storedClip(hash){return store(hash)}
async function localClip(d){
 const key=d.audioData?publishedAudioHash(d.audioData):d.audioKey;
 if(!key)return null;
 try{return await store(key)||null}catch{return null}
}
async function readClip(d){
 // A cloud reference may already have the exact bytes imported in the editor.
 const file=audioStreamURL(d)?await Promise.race([localClip(d),new Promise(r=>setTimeout(()=>r(null),300))]):await localClip(d);if(file)return file;
 if(d.audioData){
  const r=await fetch(d.audioData);if(!r.ok)throw Error('Audio no disponible '+r.status);
  const blob=await r.blob(),hash=publishedAudioHash(d.audioData);
  // Cache only verified immutable clips, off the playback path. Large music
  // is streamed directly instead of being decoded into hundreds of MB of PCM.
  if(hash&&blob.size<=16*1024*1024)void saveClip(blob).catch(()=>{});
  return blob
 }
 throw Error('Falta el archivo de '+(d.name||d.audioName||'audio'));
}
export async function portable(value,importing=false,keepModelRefs=false){
 const copy=structuredClone(value),seen=new Map();
 async function visit(d){
  if(!d||typeof d!=='object')return;
  if(d.audioKey||d.audioData){
   if(importing&&d.audioData?.startsWith('data:')){
    if(!seen.has(d.audioData))seen.set(d.audioData,await saveClip(await readClip(d)));
    d.audioKey=seen.get(d.audioData);delete d.audioData;
   }else if(!importing&&d.audioKey){
    if(!seen.has(d.audioKey)){
     const blob=await readClip(d);
     const url=await new Promise((resolve,reject)=>{
      const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(blob);
     });
     seen.set(d.audioKey,url);
    }
    d.audioData=seen.get(d.audioKey);delete d.audioKey;
   }
  }
  for(const child of Object.values(d))if(child&&typeof child==='object')await visit(child);
 }
 await visit(copy);return portableModels(copy,importing,{keepRefs:keepModelRefs});
}
export function chooseClip(done,status){
 const input=document.createElement('input');input.type='file';input.accept='audio/*,.wav,.mp3,.ogg,.m4a,.aac,.flac';
 input.onchange=async()=>{
  const file=input.files[0];if(!file)return;
  try{
   const blob=file.type.startsWith('audio/')?file:file.slice(0,file.size,'audio/mpeg');
   const audioKey=await saveClip(blob);
   done({audioKey,audioName:file.name});
  }catch(e){status('Error al guardar audio · '+e.message)}
 };
 input.click();
}
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
export function spatialAudio(report,{bufferOnBlocked=false}={}){
 let context,master,muted=false,lastUpdate=-Infinity;
 const spatial=v=>!v.d.audioMode||v.d.audioMode==='3D';
 const fade=v=>Math.max(0,Math.min(15,Number(v.d.audioFade)||0));
 function release(v){
  if(v.media){disposeMediaStream(v.media);v.media=null}
  if(v.source){v.source.onended=null;try{v.source.stop?.()}catch{}v.source.disconnect();v.pan?.disconnect();v.gain?.disconnect()}
  v.source=v.pan=v.gain=null;v.loading=false;v.volume=undefined;v.preparation=null;
 }
 const maxSpatial=8;
 const voices=new Map();
 const nav=globalThis.navigator||{},mobile=/iPad|iPhone|Android|iPod/.test(nav.userAgent||'')||(/Mac/.test(nav.platform||'')&&nav.maxTouchPoints>1);
 function ensureContext(){
  if(!context){const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)throw Error('Web Audio no disponible');context=new C();master=context.createGain();master.gain.value=muted?0:1;master.connect(context.destination)}
  return context
 }
 const buffers=createAudioCache(async clip=>{const ctx=ensureContext(),blob=await readClip(clip);return ctx.decodeAudioData(await blob.arrayBuffer())},{limit:(mobile?96:192)*1024*1024,protectedKey:k=>[...voices.values()].some(v=>v.key===k&&(v.source||v.loading||!spatial(v)))});
 async function prepareMedia(v){
  if(v.forceBuffer||!globalThis.Audio||!audioStreamCandidate(v.d))return null;
  if(v.media)return v.media;
  if(v.preparation)return v.preparation;
  v.preparation=(async()=>{
   try{
    // Do not wait on a stalled IndexedDB transaction for a public URL.
    const remote=audioStreamURL(v.d);
    const blob=remote?await Promise.race([localClip(v.d),new Promise(r=>setTimeout(()=>r(null),300))]):await localClip(v.d)||await readClip(v.d);
    if(voices.get(v.d.id)!==v||!preferAudioStream(v.d,blob))return null;
    const media=createMediaStream(v.d,{blob});if(!media)return null;
    v.media=media;
    media.element.onerror=()=>streamFailed(v,media);
    media.element.onended=()=>{if(voices.get(v.d.id)===v)stop(v.d.id,true)};
    return media
   }catch{return null}
  })();
  return v.preparation
 }
 function streamFailed(v,media){
  if(voices.get(v.d.id)!==v||v.media!==media)return;
  // A format/CORS/server failure must not permanently silence the emitter.
  release(v);v.forceBuffer=true;
  if(v.item?.volume>0&&context?.state==='running')void start(v)
 }
 function requestMediaPlay(v,gesture=false){
  const m=v.media;if(!m||m.playing||m.pending||m.blocked&&!gesture)return;
  m.blocked=false;const epoch=++m.epoch;
  try{
   // Invoke play synchronously in the gesture handler on Safari.
   m.pending=Promise.resolve(m.element.play()).then(()=>{
    if(v.media!==m||m.epoch!==epoch)return;
    m.playing=true;m.pending=null;
    if(!v.item?.volume){m.element.pause();try{m.element.currentTime=0}catch{}m.playing=false}
   },error=>{
    if(v.media!==m||m.epoch!==epoch)return;
    m.pending=null;
    if(error?.name==='NotAllowedError'){if(bufferOnBlocked){streamFailed(v,m);return}m.blocked=true;return}
    if(error?.name!=='AbortError')streamFailed(v,m);
   });
  }catch{streamFailed(v,m)}
 }
 function pauseMedia(v){
  const m=v.media;if(!m||!m.playing&&!m.pending)return;
  m.epoch++;m.pending=null;m.playing=false;m.element.pause()
 }
 function connectVoice(v,source,pan,gain){
  if(pan){pan.panningModel='HRTF';pan.rolloffFactor=0}
  gain.gain.value=0;
  if(pan)source.connect(pan).connect(gain);else source.connect(gain);gain.connect(master);
  Object.assign(v,{source,pan,gain,loading:false});
 }
 function startStream(v,gesture=false){
  if(!v.media)return;
  try{
   const ctx=ensureContext();
   if(!v.source)connectVoice(v,ctx.createMediaElementSource(v.media.element),spatial(v)?ctx.createPanner():null,ctx.createGain());
   if(v.item)applyVoice(v,v.item);
   requestMediaPlay(v,gesture)
  }catch{streamFailed(v,v.media)}
 }
 function unlock(){
  try{
   const ctx=ensureContext(),resume=ctx.state==='running'?Promise.resolve(true):ctx.resume().then(()=>ctx.state==='running',()=>false);
   // Media elements prepared before the first touch are authorized here,
   // even if the AudioContext and renderer are still starting.
   let spatialCount=0;
   for(const v of voices.values())if(v.media&&(v.item?v.item.volume>0:!spatial(v)||v.d.audioAuto!==false&&spatialCount++<maxSpatial)){startStream(v,true)}
   return resume
  }catch{return Promise.resolve(false)}
 }
 async function preload(clips,{workers=2,maxClips=32}={}){
  const todo=[...clips].slice(0,maxClips);let ready=0,failed=0;
  async function work(){
   while(todo.length){
    const clip=todo.shift(),key=audioKey(clip);
    const v=voices.get(clip.id)||[...voices.values()].find(x=>x.key===key);
    try{
     if(v&&await prepareMedia(v)){ready++;continue}
     // Deferred looping emitters stream on demand; don't decode large remote tracks now.
     if(!v&&globalThis.Audio&&audioStreamCandidate(clip)&&audioStreamURL(clip))continue;
     if(buffers.stats().bytes>=(mobile?96:192)*1024*1024)continue;
     await buffers.get(clip);ready++
    }catch{failed++}
   }
  }
  await Promise.all(Array.from({length:Math.min(workers,todo.length)},work));
  return {ready,failed,skipped:Math.max(0,clips.length-ready-failed)}
 }

 function stop(id,immediate=false){
  const voice=voices.get(id);if(!voice)return;
  voices.delete(id);
  if(voice.source){
   const seconds=immediate?0:fade(voice);
   if(seconds&&context.state==='running'){const now=context.currentTime;voice.gain.gain.cancelScheduledValues(now);voice.gain.gain.setTargetAtTime(0,now,seconds/5);setTimeout(()=>release(voice),seconds*1000+50)}
   else release(voice);
  }else release(voice);
  buffers.trim();
 }
 function play(d){
  stop(d.id,true);
  const v={d,key:audioKey(d)};voices.set(d.id,v);
  if(!spatial(v))void prepareMedia(v);
 }
 async function start(v){
  v.loading=true;
  const {d,key}=v;
  try{
   const media=await prepareMedia(v);
   if(voices.get(d.id)!==v)return;
   if(media){startStream(v);return}
   const buffer=await buffers.get(d);
   if(voices.get(d.id)!==v)return;
   if(!v.item?.volume){v.loading=false;return}
   const source=context.createBufferSource(),pan=spatial(v)?context.createPanner():null,gain=context.createGain();
   source.buffer=buffer;source.loop=d.audioLoop!==false;
   source.playbackRate.value=clamp(Number(d.audioPitch)||1,.5,2);
   connectVoice(v,source,pan,gain);
   source.onended=()=>{if(voices.get(d.id)===v)stop(d.id,true)};
   applyVoice(v,v.item);source.start();
  }catch(e){
   if(voices.get(d.id)===v){stop(d.id);report('No se pudo reproducir '+d.name+' · '+e.message)}
  }
 }
 function applyVoice(v,{volume,px,py,pz}){
  if(!v.gain)return;
  if(volume!==v.volume){v.gain.gain.setTargetAtTime(volume,context.currentTime,v.volume===undefined?Math.max(.025,fade(v)/5):.035);v.volume=volume}
  if(volume>0&&v.pan){const p=v.pan;if(p.positionX){p.positionX.value=px;p.positionY.value=py;p.positionZ.value=pz}else p.setPosition(px,py,pz)}
 }
 function update(camera,roots,solo=false){
  if(!context||context.state!=='running'||!voices.size)return;
  const now=context.currentTime;if(!solo&&now-lastUpdate<.05)return;lastUpdate=now;
  // Transform to camera space. Web Audio's default listener looks down -Z.
  camera.updateMatrixWorld(true);
  const m=camera.matrixWorldInverse.elements;
  const ranked=[];
  for(const v of voices.values()){
   const d=v.d,root=roots.get(d.audioOwner||d.id);
   if(!root){stop(d.id);continue}
   const {x,y,z}=root.position;
   const px=solo?0:m[0]*x+m[4]*y+m[8]*z+m[12];
   const py=solo?0:m[1]*x+m[5]*y+m[9]*z+m[13];
   const pz=solo?-1:m[2]*x+m[6]*y+m[10]*z+m[14];
   const distance=solo||!spatial(v)?0:Math.hypot(px,py,pz);
   const inner=Math.max(0,d.audioNear??1),outer=Math.max(inner+.01,d.audioFar??15);
   const t=clamp((distance-inner)/(outer-inner),0,1);
   const volume=(root.visible||d.audioOwner)?clamp(d.audioVolume??.8,0,1)*(1-t*t*(3-2*t)):0;
   ranked.push({v,root,px,py,pz,distance,outer,volume});
  }
  ranked.sort((a,b)=>b.volume-a.volume);let slots=0;
  for(const item of ranked){const {v,root,px,py,pz,distance,outer}=item,d=v.d;let volume=item.volume;
   if(spatial(v)&&volume>0&&slots++>=maxSpatial){if(d.audioLoop===false){stop(d.id,true);continue}volume=0;v.item={...item,volume};if(v.media){applyVoice(v,v.item);pauseMedia(v)}else if(v.source)release(v);continue;}
   v.item={...item,volume};
   if(!v.source){
    if(!v.loading){
     if(volume>0)void start(v);
     else if(d.audioLoop===false)stop(d.id);
    }
    continue;
   }
   if(v.media){v.media.element.loop=d.audioLoop!==false;if(volume>0)requestMediaPlay(v)}else v.source.loop=d.audioLoop!==false;
   // Release distant looping sources after the fade, with hysteresis at the boundary.
   if(!volume&&d.audioLoop!==false&&(distance>outer+1||!root.visible)){
    v.outSince??=context.currentTime;
    if(context.currentTime-v.outSince>.4){
     if(v.media){applyVoice(v,v.item);pauseMedia(v)}else release(v);
     buffers.trim();
     continue;
    }
   }else v.outSince=null;
   applyVoice(v,v.item);
  }
 }
 // Player-local clips bypass 3D emitters but share the mute control.
 const playing=new Set();let generation=0;
 async function oneShot(clip,volume,rate=1){
  if(!context||muted||volume<=0)return;
  const token=generation;
  try{
   const buffer=await buffers.get(clip);
   if(context.state!=='running'||muted||token!==generation)return;
   if(playing.size>=4)playing.values().next().value.stop();
   const source=context.createBufferSource(),gain=context.createGain();
   source.buffer=buffer;source.playbackRate.value=Math.max(.5,Math.min(2,Number(rate)||1));gain.gain.value=volume;
   source.connect(gain).connect(master);playing.add(source);
   source.onended=()=>{playing.delete(source);source.disconnect();gain.disconnect()};
   source.start();
  }catch(e){report('Error de pisada · '+e.message)}
 }
 function clear(purge=false){generation++;for(const source of playing)try{source.stop()}catch{}playing.clear();for(const id of [...voices.keys()])stop(id,true);if(purge)buffers.clear();else buffers.trim()}
 document.addEventListener('visibilitychange',()=>{
  if(!context)return;
  if(document.hidden){for(const v of voices.values())pauseMedia(v);context.suspend().catch(()=>{})}
  else unlock();
 });
 window.addEventListener('pagehide',e=>{if(!e.persisted){clear(true);context?.close()}});
 return {play,oneShot,stop,clear,unlock,update,preload,ready:()=>context?.state==='running',needsGesture:()=>context?.state!=='running'||[...voices.values()].some(v=>v.media?.blocked&&(v.item?.volume>0||!spatial(v))),stats:()=>({cached:buffers.stats().entries,streams:[...voices.values()].filter(v=>v.media).length,playing:[...voices.values()].filter(v=>v.media?v.media.playing:!!v.source).length,pending:[...voices.values()].filter(v=>v.loading||v.media?.pending).length}),mute(value){muted=value;if(master)master.gain.setTargetAtTime(value?0:1,context.currentTime,.02)}};
}

// Object audio bindings are indexed once, not scanned every frame.
export function objectAudio(objects,sound){const index=new Map();for(const d of objects)for(const a of d.sounds||[]){if(!a.audioKey&&!a.audioData)continue;const key=d.id+':'+a.event;if(!index.has(key))index.set(key,[]);index.get(key).push({...a,id:d.id+':audio:'+a.id,audioOwner:d.id,name:a.audioName||d.name});}return {active:index.size>0,emit(event,id){for(const a of index.get(id+':'+event)||[])sound.play(a);for(const a of index.get(id+':'+event+':stop')||[])sound.stop(a.id)},start(){for(const d of objects)this.emit('start',d.id)}}}
