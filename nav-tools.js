import {nightNurse} from './night-nurse.js?v=611';
import * as T from 'three';
export function navMarker(d){
 if(d.type==='Enfermera')return nightNurse(d);
 const g=new T.Group();
 if(d.type==='NavPoint'){
  const pin=new T.Mesh(new T.ConeGeometry(.18,.34,8),new T.MeshBasicMaterial({color:0x42eabf}));
  pin.rotation.x=Math.PI;g.add(pin);
 }else{
  const body=new T.Mesh(new T.CapsuleGeometry(.22,.56,4,10),new T.MeshStandardMaterial({color:d.color}));
  body.scale.set(d.w/.44,d.h,d.depth/.44);g.add(body);g.userData.navBase=d.h/2;
  const nose=new T.Mesh(new T.BoxGeometry(.14,.08,.08),new T.MeshBasicMaterial({color:0xffffff}));
  nose.position.set(0,.27*d.h,d.depth/2);g.add(nose);
 }
 return g;
}
export function navInspector(el,d,change,src,clips){
 const point=d.type==='NavPoint';
 const card=document.createElement('section');card.className='matCard';
 const header=document.createElement('b');header.textContent=point?'Punto de navegación':'IA y navegación';card.append(header);el.append(card);
 function row(label,input,k){
  const l=document.createElement('label');l.textContent=label;l.append(input);card.append(l);
  input.dataset.nav=k;
  input.onchange=()=>change(k,input.type==='number'?Math.min(+input.max,Math.max(+input.min,+input.value)):input.value);
 }
 function number(k,label,def,min,max,step=.1){
  const input=document.createElement('input');Object.assign(input,{type:'number',min,max,step,value:d[k]??def});row(label,input,k);
 }
 function select(k,label,options,def){
  const input=document.createElement('select');
  for(const [key,name] of options)input.add(new Option(name,key));
  input.value=d[k]??def;row(label,input,k);
 }
 if(point){
  number('navGroup','Ruta',1,1,999,1);
  number('navOrder','Orden',1,1,9999,1);
  number('navWait','Pausa (s)',1,0,120);
  return;
 }
 const mode=d.navMode??(d.type==='Personaje'?'wander':'off');
 select('navMode','Conducta',[...(d.type==='GLB'?[['off','Objeto estático']]:[]),['idle','Quieto'],['wander','Deambular'],['patrol','Patrullar']],mode);
 if(mode==='off')return;
 const senses=document.createElement('b');senses.textContent='Percepción · independiente de la conducta';card.append(senses);
 number('visionRange','Visión (m) · 0 desactiva',12,0,80);
 number('visionFov','Campo visual (°)',110,10,360,5);
 number('visionHeight','Altura ojos desde suelo (m) · -1 automática',-1,-1,8,.05);
 number('hearing','Oído (m) · 0 desactiva',5,0,30);
 const note=document.createElement('small');note.textContent='Detecta incluso en reposo o durante una animación. Altura automática: usa el hueso Head si existe.';card.append(note);
 const behaviour=document.createElement('b');behaviour.textContent='Reacción y movimiento';card.append(behaviour);
 number('listenInterval','Escuchar cada (s) · 0 desactiva',d.type==='Enfermera'?9:0,0,180);
 number('listenSeconds','Duración (s)',3.4,.5,60);
 select('hostile','Hostilidad',[['no','Pasivo'],['yes','Enemigo letal']],'no');number('chaseMultiplier','Velocidad persecución ×',2,1,5,.1);number('searchSeconds','Buscar tras perder jugador (s)',6,0,60,.5);number('attackRange','Alcance ataque (m)',1.2,.2,5,.05);number('attackDelay','Impacto del ataque (s)',.65,0,10,.05);
 number('fear','Miedo (%)',50,0,100,1);
 number('aggression','Agresividad (%)',50,0,100,1);
 number('curiosity','Curiosidad (%)',50,0,100,1);
 if(mode==='patrol')number('navGroup','Ruta',1,1,999,1);
 if(mode==='wander'){
  number('navRange','Radio (m)',6,.5,80);
  number('navWait','Pausa (s)',1,0,120);
 }
 number('navSpeed','Velocidad (m/s)',1.25,.1,8,.05);
 number('navClearance','Radio de navegación (m)',Math.max(.15,Math.min(.45,Math.min(d.w,d.depth)*.45)),.08,3,.01);number('navRadius','Radio collider (m)',Math.max(.15,Math.min(d.w,d.depth)*.45),.08,3,.01);select('navSupportMode','Apoyo de pies',[['auto','Automático · base del modelo'],['manual','Manual · origen sobre suelo']],'auto');
 if(d.navSupportMode==='manual')number('navFootOffset','Origen sobre suelo (m)',d.h/2,-3,5,.01);
 number('navGroundReach','Buscar suelo hacia abajo (m)',1.5,0,5,.05);
 number('navColliderY','Desplazamiento vertical del collider (m)',0,-3,3,.01);
 const feet=document.createElement('button');feet.textContent='Ajustar pies al suelo';feet.onclick=()=>change('navFeet',true);card.append(feet);
 select('navCollisionMode','Colisión física',[['circle','Circular (estable)'],['box','Volumétrica (experimental)']],'circle');number('navBodyWidth','Anchura física (m)',(d.navRadius??.24)*2,.08,12,.01);number('navBodyDepth','Longitud física (m)',(d.navRadius??.24)*2,.08,12,.01);number('navCenterX','Centro collider X (m)',0,-5,5,.01);number('navCenterZ','Centro collider Z (m)',0,-5,5,.01);number('navVisualOffset','Desplazamiento visual Y (m)',0,-3,3,.01);const auto=document.createElement('button');auto.textContent='Ajustar collider a dimensiones';auto.onclick=()=>change('navAuto',true);card.append(auto);
 number('navHeight','Altura de navegación (m)',Math.min(1.75,d.h),.2,4,.05);
 number('navAcceleration','Aceleración (m/s²)',3,.1,20,.1);number('navBraking','Frenado (m/s²)',4,.1,20,.1);number('navTurnSpeed','Velocidad giro (°/s)',180,15,720,5);number('navPivotX','Pivote X (m)',d.navCenterX??0,-10,10,.01);number('navPivotZ','Pivote Z (m)',d.navCenterZ??0,-10,10,.01);number('navOffset','Ajuste frontal (°)',0,-180,180,1);
 if(src)clips(src).then(list=>{
  if(!card.isConnected||!list.length)return;
  const options=[['','Sin animación'],...list.map(c=>[c.name,c.name])];
  select('idleClip','Reposo',options,'');select('walkClip','Caminar',options,'');select('listenClip','Escuchar',options,'');select('runClip','Perseguir (opcional)',options,'');select('attackClip','Atacar',options,'');
  number('walkRate','Ritmo del clip',1,.1,4,.05);
 }).catch(()=>{});
}
export function navDisplay(scene,nav){
 const label=document.createElement('label'),check=document.createElement('input');
 check.type='checkbox';check.id='navDebug';label.append(check,' NavMesh y rutas');
 document.getElementById('graphics').prepend(label);
 const g=new T.Group();scene.add(g);
 const surface=new T.MeshBasicMaterial({color:0x26e9bc,transparent:true,opacity:.36,depthWrite:false,side:T.DoubleSide});
 const pivotMat=new T.LineBasicMaterial({color:0x55ccff,depthTest:false}),hitMat=new T.LineBasicMaterial({color:0xff3344,depthTest:false});
 const line=new T.LineBasicMaterial({color:0xffc84c,depthTest:false,transparent:true});
 let last=-Infinity;
 function clear(){for(const o of g.children)o.geometry.dispose();g.clear()}
 const info=document.createElement('div');info.style.fontSize='12px';label.after(info);check.onchange=()=>{clear();last=-Infinity;info.textContent=''};
 return now=>{
  if(!check.checked||now-last<350)return;
  last=now;clear();info.textContent=nav.agents.map(a=>a.d.name+': '+(a.unplaced?'Sin suelo':a.hostileState||a.blockReason|| (a.search?'Buscando ruta':a.path.length?'Siguiendo ruta':'En espera'))+(a.sees?' · Ve al jugador':'')+(a.hears?' · Oye al jugador':'')).join(' · ');
  const points=[];
  for(const mesh of nav.meshes.values())for(const nodes of mesh.cache.values())for(const {x,y,z} of nodes){
   const b=y+.04,r=.148;
   points.push(x-r,b,z-r,x+r,b,z-r,x+r,b,z+r,x-r,b,z-r,x+r,b,z+r,x-r,b,z+r);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));g.add(new T.Mesh(geo,surface));
  for(const a of nav.agents){const p=a.root.position,y=p.y-(a.d.navFootOffset??a.d.h/2)+.12,r=a.d.navClearance??Math.max(.15,Math.min(.45,Math.min(a.d.w,a.d.depth)*.45)),pts=[];for(let i=0;i<=32;i++){const t=i*Math.PI/16;pts.push(new T.Vector3(p.x+Math.cos(t)*r,y,p.z+Math.sin(t)*r))}g.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),pivotMat));const yaw=a.root.rotation.y-(a.d.navOffset??0)*Math.PI/180;g.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(p.x,y,p.z),new T.Vector3(p.x+Math.sin(yaw)*(r+.3),y,p.z+Math.cos(yaw)*(r+.3))]),pivotMat));if(a.hit){const h=a.hit;g.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(h.x,h.y,h.z),new T.Vector3(h.x,h.y+.5,h.z)]),hitMat))}if(!a.path.length)continue;
   const path=a.path.map(n=>new T.Vector3(n.x,n.y+.1,n.z));
   const route=new T.Line(new T.BufferGeometry().setFromPoints(path),line);route.renderOrder=100;g.add(route);
  }
 };
}
