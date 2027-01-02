import {weaponSettings,weaponInspector,mountGrip} from './weapons.js?v=6648';
import {visualSource,isPickup,inventoryName} from './entities.js?v=6582';

export function definition(d){
 if(!d.weapon?.enabled)return null;
 const src=visualSource(d);
 if(!isPickup(d)||!src||!d.weapon?.enabled)return null;
 return weaponSettings({...d.weapon,src,id:'item-'+d.id,item:inventoryName(d)})
}
export function equipmentPanel(el,d,data,commit,root){
 if(isPickup(d)&&visualSource(d)){
  const fold=document.createElement('details'),head=document.createElement('summary');head.textContent='Arma · agarre y combate';fold.append(head);el.append(fold);fold.open=!!d.weapon?.enabled;
  const hint=document.createElement('small');hint.textContent='Usa un nombre de inventario distinto para cada tipo de arma. Se utiliza el GLB de este objeto.';fold.append(hint);
  weaponInspector(fold,d.weapon,v=>{const {src,item,id,...settings}=v;commit({weapon:settings})},[],true);
  return
 }
 if(!['Personaje','Enfermera'].includes(d.type)&&!(d.type==='GLB'&&d.navMode&&d.navMode!=='off'))return;
 const card=document.createElement('section');card.className='matCard';
 const title=document.createElement('b');title.textContent='Arma del NPC';card.append(title);
 function select(label,key,choices){
  const l=document.createElement('label'),s=document.createElement('select');l.textContent=label;
  for(const [id,name] of choices)s.add(new Option(name,id));
  if(d[key]&&!choices.some(([id])=>String(id)===String(d[key])))s.add(new Option('Sin resolver · '+d[key],d[key]));
  s.value=d[key]||'';s.onchange=()=>commit({[key]:s.value});l.append(s);card.append(l)
 }
 select('Recogida','weaponPickup',[['','Sin arma'],['near','Al pasar cerca (1 m)'],...data.filter(o=>o!==d&&definition(o)).map(o=>[String(o.id),'Al iniciar · '+o.name])]);
 const bones=[];root?.traverse(o=>{if(o.isBone&&o.name)bones.push([o.name,o.name])});
 select('Hueso de agarre','weaponBone',[['','Usar ajuste del arma'],...bones]);
 const note=document.createElement('small');note.textContent='El NPC toma el objeto de la escena. El comportamiento hostil y las animaciones se configuran en IA.';card.append(note);el.append(card)
}
export function handBone(root,v,override){
 const exact=override||v.bone,left=v.hand==='left',side=left?'left':'right',suffix=left?'l':'r';
 let best=null,score=0;
 root.traverse(o=>{
  if(!o.isBone)return;
  const n=o.name.toLowerCase().replace(/[^a-z0-9]/g,'');
  const rank=exact?(o.name===exact?10:0):n==='hand'+suffix?4:n.endsWith(side+'hand')||n.endsWith('defhand'+suffix)?3:n.endsWith('hand'+suffix)||n.endsWith('hand'+side)||n===suffix+'hand'?2:0;
  if(rank>score){score=rank;best=o}
 });return best
}
export function npcEquipment(T,agents,pickups,weapon,saved,notify,invalidate){
 const held=new Map(),warned=new Set(),scale=new T.Vector3();
 let elapsed=0;
 function claim(a,p,state){
  const v=definition(p.d);if(!v)return false;
  const bone=handBone(a.root,v,a.d.weaponBone);
  const model=bone&&weapon.copyModel(v.id);
  if(!model){const key=a.d.id+':'+p.d.id;if(!warned.has(key)){warned.add(key);notify(a.d.name+(bone?' · Modelo de arma no disponible':' · Selecciona el hueso de la mano'))}return false}
  const anchor=new T.Group();anchor.name='Agarre · '+v.item;
  bone.add(anchor);bone.getWorldScale(scale);
  anchor.scale.set(...[scale.x,scale.y,scale.z].map(x=>1/Math.max(.00001,Math.abs(x))));
  mountGrip(T,anchor,model,v);
  const w={id:p.d.id,v,ammo:state?.ammo??v.magazine,reserve:state?.reserve??v.reserve,delay:state?.delay??0};
  held.set(a.d.id,w);a.equipment=w;
  p.root.removeFromParent();pickups.splice(pickups.indexOf(p),1);invalidate();return true
 }
 const users=agents.filter(a=>a.d.weaponPickup||saved?.[a.d.id]);
 for(const a of users){
  const old=saved?.[a.d.id],id=old?.id??a.d.weaponPickup;
  if(id==='near')continue;
  const p=pickups.find(p=>String(p.d.id)===String(id)&&p.root.visible);
  if(p)claim(a,p,old)
 }
 return {
  tick(dt){
   for(const w of held.values())w.delay=Math.max(0,w.delay-dt);
   elapsed-=dt;if(elapsed>0)return;elapsed=.15;
   for(const a of users){
    if(a.hostileState==='attack'||a.equipment||a.d.weaponPickup!=='near'||!a.ready||a.killed||!a.root.visible)continue;
    const pos=a.root.position,foot=pos.y-(a.d.navFootOffset??a.d.h/2);
    for(const p of pickups){
     if(!p.d.weapon?.enabled||!p.root.visible||!p.root.parent)continue;
     const q=p.root.position;
     if(Math.hypot(pos.x-q.x,pos.z-q.z)<=1&&q.y>=foot-.15&&q.y<=foot+a.height&&claim(a,p))break
    }
   }
  },
  snapshot(){return Object.fromEntries([...held].map(([id,{v,...state}])=>[id,state]))}
 }
}
