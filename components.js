// HorrorEngine: compatibility component descriptors and reusable single-entity prefabs.
export const components=[
 ['transform','Transformación',()=>true],
 ['visual','Representación visual',d=>!!(d.visual||d.src)||!['Sonido','Partículas','Trigger','Portal','NavPoint'].includes(d.type)],
 ['physics','Cuerpo rígido',d=>!!d.physicsDynamic],
 ['navigation','Navegación',d=>['Personaje','Enfermera'].includes(d.type)||['idle','wander','patrol'].includes(d.navMode)],
 ['animation','Animación',d=>!!(d.idleClip||d.walkClip||d.attackClip)],
 ['audio','Audio',d=>d.type==='Sonido'||!!d.sounds?.length],
 ['particles','Partículas GPU',d=>d.type==='Partículas'],
 ['logic','Lógica visual',d=>!!d.logic?.length],
 ['light','Iluminación',d=>d.type==='Luz']
];
export function entityComponents(d){return components.filter(c=>c[2](d)).map(([id,label])=>({id,label}))}
const key='he-prefabs-v1';
export function readPrefabs(){try{const p=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(p)?p:[]}catch{return []}}
function write(p){localStorage.setItem(key,JSON.stringify(p))}
export function storePrefab(d,name){if(d.wallId)throw Error('Los vanos necesitan su pared');const entity=JSON.parse(JSON.stringify(d));const p={id:crypto.randomUUID(),name,entity};write([...readPrefabs(),p]);return p}
export function removePrefab(id){write(readPrefabs().filter(p=>p.id!==id))}
export function instantiatePrefab(p,position){const d=JSON.parse(JSON.stringify(p.entity)),old=d.id;d.id=crypto.randomUUID();d.name=p.name;Object.assign(d,position);for(const rule of d.logic||[])for(const a of [...(rule.yes||[]),...(rule.no||[])])if(a.target===old)a.target=d.id;return d}
export function prefabInspector(el,d,api){const panel=document.createElement('section');panel.className='matCard';const title=document.createElement('b');title.textContent='Componentes de entidad';panel.append(title);const summary=document.createElement('small');summary.textContent=entityComponents(d).map(c=>c.label).join(' · ');panel.append(summary);const name=document.createElement('input');name.placeholder='Nombre del prefab';name.value=d.name||d.type;panel.append(name);const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{try{fn()}catch(e){api.status(e.message)}};panel.append(b);return b};const select=document.createElement('select');function refresh(){select.replaceChildren();for(const p of readPrefabs())select.add(new Option(p.name+' · '+p.entity.type,p.id))}button('Guardar como prefab',()=>{storePrefab(d,name.value.trim()||d.type);refresh();api.status('Prefab guardado en este navegador')});panel.append(select);button('Instanciar prefab',()=>{const p=readPrefabs().find(p=>p.id===select.value);if(p)api.add(instantiatePrefab(p,{x:d.x+.5,y:d.y,z:d.z+.5,level:d.level}))});button('Eliminar prefab de biblioteca',()=>{if(select.value&&confirm('¿Eliminar este prefab de la biblioteca local?')){removePrefab(select.value);refresh()}});refresh();el.append(panel)}
