// Window runs are stored on their source. Each slot is a regular, stable opening.
import {placeOpening,openingOffset} from './architecture-openings.js?v=6565';
const rad=Math.PI/180;
const axis=w=>[Math.cos((w.rot||0)*rad),-Math.sin((w.rot||0)*rad)];
const project=(w,p)=>{const [x,z]=axis(w);return (p.x-w.x)*x+(p.z-w.z)*z};
const level=w=>w.level||'base';
export function oppositeWalls(rows,w){
 const [x,z]=axis(w),options=[];
 for(const v of rows){
  if(v.id===w.id||v.type!=='Pared'||level(w)!==level(v))continue;
  const distance=Math.abs((v.x-w.x)*z-(v.z-w.z)*x);
  if(distance<=(v.depth+w.depth)/2||Math.abs(Math.sin(((v.rot||0)-(w.rot||0))*rad))>.001)continue;
  if(Math.abs(project(w,v))>=(v.w+w.w)/2)continue;
  options.push({wall:v,distance});
 }
 return options.sort((a,b)=>a.distance-b.distance);
}
const slots=(rows,id)=>rows.filter(d=>d.type==='Ventana'&&d.windowSource===id);
export function releaseArray(rows,id){
 for(const d of rows){
  if(d.id===id)delete d.windowArray;
  if(d.windowSource===id){delete d.windowSource;delete d.windowSlot;Object.assign(d,structuredClone(d))}
 }
}
export function unlinkDeletedWindows(rows,ids){
 for(const d of rows)if(ids.has(d.id)||ids.has(d.wallId)){
  if(d.windowSource)releaseArray(rows,d.windowSource);
  if(d.windowArray)releaseArray(rows,d.id);
 }
}
export function windowPlan(rows,source,cfg,uid){
 const w=rows.find(o=>o.id===source.wallId&&o.type==='Pared');
 if(!w||source.type!=='Ventana'||source.windowSource)throw Error('Selecciona una ventana original colocada en una pared.');
 const {count,mode,step,margin,opposite}=cfg;
 const dest=opposite&&oppositeWalls(rows,w).find(v=>v.wall.id===opposite)?.wall;
 if(opposite&&!dest)throw Error('La pared opuesta debe ser paralela y de la misma planta.');
 const previous=slots(rows,source.id),bySlot=new Map(previous.map(v=>[v.windowSlot,v]));
 if([w,dest,source,...previous].some(o=>o?.structure?.locked)||previous.some(d=>rows.some(r=>r.id===d.wallId&&r.structure?.locked)))throw Error('Hay elementos bloqueados en la serie.');
 if(!Number.isInteger(count)||count<1||count>64)throw Error('Elige entre 1 y 64 ventanas por pared.');
 const spread=mode==='spread';
 if(spread&&(!Number.isFinite(margin)||margin<0||2*margin+source.w>w.w+.0001))throw Error('Los márgenes no caben en la pared.');
 const pitch=spread?(w.w-2*margin-source.w)/Math.max(count-1,1):step;
 if(count>1&&(!Number.isFinite(pitch)||pitch<source.w+.025-.00001))throw Error('Deja al menos 2,5 cm entre ventanas.');
 const first=spread?(count===1?0:-(count-1)*pitch/2):openingOffset(source,w);
 const occupied=rows.filter(v=>v.id!==source.id&&v.windowSource!==source.id),created=[];
 function place(wall,u,key,i,y){
  const main=key==='A0',old=main?source:bySlot.get(key);
  const candidate={...source,id:old?.id??uid(),wallId:wall.id,offset:u,y};
  delete candidate.windowArray;
  if(main)candidate.windowArray={...cfg};
  else{
   candidate.windowSource=source.id;candidate.windowSlot=key;
   candidate.name=old?.name||((source.name||'Ventana')+' · '+key[0]+(i+1));
   for(const k of ['parentId','cloneGroup','duplicateFamily','structure','logic','prefabId','prefabInstance','moduleId','keyframes']){
    if(old&&Object.hasOwn(old,k))candidate[k]=old[k];else delete candidate[k];
   }
  }
  let placed;
  try{placed=placeOpening(candidate,wall,occupied,u)}catch{}
  if(!placed||Math.abs(placed.offset-u)>.0001||Math.abs(placed.y-y)>.0001||Math.abs(placed.h-source.h)>.0001||Math.abs(placed.w-source.w)>.0001)
   throw Error('Ventana '+(i+1)+' en '+(wall.name||wall.id)+': fuera del muro o solapada con otro vano o cruce.');
  occupied.push(placed);created.push(placed);return placed;
 }
 for(let i=0;i<count;i++){
  const a=place(w,first+i*(mode==='left'?-1:1)*pitch,'A'+i,i,source.y);
  if(dest)place(dest,project(dest,a)+(cfg.shift||0),'B'+i,i,source.y);
 }
 const updates=new Map(created.map(o=>[o.id,o]));
 const removed=previous.filter(v=>!updates.has(v.id));
 const next=rows.filter(v=>v.windowSource!==source.id||updates.has(v.id)).map(o=>updates.get(o.id)||o);
 const oldIds=new Set(rows.map(o=>o.id));
 next.push(...created.filter(o=>!oldIds.has(o.id)));
 return {next,created,removed,pitch};
}
export function syncWindowArrays(rows){
 const errors=[];
 for(const source of rows){
  if(!source.windowArray||source.type!=='Ventana')continue;
  try{
   const plan=windowPlan(rows,source,source.windowArray,()=>{throw Error('Faltan ventanas. Edita el array para reconstruirlo.')});
   const changes=new Map(plan.created.map(d=>[d.id,d]));
   for(const d of rows){
    const value=changes.get(d.id);if(!value)continue;
    if(d!==source)for(const k of Object.keys(d))if(!Object.hasOwn(value,k)&&/^(openingProfile|archRatio|visual|src|windowGlass|material|texture)/.test(k))delete d[k];
    Object.assign(d,value);
   }
  }catch(e){errors.push((source.name||'Array')+' · '+e.message)}
 }
 return errors;
}
export function windowInspector(el,d,rows,{uid,apply,release,focus,preview,current}){
 if(d.type!=='Ventana'||!d.wallId)return;
 const source=d.windowSource?rows.find(o=>o.id===d.windowSource):d;
 const card=document.createElement('section');card.className='matCard';el.append(card);
 function add(parent,tag,text){const n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
 function button(parent,title,fn){const b=add(parent,'button',title);b.type='button';b.onclick=fn;return b}
 add(card,'b','Array de ventanas');
 if(!source){button(card,'Desvincular ventana',()=>release(d.windowSource));return}
 const cfg=source.windowArray;
 if(source!==d){
  add(card,'p','Copia vinculada. Cambia las medidas, el arco y el material en la original.');
  button(card,'Seleccionar original',()=>focus(source.id));
 }
 if(cfg)add(card,'p',cfg.count+' por pared · '+(cfg.opposite?'dos paredes':'una pared'));
 button(card,cfg?'Editar array…':'Crear array…',()=>open(false));
 if(!cfg)button(card,'Duplicar en pared opuesta…',()=>open(true));
 if(cfg)button(card,'Desvincular y conservar ventanas',()=>release(source.id));
 function open(pair){
  const wall=rows.find(w=>w.id===source.wallId);if(!wall)return;
  const choices=oppositeWalls(rows,wall),dlg=document.createElement('dialog');
  dlg.style.cssText='position:fixed;inset:10% 12px auto auto;margin:0;padding:16px;width:min(322px,94vw);max-height:85vh;overflow:auto;background:#182128;color:#e3edf2;border:1px solid #536474;border-radius:12px;box-shadow:0 6px 24px #0008';
  const head=add(dlg,'header','Array de ventanas');head.style.cssText='font:bold 16px system-ui;cursor:move;touch-action:none';
  add(dlg,'p',(wall.name||'Pared')+' · '+wall.w.toFixed(2)+' m');
  function field(title,value,options){
   const label=add(dlg,'label',title),input=add(label,options?'select':'input','');
   label.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:6px;margin:10px 0;font-size:12px';
   input.style.width=options?'158px':'86px';
   if(options)for(const [v,t] of options)input.add(new Option(t,v));
   else {input.type='number';input.step='any'}
   input.value=value;return input;
  }
  const count=field('Cantidad por pared',pair?1:cfg?.count??Math.min(3,Math.max(1,Math.floor(wall.w/(source.w+.15)))));
  count.min=1;count.max=64;count.step=1;
  const mode=field('Distribución',pair?'right':cfg?.mode??'spread',[['spread','Entre márgenes'],['right','Desde original +'],['left','Desde original −']]);
  const margin=field('Margen lateral (m)',cfg?.margin??+Math.min(.4,Math.max(0,(wall.w-count.value*source.w)/4)).toFixed(3));
  const step=field('Entre centros (m)',cfg?.step??+(source.w+.5).toFixed(3));
  const opposite=field('Pared opuesta',pair?choices[0]?.wall.id??'':cfg?.opposite??'',[['','Solo esta pared'],...choices.map(({wall:w,distance})=>[w.id,(w.name||w.id)+' · '+distance.toFixed(2)+' m'])]);
  const shift=field('Desfase opuesta (m)',cfg?.shift??0);
  const note=add(dlg,'small',''),info=add(dlg,'p','');info.setAttribute('role','status');
  let clear=null,plan=null;
  const ok=button(dlg,'Aplicar array',()=>{
   if(!plan||!current())return;
   if(plan.removed.length&&!confirm('Se retirarán '+plan.removed.length+' copias de este array. ¿Continuar?'))return;
   const value=plan;close();apply(value,source.id)
  });
  button(dlg,'Cancelar',close);
  function close(){clear?.();clear=null;dlg.close();dlg.remove()}
  function update(){
   clear?.();clear=null;plan=null;ok.disabled=true;
   const spread=mode.value==='spread',other=choices.find(v=>String(v.wall.id)===opposite.value)?.wall;
   margin.parentElement.style.display=spread?'flex':'none';step.parentElement.style.display=spread?'none':'flex';shift.parentElement.style.display=other?'flex':'none';
   note.textContent='La cantidad incluye la original. '+(spread?'La original se desplaza al primer hueco. ':'El paso se mide de centro a centro. ')+(choices.length?'Elige una pared para alinear una segunda fila.':'No se detectan paredes paralelas enfrente en esta planta.');
   try{
    if(pair&&!other)throw Error('Selecciona una pared paralela enfrente.');
    if(!current())throw Error('La escena ha cambiado. Cierra y vuelve a abrir el panel.');
    if([count,spread?margin:step,...(other?[shift]:[])].some(n=>!n.value||!Number.isFinite(n.valueAsNumber)))throw Error('Completa las medidas.');
    const config={count:+count.value,mode:mode.value,margin:+margin.value,step:+step.value,opposite:other?.id||null,shift:+shift.value};
    if(config.count===1&&!other&&!cfg)throw Error('Añade una segunda ventana o selecciona otra pared.');
    const result=windowPlan(rows,source,config,uid);
    clear=preview(result,source);plan=result;ok.disabled=false;
    info.style.color='#81edcd';info.textContent=result.created.length+' ventanas en total'+(config.count>1?' · Paso '+result.pitch.toFixed(3)+' m':'');
   }catch(e){info.style.color='#ffc18a';info.textContent=e.message}
  }
  head.onpointerdown=e=>{
   const r=dlg.getBoundingClientRect();head.setPointerCapture(e.pointerId);
   head.onpointermove=p=>{dlg.style.right='auto';dlg.style.left=Math.max(0,Math.min(innerWidth-r.width,r.left+p.clientX-e.clientX))+'px';dlg.style.top=Math.max(0,Math.min(innerHeight-r.height,r.top+p.clientY-e.clientY))+'px'};
   head.onlostpointercapture=()=>head.onpointermove=null;
  };
  dlg.onkeydown=e=>e.stopPropagation();dlg.oncancel=e=>{e.preventDefault();close()};dlg.oninput=update;
  document.body.append(dlg);dlg.showModal();update();
 }
}
