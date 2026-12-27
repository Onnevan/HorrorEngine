import {descendants} from './hierarchy.js?v=2';
// HorrorEngine: compatibility component descriptors and reusable single-entity prefabs.
export const components=[
 ['transform','Transformación',()=>true],
 ['visual','Representación visual',d=>!!(d.visual||d.src)||!['Sonido','Partículas','Trigger','Portal','NavPoint'].includes(d.type)],
 ['physics','Cuerpo rígido',d=>!!d.physicsDynamic],
 ['navigation','Navegación',d=>['Personaje','Enfermera'].includes(d.type)||['idle','wander','patrol'].includes(d.navMode)],
 ['animation','Animación',d=>!!(d.idleClip||d.walkClip||d.attackClip)],
 ['audio','Audio',d=>d.type==='Sonido'||d.sounds?.length>0||d.componentFlags?.audio===true],
 ['particles','Partículas GPU',d=>d.type==='Partículas'],
 ['logic','Lógica visual',d=>!!d.logic?.length||d.componentFlags?.logic===true],
 ['light','Iluminación',d=>d.type==='Luz']
];
export function entityComponents(d){return components.filter(c=>c[2](d)).map(([id,label])=>({id,label}))}
// Adapters write the legacy fields consumed by the existing runtime.
const agent=d=>['Personaje','Enfermera'].includes(d.type)||['idle','wander','patrol'].includes(d.navMode);
export const editableComponents=[
 {id:'physics',label:'Cuerpo rígido',allowed:d=>['Caja','Mesa','GLB'].includes(d.type)&&!d.terrain&&!agent(d),active:d=>!!d.physicsDynamic,enable:d=>{d.physicsDynamic=true;d.physicsMass??=5;d.physicsFriction??=.6;d.physicsBounce??=.1;d.physicsPush??=true},disable:d=>{d.physicsDynamic=false}},
 {id:'navigation',label:'Navegación IA',allowed:d=>d.type==='GLB'&&!d.terrain&&!d.physicsDynamic,active:agent,enable:d=>{d.navMode='wander';d.navSpeed??=1.25;d.navRange??=6},disable:d=>{d.navMode='off'}},
 {id:'audio',label:'Audio por eventos',allowed:d=>d.type!=='Sonido',active:d=>!!d.sounds?.length||d.componentFlags?.audio===true,enable:d=>{(d.componentFlags??={}).audio=true;d.sounds??=[]},disable:d=>{d.sounds=[];(d.componentFlags??={}).audio=false}},
 {id:'logic',label:'Lógica visual',allowed:()=>true,active:d=>!!d.logic?.length||d.componentFlags?.logic===true,enable:d=>{(d.componentFlags??={}).logic=true;d.logic??=[]},disable:d=>{d.logic=[];(d.componentFlags??={}).logic=false}}
];
export function changeComponent(d,id,enabled){const a=editableComponents.find(c=>c.id===id);if(!a||!a.allowed(d))return false;if(enabled)a.enable(d);else a.disable(d);return true}
export function componentInspector(el,d,api){const panel=document.createElement('section');panel.className='matCard';const title=document.createElement('b');title.textContent='Gestionar componentes';panel.append(title);const select=document.createElement('select');for(const a of editableComponents.filter(a=>a.allowed(d)&&!a.active(d)))select.add(new Option(a.label,a.id));const add=document.createElement('button');add.type='button';add.textContent='+ Añadir componente';add.disabled=!select.options.length;add.onclick=()=>api.change(select.value,true);panel.append(select,add);for(const a of editableComponents.filter(a=>a.allowed(d)&&a.active(d))){const row=document.createElement('label');row.textContent=a.label;const remove=document.createElement('button');remove.type='button';remove.textContent='Quitar';remove.onclick=()=>{if(confirm('¿Quitar '+a.label+'? Audio y lógica eliminan sus reglas o sonidos.'))api.change(a.id,false)};row.append(remove);panel.append(row)}const note=document.createElement('small');note.textContent='Los componentes estructurales y los propios del tipo de entidad se conservan. Física y navegación son excluyentes.';panel.append(note);el.append(panel)}
const key='he-prefabs-v1';
export function readPrefabs(){try{const p=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(p)?p:[]}catch{return []}}
function write(p){localStorage.setItem(key,JSON.stringify(p));window.dispatchEvent(new Event('he-change'))}
export function storePrefab(d,name,data=[d],compound=true){
 const members=[d,...(compound?descendants(data,d.id):[])];
 if(members.some(o=>o.wallId))throw Error('Los vanos necesitan su pared');
 const entities=JSON.parse(JSON.stringify(members));for(const entity of entities)delete entity.prefabLink;delete entities[0].parentId;
 const p={id:crypto.randomUUID(),name,entity:entities[0],entities};write([...readPrefabs(),p]);return p
}
export function storeModule(members,name){if(!members.length)throw Error('Selecciona entidades');const ids=new Set(members.map(d=>d.id));if(members.some(d=>d.wallId&&!ids.has(d.wallId)))throw Error('Incluye las paredes de todos los vanos');const entities=clone(members);for(const d of entities){delete d.prefabLink;if(!ids.has(d.parentId))delete d.parentId}const p={id:crypto.randomUUID(),name,entity:entities[0],entities,module:true};write([...readPrefabs(),p]);return p}
export function removePrefab(id){write(readPrefabs().filter(p=>p.id!==id))}
export function instantiatePrefab(p,position){
 const entities=JSON.parse(JSON.stringify(p.entities?.length?p.entities:[p.entity])),root=entities[0],ids=new Map(entities.map(d=>[d.id,crypto.randomUUID()]));
 const instance=crypto.randomUUID();const dx=position.x-root.x,dy=position.y-root.y,dz=position.z-root.z;
 for(const d of entities){const source=d.id;d.prefabLink={prefabId:p.id,instance,source,baseline:sharedProperties(d)};d.id=ids.get(d.id);if(ids.has(d.parentId))d.parentId=ids.get(d.parentId);else delete d.parentId;if(ids.has(d.wallId))d.wallId=ids.get(d.wallId);d.x+=dx;d.y+=dy;d.z+=dz;d.level=position.level;
 for(const rule of d.logic||[])for(const a of [...(rule.yes||[]),...(rule.no||[])])if(ids.has(a.target))a.target=ids.get(a.target);
 }root.name=p.name;return entities
}
// Explicit property-only synchronization; topology, transforms and scene references stay local.
const sharedKeys=['blockShape','colliderShape','colliderScale','colliderRadius','colliderHeight','colliderOffsetY','colliderProfile','color','visual','src','visualScale','material','materialName','materialRoughness','materialMetalness','materialNormal','textureMeters','physicsMass','physicsFriction','physicsBounce','physicsPush','navSpeed','navRange','navWait','navTurnSpeed','idleClip','walkClip','attackClip','intensity','lightType'];
function clone(v){return JSON.parse(JSON.stringify(v))}
function sharedProperties(d){return Object.fromEntries(sharedKeys.filter(k=>d[k]!==undefined).map(k=>[k,clone(d[k])]))}
function same(a,b){return JSON.stringify(a)===JSON.stringify(b)}
function sourceEntity(p,link){return (p.entities?.length?p.entities:[p.entity]).find(o=>o.id===link.source)}
export function publishPrefabProperties(d){const link=d.prefabLink;if(!link)throw Error('Entidad no vinculada');const all=readPrefabs(),p=all.find(p=>p.id===link.prefabId),src=p&&sourceEntity(p,link);if(!src)throw Error('Prefab original no disponible');for(const k of sharedKeys){if(d[k]===undefined)delete src[k];else src[k]=clone(d[k])}p.entity=p.entities?.[0]||src;write(all)}
export function syncPrefabProperties(data,prefabId,resetId){const p=readPrefabs().find(p=>p.id===prefabId);if(!p)throw Error('Prefab original no disponible');let count=0;for(const d of data){const link=d.prefabLink;if(link?.prefabId!==prefabId)continue;if(resetId&&d.id!==resetId)continue;const src=sourceEntity(p,link);if(!src)continue;const next=sharedProperties(src),old=link.baseline||{};for(const k of sharedKeys){if(resetId||same(d[k],old[k])){if(next[k]===undefined)delete d[k];else d[k]=clone(next[k])}}link.baseline=next;count++}return count}
export function prefabInspector(el,d,api){const panel=document.createElement('section');panel.className='matCard';const title=document.createElement('b');title.textContent='Componentes de entidad';panel.append(title);const summary=document.createElement('small');summary.textContent=entityComponents(d).map(c=>c.label).join(' · ');panel.append(summary);const name=document.createElement('input');name.placeholder='Nombre del prefab';name.value=d.name||d.type;panel.append(name);const label=document.createElement('label'),compound=document.createElement('input');compound.type='checkbox';compound.checked=true;label.append('Incluir descendientes',compound);panel.append(label);const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{try{fn()}catch(e){api.status(e.message)}};panel.append(b);return b};const select=document.createElement('select');function refresh(){select.replaceChildren();for(const p of readPrefabs())select.add(new Option(p.name+' · '+(p.entities?.length||1)+' entidades',p.id))}button('Guardar como prefab',()=>{storePrefab(d,name.value.trim()||d.type,api.data,compound.checked);refresh();api.status('Prefab guardado · sincroniza el proyecto para subirlo a la nube')});panel.append(select);button('Instanciar prefab',()=>{const p=readPrefabs().find(p=>p.id===select.value);if(p)api.add(instantiatePrefab(p,{x:d.x+.5,y:d.y,z:d.z+.5,level:d.level}))});button('Eliminar prefab de biblioteca',()=>{if(select.value&&confirm('¿Eliminar este prefab de la biblioteca local?')){removePrefab(select.value);refresh()}});refresh();if(d.prefabLink){const linked=document.createElement('small');linked.textContent='Instancia vinculada · propiedades compartidas';panel.append(linked);button('Publicar propiedades en prefab',()=>{if(confirm('¿Actualizar las propiedades compartidas del prefab original?')){publishPrefabProperties(d);api.status('Prefab actualizado; sincroniza las instancias')}});button('Actualizar instancias de esta escena',()=>api.sync(d.prefabLink.prefabId));button('Restablecer propiedades compartidas',()=>{if(confirm('¿Descartar las personalizaciones de propiedades compartidas de este objeto?'))api.sync(d.prefabLink.prefabId,d.id)});button('Desvincular objeto',()=>api.unlink())}el.append(panel)}
