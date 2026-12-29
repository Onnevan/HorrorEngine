// Compare project assets by immutable content id, across local and cloud URLs.
export function versionOf(path){
 return /(?:^heglb:|\/|#)([a-f0-9]{64})(?:\.glb)?$/i.exec(path||'')?.[1]?.toLowerCase()||path||'';
}
export function updateGroup(objects,match,model,clips){
 const ids=new Set(),missing=new Set();let repaired=0;
 for(const d of objects)if(match(d)){
  ids.add(d.id);
  if(d.src!==undefined||d.type==='GLB')d.src=model.path;
  d.visual={...d.visual,src:model.path,assetId:model.id};
 }
 function check(o,key){
  const name=o[key];if(!name||clips.includes(name))return;
  if(clips.length===1){o[key]=clips[0];repaired++}
  else missing.add(name);
 }
 for(const d of objects){
  if(ids.has(d.id))for(const key of ['idleClip','walkClip','attackClip','deathClip','runClip'])check(d,key);
  for(const rule of d.logic||[])for(const a of [...(rule.yes||[]),...(rule.no||[])])
   if(ids.has(a.target||d.id)&&['clipPlay','clipReverse'].includes(a.type))check(a,'value');
 }
 return {count:ids.size,repaired,missing:[...missing]};
}
export function reviewModels(local,remote,files){
 function collect(project){
  const s=project?.storage||{},models=new Map(),refs=new Map();
  const add=(path,name)=>{const v=versionOf(path);if(v&&!v.startsWith('data:')&&!models.has(v))models.set(v,name||'GLB')};
  for(const m of s['horror-custom-models']||[])add(m.path,m.name);
  for(const [id,scene] of Object.entries(s['horror-world']?.scenes||{})){
   for(const d of scene.objects||[]){
    const path=d.visual?.src||d.src;
    if(!path||!(/^heglb:|\.glb($|\?)/i.test(path)))continue;
    add(path,d.name);refs.set(id+'/'+d.id,{v:versionOf(path),name:scene.name+' / '+(d.name||d.type)});
   }
  }
  return {models,refs};
 }
 const a=collect(local),b=collect(remote),added=[],changed=[],pending=[];
 const short=v=>/^[0-9a-f]{64}$/.test(v)?v.slice(0,8):'externo';
 for(const [v,name] of a.models){
  if(!b.models.has(v))added.push(name+' · '+short(v));
  if(/^[0-9a-f]{64}$/.test(v)&&!b.models.has(v)&&!files.has('projects/assets/'+v+'.glb'))pending.push(name);
 }
 for(const [id,x] of a.refs){
  const before=b.refs.get(id);if(before&&before.v!==x.v)changed.push(x.name+' · '+short(before.v)+' → '+short(x.v));
 }
 const section=(title,rows)=>title+' ('+rows.length+')'+(rows.length?'\n'+rows.slice(0,6).join('\n')+(rows.length>6?'\n…':''):'');
 return [section('Modelos nuevos',added),section('Objetos con modelo cambiado',changed),section('GLB pendientes de subir',pending)].join('\n\n');
}
