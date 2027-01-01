// Animation slots are persistent identifiers. Custom slot labels can be renamed.
export const slots=[
 ['idleClip','Reposo',['Idle_Calm','Idle']],['walkClip','Caminar',['Walk']],
 ['runClip','Perseguir',['Run']],['listenClip','Escuchar',['Listen','Idle_Watch']],
 ['jumpClip','Saltar',['Jump_Up','Jump','Jump_Long']],['landClip','Aterrizar',['Jump_Land','Land']],
 ['hitClip','Impacto',['Attack_Hit','Hit','Impact','Hurt']],
 ['deathClip','Morir',['Death_Drop','Death_Hit','Death','Die','Death_Knees','Death_Agony']],
 ['attackClip','Ataque 1',['Attack_Jab','Attack_1','Attack1','Attack']],
 ['attack2Clip','Ataque 2',['Attack_Hook','Attack_2','Attack2']],
 ['attack3Clip','Ataque 3',['Attack_Kick','Attack_3','Attack3']],
 ['blockClip','Bloquear',['Attack_Block','Block']],['dodgeClip','Esquivar',['Attack_Dodge','Dodge']]
];
export const choices=d=>Object.fromEntries([...slots.map(([k,label])=>[k,label]),...(d?.customAnimations||[]).map(x=>[x.id,x.label])]);
export function resolveClip(d,key){
 return slots.some(([k])=>k===key)?d[key]:d.customAnimations?.find(x=>x.id===key)?.clip;
}
export function autoAssign(d,clips){
 const norm=s=>s.toLowerCase().replace(/^easymotion[_ -]/,'').replace(/[^a-z0-9]/g,'');
 const names=new Map(clips.map(c=>[norm(c.name),c.name]));
 let count=0;
 for(const [key,,aliases] of slots){
  if(clips.some(c=>c.name===d[key]))continue;
  const name=aliases.map(v=>names.get(norm(v))).find(Boolean);
  if(name){d[key]=name;count++;if(key==='deathClip'&&!d.deathMode)d.deathMode='clip'}
 }
 return count;
}
export function nextAttack(a){
 const keys=['attackClip','attack2Clip','attack3Clip'].filter(k=>a.d[k]);
 if(!keys.length)return null;
 let i=0;
 if(a.d.attackOrder==='random'){
  const pool=keys.filter(k=>keys.length===1||k!==a.lastAttack);
  i=keys.indexOf(pool[Math.floor(Math.random()*pool.length)]);
 }else if(a.d.attackOrder!=='first')i=(keys.indexOf(a.lastAttack)+1)%keys.length;
 return a.lastAttack=keys[i];
}

// One owner per actor. Late mixer callbacks cannot release a newer action.
export function actionPlayer(animate,event){
 function release(a){
  a.animation=null;a.clip=undefined;a.motionRatio=-1;
 }
 function cancel(a){
  release(a);
  if(a.hostileState==='attack'){a.hostileState='chase';a.attackTime=0;a.wait=0}
 }
 function play(a,key,opts={}){
  if(!a||a.killed||a.dead)return false;
  const clip=resolveClip(a.d,key);
  const priority=opts.priority??2;
  if(!clip||priority<(a.animation?.priority??0))return false;
  const token={key,priority,routine:!!opts.routine,attack:!!opts.attack,moving:!!opts.moving};
  const finish=()=>queueMicrotask(()=>{
   if(a.animation!==token)return;
   release(a);
   event('motionEnd',a.d.id,key);
   if(!a.animation&&key==='jumpClip'&&a.d.landClip)play(a,'landClip',{moving:token.moving,priority});
  });
  const ok=animate(a.root,clip,Math.max(.01,Number(opts.speed)||1),!!opts.loop,null,
   {fade:Math.max(0,Number(opts.fade??.12)||0),onFinish:finish,restart:true,hold:true});
  if(!ok)return false;
  if(!opts.attack&&a.hostileState==='attack')cancel(a);
  a.animation=token;
  if(!token.moving)a.speed=0;
  event('motionStart',a.d.id,key);
  return true;
 }
 return {play,cancel};
}
