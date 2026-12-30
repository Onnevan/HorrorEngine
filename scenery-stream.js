// Stream only inert scenery. Physics proxies remain in the level.
export function scenery(objects,origin,source,fit,shadows,release,blocked){
 const rows=new Map(),refs=new Map(),protectedIds=new Set();
 for(const d of objects){
  if(d.parentId)protectedIds.add(d.parentId);
  for(const rule of d.logic||[])for(const a of [...(rule.yes||[]),...(rule.no||[])])protectedIds.add(a.target||d.id);
  const src=source(d);if(src)refs.set(src,(refs.get(src)||0)+1);
 }
 for(const d of objects){
  const src=source(d);
  if(!src||refs.get(src)!==1||!['tree','scatter'].includes(d.outdoorKind)||!['GLB','Mesa','Caja'].includes(d.type)||
   d.terrain||d.physicsDynamic||d.parentId||protectedIds.has(d.id)||d.healthEnabled||d.idleClip||d.logic?.length||blocked(d))continue;
  const radius=Math.max(d.w,d.depth)/2;
  rows.set(d.id,{d,src,radius,defer:Math.hypot(d.x-origin.x,d.z-origin.z)>90+radius,pending:false,retry:0});
 }
 let last=-Infinity,busy=false,closed=false,px=origin.x,pz=origin.z,loaded=0;
 return {
  has:d=>!!rows.get(d.id)?.defer,
  bind(d,root,model){const r=rows.get(d.id);if(r){r.root=root;r.model=model;if(model)loaded++}},
  get stats(){return 'Decorado en memoria '+loaded+' / '+rows.size},
  close(){closed=true},
  tick(now,p,limit,invalidate){
   if(closed||now-last<250)return;
   const scale=Math.min(1,4/Math.max(.01,Math.hypot(p.x-px,p.z-pz)));
   const x=p.x+(p.x-px)*scale,z=p.z+(p.z-pz)*scale;
   px=p.x;pz=p.z;last=now;
   let next=null,min=Infinity,freed=0;
   for(const r of rows.values()){
    if(!r.root||r.pending||now<r.retry)continue;
    const dist=Math.hypot(r.d.x-x,r.d.z-z)-r.radius;
    if(r.model&&dist>limit+24&&freed<2){
     r.root.remove(r.model);r.model.userData.animationController?.stop();release(r.src,r.model);
     r.model=null;loaded--;freed++;invalidate();
    }else if(!r.model&&dist<limit+10&&dist<min){min=dist;next=r}
   }
   if(!next||busy)return;
   busy=next.pending=true;
   fit(next.d,()=>!closed).then(g=>{
    if(closed||!g){if(g)release(next.src,g);return;}
    shadows(g);next.root.add(g);next.model=g;next.root.userData.heFar=false;loaded++;invalidate();
   }).catch(e=>{next.retry=performance.now()+15000;console.warn('Carga de decorado',next.d.name,e)}).finally(()=>{busy=next.pending=false});
  }
 };
}
