// Removing a library card is not deleting the asset binary. Keep any entry
// needed by scene/prefab references unless an equivalent alias remains.
export const shelfAssetId=m=>m?.id||'legacy:'+m?.path;
export const sameShelfAsset=(a,b)=>a?.path===b?.path&&shelfAssetId(a)===shelfAssetId(b);
export function shelfRemovalImpact(asset,remaining,scopes){
 const hasId=remaining.some(m=>sameShelfAsset(m,asset)),hasPath=remaining.some(m=>m.path===asset.path);
 const id=shelfAssetId(asset),path=asset.path;
 const affected=[];
 for(const {name,value} of scopes){
  const stack=[value],seen=new Set();let hit=false;
  while(stack.length&&!hit){
   const v=stack.pop();if(!v||typeof v!=='object'||seen.has(v))continue;seen.add(v);
   for(const [k,x] of Object.entries(v)){
    if(typeof x==='string'&&((!hasId&&k==='assetId'&&x===id)||(!hasPath&&x===path))){hit=true;break}
    if(x&&typeof x==='object')stack.push(x);
   }
  }
  if(hit)affected.push(name);
 }
 return affected;
}
