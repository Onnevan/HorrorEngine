// Shared, lazy geometric LOD for rigid imported meshes. No source mutation.
const cache=new WeakMap();
export function lodGeometry(T,source,level){
 if(!level)return source;
 let levels=cache.get(source);if(!levels){levels=new Map();cache.set(source,levels)}
 if(levels.has(level))return levels.get(level);
 const p=source.attributes.position,n=source.attributes.normal,uv=source.attributes.uv,idx=source.index;
 const count=idx?.count??p?.count??0;
 if(!p||count<300||source.groups.length>1||Object.keys(source.morphAttributes||{}).length||Object.values(source.attributes).some(a=>a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute)){levels.set(level,source);return source}
 source.computeBoundingBox();const box=source.boundingBox,span=box.getSize(new T.Vector3()),extent=Math.max(span.x,span.y,span.z);
 if(!Number.isFinite(extent)||extent<=0){levels.set(level,source);return source}
 const target=count*(level===1?.25:.05);let best=source;
 for(const cells of (level===1?[64,40,24,16,10]:[24,16,10,6,4])){
 const step=extent/cells,map=new Map(),remap=new Uint32Array(p.count),representatives=[];
 for(let i=0;i<p.count;i++){
 const key=[Math.floor((p.getX(i)-box.min.x)/step),Math.floor((p.getY(i)-box.min.y)/step),Math.floor((p.getZ(i)-box.min.z)/step),n?Math.round(n.getX(i)*2):0,n?Math.round(n.getY(i)*2):0,n?Math.round(n.getZ(i)*2):0,uv?Math.floor(uv.getX(i)*cells/2):0,uv?Math.floor(uv.getY(i)*cells/2):0].join(',');
 let j=map.get(key);if(j===undefined){j=representatives.length;map.set(key,j);representatives.push(i)}remap[i]=j;
 }
 const indices=[],seen=new Set();for(let i=0;i+2<count;i+=3){const a=remap[idx?idx.getX(i):i],b=remap[idx?idx.getX(i+1):i+1],c=remap[idx?idx.getX(i+2):i+2];if(a===b||b===c||a===c)continue;const key=[a,b,c].sort((x,y)=>x-y).join(',');if(seen.has(key))continue;seen.add(key);indices.push(a,b,c)}
 if(indices.length<12||indices.length>= (best.index?.count??best.attributes.position.count))continue;
 const geo=new T.BufferGeometry();for(const [name,attr] of Object.entries(source.attributes)){const arr=new attr.array.constructor(representatives.length*attr.itemSize);representatives.forEach((v,i)=>{for(let k=0;k<attr.itemSize;k++)arr[i*attr.itemSize+k]=attr.array[v*attr.itemSize+k]});geo.setAttribute(name,new T.BufferAttribute(arr,attr.itemSize,attr.normalized))}
 geo.setIndex(indices);geo.computeBoundingBox();geo.computeBoundingSphere();if(best!==source)best.dispose();best=geo;if(indices.length<=target)break;
 }
 levels.set(level,best);return best;
}
export function lodLevel(distance,previous=0){if(previous===0&&distance<17)return 0;if(previous===2&&distance>27)return 2;return distance<15?0:distance<30?1:2}
export function updateLOD(T,mesh,distance){if(mesh.userData.lodOriginal===undefined)mesh.userData.lodOriginal=mesh.geometry;const level=lodLevel(distance,mesh.userData.lodLevel||0);if(mesh.userData.lodLevel===level)return;mesh.geometry=lodGeometry(T,mesh.userData.lodOriginal,level);mesh.userData.lodLevel=level}
