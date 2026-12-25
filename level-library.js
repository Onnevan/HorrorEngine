import {effective} from './post-settings.js?v=598';
const url='./levels/library.json';
export async function library(){const r=await fetch(url+'?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('Biblioteca no disponible: '+r.status);return r.json()}
export function localWorld(){return JSON.parse(localStorage.getItem('horror-world')||'{"scenes":{}}')}
export function saveWorld(w){localStorage.setItem('horror-world',JSON.stringify(w))}
export async function gameLevel(){const p=new URLSearchParams(location.search);if(p.get('mode')==='draft'){const objects=JSON.parse(localStorage.getItem('horror-level')||'[]');if(!objects.length)throw Error('No hay borrador en este navegador');const id=localStorage.getItem('horror-active-scene')||'draft';return {id,name:localWorld().scenes[id]?.name||'Borrador local',objects,post:effective(JSON.parse(localStorage.getItem('horror-draft-post')||'{}'),localWorld().postGlobal)}}const lib=p.get('world')==='local'?localWorld():await library(),id=p.get('level')||lib.initial;if(!lib.scenes[id])throw Error('Nivel no encontrado: '+id);return {...lib.scenes[id],id,post:effective(lib.scenes[id].post,lib.postGlobal)}}
export async function publish(...args){return window.hePublish(...args)}
