import {resizeArray} from './module-array.js?v=6592';
import {curved,resizeWalls} from './curved-roofs.js?v=6584';
import {arched,rise} from './opening-profiles.js?v=6589';
import {isOpening,editOpening,placeOpening} from './architecture-openings.js?v=6565';
// Planar, transactional architectural edits. Coordinates follow Three's yaw:
// local +X = (cos,-sin), +Z = (sin,cos). No renderer or scene mutation.
const EPS=.055,MIN=.3;
const TYPES=new Set(['Pared','Suelo','Techo','Escalera','Rampa','Cúpula','Bóveda']);
export const editableStructure=d=>!!d&&((d.type==='GLB'&&!!d.moduleArray)||TYPES.has(d.type)||(isOpening(d)&&!!d.wallId))&&!d.terrain&&!d.structure?.locked;
const add=(a,b)=>({x:a.x+b.x,z:a.z+b.z}),sub=(a,b)=>({x:a.x-b.x,z:a.z-b.z}),mul=(a,n)=>({x:a.x*n,z:a.z*n}),dot=(a,b)=>a.x*b.x+a.z*b.z,cross=(a,b)=>a.x*b.z-a.z*b.x,norm=a=>Math.hypot(a.x,a.z),distance=(a,b)=>norm(sub(a,b)),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const center=d=>({x:d.x,z:d.z}),level=d=>d.level||'base',isWall=d=>d.type==='Pared',isSlab=d=>['Suelo','Techo'].includes(d.type),isStair=d=>['Escalera','Rampa'].includes(d.type);
const axes=d=>{const a=(d.rot||0)*Math.PI/180;return {u:{x:Math.cos(a),z:-Math.sin(a)},v:{x:Math.sin(a),z:Math.cos(a)}}};
export function worldPoint(d,u=0,v=0){const a=axes(d);return add(center(d),add(mul(a.u,u),mul(a.v,v)))}
export function localPoint(d,p){const a=axes(d),v=sub(p,center(d));return {u:dot(v,a.u),v:dot(v,a.v)}}
export function wallEnds(d){return [worldPoint(d,-d.w/2),worldPoint(d,d.w/2)]}
export function corners(d){return [worldPoint(d,-d.w/2,-d.depth/2),worldPoint(d,d.w/2,-d.depth/2),worldPoint(d,d.w/2,d.depth/2),worldPoint(d,-d.w/2,d.depth/2)]}
function segments(d){if(isWall(d))return [wallEnds(d)];const c=corners(d);return c.map((p,i)=>[p,c[(i+1)%4]])}
function closest(p,a,b){const v=sub(b,a),n=dot(v,v),t=n?clamp(dot(sub(p,a),v)/n,0,1):0;return add(a,mul(v,t))}
function lineIntersection(a,dir,b,c){const v=sub(c,b),det=cross(dir,v);if(Math.abs(det)<1e-8)return null;const t=cross(sub(b,a),v)/det,q=add(a,mul(dir,t));return distance(q,closest(q,b,c))<EPS?q:null}
function fromEnds(d,a,b){
 const vector=sub(b,a),w=norm(vector);if(w<MIN-1e-7)throw Error('La pared quedaría demasiado corta');
 const angle=Math.atan2(-vector.z,vector.x)*180/Math.PI,rot=angle+360*Math.round(((d.rot||0)-angle)/360);
 return {...d,x:(a.x+b.x)/2,z:(a.z+b.z)/2,w,rot};
}
function sameFootprint(a,b){return corners(a).every(p=>corners(b).some(q=>distance(p,q)<EPS))}
function neighbor(a,b){
 if(a.id===b.id||!TYPES.has(b.type)||b.terrain)return false;
 if(level(a)===level(b)){
  // Don't couple stacked walls on the same nominal level.
  if(isWall(a)&&isWall(b))return Math.min(a.y+a.h/2,b.y+b.h/2)-Math.max(a.y-a.h/2,b.y-b.h/2)>.05;
  return true;
 }
 return isStair(a)&&isSlab(b)&&a.targetLevel===level(b)||isStair(b)&&isSlab(a)&&b.targetLevel===level(a);
}
function pick(p,candidates,tolerance){
 let best=null,dist=tolerance+1e-8;for(const c of candidates){const n=distance(p,c.p);if(n<dist){dist=n;best=c}}return best;
}
function changeEdge(d,axis,side,coordinate){
 const dim=axis==='u'?'w':'depth',a=axes(d)[axis],old=d[dim]/2*side,minimum=axis==='v'&&isWall(d)?.05:MIN;
 const displacement=Math.max(minimum-d[dim],(coordinate-old)*side)*side;
 const p=add(center(d),mul(a,displacement/2));
 return {...d,...p,[dim]:d[dim]+displacement*side};
}
function boundsFor(d,axis,side){
 const p=axis==='u'?worldPoint(d,side*d.w/2):worldPoint(d,0,side*d.depth/2),tangent=axis==='u'?'v':'u',h=axis==='u'?d.depth/2:d.w/2;
 return [add(p,mul(axes(d)[tangent],-h)),add(p,mul(axes(d)[tangent],h))];
}
function edgeSnap(d,axis,side,coordinate,others,tol){
 const tang=axis==='u'?'v':'u',half=axis==='u'?d.depth/2:d.w/2;let best=null;
 for(const v of others)for(const [a,b] of segments(v)){
  const p=localPoint(d,a),q=localPoint(d,b);
  if(Math.abs(p[axis]-q[axis])>.015||Math.max(p[tang],q[tang])<-half-tol||Math.min(p[tang],q[tang])>half+tol)continue;
  const c=(p[axis]+q[axis])/2,dist=Math.abs(c-coordinate);
  if(dist<=tol&&(!best||dist<best.dist))best={coordinate:c,dist,p:closest(axis==='u'?worldPoint(d,c,0):worldPoint(d,0,c),a,b),name:v.name||v.type};
 }
 return best;
}
function relocateOpening(d,old,newWall){
 const a=wallEnds(old),b=wallEnds(newWall);
 if(d.w>newWall.w+.00001)throw Error('La pared no admite el ancho de '+(d.name||d.type));
 const oldOffset=d.offset??localPoint(old,center(d)).u;
 let offset=oldOffset;
 if(distance(a[0],b[0])<EPS)offset=oldOffset+old.w/2-newWall.w/2;
 else if(distance(a[1],b[1])<EPS)offset=oldOffset-old.w/2+newWall.w/2;
 else if(Math.abs(old.w-newWall.w)>EPS)offset=oldOffset/old.w*newWall.w;
 offset=clamp(offset,-newWall.w/2+d.w/2,newWall.w/2-d.w/2);
 const p=worldPoint(newWall,offset);
 return {...d,...p,offset,depth:newWall.depth,rot:newWall.rot,level:newWall.level};
}
function mapOnWall(old,next,p,handle){
 const q=localPoint(old,p);if(Math.abs(q.v)>EPS||Math.abs(q.u)>old.w/2+EPS)return null;
 if(Math.abs(q.u+old.w/2)<EPS)return worldPoint(next,-next.w/2);
 if(Math.abs(q.u-old.w/2)<EPS)return worldPoint(next,next.w/2);
 // On a length edit, leave interior junctions at their distance from
 // the stationary end, rather than stretching them with the wall.
 let u=q.u;
 if(handle==='u+')u=q.u+old.w/2-next.w/2;
 else if(handle==='u-')u=q.u-old.w/2+next.w/2;
 return worldPoint(next,clamp(u,-next.w/2,next.w/2));
}
function mapBoundary(old,next,p,handle){
 const q=localPoint(old,p);
 if(Math.abs(q.u)>old.w/2+EPS||Math.abs(q.v)>old.depth/2+EPS||Math.min(Math.abs(Math.abs(q.u)-old.w/2),Math.abs(Math.abs(q.v)-old.depth/2))>EPS)return null;
 if(handle==='move')return worldPoint(next,q.u,q.v);
 const a=handle[0],side=handle.endsWith('+')?1:-1,dim=a==='u'?'w':'depth';
 const shift=localPoint(old,center(next))[a],original=q[a],n={...q};
 n[a]=Math.abs(original-side*old[dim]/2)<EPS?side*next[dim]/2:clamp(original-shift,-next[dim]/2,next[dim]/2);
 return worldPoint(next,n.u,n.v);
}
function moved(a,b){return ['x','z','w','depth','rot','offset'].some(k=>Math.abs((a[k]||0)-(b[k]||0))>1e-6)}
function scaleRoof(before,next,ratio){
 const h=before.h*ratio;
 if(Math.min(before.w*ratio,before.depth*ratio)<MIN||h<.1)throw Error('Cubierta demasiado pequeña');
 return {...next,w:before.w*ratio,depth:before.depth*ratio,h,y:before.y+(h-before.h)/2,shellThickness:(before.shellThickness??.15)*ratio};
}
// Window grips operate in wall-local height, preserving the opposite reference.
function windowHeight(objects,d,key,dy,{snap,grid}){
 const wall=objects.find(o=>o.id===d.wallId&&o.type==='Pared');
 if(!wall||wall.structure?.locked||!Number.isFinite(dy))throw Error('Comprueba la pared y su bloqueo');
 const bottom=d.y-d.h/2,top=bottom+d.h,arc=arched(d)?rise(d):0,spring=top-arc;
 const minStraight=Math.max(.1,arc/9),floor=wall.y-wall.h/2,ceiling=floor+wall.h;
 let lo=floor,hi=ceiling;
 for(const o of objects){
  if(o.id===d.id||o.wallId!==wall.id||!isOpening(o)||Math.abs(o.offset-d.offset)>=(o.w+d.w)/2+.025)continue;
  if(o.y>=top)hi=Math.min(hi,o.y-o.h/2-.025);
  if(o.y<=bottom)lo=Math.max(lo,o.y+o.h/2+.025);
 }
 const limit=(v,min,max)=>Math.max(min,Math.min(v,max));
 const target=v=>snap&&grid?Math.round(v/grid)*grid:v;
 const next={...d};let a=bottom,b=top;
 if(key==='sill'&&d.type==='Puerta')throw Error('La puerta permanece apoyada en el suelo');
 if(key==='sill')a=limit(target(bottom+dy),Math.min(lo,bottom),spring-minStraight);
 else if(key==='height')b=limit(target(spring+dy)+arc,bottom+minStraight+arc,Math.max(hi,top));
 else if(key==='crown'&&arc){
  const half=d.w/2;
  const [min,max]=d.openingProfile==='pointed'?[1.05,2.4]:d.openingProfile==='segment'?[.2,.95]:[.25,2];
  const high=Math.min(hi-spring,half*max,9*(spring-bottom));
  const r=limit(target(top+dy)-spring,Math.min(arc,min*half),Math.max(arc,high));
  b=spring+r;
  if(d.openingProfile==='round'&&Math.abs(r-arc)>.00001)next.openingProfile='ellipse';
  next.archRatio=r/half;
 }else throw Error('Selecciona un vano con arco');
 if(Math.abs(a-bottom)+Math.abs(b-top)<.00001)return {objects,changed:[],skipped:0};
 next.y=(a+b)/2;next.h=b-a;
 if(arc&&key!=='crown'&&Math.abs(rise(next)-arc)>.00001){
  if(next.openingProfile==='round')next.openingProfile='ellipse';
  next.archRatio=arc/(next.w/2);
 }
 const checked=placeOpening(next,wall,objects,d.offset);
 if(Math.abs(checked.offset-d.offset)>.0001||Math.abs(checked.h-next.h)>.0001)throw Error('No hay espacio libre para esta altura');
 return {objects:objects.map(o=>o.id===d.id?checked:o),changed:[d.id],skipped:0};
}
function heightEdit(objects,before,dy,{snap,grid,tol,proportional,ids}){
 if(!Number.isFinite(dy)||!(isWall(before)||curved(before)))throw Error('Altura no válida');
 const selected=new Set(isWall(before)?[before.id,...ids]:[before.id]);
 const group=objects.filter(o=>selected.has(o.id));
 if(group.some(o=>!editableStructure(o)||o.type!==before.type))throw Error('Selecciona solo muros desbloqueados');
 const base=before.y-before.h/2;
 let height=before.h+dy,magnet=null;
 if(snap){
  let min=Math.min(tol,.2);
  for(const d of objects){
   if(selected.has(d.id)||level(d)!==level(before)||!(isWall(d)||curved(d)||isSlab(d)))continue;
   const top=d.y+(d.type==='Techo'?-1:1)*d.h/2,dist=Math.abs(top-base-height);
   if(dist<min&&top>base+.1){min=dist;magnet={p:center(before),name:d.name||d.type,h:top-base}}
  }
  if(magnet)height=magnet.h;
  else if(grid)height=Math.round(height/grid)*grid;
 }
 height=Math.max(.1,height);
 const delta=height-before.h;
 if(Math.abs(delta)<1e-6)return {objects,changed:[],magnet,skipped:0};
 const changes=new Map();
 for(const d of group){
  const h=d.h+delta;
  if(isWall(d))resizeWalls(objects,[d],h);
  let next={...d,h,y:d.y+delta/2};
  if(curved(d)&&proportional)next=scaleRoof(d,next,h/d.h);
  else if(curved(d)&&h<(d.shellThickness??.15)/.9)throw Error('Reduce primero el grosor de la cubierta');
  changes.set(d.id,next);
 }
 return {objects:objects.map(o=>changes.get(o.id)||o),changed:[...changes.keys()],magnet,skipped:0};
}
export function editArchitecture(objects,id,handle,delta,{snap=true,connected=true,tolerance=.3,grid=0,proportional=false,ids=[]}={}){
 const before=objects.find(d=>d.id===id);if(!editableStructure(before))throw Error('Selecciona una estructura que no esté bloqueada');
 if(before.moduleArray){
  let next;
  if(handle==='move')next={...before,...add(center(before),delta)};
  else {
   const axis=handle[0],amount=dot(delta,axes(before)[axis]);
   const {moduleArray,shift}=resizeArray(before,handle,amount);
   next={...before,moduleArray,...add(center(before),mul(axes(before)[axis],shift))};
  }
  return {objects:objects.map(o=>o===before?next:o),changed:[id]};
 }
 // A barrel vault has two independent spring points and a longitudinal span.
 if(before.type==='Bóveda')proportional=false;
 if(isOpening(before)&&['height','sill','crown'].includes(handle))return windowHeight(objects,before,handle,delta.y,{snap,grid});
 if(handle==='height')return heightEdit(objects,before,delta.y,{snap,grid,tol:tolerance,proportional,ids});
 if(!Number.isFinite(delta.x)||!Number.isFinite(delta.z))throw Error('Desplazamiento no válido');
 if(isOpening(before))return editOpening(objects,before,handle,delta,{snap,tolerance,grid});
 const tol=clamp(tolerance,.03,.8),others=objects.filter(d=>neighbor(before,d)&&!(connected&&isSlab(before)&&isSlab(d)&&d.type!==before.type&&sameFootprint(before,d)));
 const axes0=axes(before);let next={...before},magnet=null;
 if(handle==='move'){
  next.x+=delta.x;next.z+=delta.z;
  if(snap){
   const points=isWall(next)?wallEnds(next):corners(next);let best=null,cornerBest=null;
   for(const p of points)for(const v of others)for(const [a,b] of segments(v)){
    const q=closest(p,a,b),d=distance(p,q);
    if(d<=tol&&(!best||d<best.dist))best={p:q,shift:sub(q,p),dist:d,name:v.name||v.type};
    for(const corner of [a,b]){const n=distance(p,corner);if(n<=tol&&(!cornerBest||n<cornerBest.dist))cornerBest={p:corner,shift:sub(corner,p),dist:n,name:v.name||v.type}}
   }
   best=cornerBest||best;
   if(best){Object.assign(next,add(center(next),best.shift));magnet=best}
   else if(grid){next.x=Math.round(next.x/grid)*grid;next.z=Math.round(next.z/grid)*grid}
  }
 }else{
  const side=handle.endsWith('+')?1:-1,axis=handle[0];if(!['u','v'].includes(axis))throw Error('Tirador no válido');
  if(before.type==='Bóveda'&&axis==='u'){
   const [a,b]=wallEnds(before),fixed=side===1?a:b;
   let target=add(side===1?b:a,delta);
   if(snap){
    const supports=[],lines=[];
    for(const o of objects){
     if(o.id===id||level(o)!==level(before)||o.terrain)continue;
     const name=o.name||o.type;
     if(isWall(o)){
      const [p,q]=wallEnds(o);
      supports.push({p,name},{p:q,name});
      lines.push({p:closest(target,p,q),name});
     }else if(['Caja','Pilar','Columna','GLB','Objeto'].includes(o.type)){
      supports.push({p:center(o),name});
     }
    }
    magnet=pick(target,supports,tol)||pick(target,lines,tol);
    if(magnet)target=magnet.p;
    else if(grid)target={x:Math.round(target.x/grid)*grid,z:Math.round(target.z/grid)*grid};
   }
   if(distance(fixed,target)<Math.max(MIN,2*(before.shellThickness??.15)/.9)-1e-7)throw Error('Los apoyos están demasiado cerca');
   next=side===1?fromEnds(before,fixed,target):fromEnds(before,target,fixed);
  }else if(isWall(before)&&axis==='u'){
   const [a,b]=wallEnds(before),fixed=side===1?a:b,p=side===1?b:a;
   let target=add(p,delta);
   const v=sub(target,fixed),axisDirection=mul(axes0.u,side),along=dot(v,axisDirection),off=norm(sub(v,mul(axisDirection,along)));
   const aligned=off<=tol*.7;if(aligned)target=add(fixed,mul(axisDirection,Math.max(MIN,along)));
   if(snap){
    const candidates=[];for(const d of others)for(const [q,r] of segments(d)){
     const name=d.name||d.type;
     // Exact centre-line intersection maintains perpendicular corners/T joints.
     if(aligned){const inter=lineIntersection(fixed,axisDirection,q,r);if(inter)candidates.push({p:inter,name})}
     candidates.push({p:q,name,corner:true},{p:r,name,corner:true},{p:closest(target,q,r),name});
    }
    const good=candidates.filter(c=>dot(sub(c.p,fixed),axisDirection)>MIN-1e-6);
    let best=pick(target,good.filter(c=>c.corner),tol)||pick(target,good,tol);
    if(aligned){const axisCandidates=good.filter(c=>Math.abs(cross(sub(c.p,fixed),axisDirection))<.001);best=pick(target,axisCandidates.filter(c=>c.corner),tol)||pick(target,axisCandidates,tol)||best}
    if(best){target=best.p;magnet=best}
    else if(grid&&aligned)target=add(fixed,mul(axisDirection,Math.max(MIN,Math.round(distance(target,fixed)/grid)*grid)));
   }
   if(dot(sub(target,fixed),axisDirection)<MIN)target=add(fixed,mul(axisDirection,MIN));
   next=side===1?fromEnds(before,fixed,target):fromEnds(before,target,fixed);
  }else{
   const dim=axis==='u'?'w':'depth',coordinate=side*before[dim]/2+dot(delta,axes0[axis]);
   let value=coordinate;
   if(snap){const hit=edgeSnap(before,axis,side,coordinate,others,tol);if(hit){value=hit.coordinate;magnet=hit}else if(grid)value=Math.round(coordinate/grid)*grid}
   next=changeEdge(before,axis,side,value);
   if(curved(before)){
    if(proportional)next=scaleRoof(before,next,next[dim]/before[dim]);
    else if(next[dim]/2<(before.shellThickness??.15)/.9)throw Error('Reduce primero el grosor de la cubierta');
   }
  }
 }
 if(!moved(before,next))return {objects,changed:[],magnet,skipped:0};
 const changes=new Map([[id,next]]);let skipped=0;
 function set(d,value){if(!moved(d,value))return;if(d.structure?.locked){skipped++;return}changes.set(d.id,value)}
 if(connected){
  // Stretch only endpoints already attached to the edited perimeter. No
  // global deformation or cascading to unrelated rooms.
  if(isWall(before)||isSlab(before)){
   const fn=isWall(before)?mapOnWall:mapBoundary;
   for(const d of objects.filter(v=>v.id!==id&&isWall(v)&&neighbor(before,v))){
    const [a,b]=wallEnds(d),p=fn(before,next,a,handle)||a,q=fn(before,next,b,handle)||b;
    if(distance(a,p)>1e-6||distance(b,q)>1e-6){if(d.structure?.locked){skipped++;continue}if(dot(sub(q,p),sub(b,a))<=0)throw Error("La conexión quedaría invertida");set(d,fromEnds(d,p,q))}
   }
  }
  if(isSlab(before)){
   for(const d of objects.filter(v=>v.id!==id&&isSlab(v)&&v.type!==before.type&&level(v)===level(before)&&!v.terrain&&sameFootprint(before,v))){
    const parallel=Math.abs(dot(axes(d).u,axes0.u))>.999;
    set(d,{...d,x:next.x,z:next.z,w:parallel?next.w:next.depth,depth:parallel?next.depth:next.w});
   }
  }
  if(isWall(before)&&Math.abs(dot(axes0.u,axes(next).u))>.99999){
   const [a,b]=wallEnds(before);
   for(const d of objects.filter(v=>isSlab(v)&&level(v)===level(before)&&!v.terrain)){
    for(const axis of ['u','v'])for(const side of [-1,1]){
     const [p,q]=boundsFor(d,axis,side);
     if(distance(a,closest(a,p,q))>EPS||distance(b,closest(b,p,q))>EPS)continue;
     const coord=localPoint(d,center(next))[axis];
     set(d,changeEdge(d,axis,side,coord));
    }
   }
  }
 }
 for(const d of objects){
  if(!['Puerta','Ventana'].includes(d.type)||!changes.has(d.wallId))continue;
  const old=objects.find(v=>v.id===d.wallId),w=changes.get(d.wallId);
  const updated=relocateOpening(d,old,w);
  if(d.structure?.locked&&moved(d,updated))throw Error('El vano '+(d.name||d.id)+' está bloqueado');
  set(d,updated);
 }
 // Reject newly overlapping openings instead of squeezing them together.
 for(const w of changes.values())if(isWall(w)){
  const openings=objects.filter(d=>d.wallId===w.id).map(d=>changes.get(d.id)||d);
  for(let i=0;i<openings.length;i++)for(let j=i+1;j<openings.length;j++){
   const a=openings[i],b=openings[j],oldA=objects.find(d=>d.id===a.id),oldB=objects.find(d=>d.id===b.id);
   if(Math.abs(a.y-b.y)<(a.h+b.h)/2-.001&&Math.abs(a.offset-b.offset)<(a.w+b.w)/2-.001&&Math.abs((oldA.offset||0)-(oldB.offset||0))>=(oldA.w+oldB.w)/2-.001)throw Error('Los vanos se solaparían');
  }
 }
 return {objects:objects.map(d=>changes.get(d.id)||d),changed:[...changes.keys()],magnet,skipped};
}
