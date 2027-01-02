// Static collision-only primitives and automatic walk surfaces from baked model proxies.
// Logical roots remain visible to physics and navigation; no runtime mesh is needed.
import {floorParts,wallParts,connection} from './architecture.js?v=5';
import {arched,contour} from './opening-profiles.js?v=6589';
import {runtimeCollider,hasTilt,worldBox} from './entity-transform.js?v=6567';
const types=new Set(['Suelo','Techo','Pared','Caja','Rampa','Escalera']);
export const collisionOnlyEligible=d=>!!d&&!d.terrain&&types.has(d.type);
export const collisionOnly=d=>collisionOnlyEligible(d)&&d.collisionOnly===true;
function part(d,x,y,z,w,h,depth){
 return {...d,...worldBox(d,{x,y,z,w,h,depth})};
}
export function localCollisionParts(d,objects){
 if(['Suelo','Techo'].includes(d.type))return floorParts(d,objects).map(p=>({...p,y:0,h:d.h}));
 if(d.type==='Pared'){
  const parts=wallParts(d,objects).map(p=>({...p,z:0,depth:d.depth}));
  for(const opening of objects){
   if(opening.wallId!==d.id||!arched(opening))continue;
   const arc=contour(opening),top=opening.h/2;
   for(let i=0;i<arc.length-1;i+=3){
    const [x,y]=arc[i],[X,Y]=arc[Math.min(i+3,arc.length-1)],h=top-(y+Y)/2;
    if(h>.001)parts.push({x:opening.offset+(x+X)/2,y:opening.y-d.y+top-h/2,z:0,w:X-x,h,depth:d.depth});
   }
  }
  return parts;
 }
 return [{x:0,y:0,z:0,w:d.w,h:d.h,depth:d.depth}];
}
export function collisionOnlyPlan(d,objects){
 const walk=[],solids=[];
 if(!collisionOnly(d)||d.colliderShape==='none')return {walk,solids};
 if(connection(d))walk.push(d);
 else if(d.type==='Caja')solids.push(runtimeCollider(d));
 else {
  for(const p of localCollisionParts(d,objects)){
   const q=part(d,p.x,p.y,p.z,p.w,p.h,p.depth);
   (d.type==='Suelo'?walk:solids).push(q);
  }
 }
 return {walk,solids};
}
// Only broad upright proxy tops are candidate walk surfaces. Existing nav
// clearance/obstacle/step tests still reject blocked and disconnected areas.
export function modelWalkCandidates(d,boxes){
 if(!d.navFromModel||hasTilt(d)||d.physicsDynamic||d.navMode&&d.navMode!=='off')return [];
 const min=Math.max(.15,Math.min(3,Number(d.navMinWidth)||.3));
 return boxes.filter(b=>Number.isFinite(b.y+b.h/2)&&b.h>0&&b.w>=min-.0001&&b.depth>=min-.0001);
}
export function markModelWalk(d,boxes){
 const candidates=new Set(modelWalkCandidates(d,boxes));
 return boxes.map(b=>candidates.has(b)?{...b,navSurface:true}:b);
}
