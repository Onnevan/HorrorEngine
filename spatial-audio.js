import {createAudioCache} from './audio-preload.js?v=6558';
import {portableModels} from './model-storage.js?v=6551';
// Store imported audio separately so scene history only contains lightweight references.
let db;
function store(key,file){
 db??=new Promise((resolve,reject)=>{
  const req=indexedDB.open('horror-sounds',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('clips');
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
 });
 return db.then(database=>new Promise((resolve,reject)=>{
  const tx=database.transaction('clips',file?'readwrite':'readonly'),clips=tx.objectStore('clips');
  const req=file?clips.put(file,key):clips.get(key);
  tx.oncomplete=()=>resolve(req.result);
  tx.onabort=()=>reject(tx.error);
 }));
}
async function saveClip(blob){
 const bytes=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
 const key=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
 await store(key,blob);
 return key;
}
async function readClip(d){
 if(d.audioData){const r=await fetch(d.audioData);if(!r.ok)throw Error('Audio no disponible '+r.status);return r.blob()}
 const file=d.audioKey&&await store(d.audioKey);
 if(!file)throw Error('Falta el archivo de '+d.name);
 return file;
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
export function spatialAudio(report){
 let context,master,muted=false,lastUpdate=-Infinity;
 const spatial=v=>!v.d.audioMode||v.d.audioMode==='3D';
 const fade=v=>Math.max(0,Math.min(15,Number(v.d.audioFade)||0));
 function release(v){if(!v.source)return;v.source.onended=null;try{v.source.stop()}catch{}v.source.disconnect();v.pan?.disconnect();v.gain.disconnect();v.source=v.pan=v.gain=null;v.loading=false;v.volume=undefined;}
 const maxSpatial=8;
 const voices=new Map();
 const nav=globalThis.navigator||{},mobile=/iPad|iPhone|Android|iPod/.test(nav.userAgent||'')||(/Mac/.test(nav.platform||'')&&nav.maxTouchPoints>1);
 function ensureContext(){
  if(!context){const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)throw Error('Web Audio no disponible');context=new C();master=context.createGain();master.gain.value=muted?0:1;master.connect(context.destination)}
  return context
 }
 const buffers=createAudioCache(async clip=>{const ctx=ensureContext(),blob=await readClip(clip);return ctx.decodeAudioData(await blob.arrayBuffer())},{limit:(mobile?96:192)*1024*1024,protectedKey:k=>[...voices.values()].some(v=>v.key===k&&(v.source||v.loading||!spatial(v)))});
 function unlock(){
  try{const ctx=ensureContext();if(ctx.state==='running')return Promise.resolve(true);return ctx.resume().then(()=>ctx.state==='running',()=>false)}catch(e){return Promise.resolve(false)}
 }
 function preload(clips,options){return buffers.warm(clips,options)}

 function stop(id,immediate=false){
  const voice=voices.get(id);if(!voice)return;
  voices.delete(id);
  if(voice.source){
   const seconds=immediate?0:fade(voice);
   if(seconds&&context.state==='running'){const now=context.currentTime;voice.gain.gain.cancelScheduledValues(now);voice.gain.gain.setTargetAtTime(0,now,seconds/5);setTimeout(()=>release(voice),seconds*1000+50)}
   else release(voice);
  }
  buffers.trim();
 }
 function play(d){
  stop(d.id,true);
  voices.set(d.id,{d,key:d.audioKey||d.audioData});
 }
 async function start(v){
  v.loading=true;
  const {d,key}=v;
  try{
   const buffer=await buffers.get(d);
   if(voices.get(d.id)!==v)return;
   const source=context.createBufferSource(),pan=spatial(v)?context.createPanner():null,gain=context.createGain();
   source.buffer=buffer;source.loop=d.audioLoop!==false;
   source.playbackRate.value=clamp(Number(d.audioPitch)||1,.5,2);
   if(pan){pan.panningModel='HRTF';pan.rolloffFactor=0;}
   gain.gain.value=0;
   if(pan)source.connect(pan).connect(gain);else source.connect(gain);gain.connect(master);
   Object.assign(v,{source,pan,gain});
   source.onended=()=>{if(voices.get(d.id)===v)stop(d.id,true)};
   source.start();
  }catch(e){
   if(voices.get(d.id)===v){stop(d.id);report('No se pudo reproducir '+d.name+' · '+e.message)}
  }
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
   if(spatial(v)&&volume>0&&slots++>=maxSpatial){if(d.audioLoop===false){stop(d.id,true);continue}volume=0;if(v.source)release(v);if(v.loading){voices.delete(d.id);if(d.audioLoop!==false)voices.set(d.id,{d,key:v.key});}continue;}
   if(!v.source){
    if(!v.loading){
     if(volume>0)void start(v);
     else if(d.audioLoop===false)stop(d.id);
    }
    continue;
   }
   v.source.loop=d.audioLoop!==false;
   // Release distant looping sources after the fade, with hysteresis at the boundary.
   if(!volume&&v.source.loop&&(distance>outer+1||!root.visible)){
    v.outSince??=context.currentTime;
    if(context.currentTime-v.outSince>.4){
     release(v);
     buffers.trim();
     continue;
    }
   }else v.outSince=null;
   if(volume!==v.volume){
    v.gain.gain.setTargetAtTime(volume,context.currentTime,v.volume===undefined?Math.max(.025,fade(v)/5):.035);
    v.volume=volume;
   }
   if(volume>0&&v.pan){
    const p=v.pan;
    if(p.positionX){p.positionX.value=px;p.positionY.value=py;p.positionZ.value=pz}
    else p.setPosition(px,py,pz);
   }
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
  if(document.hidden)context.suspend().catch(()=>{});
  else unlock();
 });
 window.addEventListener('pagehide',e=>{if(!e.persisted){clear(true);context?.close()}});
 return {play,oneShot,stop,clear,unlock,update,preload,ready:()=>context?.state==='running',mute(value){muted=value;if(master)master.gain.setTargetAtTime(value?0:1,context.currentTime,.02)}};
}

// Object audio bindings are indexed once, not scanned every frame.
export function objectAudio(objects,sound){const index=new Map();for(const d of objects)for(const a of d.sounds||[]){if(!a.audioKey&&!a.audioData)continue;const key=d.id+':'+a.event;if(!index.has(key))index.set(key,[]);index.get(key).push({...a,id:d.id+':audio:'+a.id,audioOwner:d.id,name:a.audioName||d.name});}return {active:index.size>0,emit(event,id){for(const a of index.get(id+':'+event)||[])sound.play(a);for(const a of index.get(id+':'+event+':stop')||[])sound.stop(a.id)},start(){for(const d of objects)this.emit('start',d.id)}}}
