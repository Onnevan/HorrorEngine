import {isOpening,syncOpening} from './architecture-openings.js?v=6565';
import {attachVisual,socketPosition} from './model-assets.js?v=6569';
export const doorTypes={hinge:'Bisagra',slide:'Corredera',flap:'Abatible superior',mechanical:'Mecánica vertical'};
export function doorAssembly(T,root,d,mat){const w=d.w,h=d.h,t=Math.min(.09,Math.max(.035,d.depth*.45)),side=d.doorSide==='right'?1:-1,dir=d.doorDirection==='out'?-1:1,type=d.doorType||'hinge';const frame=new T.MeshStandardMaterial({color:0x51483e,roughness:.75}),metal=new T.MeshStandardMaterial({color:0x9b9380,metalness:.65,roughness:.35});function box(parent,x,y,z,a,b,c,m){const o=new T.Mesh(new T.BoxGeometry(a,b,c),m);o.position.set(x,y,z);parent.add(o);return o}const f=Math.min(.045,w*.05,h*.04);for(const s of [-1,1])box(root,s*(w-f)/2,0,0,f,h,d.depth+.025,frame);box(root,0,(h-f)/2,0,w-2*f,f,d.depth+.025,frame);const pivot=new T.Group();root.add(pivot);const leaf=new T.Group();pivot.add(leaf);const lw=w-2*f-.008,lh=h-f-.015;box(leaf,0,-f/2,0,lw,lh,t,mat);if(type==='hinge'||type==='slide'){for(const z of [-1,1])box(leaf,-side*lw*.38,0,z*(t/2+.025),.10,.035,.05,metal)}if(type==='hinge'){pivot.position.x=side*lw/2;leaf.position.x=-side*lw/2}else if(type==='flap'){pivot.position.y=h/2;leaf.position.y=-h/2}const fallback=leaf.children.slice();attachVisual(d,leaf,fallback,{w:lw,h:lh,depth:t}).then(ok=>{if(!ok||!['hinge','flap'].includes(type))return;const model=leaf.children[leaf.children.length-1],p=socketPosition(model,'SOCKET_HINGE');if(!p)return;model.updateMatrix();p.applyMatrix4(model.matrix);const offset=p.add(leaf.position);if(type==='hinge'){pivot.position.x+=offset.x;pivot.position.z+=offset.z;leaf.position.x-=offset.x;leaf.position.z-=offset.z}else{pivot.position.y+=offset.y;pivot.position.z+=offset.z;leaf.position.y-=offset.y;leaf.position.z-=offset.z}}).catch(console.warn);let amount=0;function pose(v){amount=v;pivot.rotation.set(0,0,0);if(type==='hinge')pivot.rotation.y=side*dir*v*(Number(d.doorAngle)||90)*Math.PI/180;else if(type==='slide')pivot.position.x=side*w*v;else if(type==='flap')pivot.rotation.x=dir*v*Math.PI/2;else pivot.position.y=h*v}pose(d.doorOpen?1:0);return {pose,get amount(){return amount}}}
// A window has a lightweight frame and optional glazed pane. Custom GLBs
// replace the fallback without changing the wall opening.
const windowGlassMaterials=new WeakMap();
export function windowAssembly(T,root,d,mat,{allowAsset=true,isCurrent=()=>true}={}){
 const w=d.w,h=d.h,f=Math.min(.055,w*.12,h*.12),depth=Math.max(.035,d.depth+.018),fallback=[];
 function part(x,y,a,b,c,material){const m=new T.Mesh(new T.BoxGeometry(a,b,c),material);m.position.set(x,y,0);m.userData.windowFallback=true;root.add(m);fallback.push(m);return m}
 for(const s of [-1,1]){part(s*(w-f)/2,0,f,h,depth,mat);part(0,s*(h-f)/2,w-2*f,f,depth,mat)}
 if(d.windowGlass){
  let glass=windowGlassMaterials.get(T);if(!glass){glass=new T.MeshStandardMaterial({color:0xb5c9ca,roughness:.2,metalness:0,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide});windowGlassMaterials.set(T,glass)}
  const pane=part(0,0,w-2*f,h-2*f,.012,glass);pane.userData.windowGlass=true;pane.castShadow=false;pane.receiveShadow=false;
 }
 if(allowAsset)attachVisual(d,root,fallback,{},isCurrent).catch(console.warn);
 return fallback;
}
export function syncDoors(objects){
 const walls=new Map(objects.filter(d=>d.type==='Pared').map(d=>[d.id,d]));let count=0;
 for(const d of objects){if(!isOpening(d))continue;const w=walls.get(d.wallId);if(w)Object.assign(d,syncOpening(d,w));
 if(d.type==='Puerta'){d.doorType??='hinge';d.doorSide??='left';d.doorDirection??='in';d.doorAngle??=90;d.doorSpeed??=1;d.doorOpen??=false}count++;
 }return count;
}
