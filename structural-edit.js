// Structural map editing: axis-aligned floor regions, transactional geometry update.
export function resizeRegion(objects,levels,id,opts){
 const floor=objects.find(d=>d.id===id);
 if(!floor||floor.type!=='Suelo'||floor.terrain||Math.abs(Math.sin((floor.rot||0)*Math.PI/180))>.001)throw Error('Selecciona un suelo rectangular alineado con los ejes, sin terreno');
 const level=floor.level||'base',base=floor.y+floor.h/2,eps=.06;
 const bounds={x:[floor.x-floor.w/2,floor.x+floor.w/2],z:[floor.z-floor.depth/2,floor.z+floor.depth/2]};
 const dims={x:opts.width,z:opts.length},deltaY=opts.elevation-base;
 const maps={};for(const k of ['x','z']){const [a,b]=bounds[k],n=dims[k];if(!Number.isFinite(n)||n<.3)throw Error('Dimensiones inválidas');const diff=n-(b-a),lo=opts.anchor==='center'?a-diff/2:opts.anchor==='max'?a-diff:a,hi=lo+n;maps[k]=v=>v<a?v+(opts.connected?lo-a:0):v>b?v+(opts.connected?hi-b:0):lo+(v-a)*n/(b-a)}
 const inside=(x,z)=>x>=bounds.x[0]-eps&&x<=bounds.x[1]+eps&&z>=bounds.z[0]-eps&&z<=bounds.z[1]+eps;
 const near=objects.filter(d=>(d.level||'base')===level&&inside(d.x,d.z)&&d.type==='Pared');
 const oldHeight=opts.oldHeight;
 const dy=opts.height-oldHeight;
 const result=objects.map(d=>({...d})),changed=new Set();
 const structural=new Set(['Suelo','Techo','Pared']);
 for(const d of result){
  if((d.level||'base')!==level||d.type==='Entorno'||d.terrain)continue;
  const local=inside(d.x,d.z),angle=(d.rot||0)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  if(['Rampa','Escalera'].includes(d.type)&&(local||opts.connected))throw Error('Hay rampas o escaleras afectadas; edición estructural de conexiones verticales aún no disponible');
  if(!local&&!opts.connected&&d.type!=='Pared')continue;
  if(d.type==='Pared'){
   const ax=d.x-c*d.w/2,az=d.z+s*d.w/2,bx=d.x+c*d.w/2,bz=d.z-s*d.w/2;
   if(!opts.connected&&!local&&!inside(ax,az)&&!inside(bx,bz))continue;
   const x1=maps.x(ax),x2=maps.x(bx),z1=maps.z(az),z2=maps.z(bz);
   d.x=(x1+x2)/2;d.z=(z1+z2)/2;d.w=Math.hypot(x2-x1,z2-z1);d.rot=Math.atan2(z1-z2,x2-x1)*180/Math.PI;
   if(local){d.y+=deltaY+dy/2;d.h+=dy;if(opts.thickness>0)d.depth=opts.thickness}
  }else if(structural.has(d.type)){
   if(Math.abs(s)>.001)throw Error('Superficie girada afectada: no se puede reajustar sin deformarla');
   const x1=maps.x(d.x-d.w/2),x2=maps.x(d.x+d.w/2),z1=maps.z(d.z-d.depth/2),z2=maps.z(d.z+d.depth/2);
   d.x=(x1+x2)/2;d.z=(z1+z2)/2;d.w=x2-x1;d.depth=z2-z1;
   if(local)d.y+=deltaY+(d.type==='Techo'?dy:0);
  }else{d.x=maps.x(d.x);d.z=maps.z(d.z);if(local)d.y+=deltaY}
  if(![d.x,d.y,d.z,d.w,d.h,d.depth].every(Number.isFinite)||Math.min(d.w,d.h,d.depth)<=0)throw Error('La modificación produciría geometría inválida');
  const old=objects.find(v=>v.id===d.id);if(['x','y','z','w','h','depth','rot'].some(k=>d[k]!==old[k]))changed.add(d.id);
 }
 return {objects:result,changed:changed.size};
}
export function structuralPanel({getObjects,getLevels,getSelected,apply,status,previewScene,clearPreview}){
 const dialog=document.createElement('dialog');dialog.style.cssText='background:#20252d;color:#eee;border:1px solid #536274;border-radius:12px;padding:20px;width:min(340px,90vw);position:fixed;left:12px;top:100px;margin:0;z-index:9000;max-height:75vh;overflow:auto';document.body.append(dialog);
 return ()=>{const objects=getObjects(),floor=objects.find(d=>d.id===getSelected());if(!floor||floor.type!=='Suelo'||floor.terrain){status('Selecciona el suelo de una habitación o pasillo');return}
 if(dialog.open){dialog.close();clearPreview();return}if(floor.structure?.locked){status('Entidad bloqueada');return}const base=floor.y+floor.h/2,wall=objects.filter(d=>d.type==='Pared'&&(d.level||'base')===(floor.level||'base')&&Math.abs(d.x-floor.x)<=floor.w/2+.1&&Math.abs(d.z-floor.z)<=floor.depth/2+.1).sort((a,b)=>b.h-a.h)[0],oldHeight=wall?.h??3;
 const snapshot=objects.map(d=>({...d}));dialog.replaceChildren();const title=document.createElement('h2');title.textContent='Editar mapa · '+floor.name;dialog.append(title);
 const fields={};function field(k,label,value){const l=document.createElement('label'),i=document.createElement('input');i.type='number';i.step='.05';i.value=value;l.append(label,i);dialog.append(l);fields[k]=i;const slider=document.createElement('input');slider.type='range';slider.min=k==='elevation'?value-5:k==='thickness'?0:.3;slider.max=k==='elevation'?value+5:k==='thickness'?1:Math.max(value*2,5);slider.step='.05';slider.value=value;slider.style.width='100%';slider.oninput=()=>{i.value=slider.value;update()};i.oninput=()=>{slider.value=i.value;update()};dialog.append(slider)}
 field('width','Anchura X (m)',floor.w);field('length','Longitud Z (m)',floor.depth);field('height','Altura (m)',oldHeight);field('elevation','Cota del suelo (m)',base);field('thickness','Grosor paredes (0 = conservar)',0);
 const anchor=document.createElement('select');for(const [v,t] of [['min','Fijar borde mínimo'],['center','Desde el centro'],['max','Fijar borde máximo']])anchor.add(new Option(t,v));dialog.append(anchor);
 const label=document.createElement('label'),connected=document.createElement('input');connected.type='checkbox';connected.checked=true;label.append('Desplazar resto de la planta',connected);dialog.append(label);
 const info=document.createElement('p');info.textContent='Las dimensiones de muebles y puertas se conservan. Revisa las conexiones antes de guardar.';dialog.append(info);
 function calculate(){return resizeRegion(snapshot,getLevels(),floor.id,{...Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,Number(v.value)])),oldHeight,anchor:anchor.value,connected:connected.checked})}
 let frame=0;function update(){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(!dialog.open)return;try{const r=calculate();previewScene(snapshot,r.objects);info.textContent=r.changed+' elementos afectados · vista previa'}catch(e){clearPreview();info.textContent=e.message}})}anchor.onchange=connected.onchange=update;
 const preview=document.createElement('button');preview.textContent='Comprobar';preview.onclick=()=>{try{info.textContent=calculate().changed+' elementos afectados'}catch(e){info.textContent=e.message}};const ok=document.createElement('button');ok.textContent='Aplicar';ok.onclick=()=>{try{if(getObjects()!==objects||JSON.stringify(getObjects())!==JSON.stringify(snapshot))throw Error('La escena ha cambiado; cancela y vuelve a abrir');const r=calculate();clearPreview();apply(r.objects);dialog.close();status(r.changed+' elementos reajustados · Deshacer disponible')}catch(e){info.textContent=e.message}};const cancel=document.createElement('button');cancel.textContent='Cancelar';cancel.onclick=()=>dialog.close();dialog.append(preview,ok,cancel);dialog.onclose=()=>{cancelAnimationFrame(frame);clearPreview()};dialog.show();update();
 }
}
