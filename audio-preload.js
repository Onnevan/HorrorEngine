// Share in-flight reads/decodes between preload, playback and footsteps.
export const audioKey=clip=>clip?.audioKey||clip?.audioData;
export function collectSceneAudio(objects,steps={}){
 const first=[],later=[],seen=new Set();
 const emitters=objects.filter(d=>d.type==='Sonido');
 const add=(arr,d)=>{const k=audioKey(d);if(k&&!seen.has(k)){seen.add(k);arr.push(d)}};
 // Non-spatial autoplay (music/ambience) is the highest priority.
 for(const d of emitters)if(d.audioAuto!==false&&d.audioMode&&d.audioMode!=='3D')add(first,d);
 for(const d of objects)for(const a of d.sounds||[])if(a.event==='start'&&a.audioMode&&a.audioMode!=='3D')add(first,a);
 for(const d of emitters)if(d.audioAuto!==false)add(later,d);
 for(const d of objects)for(const a of d.sounds||[])if(a.event==='start')add(later,a);
 for(const list of Object.values(steps||{}))if(Array.isArray(list))for(const a of list)add(later,a);
 for(const d of emitters)add(later,d);
 for(const d of objects)for(const a of d.sounds||[])add(later,a);
 return {first,later};
}
export function createAudioCache(load,{limit=96*1024*1024,protectedKey=()=>false}={}){
 const entries=new Map();let bytes=0;
 function remove(k){const e=entries.get(k);if(!e)return;entries.delete(k);bytes-=e.bytes}
 function trim(keep){for(const [k,e] of entries){if(bytes<=limit)break;if(k!==keep&&e.done&&!protectedKey(k))remove(k)}}
 function get(clip){
  const k=audioKey(clip);if(!k)return Promise.reject(Error('Sin archivo de audio'));
  if(entries.has(k)){const e=entries.get(k);entries.delete(k);entries.set(k,e);return e.promise}
  const e={bytes:0,done:false,promise:null};entries.set(k,e);
  e.promise=Promise.resolve().then(()=>load(clip)).then(buffer=>{
   if(entries.get(k)===e){e.done=true;e.bytes=buffer.length*buffer.numberOfChannels*4;bytes+=e.bytes;trim(k)}
   return buffer
  },err=>{if(entries.get(k)===e)remove(k);throw err});
  return e.promise;
 }
 async function warm(clips,{workers=2,maxClips=32}={}){
  const todo=[...clips].slice(0,maxClips);let ready=0,failed=0;
  async function work(){while(todo.length&&bytes<limit){const clip=todo.shift();try{await get(clip);ready++}catch{failed++}}}
  await Promise.all(Array.from({length:Math.min(workers,todo.length)},work));
  return {ready,failed,skipped:todo.length}
 }
 return {get,warm,trim:()=>trim(null),clear(){entries.clear();bytes=0},stats:()=>({entries:entries.size,bytes})};
}
