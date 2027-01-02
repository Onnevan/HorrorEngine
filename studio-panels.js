import {storeTexture,textureURL} from './model-storage.js?v=6636';
import {pickImage} from './image-plane.js?v=6636';
import {surfaceMenu,surfaceIndex,surfaces} from './footsteps.js?v=601';
import {catalog,materialId,materialName,surfaceSpec} from './visuals.js?v=6636';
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

// Keep large PBR images out of localStorage and project undo snapshots.
export async function importMaterialMap(file,kind){
 if(!file||!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Selecciona una imagen PNG, JPG o WebP');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  const scale=Math.min(1,2048/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  const type=kind==='map'?'image/webp':'image/png';
  const blob=await new Promise(ok=>c.toBlob(ok,type,.93));
  if(!blob)throw Error('No se pudo convertir '+file.name);
  return {ref:await storeTexture(blob),aspect:c.width/c.height};
 }finally{URL.revokeObjectURL(url)}
}
function mapSlots(panel,d,m,change){
 for(const [key,label,base] of [
  ['textureNormal','Normal',m.normal],['textureRoughness','Roughness',m.roughnessMap],['textureAlpha','Alpha',null]
 ]){
  const row=node('div',null,'mapSlot'),pick=node('button',label),file=node('input'),img=node('img');
  file.type='file';file.accept='image/png,image/jpeg,image/webp';file.hidden=true;
  const src=d[key]||base;
  img.alt='';img.hidden=true;
  if(src)textureURL(src).then(url=>{img.onload=()=>img.hidden=false;img.src=url}).catch(()=>pick.title='Textura no disponible');
  pick.type='button';pick.title='Elegir '+label+' · PNG, JPG o WebP';
  pick.append(node('small',d[key]?'Sustituir':base||m.procedural&&key!=='textureAlpha'?'Base · cambiar':'Añadir…'));
  pick.onclick=()=>file.click();
  file.onchange=async()=>{
   const selected=file.files[0];if(!selected)return;
   pick.disabled=true;pick.textContent='Cargando…';
   try{
    const {ref}=await importMaterialMap(selected,key);
    if(panel.isConnected)change(key,ref)
   }catch(e){alert(e.message)}
   finally{file.value='';pick.disabled=false;pick.textContent=label}
  };
  row.append(img,pick,file);
  if(d[key]){
   const clear=node('button','×');clear.type='button';clear.title='Quitar '+label+' personalizado';
   clear.setAttribute('aria-label',clear.title);clear.onclick=()=>change(key,null);row.append(clear)
  }
  panel.append(row)
 }
 if(d.textureNormal){
  const dx=node('label','Normal DirectX · invertir Y'),box=node('input');box.type='checkbox';
  box.checked=!!d.textureNormalDX;box.onchange=()=>change('textureNormalDX',box.checked);dx.append(box);panel.append(dx);
  const test=node('button','Comprobar relieve con luz rasante');test.type='button';test.onclick=()=>document.querySelector('[data-shade="relief"]')?.click();panel.append(test)
 }
 if(d.textureAlpha)panel.append(node('small','Alpha en gris · negro transparente, blanco opaco. Corte 0 para transparencia gradual.'))
}
export function materialPanel(el,d,change,users=1,objects=[]){
 const id=materialId(d),m=surfaceSpec(d)||{};
 const panel=node('section',null,'matCard'),head=node('div',null,'matHead');
 const preview=node('div',null,'matPreview');
 preview.style.backgroundColor='#'+(d.materialTint??(id?0xffffff:d.color)).toString(16).padStart(6,'0');
 if(m.map){const img=node('img');img.alt='';textureURL(m.map).then(url=>img.src=url).catch(()=>img.hidden=true);preview.append(img)}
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
 if(d.type==='Pared'){
  const sideTitle=node('b','MATERIALES POR LADO');panel.append(sideTitle);
  const choices=['',...Object.keys(catalog.materials)];
  for(const [key,labelText] of [['front','Cara A (+Z)'],['back','Cara B (−Z)']]){
   const row=node('label',labelText),selectSide=node('select');
   for(const value of choices)selectSide.add(new Option(value.replaceAll('_',' ')||'Heredar material general',value));
   selectSide.value=d.wallMaterials?.[key]||'';
   selectSide.onchange=()=>change(key==='front'?'wallMaterialFront':'wallMaterialBack',selectSide.value);
   row.append(selectSide);panel.append(row);
  }
  const note=node('small','Las dos caras pueden tener materiales distintos. Los cantos y el espesor conservan el material general.');panel.append(note);
 }
 const upload=node('button','Albedo · elegir textura…');upload.type='button';
 upload.onclick=()=>pickImage(info=>{
  if(!panel.isConnected)return;
  change('importTexture',info)
 },message=>alert(message));
 panel.append(upload);mapSlots(panel,d,m,change);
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
  ['textureOffsetX','UV Offset X',0,-1,1,.001],
  ['textureOffsetY','UV Offset Y',0,-1,1,.001],
  ...(d.textureAlpha?[['textureAlphaCutoff','Corte alpha',.5,0,1,.01]]:[]),
  ['materialRoughness','Rugosidad',d.textureRoughness||m.roughnessMap||m.procedural?1:m.roughness??.85,0,1,.01],
  ['materialNormal','Relieve',d.textureNormal?1:m.normalStrength??.65,-5,5,.05],
  ['materialMetalness','Metalizado',m.metalness??0,0,1,.01]
 ]){
  const row=node('label',name),number=node('input');
  if(key==='materialNormal')row.title='Negativo invierte el relieve · 0 lo anula · positivo lo conserva';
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

export function wallMaterialPicker(onPick){
 const overlay=node('div',null,'heWallMaterialPicker'),dialog=node('section',null,'heWallMaterialDialog');
 Object.assign(overlay.style,{position:'fixed',inset:'0',zIndex:'10000',background:'rgba(0,0,0,.62)',display:'grid',placeItems:'center',padding:'18px'});
 Object.assign(dialog.style,{background:'#202a31',border:'1px solid #53636b',borderRadius:'12px',padding:'14px',width:'min(440px,94vw)',maxHeight:'80vh',overflow:'auto',color:'#f1f5f6',boxShadow:'0 12px 40px #0009'});
 const heading=node('h3','Aplicar material a la cara');dialog.append(heading);
 const grid=node('div');Object.assign(grid.style,{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(76px,1fr))',gap:'9px'});
 const add=(id,name,def)=>{const b=node('button');Object.assign(b.style,{display:'flex',flexDirection:'column',alignItems:'center',gap:'4px',padding:'5px',background:'#303c44',border:'1px solid #52616a',borderRadius:'7px',color:'white',minWidth:'0'});const thumb=node('div');Object.assign(thumb.style,{width:'64px',height:'64px',background:'#59636a',backgroundSize:'cover',backgroundPosition:'center',borderRadius:'4px',overflow:'hidden'});
  if(def?.map)thumb.style.backgroundImage='url("'+def.map+'")';
  else if(def?.procedural){try{const source=procedural(id)?.map?.image;if(source){const c=node('canvas');c.width=c.height=64;c.getContext('2d').drawImage(source,0,0,64,64);thumb.append(c)}}catch{}}
  else if(def?.color)thumb.style.backgroundColor='#'+Number(def.color).toString(16).padStart(6,'0');
  b.append(thumb,node('small',name));b.onclick=()=>{onPick(id);overlay.remove()};grid.append(b)};
 add('','Heredar material general',null);
 for(const [id,def] of Object.entries(catalog.materials))add(id,id.replaceAll('_',' '),def);
 const cancel=node('button','Cancelar');cancel.onclick=()=>overlay.remove();dialog.append(grid,cancel);overlay.append(dialog);overlay.addEventListener('pointerdown',e=>{if(e.target===overlay)overlay.remove()});document.body.append(overlay);
}
