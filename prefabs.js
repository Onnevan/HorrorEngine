const key='horror-prefabs-v1';
const fields=['visual','src','color','material','materialTint','textureMeters','materialRoughness','materialNormal','materialMetalness','doorType','doorSide','doorDirection','doorAngle','doorSpeed','lightType','intensity','range','angle','tilt','shadows','lightEffect','fxRate','fxPhase','fxDepth','fxColor','fxAngle','fxLength'];
const clone=v=>JSON.parse(JSON.stringify(v));
export function readPrefabs(){try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}}
export function savePrefabs(list){localStorage.setItem(key,JSON.stringify(list))}
export function capturePrefab(d,name,id=crypto.randomUUID()){const values={};for(const k of fields)if(d[k]!==undefined)values[k]=clone(d[k]);return {id,name,type:d.type,values}}
export function applyPrefab(d,p){if(d.type!==p.type)return false;for(const k of fields){if(Object.hasOwn(p.values,k))d[k]=clone(p.values[k]);else delete d[k]}d.prefabId=p.id;d.prefabName=p.name;return true}
export function detachPrefab(d){delete d.prefabId;delete d.prefabName}
