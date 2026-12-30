// Resolve coplanar architecture at mesh generation, not via depth sorting.
// Collision footprints and editable entities are intentionally unchanged.
const EPS=1e-7,PLANE_EPS=.001;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),cross2=(a,b)=>a[0]*b[1]-a[1]*b[0];
const area=p=>p.reduce((n,v,i)=>n+cross2(v,p[(i+1)%p.length]),0)/2;
function clip(poly,a,b,inside){
 const dir=sub(b,a),value=p=>cross2(dir,sub(p,a));
 const out=[];let prev=poly.at(-1),pv=value(prev);
 for(const cur of poly){const cv=value(cur),pin=inside?pv>=-EPS:pv<=EPS,cin=inside?cv>=-EPS:cv<=EPS;
  if(pin!==cin){const t=pv/(pv-cv);out.push(prev.map((v,i)=>v+(cur[i]-v)*t))}
  if(cin)out.push(cur);prev=cur;pv=cv;
 }
 return out.length>=3&&Math.abs(area(out))>EPS?out:[];
}
// Partition a convex polygon into non-overlapping convex remainders.
export function subtractPolygon(subject,cutter){
 if(area(cutter)<0)cutter=[...cutter].reverse();
 let intersection=subject;for(let i=0;i<cutter.length&&intersection.length;i++)intersection=clip(intersection,cutter[i],cutter[(i+1)%cutter.length],true);if(!intersection.length)return [subject];
 let rest=subject;const pieces=[];
 for(let i=0;i<cutter.length&&rest.length;i++){
  const a=cutter[i],b=cutter[(i+1)%cutter.length],outside=clip(rest,a,b,false);
  if(outside.length)pieces.push(outside);
  rest=clip(rest,a,b,true);
 }
 return pieces;
}
const isSlab=d=>['Suelo','Techo'].includes(d.type)&&!d.terrain&&!d.src&&!d.visual?.src&&!d.visual?.assetId;
function transform(d,p){const a=(d.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return [d.x+c*p[0]+s*p[2],d.y+p[1],d.z-s*p[0]+c*p[2]]}
function inverse(d,p){const a=(d.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),q=sub(p,[d.x,d.y,d.z]);return [c*q[0]-s*q[2],q[1],s*q[0]+c*q[2]]}
function rotate(d,n){const a=(d.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return [c*n[0]+s*n[2],n[1],-s*n[0]+c*n[2]]}
function priority(f){
 const vertical=f.normal[1];return [vertical>.9?(f.d.type==='Suelo'?0:1):vertical<-.9?(f.d.type==='Techo'?0:1):0,f.d.w*f.d.depth,String(f.d.id),f.order];
}
function compare(a,b){const x=a.priority,y=b.priority;for(let i=0;i<x.length;i++){if(x[i]===y[i])continue;return x[i]<y[i]?-1:1}return 0}
function visibleOverlap(a,b){return a.bounds.every((r,i)=>Math.min(r[1],b.bounds[i][1])>=Math.max(r[0],b.bounds[i][0])-PLANE_EPS)}
function faceRecord(d,part,g,index,order){
 // BoxGeometry face vertices are [0,2,3,1] around the outward perimeter.
 const ids=[0,2,3,1].map(i=>index*4+i),pos=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
 const normal=[n.getX(ids[0]),n.getY(ids[0]),n.getZ(ids[0])],axis=normal.findIndex(v=>Math.abs(v)>.9),dims=[0,1,2].filter(i=>i!==axis);
 const local=ids.map(i=>[pos.getX(i)+part.x,pos.getY(i),pos.getZ(i)+part.z]),points=local.map(p=>transform(d,p)),worldNormal=rotate(d,normal);
 const polygon=local.map(p=>dims.map(i=>p[i])),uvs=ids.map(i=>[uv.getX(i),uv.getY(i)]);
 const origin=polygon[0],u=sub(polygon[1],origin),v=sub(polygon[3],origin),den=cross2(u,v);
 const tex=p=>{const q=sub(p,origin),s=cross2(q,v)/den,t=cross2(u,q)/den;return uvs[0].map((e,i)=>e+s*(uvs[1][i]-e)+t*(uvs[3][i]-e))};
 return {d,order,axis,dims,normal,worldNormal,plane:dot(worldNormal,points[0]),localPlane:local[0][axis],points,polygon,tex,bounds:[0,1,2].map(i=>[Math.min(...points.map(p=>p[i])),Math.max(...points.map(p=>p[i]))])};
}
// Optional policy excludes slabs explicitly moved/hidden by gameplay logic.
export function staticSlabIds(objects){
 const protectedIds=new Set(),ids=new Set(objects.map(d=>d.id));
 function visit(v){if(typeof v==='string'){if(ids.has(v))protectedIds.add(v)}else if(v&&typeof v==='object')for(const q of Object.values(v))visit(q)}
 for(const d of objects){if(d.logic?.length)protectedIds.add(d.id);visit(d.logic)}
 return new Set(objects.filter(d=>isSlab(d)&&!protectedIds.has(d.id)&&!d.parentId&&!d.physicsDynamic).map(d=>d.id));
}
export function slabGeometries(T,objects,partsFor,box,{include=()=>true,eligible=()=>true}={}){
 const faces=[],output=new Map();
 for(const d of objects){
  if(!isSlab(d)||!include(d))continue;
  output.set(d.id,{position:[],normal:[],uv:[]});let order=0;
  for(const part of partsFor(d,objects)){
   if(part.w<EPS||part.depth<EPS||d.h<EPS)continue;
   const g=box(part.w,d.h,part.depth);
   for(let i=0;i<6;i++)faces.push(faceRecord(d,part,g,i,order++));
   g.dispose();
  }
 }
 // Index faces by orientation and near-coplanar plane bucket. No scan
 // through unrelated walls, storeys or faces when rebuilding a slab.
 const groups=new Map();
 for(const f of faces){f.priority=priority(f);f.eligible=eligible(f.d);f.normalKey=f.worldNormal.map(v=>Math.round(v*10000)).join(',');f.planeBin=Math.floor(f.plane/PLANE_EPS);if(!f.eligible)continue;const key=f.normalKey+':'+f.planeBin;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(f)}
 for(const group of groups.values())group.sort(compare);
 for(const f of faces){
  let pieces=[f.polygon];
  const candidates=f.eligible?[-1,0,1].flatMap(n=>groups.get(f.normalKey+':'+(f.planeBin+n))||[]):[];
  for(const b of candidates){
   if(b.d===f.d||compare(b,f)>=0||dot(f.worldNormal,b.worldNormal)<.999999||Math.abs(f.plane-b.plane)>PLANE_EPS||!visibleOverlap(f,b))continue;
   const cutter=b.points.map(p=>{const q=inverse(f.d,p);return f.dims.map(i=>q[i])});
   pieces=pieces.flatMap(p=>subtractPolygon(p,cutter));if(!pieces.length)break;
  }
  const out=output.get(f.d.id);
  for(const poly of pieces)for(let i=1;i<poly.length-1;i++){
   for(const p of [poly[0],poly[i],poly[i+1]]){const xyz=[0,0,0];xyz[f.axis]=f.localPlane;f.dims.forEach((v,j)=>xyz[v]=p[j]);out.position.push(...xyz);out.normal.push(...f.normal);out.uv.push(...f.tex(p))}
  }
 }
 const result=new Map();for(const [id,a] of output){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a.position,3));g.setAttribute('normal',new T.Float32BufferAttribute(a.normal,3));g.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2));result.set(id,g)}
 return result;
}
