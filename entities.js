import {resolveAsset} from './asset-registry.js?v=1';
const slots={Personaje:'body',GLB:'body',Objeto:'body',Mesa:'body',Caja:'body',Puerta:'leaf',Luz:'fixture',Ventana:'body'};
export function visualSlot(d){return slots[d.type]||null}
export function visualSource(d){return d.visual?.src||resolveAsset(d.visual?.assetId,d.src??'')}
export function setVisual(d,src,assetId){if(!visualSlot(d))return false;d.visual={...d.visual,slot:visualSlot(d),src,assetId};if(d.type==='GLB'||d.src!==undefined)d.src=src;return true}
export function resetVisual(d){delete d.visual;delete d.src}
export function sameVisual(a,b){return a.type===b.type&&(a.visual?.assetId&&b.visual?.assetId?a.visual.assetId===b.visual.assetId:visualSource(a)===visualSource(b))}
