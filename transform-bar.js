// HorrorEngine · contextual transform controls
export function transformBar({armCopy,bar,primary,settings,changed,drop,place}){
 const style=document.createElement('style');
 style.textContent=`
 .studioTools.heTools{justify-content:flex-start;align-items:center;gap:6px 9px}
 .heTools .hePrimary{order:-1;border:0;padding:0}
 .heTools .heOptions{margin-left:auto;display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:5px;max-width:100%;font-size:12px}
 .heTools .heOptions[hidden],.heTools .heOptions [hidden]{display:none!important}
 .heOptions button,.heOptions select{width:auto;min-height:31px;margin:0;padding:5px 8px;white-space:nowrap;font-size:12px}
 .heOptions button[aria-pressed=true]{background:#194b46;border-color:#4bcbb7;color:#b9fff0}
 .heOptions .heSnap{display:flex;align-items:center;gap:3px;padding-left:7px;border-left:1px solid #465058}
 .heOptions .heSnap select{min-width:76px;font-variant-numeric:tabular-nums}
 .heOptions button:disabled{opacity:.45}
 @media(max-width:1450px){.heTools .cluster button:has(svg){font-size:0;width:33px;padding:5px}.heTools .cluster button svg{margin:0;width:17px;height:17px}}
 @media(max-width:850px){.heTools .heOptions{width:100%;gap:3px}.heOptions button,.heOptions select{padding:5px 6px;min-height:33px}.heTools .hePrimary{max-width:100%}}
 `;
 document.head.append(style);bar.classList.add('heTools');primary.classList.add('hePrimary');
 const panel=document.createElement('div');panel.className='heOptions';panel.setAttribute('role','toolbar');panel.setAttribute('aria-label','Opciones de transformación');bar.append(panel);
 function button(label,title,fn,parent=panel){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.title=title;b.onclick=fn;parent.append(b);return b
 }
 function toggle(name,title,k){
  return button(name,title,()=>{settings[k]=!settings[k];changed()})
 }
 const copy=button('Duplicar al mover','Duplicar en el próximo arrastre del gizmo (Shift)',armCopy);
 const ground=button('Al suelo','Apoyar en la superficie inferior',drop);
 const face=button('Sobre cara','Arrastra sobre una superficie para colocar el objeto. Esc cancela.',place);
 const normal=toggle('Normal','Alinear el eje Y del objeto con la normal al usar Al suelo o Sobre cara','normal');
 const local=toggle('Local','Alternar entre ejes locales y globales del gizmo','local');
 const snaps={};
 for(const [mode,name,unit,values] of [
  ['translate','Posición',' m',[.01,.025,.05,.1,.25,.5,1,2]],
  ['rotate','Rotación','°',[1,5,10,15,22.5,30,45,90]],
  ['scale','Escala','%',[1,2,5,10,20,25,50,100]]
 ]){
  const wrap=document.createElement('div');wrap.className='heSnap';panel.append(wrap);
  const b=button('⌗ '+name,'Activar o desactivar snapping de '+name.toLowerCase(),()=>{settings[mode]=!settings[mode];changed()},wrap);
  const select=document.createElement('select');select.setAttribute('aria-label','Paso de '+name.toLowerCase());
  for(const value of values)select.add(new Option(String(value).replace('.',',')+unit,value));
  select.onchange=()=>{settings[mode+'Step']=+select.value;settings[mode]=true;changed()};
  wrap.append(select);snaps[mode]={wrap,b,select};
 }
 const pressed=(button,v)=>button.setAttribute('aria-pressed',String(!!v));
 return function refresh(mode,{copyArmed,canCopy,hasRoot,canAlign,canPlace,placing,collider}){
  panel.hidden=!snaps[mode];
  const move=mode==='translate'&&!collider;
  copy.hidden=!move;copy.disabled=!canCopy||placing;pressed(copy,copyArmed);
  ground.hidden=face.hidden=normal.hidden=!move;normal.disabled=hasRoot&&!canAlign;normal.title=normal.disabled?'Este objeto debe permanecer vertical':'Orientar el eje Y según la normal de la superficie';ground.disabled=!hasRoot;face.disabled=!canPlace;
  pressed(local,settings.local);pressed(normal,settings.normal);pressed(face,placing);
  face.textContent=placing?'Salir de superficie':'Sobre cara';
  for(const [key,{wrap,b,select}] of Object.entries(snaps)){
   wrap.hidden=key!==mode;pressed(b,settings[key]);select.value=settings[key+'Step'];
  }
 }
}

// Contact points in the root's local coordinates. Never include selection helpers.
export function contactCorners(T,root,d){
 const points=[];
 if(root){
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert();
  root.traverseVisible(o=>{
   if(!o.isMesh||o.userData.colliderOutline||o.userData.navSkeleton||!o.geometry)return;
   const obj=o.isInstancedMesh?o:o.geometry;
   if(!obj.boundingBox)obj.computeBoundingBox();
   const b=obj.boundingBox;if(!b||b.isEmpty())return;
   const mat=new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld);
   for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])points.push(new T.Vector3(x,y,z).applyMatrix4(mat))
  })
 }
 if(!points.length)for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])points.push(new T.Vector3(x*d.w/2,y*d.h/2,z*d.depth/2));
 return points;
}
export function faceNormal(T,hit,ray){
 const matrix=hit.object.matrixWorld.clone();
 if(hit.object.isInstancedMesh&&hit.instanceId!=null){
  const instance=new T.Matrix4();hit.object.getMatrixAt(hit.instanceId,instance);matrix.multiply(instance)
 }
 const normal=hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(matrix));
 if(normal.dot(ray.direction)>0)normal.negate();
 return normal;
}
export function contactPose(T,point,normal,rotation,corners,align,step=0){
 const q=rotation.clone();
 if(align)q.premultiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0).applyQuaternion(q),normal));
 const position=point.clone();
 if(step>0){
  // Quantize in the face plane so snap never lifts the object off its support.
  const x=new T.Vector3(Math.abs(normal.x)<.9?1:0,0,Math.abs(normal.x)<.9?0:1).projectOnPlane(normal).normalize();
  const z=x.clone().cross(normal);
  for(const axis of [x,z]){
   const value=point.dot(axis);position.addScaledVector(axis,Math.round(value/step)*step-value)
  }
 }
 let low=Infinity;
 for(const p of corners)low=Math.min(low,p.clone().applyQuaternion(q).dot(normal));
 position.addScaledVector(normal,-low);
 return {position,q};
}
