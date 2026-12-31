import {layout,summary,repeatModel} from './module-array.js?v=6592';
import {editableStructure,editArchitecture,worldPoint} from './architecture-handles.js?v=6592';
import {isOpening} from './architecture-openings.js?v=6565';
import {curved,shell} from './curved-roofs.js?v=6584';
import {arched,rise,archFrame,archPanel} from './opening-profiles.js?v=6589';
const isVertical=k=>['height','crown','sill'].includes(k);
const handles=[['sill','⊥','Mover alféizar sin cambiar la coronación'],['crown','⌒','Altura del arco · conserva el tramo recto'],['height','↕','Altura · arrastra arriba o abajo'],['move','✥','Mover elemento'],['u-','●','Ajustar extremo inicial'],['u+','●','Ajustar extremo final'],['v-','■','Ajustar borde lateral'],['v+','■','Ajustar borde lateral']];
function heightAt(d,key){
 if(d.moduleArray)return d.y;
 if(isOpening(d)){
  const top=d.y+d.h/2,bottom=d.y-d.h/2,spring=top-(arched(d)?rise(d):0);
  return key==='sill'?bottom:key==='crown'?top:key==='height'?spring:(spring+bottom)/2;
 }
 if(curved(d)&&key!=='height')return d.y-d.h/2+.03;
 if(d.type==='Escalera'||d.type==='Rampa')return (d.base??d.y-d.h/2)+(key==='u-'?0:key==='u+'?d.rise??d.h:(d.rise??d.h)/2)+.04;
 return d.y+d.h/2+.03;
}
function handlePoint(d,key){if(d.moduleArray){const {x,z}=layout(d);d={...d,w:x.span,depth:z.span}}if(isVertical(key)||key==='move')return worldPoint(d);const side=key.endsWith('+')?1:-1;return key[0]==='u'?worldPoint(d,side*d.w/2):worldPoint(d,0,side*d.depth/2)}
export function architectureHandleUI({T,host,canRepeat=()=>false,getCanvas,getCamera,getObjects,getSelection,isActive,getRoot,getGrid,commit,status,previewWall}){
 const overlay=document.createElement('div');overlay.className='heEdgeOverlay';host.append(overlay);
 const styles=document.createElement('style');styles.textContent=`
 .heEdgeOverlay{position:absolute;inset:0;pointer-events:none;z-index:4;overflow:hidden}
 .heEdgeOverlay[hidden]{display:none}
 .heEdgeGrip{position:absolute;pointer-events:auto;touch-action:none;transform:translate(-50%,-50%);width:34px;height:34px;min-width:0;min-height:0;padding:0;display:grid;place-items:center;border:1px solid #aaf8ea;border-radius:8px;background:#133c3aec;color:#b8fff0;box-shadow:0 2px 6px #000b;font:14px system-ui;cursor:grab}
 .heEdgeGrip[data-key="move"]{border-radius:50%;background:#16746a;font-size:23px;border:2px solid #caffef}
 .heEdgeGrip[data-key^="u"]{border-radius:50%;font-size:13px}
 .heEdgeGrip:active,.heEdgeGrip[data-dragging="true"]{background:#aaf8ea;color:#14322f;cursor:grabbing}
 .heEdgePanel{position:absolute;bottom:12px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:12px;pointer-events:auto;color:#e4eeef;background:#111820f2;border:1px solid #536474;border-radius:10px;padding:8px 12px;font:12px system-ui;max-width:95%;box-shadow:0 3px 14px #0005}
 .heEdgeGrip[data-key="crown"]{background:#574385;color:#fff;border:2px solid #dcbaff;font:bold 24px system-ui}
 .heEdgeGrip[data-key="sill"]{background:#1b537f;color:#fff;border:2px solid #9bdfff;font:bold 21px system-ui}
 .heEdgeGrip[data-key="height"]{background:#854a10;color:#fff4d9;border:2px solid #ffc974;font:bold 24px system-ui}
 .heEdgePanel{flex-wrap:wrap;justify-content:center;width:max-content}
 .heEdgePanel label[hidden],.heEdgePanel[hidden]{display:none}
 .heEdgePanel label{display:flex;align-items:center;margin:0;white-space:nowrap;gap:5px;font:inherit}.heEdgePanel input{width:16px;height:16px;margin:0;accent-color:#58d4bd}
 .heEdgeGuide{position:absolute;transform:translate(-50%,-50%);border:2px solid #aaff61;border-radius:50%;width:21px;height:21px;box-shadow:0 0 0 4px #aaff6144;pointer-events:none}
 .heEdgeGuide[hidden],.heEdgeGrip[hidden]{display:none}
 @media(pointer:coarse){.heEdgeGrip{width:42px;height:42px}.heEdgePanel{font-size:12px;gap:9px;padding:9px}.heEdgePanel input{width:20px;height:20px}}
 `;document.head.append(styles);
 const panel=document.createElement('div');panel.className='heEdgePanel';
 const checkbox=(name,value)=>{const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=value;label.append(input,document.createTextNode(name));panel.append(label);return input};
 const snap=checkbox('Snap a bordes',true),connected=checkbox('Reajustar conexiones',true),ratio=checkbox('Proporcional',true),hint=document.createElement('span');hint.textContent='Selecciona una estructura';panel.prepend(hint);
 const gripButtons=new Map(),guide=document.createElement('div');guide.className='heEdgeGuide';guide.hidden=true;overlay.append(guide,panel);
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0)),point=new T.Vector3();let drag=null,scheduled=0,sceneBefore=new Map(),wallCleanup=[];
 function actualSelection(){const ids=getSelection();const rows=getObjects();if(ids.length>1&&!ids.every(id=>rows.some(d=>d.id===id&&d.type==="Pared"&&editableStructure(d))))return null;const d=rows.find(d=>d.id===ids[0]);
  if(!d||d.moduleArray||!canRepeat(d))return d||null;
  const model=getRoot(d.id)?.children.find(c=>c.userData.proxySource);
  if(!model||model.userData.animationController)return d;
  // A virtual single tile exposes the grips without changing scene data.
  return {...d,moduleArray:{width:d.w*(d.visualScale||1),grid:false,fit:false}};
 }
 function project(p,y){
  const c=getCanvas(),r=c.getBoundingClientRect(),h=host.getBoundingClientRect(),camera=getCamera();
  const v=new T.Vector3(p.x,y,p.z).project(camera);
  if(![v.x,v.y,v.z].every(Number.isFinite)||v.z< -1||v.z>1)return null;
  return {x:r.left-h.left+(v.x+1)*r.width/2,y:r.top-h.top+(1-v.y)*r.height/2};
 }
 function world(e,y,wall=null){
  const r=getCanvas().getBoundingClientRect();if(!r.width||!r.height)return null;
  const camera=getCamera();camera.updateMatrixWorld();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);if(wall){
   const a=(wall.rot||0)*Math.PI/180,n=new T.Vector3(Math.sin(a),0,Math.cos(a));
   // In a frontal 3D view, intersect the vertical wall plane instead
   // of a nearly edge-on horizontal plane. The plane choice is fixed per drag.
   plane.setFromNormalAndCoplanarPoint(n,new T.Vector3(wall.x,wall.y,wall.z));
  }else{plane.normal.set(0,1,0);plane.constant=-y}
  return ray.ray.intersectPlane(plane,point)?{x:point.x,z:point.z}:null;
 }
 function tolerance(e,y,p,wall=null){
  const offset=matchMedia('(pointer:coarse)').matches?19:14,q=world({clientX:e.clientX+offset,clientY:e.clientY},y,wall),r=world({clientX:e.clientX,clientY:e.clientY+offset},y,wall);
  return Math.max(.07,Math.min(.7,Math.max(q?Math.hypot(q.x-p.x,q.z-p.z):0,r?Math.hypot(r.x-p.x,r.z-p.z):0)||.25));
 }
 function restore(){
  for(const clear of wallCleanup)clear?.();wallCleanup=[];
  for(const [root,b] of sceneBefore){root.position.copy(b.position);root.rotation.copy(b.rotation);root.scale.copy(b.scale);root.updateMatrixWorld(true)}
  sceneBefore.clear();
 }
 function preview(result){
  restore();
  if(!result)return;
  // Live root transforms are temporary. Actual wall parts, vanos and stair
  // openings are rebuilt exactly once after committing.
  for(const id of result.changed){const d=result.objects.find(v=>v.id===id),b=drag.snapshot.find(v=>v.id===id),root=getRoot(id);if(!root||!d||!b)continue;
   sceneBefore.set(root,{position:root.position.clone(),rotation:root.rotation.clone(),scale:root.scale.clone()});
   root.position.x+=d.x-b.x;root.position.y+=d.y-b.y;root.position.z+=d.z-b.z;root.rotation.y+=((d.rot||0)-(b.rot||0))*Math.PI/180;
   if(d.moduleArray){
    const model=root.children.find(c=>c.updateArray);
    if(model){model.updateArray(d);wallCleanup.push(()=>model.updateArray(b))}
    root.updateMatrixWorld(true);continue;
   }
   if(d.type==='Ventana'&&arched(d)&&drag.key!=='move'){
    const parts=root.children.filter(o=>o.userData.windowFallback&&o.visible);
    if(parts.length){
     const f=Math.min(.055,d.w*.12,d.h*.12);
     for(const mesh of parts){
      const old=mesh.geometry,g=mesh.userData.windowGlass?archPanel(T,d,f,f,0):archFrame(T,d,f,Math.max(.035,d.depth+.018));
      mesh.geometry=g;wallCleanup.push(()=>{mesh.geometry=old;g.dispose()});
     }
     root.updateMatrixWorld(true);wallCleanup.push(previewWall?.(d.wallId,result.objects));continue;
    }
   }
   if(curved(d)&&drag.key!=='move'&&!drag.uniform){
    const mesh=root.children.find(o=>o.isMesh&&!o.userData.colliderOutline);
    if(mesh){
     const old=mesh.geometry,geometry=shell(T,d);
     mesh.geometry=geometry;
     wallCleanup.push(()=>{mesh.geometry=old;geometry.dispose()});
     root.updateMatrixWorld(true);continue;
    }
   }
   if(d.type==='Pared'&&drag.key==='height'){
    const clear=previewWall?.(d.id,result.objects);
    if(clear)wallCleanup.push(clear);else root.scale.y*=d.h/b.h;
   }else root.scale.y*=d.h/b.h;
   root.scale.x*=d.w/b.w;root.scale.z*=d.depth/b.depth;root.updateMatrixWorld(true);
   if(isOpening(d)&&d.wallId&&id===drag.id)wallCleanup.push(previewWall?.(d.wallId,result.objects));
  }
 }
 function update(){
  const active=isActive();
  if(!active){if(drag)cancel();if(!overlay.hidden)overlay.hidden=true;if(!panel.hidden)panel.hidden=true;return}
  const actual=actualSelection();
  if(drag&&(!active||!actual||actual.id!==drag.id||getObjects()!==drag.source||getCamera()!==drag.camera)){cancel();return}
  if(overlay.hidden)overlay.hidden=false;if(panel.hidden)panel.hidden=false;
  getCamera().updateMatrixWorld();
  const d=drag?.result?.objects.find(v=>v.id===drag.id)||actual;
  const visible=editableStructure(d)&&!!getRoot(d.id);
  const roof=visible&&curved(d),multi=getSelection().length>1;
  ratio.parentElement.hidden=!roof||d.type==='Bóveda';connected.parentElement.hidden=roof||multi;
  hint.hidden=visible&&!isOpening(d);hint.textContent=d?.structure?.locked?'Elemento bloqueado':visible&&isOpening(d)?'Deslizar por el muro':'Selecciona una estructura o vano';panel.title=visible?'Arrastra el centro para mover o los tiradores para reajustar los bordes':'Selecciona una pared, suelo, techo, escalera o rampa sin bloquear';
  if(visible&&(roof||d.type==='Pared')){
   hint.hidden=false;hint.textContent=(multi?getSelection().length+' muros · ':'')+(roof?d.w.toFixed(2)+' × '+d.depth.toFixed(2)+' · ':'')+'↕ '+d.h.toFixed(2)+' m';
  }
  if(visible&&d.type==='Bóveda'){
   hint.textContent='● Luz '+d.w.toFixed(2)+' · ■ Longitud '+d.depth.toFixed(2)+' · ↕ Altura '+d.h.toFixed(2)+' m';
   panel.title='Arrastra un punto para colocar el apoyo sin mover el opuesto. Los cuadrados solo alargan la bóveda.';
  }
  const win=visible&&isOpening(d);
  if(win){
   const h=arched(d)?rise(d):0;
   hint.hidden=false;connected.parentElement.hidden=true;
   hint.textContent='↕ Recta '+(d.h-h).toFixed(2)+' m'+(h?' · ⌒ Arco '+h.toFixed(2)+' m':'')+ (d.type==='Ventana'?' · ⊥ Alféizar':' · Base fija');
   panel.title='Naranja: tramo recto. Morado: arco. Azul: borde inferior.';
  }
  if(visible&&d.moduleArray){
   connected.parentElement.hidden=true;snap.parentElement.hidden=true;
   hint.hidden=false;hint.textContent=summary(d);
  }else snap.parentElement.hidden=false;
  const occupied=[];
  for(const [key,b] of [...gripButtons].reverse()){
   b.hidden=!visible||(d.moduleArray&&!d.moduleArray.grid&&key[0]==='v')||(multi&&key!=='height')||(key==='height'&&!roof&&!win&&d.type!=='Pared')||(key==='sill'&&(!win||d.type==='Puerta'))||(key==='crown'&&(!win||!arched(d)))||(isOpening(d)&&key[0]==='v');if(b.hidden)continue;
   if(key==='height'){const title=win?'Altura del tramo recto':'Altura';if(b.title!==title){b.title=title;b.setAttribute('aria-label',title)}}
   if(key!=='move'&&!isVertical(key)){
    const title=d.type==='Bóveda'?(key[0]==='u'?'Colocar apoyo del arco':'Cambiar solo la longitud'):handles.find(h=>h[0]===key)[2];
    if(b.title!==title){b.title=title;b.setAttribute('aria-label',title)}
   }
   const p=project(handlePoint(d,key),heightAt(d,key)),c=project(handlePoint(d,'move'),heightAt(d,key));
   if(!p||!c){b.hidden=true;continue}
   // Thin walls still have individually touchable side grips.
   if(isVertical(key)){
    const gap=matchMedia('(pointer:coarse)').matches?50:42;
    const center=project(handlePoint(d,'move'),heightAt(d,'move'));
    if(!multi&&center&&Math.hypot(p.x-center.x,p.y-center.y)<gap)p.y=center.y+(key==='sill'?gap:-gap);
    if(p.y<gap/2)p.y=Math.max(gap/2,(center?.y??0)+gap);
    for(let i=0;i<6&&occupied.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<gap);i++)p.x+=p.x>host.clientWidth/2?-gap:gap;
   }else if(key!=='move'){
    let dx=p.x-c.x,dy=p.y-c.y,dist=Math.hypot(dx,dy),min=matchMedia('(pointer:coarse)').matches?47:38;
    if(dist<min){if(dist<.01){const axis=key[0],sign=key.endsWith('+')?1:-1,q=project(axis==='u'?worldPoint(d,sign,0):worldPoint(d,0,sign),heightAt(d,key));dx=(q?.x??p.x)-c.x;dy=(q?.y??p.y)-c.y;dist=Math.hypot(dx,dy)}if(dist>.01){p.x=c.x+dx/dist*min;p.y=c.y+dy/dist*min}}
   }
   occupied.push(p);
   b.style.left=p.x+'px';b.style.top=p.y+'px';b.hidden=p.x<-25||p.y<-25||p.x>host.clientWidth+25||p.y>host.clientHeight+25;
  }
  const hit=drag?.result?.magnet,p=hit&&visible?project(hit.p,heightAt(d,drag.key)):null;guide.hidden=!p;if(p){guide.style.left=p.x+'px';guide.style.top=p.y+'px'}
 }
 function calculate(e){
  if(!drag)return;
  if(!drag.moved&&Math.hypot(e.clientX-drag.clientX,e.clientY-drag.clientY)<4)return;drag.moved=true;
  const vertical=isVertical(drag.key);
  const p=vertical?drag.start:world(e,drag.y,drag.wall);if(!p){drag.result=null;preview(null);return}
  const delta={x:p.x-drag.start.x,z:p.z-drag.start.z};
  if(vertical){
   delta.y=(drag.clientY-e.clientY)/drag.pixels;
   if(drag.verticalPlane){
    world(e,drag.y);
    if(ray.ray.intersectPlane(drag.verticalPlane,point))delta.y=point.y-drag.startY;
   }
  }
  try{
   const selected=drag.snapshot.find(d=>d.id===drag.id);
   if(vertical&&Math.abs(delta.y)>Math.max(100,selected.h*8))throw Error('Altura fuera de rango');
   if(Math.hypot(delta.x,delta.z)>Math.max(100,selected.w*8,selected.depth*8))throw Error("Desplazamiento excesivo; prueba desde vista Planta");
   drag.uniform=selected.type==='Cúpula'&&(ratio.checked!==!!e.shiftKey);
   const r=editArchitecture(drag.snapshot,drag.id,drag.key,delta,{ids:drag.ids,proportional:drag.uniform,snap:snap.checked,connected:connected.checked,tolerance:drag.tolerance,grid:getGrid()});
   drag.result=r;preview(r);
   const d=r.objects.find(v=>v.id===drag.id),dims=d.moduleArray?summary(d):vertical?'Altura '+d.h.toFixed(2)+' m':isOpening(d)?'Ancho '+d.w.toFixed(2)+' m · Posición '+d.offset.toFixed(2)+' m':d.w.toFixed(2)+' × '+d.depth.toFixed(2)+' m';
   status(dims+(r.magnet?' · Snap: '+r.magnet.name:'')+(r.skipped?' · '+r.skipped+' conexiones bloqueadas':''));
  }catch(err){drag.result=null;preview(null);status(err.message)}
  update();
 }
 function start(e,key,button){
  if(drag||!isActive()||e.button!==0)return;
  const d=actualSelection();if(!editableStructure(d)||!getRoot(d.id))return;
  e.preventDefault();e.stopPropagation();
  const y=heightAt(d,key);
  let wall=null;if(isOpening(d)){const w=getObjects().find(o=>o.id===d.wallId);if(w){world(e,y);const a=(w.rot||0)*Math.PI/180;if(Math.abs(ray.ray.direction.x*Math.sin(a)+ray.ray.direction.z*Math.cos(a))>.25)wall=w}}
  if(d.moduleArray&&key!=='move'){
   const rot=(d.rot||0)+(key[0]==='v'?-90:0),a=rot*Math.PI/180;
   world(e,y);
   if(Math.abs(ray.ray.direction.x*Math.sin(a)+ray.ray.direction.z*Math.cos(a))>.25)wall={...d,rot};
  }
  const start=isVertical(key)?{x:d.x,z:d.z}:world(e,y,wall);if(!start){status('Cambia a vista Planta para arrastrar este borde');return}
  const source=getObjects(),snapshot=source.map(o=>({...((o.id===d.id)?d:o)}));
  const pending=d.moduleArray&&key!=='move'&&!source.find(o=>o.id===d.id).moduleArray;
  let releasePreview;
  if(pending){
   const root=getRoot(d.id),model=root.children.find(c=>c.userData.proxySource);
   const temp=model.clone();
   if(!repeatModel(T,temp,d)){status('Se necesita una malla estática sin morphs ni instancias internas');return}
   const visible=model.visible;
   model.visible=false;root.add(temp);
   releasePreview=()=>{
    model.visible=visible;root.remove(temp);
    for(const batch of temp.children)batch.dispose();
   };
  }
  drag={pending,releasePreview,id:d.id,key,button,pointer:e.pointerId,source,snapshot,y,wall,start,camera:getCamera(),ids:getSelection(),tolerance:isVertical(key) ? .1 : tolerance(e,y,start,wall),result:null,last:null,clientX:e.clientX,clientY:e.clientY,moved:false};
  if(isVertical(key)){
   const camera=getCamera(),normal=camera.getWorldDirection(new T.Vector3());normal.y=0;
   const top=project(d,y),right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion);
   const ref=project({x:d.x+right.x,z:d.z+right.z},y+right.y);
   drag.pixels=top&&ref?Math.max(4,Math.hypot(top.x-ref.x,top.y-ref.y)):80;
   if(normal.length()>.24){
    const planeY=new T.Plane().setFromNormalAndCoplanarPoint(normal.normalize(),new T.Vector3(d.x,y,d.z));
    world(e,y);
    if(ray.ray.intersectPlane(planeY,point)){drag.verticalPlane=planeY;drag.startY=point.y}
   }
  }
  button.dataset.dragging='true';try{button.setPointerCapture(e.pointerId)}catch{}
 }
 function move(e){if(!drag||e.pointerId!==drag.pointer)return;e.preventDefault();drag.last=e;if(!scheduled)scheduled=requestAnimationFrame(()=>{scheduled=0;if(drag?.last)calculate(drag.last)})}
 function finish(e){
  if(!drag||e.pointerId!==drag.pointer)return;
  e.preventDefault();cancelAnimationFrame(scheduled);scheduled=0;
  if(getObjects()!==drag.source||actualSelection()?.id!==drag.id||getCamera()!==drag.camera){cancel();return}
  calculate(e);if(!drag)return;
  const {result,button,pointer,key}=drag;
  if(drag.pending&&result&&layout(result.objects.find(o=>o.id===drag.id)).total===1)result.changed=[];
  restore();drag.releasePreview?.();drag=null;button.dataset.dragging='false';guide.hidden=true;try{button.releasePointerCapture(pointer)}catch{}
  if(result?.changed.length){
   // Merge only structural fields, preserving other inspector changes.
   const changed=new Set(result.changed),rows=new Map(result.objects.map(d=>[d.id,d]));
   if(getObjects().some(d=>changed.has(d.id)&&d.structure?.locked)){status('Una estructura se ha bloqueado; operación cancelada');update();return}
   commit(getObjects().map(d=>{if(!changed.has(d.id))return d;const n=rows.get(d.id);return {...d,...(n.moduleArray&&key!=='move'?{moduleArray:n.moduleArray}:{}),x:n.x,z:n.z,w:n.w,depth:n.depth,rot:n.rot,y:n.y,h:n.h,...(isOpening(n)?{openingProfile:n.openingProfile,archRatio:n.archRatio}:{}),...(curved(n)?{shellThickness:n.shellThickness}:{}),...(n.wallId?{offset:n.offset,level:n.level,y:n.y,h:n.h}:{})}}));status(result.changed.length+' elementos reajustados'+(result.magnet?' · Snap: '+result.magnet.name:'')+(result.skipped?' · '+result.skipped+' bloqueados':'')+' · Deshacer disponible')}
  update();
 }
 function cancel(){cancelAnimationFrame(scheduled);scheduled=0;if(!drag)return;const {button,pointer}=drag;restore();drag.releasePreview?.();drag=null;button.dataset.dragging='false';guide.hidden=true;try{button.releasePointerCapture(pointer)}catch{}}
 for(const [key,symbol,title] of handles){const b=document.createElement('button');b.type='button';b.className='heEdgeGrip';b.dataset.key=key;b.textContent=symbol;b.title=title;b.setAttribute('aria-label',title);overlay.append(b);gripButtons.set(key,b);b.onpointerdown=e=>start(e,key,b);b.onpointermove=move;b.onpointerup=finish;b.onpointercancel=e=>{if(drag?.pointer===e.pointerId)cancel()};b.onlostpointercapture=e=>{if(drag?.pointer===e.pointerId)cancel()}}
 window.addEventListener('keydown',e=>{if(e.key==='Escape')cancel()});window.addEventListener('blur',cancel);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
 overlay.hidden=true;return {update,cancel};
}
