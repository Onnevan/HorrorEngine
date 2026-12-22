const entries=new Map();
export function registerAsset(m){if(!m?.path)return null;const id=m.id||'legacy:'+m.path;const entry={...m,id};entries.set(id,entry);return entry}
export function assetById(id){return entries.get(id)}
export function resolveAsset(id,fallback=''){return entries.get(id)?.path||fallback}
export function registerAssets(models){return (models||[]).map(registerAsset).filter(Boolean)}
try{const r=await fetch('./assets/catalog.json',{cache:'no-cache'});if(r.ok)registerAssets((await r.json()).models)}catch(e){console.warn('Asset registry',e)}
try{registerAssets(JSON.parse(localStorage.getItem('horror-custom-models')||'[]'))}catch{}
