import * as T from 'three';
import {entityQuaternion,saveEntityRotation} from './entity-transform.js?v=6567';
// Authoring hierarchy: world-space serialization for legacy runtime compatibility.
const types=new Set(['GLB','Caja','Mesa','Objeto','Imagen','Luz','Sonido','Partículas']);
export const eligible=d=>types.has(d.type)&&!d.wallId&&!d.terrain;
export function descendants(data,id){const seen=new Set([id]),out=[];function visit(p){for(const d of data)if(d.parentId===p&&!seen.has(d.id)){seen.add(d.id);out.push(d);visit(d.id)}}visit(id);return out}
export function canParent(data,d,p){return !!p&&eligible(d)&&eligible(p)&&d.id!==p.id&&(d.level||'base')===(p.level||'base')&&!descendants(data,d.id).some(x=>x.id===p.id)}
export function moveChildren(data,d,before){
 const q=entityQuaternion(T,d).multiply(entityQuaternion(T,before).invert());
 const pos=new T.Vector3(d.x,d.y,d.z);
 for(const child of descendants(data,d.id)){
  const v=new T.Vector3(child.x-before.x,child.y-before.y,child.z-before.z).applyQuaternion(q).add(pos);
  child.x=v.x;child.y=v.y;child.z=v.z;saveEntityRotation(T,child,q.clone().multiply(entityQuaternion(T,child)));
 }
}
export function hierarchyInspector(el,data,d,change){if(!eligible(d))return;const panel=document.createElement('section');panel.className='matCard';const label=document.createElement('label');label.textContent='Jerarquía · objeto padre';const select=document.createElement('select');select.add(new Option('Sin padre',''));for(const p of data.filter(p=>canParent(data,d,p)))select.add(new Option(p.name,p.id));select.value=d.parentId||'';select.onchange=()=>change(select.value);label.append(select);panel.append(label);const note=document.createElement('small');note.textContent=descendants(data,d.id).length+' descendientes · heredan posición y giro Y al editar. En juego: accesorios sin colisión ni IA; escala del padre animada compatible.';panel.append(note);el.append(panel)}

// Runtime attachments retain world-space roots for interaction and audio queries.
// Only passive, non-colliding children are supported; never override physics or AI.
export function runtimeHierarchy(T,objects,roots,solids,walk,pickups){
 const byId=new Map(objects.map(d=>[d.id,d])),blocked=new Set([...solids,...walk,...pickups.map(p=>p.d)].map(d=>d.id)),links=new Map(),ordered=[],visiting=new Set(),done=new Set();
 for(const d of objects){const p=byId.get(d.parentId),child=roots.get(d.id),parent=roots.get(d.parentId);if(!p||!child||!parent||!canParent(objects,d,p)||blocked.has(d.id)||d.physicsDynamic||['idle','wander','patrol'].includes(d.navMode)||!['GLB','Imagen','Luz','Sonido'].includes(d.type))continue;
 parent.updateMatrix();child.updateMatrix();links.set(d.id,{child,parent,parentId:p.id,local:parent.matrix.clone().invert().multiply(child.matrix),last:new T.Matrix4(),result:new T.Matrix4()})}
 function visit(id){if(done.has(id)||visiting.has(id))return;visiting.add(id);const a=links.get(id);if(links.has(a.parentId))visit(a.parentId);visiting.delete(id);done.add(id);ordered.push(a)}
 for(const id of links.keys())visit(id);
 return {tick(){let changed=false;for(const a of ordered){a.parent.updateMatrix();a.result.multiplyMatrices(a.parent.matrix,a.local);if(!a.result.equals(a.last)){a.result.decompose(a.child.position,a.child.quaternion,a.child.scale);a.child.updateMatrix();a.last.copy(a.result);changed=true}}return changed},count:ordered.length}
}

