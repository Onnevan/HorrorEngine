import {resolveAsset} from './asset-registry.js?v=1';
export function builtIn(d){
 return !d.terrain&&!d.outdoorKind&&['Silla','Armario','Cama','Escalera','Rampa','Pared','Suelo','Techo'].includes(d.type)
}
export function bridgePiece(d){
 return !!d&&(builtIn(d)||(!d.terrain&&!d.outdoorKind&&['Mesa','Caja','Objeto','GLB'].includes(d.type)))
}
const slots={Personaje:'body',GLB:'body',Objeto:'body',Mesa:'body',Caja:'body',Puerta:'leaf',Luz:'fixture',Ventana:'body'};
export function visualSlot(d){return builtIn(d)?'body':slots[d.type]||null}
export function visualSource(d){return resolveAsset(d.visual?.assetId,d.visual?.src||d.src||'')}
export function setVisual(d,src,assetId){if(!visualSlot(d))return false;d.visual={...d.visual,slot:visualSlot(d),src,assetId};if(d.type==='GLB'||d.src!==undefined)d.src=src;return true}
export function resetVisual(d){delete d.visual;delete d.src}
export function sameVisual(a,b){if(a.id===b.id&&a.id!=null)return true;if(a.type!==b.type)return false;const x=visualSource(a),y=visualSource(b);if(a.outdoorKind!==b.outdoorKind)return false;if(a.outdoorKind==='tree'){if(!a.treeType||a.treeType!==b.treeType)return false;if(!x||!y)return true}return typeof x==='string'&&x.trim().length>0&&typeof y==='string'&&x===y}

// A GLB may be a pickup without replacing its mesh or entity ID. Old pickup rules opt it in.
export function isPickup(d){return !!d&&(d.type==='Objeto'||d.type==='GLB'&&!d.terrain&&!d.wallId&&(!d.navMode||d.navMode==='off')&&(d.pickupEnabled??(d.logic||[]).some(r=>r.event==='pickup'))===true)}
export function inventoryName(d){return String(d?.item||d?.name||'Objeto').trim()||'Objeto'}

// Match aliases only within a pickup's own give action, not across unrelated inventory items.
export function samePickupName(a,b){const key=v=>String(v??'').trim().toLocaleLowerCase('es').replace(/\s+/g,' ').replace(/^(?:un|una|el|la)\s+/,'');const x=key(a);return !!x&&x===key(b)}
