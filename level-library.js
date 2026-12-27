import {testDraft} from './test-storage.js?v=1';
import {effective} from './post-settings.js?v=647';
function gamePost(post,global){return {...effective(post,global),...(global?.gameGraphics||{})}}
function graphicsMetadata(world,post){return {gameUI:world.gameUI,graphicsProfiles:world.postGlobal?.gameGraphicsProfiles,post:gamePost(post,world.postGlobal)}}
const url='./levels/library.json';
export async function library(){const r=await fetch(url+'?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('Biblioteca no disponible: '+r.status);return r.json()}
export function localWorld(){return JSON.parse(localStorage.getItem('horror-world')||'{"scenes":{}}')}
export function saveWorld(w){localStorage.setItem('horror-world',JSON.stringify(w))}
export async function gameLevel(){
 const p=new URLSearchParams(location.search);
 if(p.get('mode')==='draft'){
  const world=localWorld();
  if(p.get('temporary')==='2'||p.get('temporary')==='1'){
   const draft=p.get('temporary')==='2'?await testDraft():JSON.parse(sessionStorage.getItem('he-test-draft')||'null');
   if(!draft?.objects?.length)throw Error('No hay borrador '+(p.get('temporary')==='2'?'de prueba':'temporal'));
   return {...draft,name:'Prueba temporal',...graphicsMetadata(world,draft.post)};
  }
  const objects=JSON.parse(localStorage.getItem('horror-level')||'[]');if(!objects.length)throw Error('No hay borrador en este navegador');
  const id=localStorage.getItem('horror-active-scene')||'draft';
  return {id,name:world.scenes[id]?.name||'Borrador local',objects,...graphicsMetadata(world,JSON.parse(localStorage.getItem('horror-draft-post')||'{}'))};
 }
 const lib=p.get('world')==='local'?localWorld():await library(),id=p.get('level')||lib.initial;
 if(!lib.scenes[id])throw Error('Nivel no encontrado: '+id);
 return {...lib.scenes[id],id,...graphicsMetadata(lib,lib.scenes[id].post)};
}
export async function publish(...args){return window.hePublish(...args)}
