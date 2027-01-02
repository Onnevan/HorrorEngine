import {clothDefaults,paintCloth,clothWeights,writeClothWeights} from './cloth-core.js?v=6643';
import {clothMeshes,clothRows,clothSignature,geometryTopology,createClothInstance,capsulePose,clothPressureDirection} from './cloth-runtime.js?v=6643';

export function createClothEditor(T,{scene,getRoot,getCamera,getCanvas,checkpoint,save,refresh,status,clips,play}){
 let id=null,choice='',mode='',overlay=null,preview=null,ctx=null,stroke=null,capsuleViews=[],opened=false,lastPaint=0,pressureArrow=null,pressureSamples=[];
 const ray=new T.Raycaster(),ptr=new T.Vector2(),v=new T.Vector3(),color=new T.Color();
 function releaseStroke(){if(!stroke)return;const changed=stroke.changed;try{getCanvas().releasePointerCapture(stroke.pointer)}catch{}stroke=null;if(changed)save()}
 function stopPreview(){preview?.dispose();preview=null;clearPressureArrow()}
 function clearOverlay(){if(!overlay)return;overlay.removeFromParent();overlay.geometry.dispose();overlay.material.dispose();overlay=null}
 function clearCapsules(){for(const o of capsuleViews){o.removeFromParent();o.geometry.dispose();o.material.dispose()}capsuleViews=[]}
 function clearPressureArrow(){if(!pressureArrow)return;pressureArrow.removeFromParent();pressureArrow.dispose();pressureArrow=null;pressureSamples=[]}
 function makePressureArrow(){
  clearPressureArrow();if(!ctx)return;
  const dir=clothPressureDirection(T,ctx.root,{...clothDefaults,...ctx.config});if(!dir){status('Tela: la dirección de empuje es nula');return}
  const indices=[];for(let i=0;i<ctx.weights.length;i++)if(ctx.weights[i]>0)indices.push(i);
  pressureSamples=indices.length<=8?indices:Array.from({length:8},(_,i)=>indices[Math.round(i*(indices.length-1)/7)]);
  pressureArrow=new T.ArrowHelper(new T.Vector3(...dir),new T.Vector3(),.4,0x29e8dd,.10,.06);
  pressureArrow.userData.clothHelper=true;pressureArrow.traverse(o=>{o.raycast=()=>{};o.renderOrder=999;if(o.material){o.material.depthTest=false;o.material.depthWrite=false}});
  scene.add(pressureArrow);updatePressureArrow();
 }
 function updatePressureArrow(){
  if(!pressureArrow||!ctx)return;
  const {root,row,config}=ctx,dir=clothPressureDirection(T,root,{...clothDefaults,...config});
  pressureArrow.visible=!!dir;if(!dir)return;
  const center=pressureArrow.position;center.set(0,0,0);row.mesh.updateWorldMatrix(true,false);
  if(pressureSamples.length){if(row.mesh.isSkinnedMesh)row.mesh.skeleton.update();for(const i of pressureSamples){row.mesh.getVertexPosition(i,v).applyMatrix4(row.mesh.matrixWorld);center.add(v)}center.multiplyScalar(1/pressureSamples.length)}
  else row.mesh.getWorldPosition(center);
  pressureArrow.setDirection(v.fromArray(dir));pressureArrow.setLength(Math.min(.9,Math.max(.25,(Number(config.pressureProjection)||.1)+.25)),.10,.06);
 }
 function detach(){releaseStroke();stopPreview();clearOverlay();clearCapsules();mode='';ctx=null}
 function selectionChanged(next){if(id!==next){detach();id=next;choice='';opened=false}}
 function updateColors(){
  if(!overlay||!ctx)return;const a=overlay.geometry.attributes.color;
  for(let i=0;i<a.count;i++){const w=(ctx.weights[i]||0)/255;color.setHSL((1-w)*.66,.95,.5);a.setXYZ(i,color.r,color.g,color.b)}a.needsUpdate=true;
  if(ctx.info)ctx.info.textContent=ctx.weights.reduce((n,w)=>n+(w>0),0)+' / '+ctx.row.count+' vértices con peso · azul fijo, rojo libre';
 }
 function makeOverlay(){
  clearOverlay();if(!ctx)return;const m=ctx.row.mesh,g=m.geometry.clone();
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(ctx.row.count*3),3));
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,side:T.DoubleSide});
  overlay=m.isSkinnedMesh?new T.SkinnedMesh(g,mat):new T.Mesh(g,mat);
  if(m.isSkinnedMesh){overlay.bindMode=m.bindMode;overlay.bind(m.skeleton,m.bindMatrix);}
  overlay.name='Cloth weights';overlay.userData.clothHelper=true;overlay.raycast=()=>{};overlay.frustumCulled=false;overlay.renderOrder=10;m.add(overlay);updateColors();
 }
 function makeCapsules(){
  clearCapsules();if(!ctx)return;
  for(const c of ctx.config.capsules||[]){const o=new T.Mesh(new T.CapsuleGeometry(Math.max(.005,Number(c.radius)||.15),Math.max(0,Number(c.length)||0),4,8),new T.MeshBasicMaterial({color:0xffa844,wireframe:true,transparent:true,opacity:.65,depthWrite:false}));o.userData.clothHelper=true;o.raycast=()=>{};scene.add(o);capsuleViews.push(o)}
 }
 function setMode(next){const wasActive=!!mode||!!preview;releaseStroke();stopPreview();mode=next;clearOverlay();clearCapsules();if(mode){if(!ctx){mode='';return}if(!ctx.topology)try{ctx.topology=geometryTopology(T,ctx.row.mesh,ctx.config.weld!==false)}catch(e){mode='';status('Tela: '+e.message);return}makeOverlay();makeCapsules();status('Tela: '+(mode==='gradient'?'toca el punto de anclaje':'pinta sobre la superficie de la malla'))}else{if(ctx)ctx.topology=null;if(wasActive)status('Edición de tela finalizada')}if(ctx?.modeLabel)ctx.modeLabel.textContent=mode?'Modo: '+({paint:'Pintar',erase:'Anclar',smooth:'Suavizar',gradient:'Gradiente'}[mode]):'Edición desactivada'}
 function button(parent,label,handler){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=handler;parent.append(b);return b}
 function small(parent,label){const e=document.createElement('small');e.textContent=label;parent.append(e);return e}
 function select(parent,label,options,value,fn){const l=document.createElement('label'),s=document.createElement('select');l.textContent=label;for(const [v,n] of options)s.add(new Option(n,v));s.value=String(value);s.onchange=()=>fn(s.value);l.append(s);parent.append(l);return s}
 function number(parent,label,value,min,max,step,fn){const l=document.createElement('label'),input=document.createElement('input');l.textContent=label;Object.assign(input,{type:'number',value,min,max,step});input.onchange=()=>{const v=Number(input.value);if(Number.isFinite(v))fn(Math.min(max,Math.max(min,v)));else input.value=value};l.append(input);parent.append(l)}
 function check(parent,label,value,fn){const l=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=value;input.onchange=()=>fn(input.checked);l.append(input,' '+label);parent.append(l)}
 function panel(parent,d){
  const root=getRoot(d.id),rows=clothMeshes(root);
  const oldMode=mode;detach();
  const box=document.createElement('details');box.className='matCard';box.open=opened;const title=document.createElement('summary');title.textContent='Tela · simulación';box.append(title);parent.append(box);box.ontoggle=()=>{if(!box.isConnected)return;opened=box.open;if(!opened){setMode('');stopPreview()}};
  if(!rows.length){small(box,'Esperando las mallas del modelo GLB para pintar pesos.');button(box,'Actualizar mallas',refresh);if(root){let tries=0;const poll=()=>{if(!box.isConnected)return;if(clothMeshes(root).length)refresh();else if(++tries<15)setTimeout(poll,500)};setTimeout(poll,500)}return}
  if(!rows.some(r=>r.key===choice))choice=clothRows(d).find(c=>rows.some(r=>r.key===c.mesh))?.mesh||rows[0].key;
  select(box,'Malla',rows.map(r=>[r.key,r.name+' · '+r.count+' vértices'+(clothRows(d).some(c=>c.mesh===r.key)?' ✓':'')]),choice,v=>{choice=v;opened=true;refresh()});
  const row=rows.find(r=>r.key===choice),config=clothRows(d).find(c=>c.mesh===choice);
  if(!config){button(box,'Preparar tela',()=>{checkpoint();d.cloth=[...clothRows(d),{...clothDefaults,capsules:[],mesh:row.key,signature:clothSignature(row.mesh),weightCount:row.count,weightRuns:[]}];opened=true;save();refresh()});return}
  const weights=clothWeights(config,row.count);
  if(!weights||config.signature&&config.signature!==clothSignature(row.mesh)){small(box,'La malla ha cambiado. Elimina la configuración y vuelve a pintar.');button(box,'Eliminar configuración',()=>{checkpoint();d.cloth=clothRows(d).filter(c=>c!==config);save();refresh()});return}
  ctx={root,row,config,weights,topology:null};
  const edit=(k,val,rebuild=false)=>{releaseStroke();stopPreview();checkpoint();config[k]=val;save();if(rebuild){opened=true;refresh()}else{makeCapsules();if(!mode)clearCapsules()}};
  check(box,'Simular en el juego',config.enabled!==false,v=>edit('enabled',v));
  check(box,'Unir costuras UV coincidentes',config.weld!==false,v=>edit('weld',v,true));
  const mats=Array.isArray(row.mesh.material)?row.mesh.material:[row.mesh.material];select(box,'Máscara por material',[[-1,'Todos'],...mats.map((m,i)=>[i,m?.name||'Material '+(i+1)])],config.material??-1,v=>edit('material',Number(v)));
  number(box,'Radio sobre superficie (m)',config.radius??.35,.005,10,.025,v=>edit('radius',v));
  number(box,'Intensidad del pincel',config.strength??1,.01,1,.05,v=>edit('strength',v));
  number(box,'Peso objetivo (0 fijo / 1 libre)',config.weight??1,0,1,.05,v=>edit('weight',v));
  number(box,'Límite angular de máscara (°)',config.maxAngle??180,0,180,5,v=>edit('maxAngle',v));
  check(box,'Limitar gradiente a la zona ya pintada',config.gradientMask!==false,v=>edit('gradientMask',v));
  number(box,'Longitud de gradiente (m)',config.gradientLength??.8,.005,20,.05,v=>edit('gradientLength',v));
  const tools=document.createElement('div');tools.style.cssText='display:flex;flex-wrap:wrap;gap:4px';box.append(tools);
  for(const [m,l] of [['paint','Pintar'],['erase','Anclar'],['smooth','Suavizar'],['gradient','Gradiente desde anclaje'],['','Salir']])button(tools,l,()=>setMode(m));
  ctx.modeLabel=small(box,'Edición desactivada');ctx.info=small(box,'');updateColors();ctx.info.textContent=weights.reduce((n,w)=>n+(w>0),0)+' / '+row.count+' vértices con peso · azul fijo, rojo libre';
  small(box,'Pinta primero la zona de tela; después toca su anclaje con Gradiente. Por defecto, el gradiente queda dentro de la zona pintada.');
  button(box,'Poner todos los pesos a cero',()=>{if(!confirm('¿Restablecer todos los pesos de esta malla?'))return;releaseStroke();stopPreview();checkpoint();ctx.weights.fill(0);writeClothWeights(config,ctx.weights);save();updateColors();refresh()});
  const physics=document.createElement('details');const sum=document.createElement('summary');sum.textContent='Propiedades físicas';physics.append(sum);box.append(physics);
  for(const [k,l,min,max,step] of [['particles','Partículas físicas máximas',16,500,16],['gravity','Gravedad',-2,3,.1],['stiffness','Rigidez',0,1,.05],['bend','Flexión',0,1,.05],['damping','Amortiguación',0,.95,.01],['iterations','Iteraciones',1,10,1],['thickness','Margen de colisión (m)',0,.2,.005],['wind','Viento oscilante (ráfagas)',0,10,.1],['distance','Distancia de simulación (m; 0 sin límite)',0,100,1]])number(physics,l,config[k]??clothDefaults[k],min,max,step,v=>edit(k,v));
  const cap=document.createElement('details'),cs=document.createElement('summary');cs.textContent='Cápsulas de colisión ('+(config.capsules||[]).length+')';cap.append(cs);box.append(cap);
  const bones=[];root.traverse(o=>{if(o.isBone&&o.name&&!bones.includes(o.name))bones.push(o.name)});
  const limits=document.createElement('details'),ls=document.createElement('summary');ls.textContent='Límites de movimiento · Backstop';limits.append(ls);box.insertBefore(limits,cap);
  const editLimit=(k,v)=>{const running=!!preview;edit(k,v);if(running)beginPreview()};
  const pressure=document.createElement('details'),ps=document.createElement('summary');ps.textContent='Viento homogéneo · Empuje sostenido';pressure.open=config.pressureEnabled===true;pressure.append(ps);box.insertBefore(pressure,limits);
  const editPressure=(k,v)=>{const running=!!preview,shown=!!pressureArrow;edit(k,v);if(running)beginPreview();else if(shown||config.pressureEnabled)makePressureArrow()};
  check(pressure,'Activar empuje direccional constante',config.pressureEnabled===true,v=>editPressure('pressureEnabled',v));
  number(pressure,'Fuerza constante (m/s²)',config.pressureStrength??8,0,100,.5,v=>editPressure('pressureStrength',v));
  number(pressure,'Proyección mínima objetivo (m; 0 solo viento)',config.pressureProjection??.10,0,3,.01,v=>editPressure('pressureProjection',v));
  number(pressure,'Firmeza de proyección (0–1)',config.pressureHold??.8,0,1,.05,v=>editPressure('pressureHold',v));
  select(pressure,'Referencia de dirección',[['object','Objeto (gira con el personaje)'],['bone','Hueso (gira con el rig)'],['world','Mundo (dirección fija)']],config.pressureSpace??'object',v=>editPressure('pressureSpace',v));
  select(pressure,'Hueso de referencia',[['','Raíz del objeto'],...bones.map(n=>[n,n])],config.pressureBone||'',v=>editPressure('pressureBone',v));
  for(const [j,axis] of ['X','Y','Z'].entries())number(pressure,'Dirección '+axis,config.pressureVector?.[j]??clothDefaults.pressureVector[j],-1,1,.05,v=>{const a=[...(config.pressureVector||clothDefaults.pressureVector)];a[j]=v;editPressure('pressureVector',a)});
  button(pressure,'Mostrar / ocultar flecha de empuje',()=>{if(pressureArrow)clearPressureArrow();else makePressureArrow()});
  small(pressure,'La flecha turquesa muestra hacia dónde sopla. La proyección sostiene la tela en esa dirección incluso con gravedad. Si el Backstop anterior actúa en sentido contrario, desactívalo o invierte su dirección.');

  check(limits,'Limitar distancia máxima desde pose animada',config.maxDistanceEnabled===true,v=>editLimit('maxDistanceEnabled',v));
  number(limits,'Desplazamiento máximo (m)',config.maxDistance??.25,0,10,.01,v=>editLimit('maxDistance',v));
  check(limits,'Activar Backstop · barrera interior',config.backstopEnabled===true,v=>editLimit('backstopEnabled',v));
  number(limits,'Margen hacia el interior (m)',config.backstopDistance??0,-1,3,.005,v=>editLimit('backstopDistance',v));
  select(limits,'Referencia de dirección exterior',[['normal','Normal animada de la tela'],['object','Eje local del objeto'],['bone','Eje local de un hueso']],config.backstopSpace??'normal',v=>editLimit('backstopSpace',v));
  select(limits,'Hueso de referencia',[['','Raíz del objeto'],...bones.map(n=>[n,n])],config.backstopBone||'',v=>editLimit('backstopBone',v));
  select(limits,'Eje exterior (objeto / hueso)',['+X','-X','+Y','-Y','+Z','-Z'].map(a=>[a,a]),config.backstopAxis||'-Z',v=>editLimit('backstopAxis',v));
  check(limits,'Invertir dirección exterior',config.backstopInvert===true,v=>editLimit('backstopInvert',v));
  small(limits,'0 impide entrar respecto a la pose animada. Un margen positivo permite penetrar esa distancia; uno negativo desplaza la barrera hacia fuera. Los límites siguen el peso pintado y pueden combinarse con cápsulas.');
  small(limits,'Si la tela se bloquea hacia el lado incorrecto, invierte la dirección. Una barrera no es una colisión exacta con el cuerpo.');

  const changeCaps=fn=>{releaseStroke();stopPreview();checkpoint();config.capsules??=[];fn(config.capsules);save();opened=true;refresh()};
  button(cap,'Añadir cápsula',()=>changeCaps(a=>a.push({bone:'',radius:.15,length:.45,offset:[0,0,0],rotation:[0,0,0]})));
  for(const [i,c] of (config.capsules||[]).entries()){
   const section=document.createElement('div');section.style.cssText='border-top:1px solid #444;margin-top:8px;padding-top:5px';cap.append(section);
   const change=(k,v)=>{releaseStroke();stopPreview();checkpoint();c[k]=v;save();makeCapsules()};
   select(section,'Hueso '+(i+1),[['','Raíz del objeto'],...bones.map(n=>[n,n])],c.bone||'',v=>change('bone',v));
   number(section,'Radio (m)',c.radius??.15,.005,3,.01,v=>change('radius',v));number(section,'Longitud (m)',c.length??.45,0,6,.05,v=>change('length',v));
   for(const [j,axis] of ['X','Y','Z'].entries())for(const [key,label,max,step] of [['offset','Posición',5,.025],['rotation','Rotación',360,5]])number(section,label+' '+axis,c[key]?.[j]??0,-max,max,step,v=>{const a=[...(c[key]||[0,0,0])];a[j]=v;change(key,a)});
   button(section,'Eliminar cápsula',()=>changeCaps(a=>a.splice(i,1)));
  }
  button(cap,'Mostrar cápsulas',()=>{if(capsuleViews.length)clearCapsules();else makeCapsules()});
  if(clips&&play){const clipSelect=select(box,'Animación de prueba',[['','Sin animación']], '',v=>{if(v)play(d.id,v)});Promise.resolve(clips(d)).then(names=>{if(clipSelect.isConnected)for(const n of names||[])clipSelect.add(new Option(typeof n==='string'?n:n.name,typeof n==='string'?n:n.name))}).catch(()=>{})}
  function beginPreview(){setMode('');try{preview=createClothInstance(T,root,row.mesh,{...clothDefaults,...config,distance:0});makeCapsules();if(config.pressureEnabled)makePressureArrow();status('Tela: '+preview.sourceActive+' vértices de superficie · '+preview.active+' partículas físicas')}catch(e){status('Tela: '+e.message)}}
  button(box,'Simular en el visor',beginPreview);
  button(box,'Detener simulación',()=>{stopPreview();clearCapsules();status('Simulación detenida')});
  button(box,'Eliminar tela de esta malla',()=>{if(!confirm('¿Eliminar los pesos y propiedades de esta tela?'))return;detach();checkpoint();d.cloth=clothRows(d).filter(c=>c!==config);save();refresh()});
  if(oldMode&&box.open)setMode(oldMode);
 }
 function pointer(e){
  if(!mode||!ctx)return;
  if(e.type==='pointerdown'){if(e.button!==0||stroke)return;stroke={pointer:e.pointerId,changed:false};lastPaint=0;try{getCanvas().setPointerCapture(e.pointerId)}catch{}}
  if(stroke?.pointer!==e.pointerId)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.type==='pointerup'||e.type==='pointercancel'||e.type==='lostpointercapture'){releaseStroke();return}
  if(e.type==='pointermove'&&(mode==='gradient'||performance.now()-lastPaint<35))return;lastPaint=performance.now();
  const {root,row,config,topology}=ctx,rect=getCanvas().getBoundingClientRect();ptr.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);
  root.updateMatrixWorld(true);ray.setFromCamera(ptr,getCamera());const meshes=clothMeshes(root).map(r=>r.mesh).filter(m=>m.visible);
  for(const m of meshes)if(m.isSkinnedMesh)m.skeleton.update();
  const hit=ray.intersectObjects(meshes,false)[0];if(!hit||hit.object!==row.mesh||!hit.face)return;
  if(config.material>=0&&hit.face.materialIndex!==config.material)return;
  let seed=-1,dist=Infinity;for(const i of [hit.face.a,hit.face.b,hit.face.c]){row.mesh.getVertexPosition(i,v).applyMatrix4(row.mesh.matrixWorld);const n=v.distanceToSquared(hit.point);if(n<dist){dist=n;seed=i}}
  if(seed<0)return;if(mode==='gradient'&&config.gradientMask!==false&&!ctx.weights.some(w=>w>0)){status('Pinta primero la zona que quieres simular');return}if(!stroke.changed){checkpoint();stroke.changed=true}
  ctx.weights=paintCloth(topology,ctx.weights,seed,{...clothDefaults,...config,mode:mode==='erase'?'paint':mode,weight:mode==='erase'?0:config.weight});writeClothWeights(config,ctx.weights);updateColors();
 }
 function tick(dt){
  if(!ctx)return;const {root,row,config}=ctx;
  if(preview)preview.update(dt);
  updatePressureArrow();

  for(const [i,o] of capsuleViews.entries()){const pose=capsulePose(T,root,config.capsules[i]);o.visible=!!pose;if(pose){o.position.copy(pose.center);o.quaternion.copy(pose.q)}}
 }
 return {panel,selectionChanged,detach,cancel:()=>setMode(''),tick,pointer};
}
