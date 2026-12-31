import {pickImage} from './image-plane.js?v=599';
import {surfaceMenu,surfaceIndex,surfaces} from './footsteps.js?v=601';
import {catalog,materialId,materialName,surfaceSpec} from './visuals.js?v=6580';
import {procedural} from './pbr.js?v=6580';

const node=(tag,text,cls)=>{
 const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;
};
const categories={Jugador:['Player'],Personajes:['Personaje','Enfermera'],Navegación:['NavPoint'],
 Luces:['Luz'],Objetos:['Objeto','Mesa','Silla','Armario','Cama','Caja','GLB'],Imágenes:['Imagen'],
 Partículas:['Partículas'],Sonidos:['Sonido','Audio','Sound'],Arquitectura:['Pared','Suelo','Techo','Escalera','Rampa','Puerta','Ventana'],
 Entorno:['Entorno'],Vegetación:[],Animales:[],Lógica:['Trigger','Portal','Inicio'],Otros:[]
};
function category(d){
 if(d.type==='GLB'&&d.navMode&&d.navMode!=='off')return 'Personajes';
 if(d.terrain)return 'Entorno';
 if(d.outdoorKind)return ({tree:'Vegetación',animal:'Animales',cabin:'Arquitectura'})[d.outdoorKind]||'Entorno';
 return Object.keys(categories).find(k=>categories[k].includes(d.type))||'Otros';
}
const collapsed=new Set();
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export function outliner(container,search,items,selected,makeRow){
 const scroll=container.scrollTop;
 const buckets=new Map(Object.keys(categories).map(k=>[k,[]]));
 for(const d of items)buckets.get(category(d)).push(d);
 const groups=[];
 container.replaceChildren();
 for(const [title,entries] of buckets){
  if(!entries.length)continue;
  const section=node('details',null,'sceneGroup'),header=node('summary',title),count=node('span');
  header.append(count);section.append(header);container.append(section);
  const rows=entries.map(d=>{
   const row=makeRow(d);row.className='sceneRow';section.append(row);
   return {row,key:normalize([title,d.type,d.name].join(' '))};
  });
  if(entries.some(d=>d.id===selected))collapsed.delete(title);
  header.onclick=e=>{
   e.preventDefault();
   section.open=!section.open;
   if(!search.value.trim())section.open?collapsed.delete(title):collapsed.add(title);
  };
  groups.push({section,count,rows,title});
 }
 const empty=node('p','', 'sceneEmpty');container.append(empty);
 search.oninput=()=>{
  const q=normalize(search.value.trim());let total=0;
  for(const {section,count,rows,title} of groups){
   let n=0;
   for(const {row,key} of rows){row.hidden=!key.includes(q);if(!row.hidden)n++}
   total+=n;count.textContent=n;section.hidden=!n;section.open=!!q||!collapsed.has(title);
  }
  empty.hidden=total>0;empty.textContent=q?'Sin coincidencias':'Planta vacía';
 };
 search.oninput();container.scrollTop=scroll;
}

export function materialPanel(el,d,change,users=1,objects=[]){
 const id=materialId(d),m=surfaceSpec(d)||{};
 const panel=node('section',null,'matCard'),head=node('div',null,'matHead');
 const preview=node('div',null,'matPreview');
 preview.style.backgroundColor='#'+(d.materialTint??(id?0xffffff:d.color)).toString(16).padStart(6,'0');
 if(m.map){const img=node('img');img.src=m.map;img.alt='';preview.append(img)}
 else if(m.procedural){
  const source=procedural(id,d.boardStagger).map?.image;
  if(source){const c=node('canvas');c.width=c.height=72;c.getContext('2d').drawImage(source,0,0,72,72);preview.append(c)}
 }
 const title=node('div'),select=node('select');
 select.setAttribute('aria-label','Material');
 for(const key of ['',...Object.keys(catalog.materials)])select.add(new Option(key.replaceAll('_',' ')||'Sin textura',key));
 const choices=new Map();
 for(const o of [d,...objects])if(o.material?.startsWith('custom_')&&o.textureImage)choices.set(o.material,o.textureLabel||'Imagen');
 for(const [key,name] of choices)select.add(new Option('Personalizada · '+name,key));
 select.value=id;select.onchange=()=>change('material',select.value);
 title.append(node('b','MATERIAL'),select);head.append(preview,title);panel.append(head);el.append(panel);const shared=node('div',`${materialName(d)||'Sin textura'} · ${users} usuarios`);panel.append(shared);if(id){const duplicate=node('button','Duplicar material');duplicate.onclick=()=>{const name=prompt('Nombre del nuevo material',materialName(d)+' copia');if(name?.trim())change('materialName',name.trim())};panel.append(duplicate)}
 const upload=node('button','Elegir textura personalizada…');upload.type='button';
 upload.onclick=()=>pickImage(info=>{
  if(!panel.isConnected)return;
  change('importTexture',info)
 },message=>alert(message));
 panel.append(upload);
 if(id?.startsWith('listones_')){
  const row=node('label','Juntas'),pattern=node('select');
  pattern.add(new Option('Alineadas','0'));pattern.add(new Option('Alternas · ½ tabla','1'));
  pattern.value=d.boardStagger?'1':'0';pattern.onchange=()=>change('boardStagger',pattern.value==='1');
  row.append(pattern);panel.append(row)
 }
 const stochastic=node('label','Antirrepetición (atlas aleatorio)');const toggle=node('input');toggle.type='checkbox';toggle.checked=d.textureStochastic===true;toggle.onchange=()=>change('textureStochastic',toggle.checked);stochastic.append(toggle);panel.append(stochastic);const index=surfaceMenu(),auto=surfaceIndex({...d,footIndex:null},id);
 index.prepend(new Option('Auto · '+auto+' '+surfaces[auto],'-1'));
 index.value=String(d.footIndex??-1);
 index.onchange=()=>change('footIndex',index.value==='-1'?null:Number(index.value));
 const surface=node('label','Índice de pisada');surface.append(index);panel.append(surface);
 const tint=node('input');tint.type='color';tint.value='#'+(d.materialTint??0xffffff).toString(16).padStart(6,'0');
 tint.onchange=()=>change('materialTint',parseInt(tint.value.slice(1),16));
 const label=node('label','Tinte');label.append(tint);panel.append(label);
 for(const [key,name,def,min,max,step] of [
  ['textureMeters','Escala (m)',m.meters??1,.1,null,.1],
  ['textureTileU','Tiling U · horizontal',1,.05,16,.05],
  ['textureTileV','Tiling V · vertical',1,.05,16,.05],
  ['materialRoughness','Rugosidad',m.roughnessMap||m.procedural?1:m.roughness??.85,0,1,.01],
  ['materialNormal','Relieve',m.normalStrength??.65,0,3,.05],
  ['materialMetalness','Metalizado',m.metalness??0,0,1,.01]
 ]){
  const row=node('label',name),number=node('input');
  Object.assign(number,{type:'number',min,step,value:d[key]??def});
  if(max!==null){
   number.max=max;
   const slider=node('input');
   Object.assign(slider,{type:'range',min,max,step,value:number.value});
   slider.setAttribute('aria-label',name);
   slider.oninput=()=>{number.value=slider.value};
   slider.onchange=()=>change(key,Number(slider.value));row.append(slider);
  }
  number.onchange=()=>change(key,Math.min(max??Infinity,Math.max(min,Number(number.value))));
  row.append(number);panel.append(row);
 }
}
