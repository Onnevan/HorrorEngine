// Stream only inert scenery; roots and collision proxies remain in the world.
// Shared sources are kept resident to preserve static instance batches.
const types=new Set(['GLB','Mesa','Caja']);
const scatter=d=>['tree','scatter'].includes(d.outdoorKind);
const finite=v=>Number.isFinite(v);
function refsIn(value,ids,out){if(typeof value==='string'){if(ids.has(value))out.add(value)}else if(value&&typeof value==='object')for(const v of Object.values(value))refsIn(v,ids,out)}
export function scenery(objects,origin,source,fit,shadows,release,blocked,{extended=false,buildingDistance=140,canDefer=()=>true,treeDistance=100,progressive=false,clock=()=>performance.now()}={}){
 const rows=new Map(),refs=new Map(),protectedIds=new Set(),ids=new Set(objects.map(d=>d.id));
 for(const d of objects){
  if(d.parentId)protectedIds.add(d.parentId);
  refsIn(d.logic,ids,protectedIds);
  const src=source(d);if(src)refs.set(src,(refs.get(src)||0)+1);
 }
 for(const d of objects){
  const src=source(d),tree=scatter(d);
  if(!src||refs.get(src)!==1||(!tree&&!extended)||(!types.has(d.type)&&!(progressive&&d.type==='Objeto'))||d.terrain||d.wallId||
   d.physicsDynamic||d.parentId||protectedIds.has(d.id)||d.healthEnabled||d.idleClip||d.keyframes?.length||d.logic?.length||
   d.navMode&&d.navMode!=='off'||d.outdoorKind==='animal'||blocked(d)||![d.x,d.z,d.w,d.depth].every(finite))continue;
  const radius=Math.hypot(d.w,d.depth)/2*Math.max(1,Number(d.visualScale)||1);
  const initial=Math.hypot(d.x-origin.x,d.z-origin.z)-radius>(tree?treeDistance-10:buildingDistance+10);
  rows.set(d.id,{d,src,radius,tree,initial,defer:(initial||progressive)&&canDefer(d,src),pending:false,retry:0,model:null,root:null,ready:false,placeholder:null});
 }
 let last=-Infinity,busy=false,closed=false,px=origin.x,pz=origin.z,loaded=0,loads=0,unloads=0;
 let position={x:px,z:pz},lastLimit=treeDistance;
 const reach=r=>r.tree?lastLimit:buildingDistance;
 const dist=(r,p)=>Math.hypot(r.d.x-p.x,r.d.z-p.z)-r.radius;
 function remove(r){if(!r.model)return;r.root?.remove(r.model);release(r.src,r.model);r.model=null;loaded--;unloads++}
 return {
  has:d=>!!rows.get(d.id)?.defer,
  managed:d=>rows.has(d.id),
  bind(d,root,model,placeholder=null){const r=rows.get(d.id);if(!r)return;r.root=root;if(placeholder)r.placeholder=placeholder;if(model&&r.model!==model){r.model=model;loaded++}},
  // Unbaked compound objects must be loaded once to create their colliders.
  // Discard the visual before the first GPU frame if it is outside range.
  initialReady(d,collisionReady=true){
   const r=rows.get(d.id);if(!r)return;
   if(!collisionReady){rows.delete(d.id);if(r.model)loaded--;return}
   r.ready=true;if(r.initial&&r.model)remove(r);
  },
  get stats(){const buildings=[...rows.values()].filter(r=>!r.tree).length;return 'Streaming: '+loaded+'/'+rows.size+' modelos · '+buildings+' decorados/edificios · '+(rows.size-loaded)+' sin visual activa'+(busy?' · cargando':'')},
  get counters(){return {total:rows.size,loaded,loads,unloads,busy}},
  pendingNear(p,limit){return [...rows.values()].some(r=>r.ready&&!r.model&&clock()>=r.retry&&dist(r,p)<(r.tree?limit:buildingDistance)+10)},
  close(){closed=true},
  tick(now,p,limit,invalidate){
   if(closed||now-last<250)return;
   const dx=p.x-px,dz=p.z-pz,s=Math.min(4,16/Math.max(.01,Math.hypot(dx,dz)));
   position={x:p.x,z:p.z};const predicted={x:p.x+dx*s,z:p.z+dz*s};px=p.x;pz=p.z;last=now;lastLimit=limit;
   let next=null,min=Infinity,freed=0;
   for(const r of rows.values()){
    if(!r.ready||!r.root||r.pending||now<r.retry)continue;
    const distance=dist(r,position),ahead=dist(r,predicted),range=reach(r);
    // Hysteresis avoids repeatedly unloading/reloading along the same border.
    if(r.model&&distance>range+(r.tree?28:40)&&ahead>range+15&&freed<2){remove(r);freed++;invalidate()}
    else if(!r.model&&Math.min(distance,ahead)<range+(r.tree?10:18)&&Math.min(distance,ahead)<min){min=Math.min(distance,ahead);next=r}
   }
   if(!next||busy)return;
   const r=next;busy=r.pending=true;
   // If a portal/recovery relocates the player while loading, do not attach
   // a now-distant resource or leak its retained pool reference.
   fit(r.d,()=>!closed).then(g=>{
    if(!g)return;
    if(closed||!r.root?.parent||dist(r,position)>reach(r)+50){release(r.src,g);return}
    if(r.placeholder){r.root.remove(r.placeholder);r.placeholder.geometry?.dispose();r.placeholder=null}shadows(g);r.root.add(g);r.model=g;r.root.userData.heFar=false;loaded++;loads++;invalidate();
   }).catch(e=>{r.retry=clock()+15000;console.warn('Carga de decorado',r.d.name,e)}).finally(()=>{busy=r.pending=false});
  }
 };
}
