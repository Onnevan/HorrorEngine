// HorrorEngine: optional Rapier rigid bodies. Fixed step, box colliders, opt-in.
export const physicsEligible=d=>['Caja','Mesa','GLB'].includes(d.type)&&!d.terrain&&!['idle','wander','patrol'].includes(d.navMode);
export function physicsInspector(el,d,change){
 if(!physicsEligible(d))return;
 const panel=document.createElement('section');panel.className='matCard';const title=document.createElement('b');title.textContent='Físicas · cuerpo rígido';panel.append(title);
 for(const [key,label,def,min,max,step] of [['physicsDynamic','Activar físicas',false],['physicsMass','Masa (kg)',5,.1,200,.1],['physicsFriction','Fricción',.6,0,1,.05],['physicsBounce','Rebote',.1,0,1,.05],['physicsPush','Empuje del jugador',true]]){
 const row=document.createElement('label'),input=document.createElement('input');row.textContent=label;if(typeof def==='boolean'){input.type='checkbox';input.checked=d[key]??def}else{Object.assign(input,{type:'number',min,max,step,value:d[key]??def})}input.onchange=()=>change(key,input.type==='checkbox'?input.checked:Math.max(min,Math.min(max,Number(input.value)||0)));row.append(input);panel.append(row)}
 const note=document.createElement('small');note.textContent='Experimental: cajas de colisión, suelos planos, máximo 32 cuerpos por escena. Se simula al jugar.';panel.append(note);el.append(panel);
}
const noop={ids:new Set(),tick:()=>false,push:()=>{},impulse:()=>false,snapshot:()=>({}),stats:()=> 'Desactivadas'};
export async function createPhysics(T,{objects,roots,solids,walk,opened,saved={},outside}){
 const candidates=objects.filter(d=>physicsEligible(d)&&d.physicsDynamic&&roots.has(d.id));
 if(!candidates.length)return noop;
 if(outside)return {...noop,stats:()=> 'No disponibles en terreno exterior'};
 let R;try{R=(await import('https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.19.3/rapier.mjs')).default;await R.init()}catch(e){console.warn('Rapier',e);return {...noop,stats:()=> 'Error cargando Rapier'}}
 const world=new R.World({x:0,y:-9.81,z:0});world.timestep=1/60;
 const entries=[],fixed=[],ids=new Set(),q=new T.Quaternion(),v=new T.Vector3(),euler=new T.Euler(),axis=new T.Vector3(0,1,0);
 const valid=d=>[d.x,d.y,d.z,d.w,d.h,d.depth].every(Number.isFinite)&&d.w>0&&d.h>0&&d.depth>0;
 const box=d=>R.ColliderDesc.cuboid(Math.max(.025,d.w/2),Math.max(.025,d.h/2),Math.max(.025,d.depth/2));
 for(const d of candidates.filter(valid).slice(0,32)){
 const root=roots.get(d.id),s=saved[d.id],pos=s?.p||root.position,rot=s?.q||root.quaternion;
 const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(pos.x,pos.y,pos.z).setRotation(rot).setLinearDamping(.25).setAngularDamping(.4).setCcdEnabled(true));
 world.createCollider(box(d).setMass(Math.max(.1,Number(d.physicsMass)||5)).setFriction(d.physicsFriction??.6).setRestitution(d.physicsBounce??.1),body);
 const collision=solids.find(o=>o.id===d.id);if(!collision){world.removeRigidBody(body);continue}
 // Keep the original authored dimensions separate from the moving collision proxy.
 const proxy={...collision};for(let i=0;i<solids.length;i++)if(solids[i].id===d.id)solids[i]=proxy;
 entries.push({d,root,body,proxy,w:d.w,h:d.h,depth:d.depth});ids.add(d.id);
 }
 for(const d of [...solids,...walk]){if(ids.has(d.id)||!valid(d)||['Rampa','Escalera'].includes(d.type))continue;
 q.setFromAxisAngle(axis,(d.rot||0)*Math.PI/180);const col=world.createCollider(box(d).setTranslation(d.x,d.y,d.z).setRotation(q));fixed.push({d,col})}
 let acc=0,changed=false;
 function sync(a){const p=a.body.translation(),r=a.body.rotation();if(!Number.isFinite(p.y))return false;
 v.set(p.x,p.y,p.z);q.set(r.x,r.y,r.z,r.w);const moved=a.root.position.distanceToSquared(v)>1e-8||1-Math.abs(a.root.quaternion.dot(q))>1e-7;
 a.root.position.copy(v);a.root.quaternion.copy(q);const m=new T.Matrix4().makeRotationFromQuaternion(q).elements;
 const b=a.proxy;b.x=p.x;b.y=p.y;b.z=p.z;b.rot=0;b.w=Math.abs(m[0])*a.w+Math.abs(m[4])*a.h+Math.abs(m[8])*a.depth;b.h=Math.abs(m[1])*a.w+Math.abs(m[5])*a.h+Math.abs(m[9])*a.depth;b.depth=Math.abs(m[2])*a.w+Math.abs(m[6])*a.h+Math.abs(m[10])*a.depth;return moved}
 for(const a of entries)sync(a);
 return {ids,tick(dt){acc=Math.min(.05,acc+dt);for(const {d,col} of fixed)col.setEnabled(!opened.has(d.id)&&roots.get(d.id)?.visible!==false);for(const a of entries)a.body.setEnabled(a.root.visible);while(acc>=1/60){world.step();acc-=1/60}changed=false;for(const a of entries)if(a.root.visible)changed=sync(a)||changed;return changed},
 push(x,y,z,dx,dz,radius,height,dt){const len=Math.hypot(dx,dz);if(len<1e-6)return;for(const a of entries){const b=a.proxy;if(!a.root.visible||a.d.physicsPush===false||b.y+b.h/2<=y+.25||b.y-b.h/2>=y+height||Math.abs(x-b.x)>b.w/2+radius||Math.abs(z-b.z)>b.depth/2+radius)continue;const force=20*Math.min(dt,.05);a.body.applyImpulse({x:dx/len*force,y:0,z:dz/len*force},true)}},
 impulse(id,direction,point,strength){const a=entries.find(a=>a.d.id===id);if(!a||!a.root.visible||a.d.physicsPush===false)return false;const impulse={x:direction.x*strength,y:direction.y*strength,z:direction.z*strength};a.body.applyImpulseAtPoint(impulse,{x:point.x,y:point.y,z:point.z},true);return true},
 snapshot(){return Object.fromEntries(entries.map(a=>[a.d.id,{p:(({x,y,z})=>({x,y,z}))(a.body.translation()),q:(({x,y,z,w})=>({x,y,z,w}))(a.body.rotation())}]))},stats(){return entries.length+' cuerpos · '+entries.filter(a=>!a.body.isSleeping()).length+' activos'}}}
