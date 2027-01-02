// Procedural bone layers. The animation mixer always sees the unmodified pose.
// LateUpdate applies an absolute, limited look or local additive rotations/translations.
export const boneActions=['boneLookPlayer','boneLookObject','boneRotate','boneMove','boneReset'];
const rad=Math.PI/180,deg=180/Math.PI;
const number=(v,f=0)=>Number.isFinite(Number(v))&&v!==''?Number(v):f;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const limit=(v,f)=>Math.max(0,number(v,f));
export const humanLook={yawLeft:65,yawRight:65,pitchUp:35,pitchDown:45};
export function lookAngles(x,y,z,limits=humanLook,previousYaw=0){
 if(![x,y,z].every(Number.isFinite)||Math.hypot(x,y,z)<1e-8)return null;
 let yaw=Math.atan2(x,z)*deg;
 // Choose a stable side when the target is exactly behind the head.
 if(Math.abs(yaw)>179&&Math.abs(previousYaw)>1)yaw=Math.sign(previousYaw)*Math.abs(yaw);
 const pitch=Math.atan2(y,Math.hypot(x,z))*deg;
 return {yaw:clamp(yaw,-limit(limits.yawLeft,65),limit(limits.yawRight,65)),pitch:clamp(pitch,-limit(limits.pitchDown,45),limit(limits.pitchUp,35))};
}
export function normalizeBoneAction(type,a={}){
 return {type,bone:String(a.bone||'').trim(),lookTarget:String(a.lookTarget||''),axis:['auto','+X','-X','+Y','-Y','+Z','-Z'].includes(a.boneAxis)?a.boneAxis:'auto',
  yawLeft:limit(a.yawLeft,65),yawRight:limit(a.yawRight,65),pitchUp:limit(a.pitchUp,35),pitchDown:limit(a.pitchDown,45),
  weight:clamp(number(a.boneWeight,100)/100,0,1),smooth:clamp(number(a.boneSmooth,.18),0,10),distance:limit(a.boneDistance,0),targetOffset:number(a.boneTargetOffset,0),
  xyz:[number(a.boneX),number(a.boneY),number(a.boneZ)]};
}
export function boneNames(root){
 const names=new Set();root?.traverse(o=>{if(o.isBone&&o.name)names.add(o.name)});
 return [...names].sort((a,b)=>a.localeCompare(b));
}
export function autoHeadName(names){
 const normalized=n=>n.toLowerCase().replace(/[^a-z0-9]/g,'');
 const eligible=names.filter(n=>!/(end|tip|top|nub|leaf|helper|target|ik|ctrl)$/i.test(normalized(n)));
 return eligible.find(n=>/^(head|cabeza|skull)$/.test(normalized(n)))||
  eligible.find(n=>/(head|cabeza|skull)(0[0-9]+)?$/.test(normalized(n)))||
  eligible.find(n=>/(neck|cuello)(0[0-9]+)?$/.test(normalized(n)))||'';
}
export const smoothAlpha=(dt,seconds)=>seconds<=0?1:1-Math.exp(-Math.max(0,dt)/seconds);
const axisVector={'+X':[1,0,0],'-X':[-1,0,0],'+Y':[0,1,0],'-Y':[0,-1,0],'+Z':[0,0,1],'-Z':[0,0,-1]};
export function createBoneRuntime(T,roots,{initialIds=[],saved=[],warn=()=>{},enabled=()=>true,targetPosition=()=>null}={}){
 const models=new Map(),commands=new Map(),states=new Map(),warnings=new Set();
 const tmpPos=new T.Vector3(),tmpTarget=new T.Vector3(),tmpDir=new T.Vector3(),parentQ=new T.Quaternion(),neutralQ=new T.Quaternion(),qYaw=new T.Quaternion(),qPitch=new T.Quaternion(),qDesired=new T.Quaternion(),baseQ=new T.Quaternion(),deltaQ=new T.Quaternion(),axisY=new T.Vector3(0,1,0),axisX=new T.Vector3(1,0,0),euler=new T.Euler();
 function report(key,message){if(!warnings.has(key)){warnings.add(key);warn(message)}}
 function capture(id){
  const root=roots.get(id);if(!root)return null;
  const existing=models.get(id);
  if(existing?.root===root){
   if(existing.first){let p=existing.first;while(p&&p!==root)p=p.parent;if(p===root)return existing}
   else if(existing.childCount===root.children.length&&performance.now()-existing.checked<1000)return existing;
  }
  root.updateWorldMatrix(true,true);
  const rootQ=root.getWorldQuaternion(new T.Quaternion()),bones=new Map();
  root.traverse(bone=>{
   if(!bone.isBone||!bone.name||bones.has(bone.name))return;
   const bind=bone.quaternion.clone(),basis=bone.getWorldQuaternion(new T.Quaternion()).invert().multiply(rootQ).normalize();
   let depth=0;for(let p=bone.parent;p&&p!==root;p=p.parent)depth++;
   bones.set(bone.name,{bone,bind,basis,depth});
  });
  const result={root,bones,head:autoHeadName([...bones.keys()]),first:bones.values().next().value?.bone,childCount:root.children.length,checked:performance.now()};models.set(id,result);return result;
 }
 for(const id of initialIds)capture(id);
 function basisFor(entry,axis){
  if(axis==='auto')return entry.basis;
  const f=new T.Vector3(...axisVector[axis]),u=axisY.clone().applyQuaternion(entry.basis);
  u.addScaledVector(f,-u.dot(f));
  if(u.lengthSq()<1e-6){u.set(0,1,0);if(Math.abs(u.dot(f))>.9)u.set(0,0,1);u.addScaledVector(f,-u.dot(f))}
  u.normalize();const r=new T.Vector3().crossVectors(u,f).normalize();u.crossVectors(f,r).normalize();
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(r,u,f));
 }
 function key(id,bone,channel){return JSON.stringify([id,bone,channel])}
 function channel(type){return type==='boneMove'?'position':'rotation'}
 function command(id,type,action={}){
  if(!boneActions.includes(type))return false;
  const config=normalizeBoneAction(type,action);
  if(type==='boneReset'){
   // An empty reset field intentionally restores every controlled bone on this entity.
   for(const [k,c] of commands)if(c.id===id&&(!config.bone||c.config.bone===config.bone||states.get(k)?.entry.bone.name===config.bone)){commands.delete(k);const state=states.get(k);if(state)state.fade=config.smooth}
   return true;
  }
  if(type==='boneLookObject'&&!config.lookTarget){report(id+':target','Seguimiento óseo: selecciona un objeto objetivo');return false}
  // Resolve auto-head to its real name so a later explicit rotation replaces it.
  const m=capture(id),name=config.bone||m?.head||'';
  if(name)config.bone=name;
  if(m?.bones.size&&!m.bones.has(name)){report(id+':'+name,'Hueso no encontrado: '+(name||'cabeza automática'));return false}
  const k=key(id,config.bone,channel(type));
  commands.set(k,{id,config});warnings.delete(k);return true;
 }
 for(const item of Array.isArray(saved)?saved:[]){if(item?.id&&item.action&&boneActions.includes(item.type)&&item.type!=='boneReset')command(item.id,item.type,item.action)}
 // Called before the mixer, including paused/empty clips; prevents frame-to-frame accumulation.
 function restore(){for(const state of states.values())if(state.applied){const b=state.entry.bone;if(state.baseQ)b.quaternion.copy(state.baseQ);if(state.baseP)b.position.copy(state.baseP);state.applied=false}}
 function targetFor(c,player){
  if(c.type==='boneLookPlayer'){if(!player)return null;return tmpTarget.copy(player).addScaledVector(axisY,c.targetOffset)}
  return null;
 }
 function tick(dt,player){
  // If called without the normal pre-mixer hook (e.g. testing), do not stack changes.
  restore();
  for(const [k,c] of commands){
   let model=capture(c.id);if(!model?.bones.size){report(k,'El objeto no tiene huesos disponibles');continue}
   const name=c.config.bone||model.head,entry=model.bones.get(name);
   if(!entry){report(k,'Hueso no encontrado: '+(name||'cabeza automática'));continue}
   let state=states.get(k);
   if(!state||state.entry!==entry){state={entry,weight:0,look:null,offsetQ:new T.Quaternion(),offsetP:new T.Vector3(),yaw:0,fade:c.config.smooth};states.set(k,state)}
   state.command=c;state.fade=c.config.smooth;
   if(state.axis!==c.config.axis){state.axis=c.config.axis;state.basis=basisFor(entry,state.axis)}
  }
  for(const [k,state] of [...states].sort((a,b)=>a[1].entry.depth-b[1].entry.depth)){
   const current=commands.get(k),savedCommand=state.command,config=savedCommand?.config,b=state.entry.bone;
   if(!config||!b.parent){states.delete(k);continue}
   const root=roots.get(savedCommand.id);
   let active=!!current&&!!root?.parent&&root.visible&&enabled(savedCommand.id);
   const look=config.type==='boneLookPlayer'||config.type==='boneLookObject',move=config.type==='boneMove';
   const alpha=smoothAlpha(dt,state.fade);
   if(look&&active){
    let target=config.type==='boneLookPlayer'?targetFor(config,player):null;
    if(config.type==='boneLookObject'){
     const object=roots.get(config.lookTarget),fallback=object?.parent?null:targetPosition(config.lookTarget);
     if(object?.parent)target=object.getWorldPosition(tmpTarget).addScaledVector(axisY,config.targetOffset);
     else if(fallback)target=tmpTarget.set(fallback.x,fallback.y+config.targetOffset,fallback.z);
    }
    b.getWorldPosition(tmpPos);
    if(!target)active=false;
    else{
     tmpDir.copy(target).sub(tmpPos);const dist=tmpDir.length();
     if(dist<1e-6||config.distance>0&&dist>config.distance)active=false;
     else{
      b.parent.getWorldQuaternion(parentQ);neutralQ.copy(parentQ).multiply(state.entry.bind).normalize();
      tmpDir.applyQuaternion(neutralQ.invert()).applyQuaternion(deltaQ.copy(state.basis).invert());
      const a=lookAngles(tmpDir.x,tmpDir.y,tmpDir.z,config,state.yaw);
      if(a){state.yaw=a.yaw;qYaw.setFromAxisAngle(axisY,a.yaw*rad);qPitch.setFromAxisAngle(axisX,-a.pitch*rad);
       qDesired.copy(state.entry.bind).multiply(state.basis).multiply(qYaw).multiply(qPitch).multiply(deltaQ.copy(state.basis).invert()).normalize();
       if(!state.look)state.look=b.quaternion.clone();state.look.slerp(qDesired,alpha);
      }else active=false;
     }
    }
   }
   const goal=active?config.weight:0;
   state.weight+=(goal-state.weight)*alpha;
   if(!active&&state.weight<.001){state.weight=0;if(!current){states.delete(k);continue}}
   if(state.weight===0)continue;
   if(move){
    state.baseP=b.position.clone();
    if(active)state.offsetP.lerp(tmpPos.set(...config.xyz),alpha);
    b.position.addScaledVector(state.offsetP,state.weight);
   }else{
    state.baseQ=b.quaternion.clone();
    if(look&&state.look)b.quaternion.slerp(state.look,state.weight);
    else if(!look){
     if(active){euler.set(...config.xyz.map(v=>v*rad),'XYZ');deltaQ.setFromEuler(euler);state.offsetQ.slerp(deltaQ,alpha)}
     b.quaternion.multiply(baseQ.identity().slerp(state.offsetQ,state.weight)).normalize();
    }
   }
   state.applied=true;b.updateWorldMatrix(true,false);
  }
 }
 function snapshot(){return [...commands.values()].map(({id,config:c})=>({id,type:c.type,action:{bone:c.bone,lookTarget:c.lookTarget,boneAxis:c.axis,yawLeft:c.yawLeft,yawRight:c.yawRight,pitchUp:c.pitchUp,pitchDown:c.pitchDown,boneWeight:c.weight*100,boneSmooth:c.smooth,boneDistance:c.distance,boneTargetOffset:c.targetOffset,boneX:c.xyz[0],boneY:c.xyz[1],boneZ:c.xyz[2]}}))}
 function dispose(){restore();states.clear();commands.clear();models.clear()}
 return {command,restore,tick,snapshot,dispose};
}
