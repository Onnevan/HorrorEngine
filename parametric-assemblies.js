// Parametric architectural assemblies. Components remain separate GLB resources;
// their meshes/materials are shared through the model resource pool.
export const ASSEMBLY_TYPES={column:'Columna'};
export const COMPONENT_ROLES=['base','shaft','capital'];
export function columnLayout(assembly){
 const c=assembly?.components||{},height=Math.max(.2,Number(assembly.height)||4);
 const baseH=Math.max(0,Number(c.base?.height)||0),capitalH=Math.max(0,Number(c.capital?.height)||0);
 const shaftH=Math.max(.1,height-baseH-capitalH);
 const count=c.shaft?.mode==='repeat'?Math.max(1,Math.round(shaftH/Math.max(.05,Number(c.shaft.moduleHeight)||shaftH))):1;
 return {height,baseH,capitalH,shaftH,moduleCount:count,moduleHeight:shaftH/count};
}
export function normalizeAssembly(value){
 const a=structuredClone(value||{});
 a.type='column';a.height=Math.max(.2,Math.min(30,Number(a.height)||4));
 a.components??={};
 for(const role of COMPONENT_ROLES){
  const c=a.components[role];
  if(c){c.src=String(c.src||'');c.name=String(c.name||'');c.mode=role==='shaft'?(c.mode==='repeat'?'repeat':'stretch'):'fixed';}
 }
 return a;
}
export function assemblySummary(a){return 'Altura total: '+Math.max(.2,Number(a?.height)||4).toFixed(2)+' m · el fuste se calcula automáticamente según las alturas reales de basa y capitel.';}
export function parametricAssemblyInspector(el,d,libraryModels,change,currentSrc=''){
 const section=document.createElement('section');section.className='matCard';
 const heading=document.createElement('b');heading.textContent='Ensamblaje paramétrico';section.append(heading);
 let a=d.parametricAssembly?normalizeAssembly(d.parametricAssembly):null;
 const available=(libraryModels||[]).filter(m=>m?.path);
 const makeSelect=(role,value)=>{
  const label=document.createElement('label');label.style.display='grid';label.style.gridTemplateColumns='78px minmax(0,1fr)';label.style.gap='6px';label.textContent=role==='base'?'Basa':role==='shaft'?'Fuste':'Capitel';
  const select=document.createElement('select');select.style.width='100%';
  select.add(new Option('— Seleccionar asset —',''));
  for(const m of available)select.add(new Option(m.name||m.path,m.path));
  select.value=value||'';label.append(select);section.append(label);return select;
 };
 if(!a){
  const p=document.createElement('p');p.textContent='Combina tres modelos GLB independientes. Para un encaje preciso, añade empties de conexión en Blender y expórtalos con estos nombres: basa SOCKET_TOP; fuste SOCKET_BOTTOM y SOCKET_TOP; capitel SOCKET_BOTTOM. Si faltan, se usarán los extremos de la geometría como referencia.';section.append(p);
  const b=document.createElement('button');b.type='button';b.textContent='Crear ensamblaje de columna';b.onclick=()=>{
   const src=currentSrc||d.visual?.src||d.src||'';
   const asset=available.find(m=>m.path===src);
   change({type:'column',height:Math.max(2,Number(d.h)||4),components:{base:src?{src,name:asset?.name||'Basa',mode:'fixed'}:null,shaft:null,capital:null}});
  };section.append(b);el.append(section);return;
 }
 const selects={};for(const role of COMPONENT_ROLES)selects[role]=makeSelect(role,a.components[role]?.src);
 const modeLabel=document.createElement('label');modeLabel.textContent='Comportamiento del fuste';
 const mode=document.createElement('select');mode.add(new Option('Estirar sección central','stretch'));mode.add(new Option('Repetir módulo','repeat'));mode.value=a.components.shaft?.mode||'stretch';modeLabel.append(mode);section.append(modeLabel);
 const heightLabel=document.createElement('label');heightLabel.textContent='Altura total (m)';
 const height=document.createElement('input');height.type='number';height.min='.2';height.max='30';height.step='.05';height.value=a.height;heightLabel.append(height);section.append(heightLabel);
 const summary=document.createElement('p');summary.textContent=assemblySummary(a);summary.style.color='var(--muted)';section.append(summary);
 const save=document.createElement('button');save.type='button';save.textContent='Actualizar ensamblaje';save.onclick=()=>{
  const components={};
  for(const role of COMPONENT_ROLES){
   const src=selects[role].value;if(!src)continue;
   const asset=available.find(m=>m.path===src);
   components[role]={src,name:asset?.name||role,mode:role==='shaft'?mode.value:'fixed'};
  }
  if(!components.base||!components.shaft||!components.capital){summary.textContent='Asigna los tres componentes: basa, fuste y capitel.';return}
  const next=normalizeAssembly({type:'column',height:height.valueAsNumber,components});
  if(!Number.isFinite(next.height)||next.height<.2){summary.textContent='La altura debe ser superior a 0,20 m.';return}
  change(next);
 };
 section.append(save);
 const remove=document.createElement('button');remove.type='button';remove.textContent='Eliminar ensamblaje';remove.onclick=()=>change(null);section.append(remove);
 el.append(section);
}
