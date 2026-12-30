// Three uses Y up; retain the historic rot field for yaw and add X/Z
// for freely orientable props. Structural elements remain upright.
const rad=Math.PI/180,deg=180/Math.PI;
const propTypes=new Set(['GLB','Caja','Mesa','Objeto','Imagen']);
const number=v=>Number.isFinite(Number(v))?Number(v):0;
export const freeRotation=d=>!!d&&propTypes.has(d.type)&&!d.wallId&&!d.terrain&&!d.groundNormal&&(!d.navMode||d.navMode==='off');
export const hasTilt=d=>freeRotation(d)&&(Math.abs(number(d.rotX))>1e-6||Math.abs(number(d.rotZ))>1e-6);
export function entityEuler(T,d){return new T.Euler(freeRotation(d)?number(d.rotX)*rad:0,number(d.rot)*rad,freeRotation(d)?number(d.rotZ)*rad:0,'YXZ')}
export function entityQuaternion(T,d){return new T.Quaternion().setFromEuler(entityEuler(T,d))}
export function applyEntityRotation(root,d){root.rotation.set(freeRotation(d)?number(d.rotX)*rad:0,number(d.rot)*rad,freeRotation(d)?number(d.rotZ)*rad:0,'YXZ')}
export function saveEntityRotation(T,d,q){
 if(!freeRotation(d)){
  const v=new T.Vector3(0,0,1).applyQuaternion(q);d.rot=Math.atan2(v.x,v.z)*deg;return d;
 }
 const e=new T.Euler().setFromQuaternion(q,'YXZ'),clean=v=>Math.abs(v)<1e-7?0:v*deg;
 d.rot=clean(e.y);d.rotX=clean(e.x);d.rotZ=clean(e.z);return d;
}
// Existing player/nav collision queries are upright. Use conservative
// yaw-aligned bounds of the tilted local box instead of a wrong upright box.
export function worldBox(d,b){
 const yaw=number(d.rot)*rad,c=Math.cos(yaw),s=Math.sin(yaw);
 if(!hasTilt(d))return {...b,x:d.x+b.x*c+b.z*s,z:d.z-b.x*s+b.z*c,y:d.y+b.y};
 const x=number(d.rotX)*rad,z=number(d.rotZ)*rad,cx=Math.cos(x),sx=Math.sin(x),cz=Math.cos(z),sz=Math.sin(z);
 // R_y(yaw) * R_x(pitch) * R_z(roll); first compute in yaw-local frame.
 const m=[cz,-sz,0,cx*sz,cx*cz,-sx,sx*sz,sx*cz,cx];
 const u=m[0]*b.x+m[1]*b.y+m[2]*b.z,v=m[3]*b.x+m[4]*b.y+m[5]*b.z,k=m[6]*b.x+m[7]*b.y+m[8]*b.z;
 const dims=[b.w,b.h,b.depth],extent=i=>Math.max(.001,dims.reduce((n,a,j)=>n+Math.abs(m[i*3+j])*a,0));
 return {...b,x:d.x+c*u+s*k,y:d.y+v,z:d.z-s*u+c*k,w:extent(0),h:extent(1),depth:extent(2)};
}
export function runtimeCollider(d){
 if(!hasTilt(d)||d.colliderShape==='none')return d;
 const cp=d.colliderProfile,mw=d.colliderModelW??d.w,md=d.colliderModelD??d.depth,h=cp?cp.h*d.h:d.colliderHeight>0?d.colliderHeight:d.h;
 const radius=cp?cp.r*Math.max(mw,md):d.colliderRadius>0?d.colliderRadius:null;
 const round=['sphere','cylinder','cone'].includes(d.colliderShape),w=cp?cp.w*mw:d.w*(d.colliderScale??1),depth=cp?cp.d*md:d.depth*(d.colliderScale??1),diameter=round?2*(radius??Math.max(w,depth)/2):null;
 const b=worldBox(d,{x:cp?cp.x*mw:0,y:cp?cp.y*d.h:-d.h/2+h/2+(d.colliderOffsetY||0),z:cp?cp.z*md:0,w:diameter??w,h,depth:diameter??depth});
 const out={...d,...b,rotX:0,rotZ:0,colliderShape:'box'};
 for(const k of ['colliderProfile','colliderHeight','colliderOffsetY','colliderRadius','colliderScale','colliderModelW','colliderModelD'])delete out[k];
 return out;
}
