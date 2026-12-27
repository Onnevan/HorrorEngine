// Runtime state belongs to a game run, not to an editor scene.
export function newRun(){return {runId:crypto.randomUUID(),maps:{}}}
function normalize(state){if(!state||typeof state!=='object'||!state.maps||typeof state.maps!=='object')throw Error('Partida no válida');state.runId??=crypto.randomUUID();return state}
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open('horror-game-runs',1);req.onupgradeneeded=()=>req.result.createObjectStore('runs');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('IndexedDB bloqueada'))})}
async function database(key,value){const db=await openDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('runs',value===undefined?'readonly':'readwrite'),store=tx.objectStore('runs'),req=value===undefined?store.get(key):store.put(value,key);tx.oncomplete=()=>resolve(req.result);tx.onerror=tx.onabort=()=>reject(tx.error||req.error||Error('No se pudo guardar la partida'))})}finally{db.close()}}
export async function restoreRun(key,params){if(params.get('resume')!=='1')return newRun();const runId=params.get('run'),backend=params.get('storage');let state=null;try{if(backend==='idb'&&runId)state=await database(key+':'+runId);else{const raw=sessionStorage.getItem(key);if(raw)state=JSON.parse(raw)}if(!state||runId&&state.runId!==runId)throw Error('Estado de partida no encontrado');return normalize(state)}catch(e){throw Error('No se pudo recuperar la partida al cambiar de escena. Vuelve al editor e inicia una partida nueva. '+(e.message||e))}}
export async function persistRun(key,state){const json=JSON.stringify(state);try{if(json.length>1500000)throw Error('Partida grande');sessionStorage.setItem(key,json);return 'session'}catch(e){await database(key+':'+state.runId,state);return 'idb'}}
// Keep possession separate from the history of pickups removed from the world.
export function createInventory(state={}){
 const counts=new Map((state.inventory||[]).filter(([name,n])=>typeof name==='string'&&Number(n)>0).map(([name,n])=>[name,Math.floor(Number(n))]));
 const owned=new Map();for(const [id,name] of state.ownedIds||[]){if(typeof id==='string'&&counts.get(name)>0&&[...owned.values()].filter(v=>v===name).length<counts.get(name))owned.set(id,name)}
 function add(name,id){if(!name||id&&owned.has(id))return false;counts.set(name,(counts.get(name)||0)+1);if(id)owned.set(id,name);return true}
 function take(name,preferredId){const count=counts.get(name)||0;if(!count)return false;const ids=[...owned].filter(([,n])=>n===name).map(([id])=>id);if(preferredId&&ids.includes(preferredId))owned.delete(preferredId);else if(ids.length>=count&&ids.length)owned.delete(ids[0]);if(count===1)counts.delete(name);else counts.set(name,count-1);return true}
 function has(value,byId=false){return byId?owned.has(value)&&(counts.get(owned.get(value))||0)>0:(counts.get(value)||0)>0}
 function selected(name,value,byId=false){return !!name&&has(name)&&(byId?owned.get(value)===name:name===value)}
 return {counts,add,take,has,selected,snapshot(){return {inventory:[...counts],ownedIds:[...owned]}}}
}
export function initialPlayerProfile(session,scenePlayer){if(!session.player)session.player=structuredClone(scenePlayer);return structuredClone(session.player)}
