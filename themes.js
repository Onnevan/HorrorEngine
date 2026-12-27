import {setVisual,resetVisual,visualSlot} from './entities.js?v=06234';
const roles={Pared:'wall.interior',Suelo:'floor.standard',Techo:'ceiling.standard',Puerta:'door.single',Ventana:'window.standard',Escalera:'stairs.standard',Rampa:'ramp.standard',Luz:'light.ceiling',Mesa:'furniture.table',Caja:'furniture.storage',GLB:'prop.generic'};
export function themeRole(d){return d.themeRole|| (d.type==='Objeto'?'item.'+(d.item||'generic').toLowerCase():roles[d.type]||'')}
const mat=(material,materialTint=0xffffff)=>({material,materialTint});
export const builtinThemes=[
{id:'hospital',name:'Hospital',slots:{'wall.interior':mat('paint',0xc6d4c8),'floor.standard':mat('tiles'),'ceiling.standard':mat('plaster'),'door.single':mat('door_hospital',0xc4d0c8),'stairs.standard':mat('concrete'),'ramp.standard':mat('concrete')}},
{id:'mansion',name:'Mansión',slots:{'wall.interior':mat('wallpaper'),'floor.standard':mat('parquet'),'ceiling.standard':mat('plaster',0xe0d5be),'door.single':mat('door_wood',0x9b7856),'stairs.standard':mat('wood'),'ramp.standard':mat('wood')}},
{id:'bunker',name:'Búnker',slots:{'wall.interior':mat('concrete',0x93978e),'floor.standard':mat('concrete'),'ceiling.standard':mat('concrete',0x858985),'door.single':{...mat('door_hospital',0x777e80),materialMetalness:.65},'stairs.standard':mat('concrete'),'ramp.standard':mat('concrete')}},
{id:'hotel',name:'Hotel',slots:{'wall.interior':mat('wallpaper',0xc8b59c),'floor.standard':mat('carpet'),'ceiling.standard':mat('plaster'),'door.single':mat('door_wood'),'stairs.standard':mat('wood'),'ramp.standard':mat('wood')}}];
const keys=['material','materialTint','textureMeters','materialRoughness','materialNormal','materialMetalness'];
export function applyTheme(d,theme){if(d.themeLocked)return false;const role=themeRole(d),v=theme.slots[role];if(!v)return false;d.themeRole=role;d.themeId=theme.id;for(const k of keys)if(Object.hasOwn(v,k))d[k]=v[k];else delete d[k];if(v.visual&&visualSlot(d))setVisual(d,v.visual.src,v.visual.assetId);else if(v.clearVisual&&visualSlot(d))resetVisual(d);return true}
export function captureThemeSlot(d){const v={};for(const k of keys)if(d[k]!==undefined)v[k]=d[k];if(d.visual||d.src)v.visual={src:d.visual?.src??d.src,assetId:d.visual?.assetId};else v.clearVisual=true;return v}
export function readThemes(){try{return JSON.parse(localStorage.getItem('horror-themes-v1')||'[]')}catch{return []}}
export function saveThemes(t){localStorage.setItem('horror-themes-v1',JSON.stringify(t))}
