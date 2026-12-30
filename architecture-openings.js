// Opening coordinates are authoritative in wall-local metres.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),EPS=.001;
export const isOpening=d=>!!d&&['Puerta','Ventana'].includes(d.type);
const level=d=>d.level||'base';
const angle=w=>(w.rot||0)*Math.PI/180;
function local(w,p){const a=angle(w),x=p.x-w.x,z=p.z-w.z;return {u:x*Math.cos(a)-z*Math.sin(a),v:x*Math.sin(a)+z*Math.cos(a)}}
function world(w,u){const a=angle(w);return {x:w.x+u*Math.cos(a),z:w.z-u*Math.sin(a)}}
export function openingOffset(d,w){return Number.isFinite(d.offset)?d.offset:local(w,d).u}
export function syncOpening(d,w){
 const width=Math.min(d.w,w.w),height=Math.min(d.h,w.h),offset=clamp(openingOffset(d,w),-w.w/2+width/2,w.w/2-width/2);
 const bottom=w.y-w.h/2,y=d.type==='Puerta'?bottom+height/2:clamp(Number.isFinite(d.y)?d.y:bottom+1.5,bottom+height/2,bottom+w.h-height/2);
 return {...d,...world(w,offset),w:width,h:height,y,offset,depth:w.depth,rot:w.rot,level:w.level};
}
function verticalOverlap(a,b){return Math.abs(a.y-b.y)<(a.h+b.h)/2-EPS}
function freeSpans(d,w,objects){
 const forbidden=[];
 for(const a of objects){
  if(a.id===d.id||!verticalOverlap(d,a))continue;
  if(isOpening(a)&&a.wallId===w.id){const u=openingOffset(a,w);forbidden.push([u-a.w/2-.025,u+a.w/2+.025]);continue}
  // Keep the opening clear of perpendicular corners and T-junctions,
  // even where the overlapping wall is technically a separate mesh.
  if(a.type!=='Pared'||a.id===w.id||level(a)!==level(w)||Math.abs(Math.cos(angle(a)-angle(w)))>.015)continue;
  const q=local(w,a);if(Math.abs(q.v)>a.w/2+.035||Math.abs(q.u)>w.w/2+.035)continue;
  forbidden.push([q.u-a.depth/2,q.u+a.depth/2]);
 }
 const spans=[],end=w.w/2;let from=-end;
 for(const [l0,r0] of forbidden.sort((a,b)=>a[0]-b[0])){
  const l=Math.max(-end,l0),r=Math.min(end,r0);if(r<=from||l>=end)continue;
  if(l>from)spans.push([from,l]);from=Math.max(from,r);
 }
 if(from<end)spans.push([from,end]);return spans;
}
const nearest=(v,spans)=>spans.reduce((best,s)=>{const u=clamp(v,s[0],s[1]);return !best||Math.abs(v-u)<best.dist?{s,u,dist:Math.abs(v-u)}:best},null);
export function placeOpening(d,w,objects,requested){
 const base=syncOpening({...d,wallId:w.id,offset:requested},w);
 const fits=freeSpans(base,w,objects).filter(s=>s[1]-s[0]>=base.w-EPS).map(s=>[s[0]+base.w/2,s[1]-base.w/2]);
 const best=nearest(requested,fits);if(!best)throw Error('No hay espacio libre para este vano');
 return syncOpening({...base,offset:best.u},w);
}
export function editOpening(objects,d,handle,delta,{snap=true,tolerance=.3,grid=0}={}){
 const wall=objects.find(w=>w.id===d.wallId&&w.type==='Pared');
 if(!wall)throw Error('El vano no tiene una pared asociada');
 if(wall.structure?.locked)throw Error('La pared está bloqueada');
 const base=syncOpening(d,wall),old=base.offset,spans=freeSpans(base,wall,objects);
 const along=delta.x*Math.cos(angle(wall))-delta.z*Math.sin(angle(wall));
 const mark=(u,name)=>({p:world(wall,u),name});
 let next,magnet=null;
 if(handle==='move'){
  const intervals=spans.filter(s=>s[1]-s[0]>=base.w-EPS).map(s=>[s[0]+base.w/2,s[1]-base.w/2]);
  const initial=nearest(old,intervals);if(!initial)throw Error('No hay espacio libre para desplazar el vano');
  const [lo,hi]=initial.s;let wanted=old+along;
  if(snap){
   const candidates=[{u:lo,name:'Límite del vano'},{u:hi,name:'Límite del vano'},...(lo<=0&&hi>=0?[{u:0,name:'Centro de pared'}]:[])];
   const best=candidates.sort((a,b)=>Math.abs(a.u-wanted)-Math.abs(b.u-wanted))[0];
   if(Math.abs(best.u-wanted)<=tolerance){wanted=best.u;magnet=mark(wanted,best.name)}else if(grid)wanted=Math.round(wanted/grid)*grid;
  }
  const u=clamp(wanted,lo,hi);if(Math.abs(u-wanted)>EPS)magnet=mark(u,'Límite del vano');
  next=syncOpening({...base,offset:u},wall);
 }else if(handle==='u-'||handle==='u+'){
  const side=handle==='u+'?1:-1,fixed=old-side*base.w/2,edge=old+side*base.w/2;
  const span=spans.find(s=>fixed>=s[0]-EPS&&fixed<=s[1]+EPS&&edge>=s[0]-EPS&&edge<=s[1]+EPS);
  if(!span)throw Error('El vano está solapado; desplázalo antes de cambiar su ancho');
  const min=Math.min(.25,base.w),lo=side>0?fixed+min:span[0],hi=side>0?span[1]:fixed-min;
  let wanted=edge+along;if(snap){const bound=side>0?hi:lo;if(Math.abs(wanted-bound)<=tolerance)wanted=bound;else if(grid)wanted=Math.round(wanted/grid)*grid}
  const u=clamp(wanted,lo,hi);if(Math.abs(u-wanted)>EPS||Math.abs(u-(side>0?hi:lo))<EPS)magnet=mark(u,'Límite del vano');
  next=syncOpening({...base,w:Math.abs(u-fixed),offset:(u+fixed)/2},wall);
 }else throw Error('Tirador no válido para un vano');
 const changed=['x','z','y','w','h','depth','rot','offset'].some(k=>Math.abs((next[k]||0)-(d[k]||0))>1e-6);
 return {objects:changed?objects.map(a=>a.id===d.id?next:a):objects,changed:changed?[d.id]:[],magnet,skipped:0};
}
