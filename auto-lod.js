// Shared, lazy geometric LOD for rigid imported meshes. No source mutation.
const cache=new WeakMap(),pending=new WeakMap(),jobs=[],observed=new WeakSet();
function observeSource(source){
 if(observed.has(source))return;observed.add(source);
 const onDispose=()=>{
  source.removeEventListener('dispose',onDispose);
  const completed=cache.get(source);if(completed)for(const g of new Set(completed.values()))if(g!==source)g.dispose();
  cache.delete(source);
  const queued=pending.get(source);if(queued)for(const job of queued.values()){job.done=true;try{job.iterator.return()}catch{}}
  pending.delete(source);
  for(let i=jobs.length-1;i>=0;i--)if(jobs[i].source===source)jobs.splice(i,1);
  observed.delete(source);
 };source.addEventListener('dispose',onDispose);
}
function* buildLOD(T,source,level){
 if(!level)return source;
 observeSource(source);
 let levels=cache.get(source);if(!levels){levels=new Map();cache.set(source,levels)}
 if(levels.has(level))return levels.get(level);
 const p=source.attributes.position,n=source.attributes.normal,uv=source.attributes.uv,idx=source.index;
 const count=idx?.count??p?.count??0;
 if(!p||count<300||source.groups.length>1||Object.keys(source.morphAttributes||{}).length||Object.values(source.attributes).some(a=>a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute)){levels.set(level,source);return source}
 if(!source.boundingBox)source.computeBoundingBox();const box=source.boundingBox,span=box.getSize(new T.Vector3()),extent=Math.max(span.x,span.y,span.z);
 if(!Number.isFinite(extent)||extent<=0){levels.set(level,source);return source}
 const target=count*(level===1?.25:.05);let best=source,finished=false;
 try{for(const cells of (level===1?[64,40,24,16,10]:[24,16,10,6,4])){
 const step=extent/cells,map=new Map(),remap=new Uint32Array(p.count),representatives=[];
 for(let i=0;i<p.count;i++){
 if(i&&i%256===0)yield;
 const key=[Math.floor((p.getX(i)-box.min.x)/step),Math.floor((p.getY(i)-box.min.y)/step),Math.floor((p.getZ(i)-box.min.z)/step),n?Math.round(n.getX(i)*2):0,n?Math.round(n.getY(i)*2):0,n?Math.round(n.getZ(i)*2):0,uv?Math.floor(uv.getX(i)*cells/2):0,uv?Math.floor(uv.getY(i)*cells/2):0].join(',');
 let j=map.get(key);if(j===undefined){j=representatives.length;map.set(key,j);representatives.push(i)}remap[i]=j;
 }
 const indices=[],seen=new Set();for(let i=0;i+2<count;i+=3){if(i&&i%768===0)yield;const a=remap[idx?idx.getX(i):i],b=remap[idx?idx.getX(i+1):i+1],c=remap[idx?idx.getX(i+2):i+2];if(a===b||b===c||a===c)continue;const lo=Math.min(a,b,c),hi=Math.max(a,b,c),key=lo+','+(a+b+c-lo-hi)+','+hi;if(seen.has(key))continue;seen.add(key);indices.push(a,b,c)}
 if(indices.length<12||indices.length>= (best.index?.count??best.attributes.position.count))continue;
 const geo=new T.BufferGeometry();for(const [name,attr] of Object.entries(source.attributes)){const arr=new attr.array.constructor(representatives.length*attr.itemSize);for(let i=0;i<representatives.length;i++){if(i&&i%256===0)yield;const v=representatives[i];for(let k=0;k<attr.itemSize;k++)arr[i*attr.itemSize+k]=attr.array[v*attr.itemSize+k]}geo.setAttribute(name,new T.BufferAttribute(arr,attr.itemSize,attr.normalized))}
 yield;geo.setIndex(indices);geo.computeBoundingBox();geo.computeBoundingSphere();if(best!==source)best.dispose();best=geo;if(indices.length<=target)break;
 }
 levels.set(level,best);finished=true;return best;}finally{if(!finished&&best!==source)best.dispose()}
}
// The synchronous export is retained for explicit precomputation, not the frame loop.
export function lodGeometry(T,source,level){const ready=cache.get(source)?.get(level);if(ready)return ready;const existing=pending.get(source)?.get(level);if(existing){let result;do{result=existing.iterator.next()}while(!result.done);existing.done=true;pending.get(source).delete(level);return result.value;}const iterator=buildLOD(T,source,level);let result;do{result=iterator.next()}while(!result.done);return result.value}
function requestLOD(T,source,level){if(!level)return source;observeSource(source);const ready=cache.get(source)?.get(level);if(ready)return ready;let levels=pending.get(source);if(!levels)pending.set(source,levels=new Map());if(!levels.has(level)){const job={source,level,iterator:buildLOD(T,source,level),done:false};levels.set(level,job);jobs.push(job)}return null}
export function processLODJobs(budgetMs=1){const end=performance.now()+Math.max(0,budgetMs);while(jobs.length&&performance.now()<end){const job=jobs[0];if(job.done){jobs.shift();continue}try{const result=job.iterator.next();if(!result.done)continue;job.done=true;}catch(e){let levels=cache.get(job.source);if(!levels)cache.set(job.source,levels=new Map());levels.set(job.level,job.source);console.warn('LOD omitido',e)}pending.get(job.source)?.delete(job.level);jobs.shift()}return jobs.length}
export function lodLevel(distance,previous=0){if(previous===0&&distance<17)return 0;if(previous===2&&distance>27)return 2;return distance<15?0:distance<30?1:2}
export function updateLOD(T,mesh,distance){if(mesh.userData.lodOriginal===undefined)mesh.userData.lodOriginal=mesh.geometry;const level=lodLevel(distance,mesh.userData.lodLevel||0);if(mesh.userData.lodLevel===level)return;const next=requestLOD(T,mesh.userData.lodOriginal,level);if(next){mesh.geometry=next;mesh.userData.lodLevel=level}}
