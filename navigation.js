import {actionPlayer,nextAttack} from './character-actions.js?v=6633';
// Lazy, multi-level square navigation cells. Heights are support surfaces, not body centres.
const size=.32, step=.37;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const key=(i,j)=>i+','+j;
function index(items,padding=1){
 const buckets=new Map(),large=[];
 for(const d of items){
  const angle=(d.rot||0)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const item={d,c,s},r=Math.hypot(d.w,d.depth)/2+padding;
  if(r>24){large.push(item);continue}
  for(let i=Math.floor((d.x-r)/4);i<=Math.floor((d.x+r)/4);i++)
   for(let j=Math.floor((d.z-r)/4);j<=Math.floor((d.z+r)/4);j++){
    const k=key(i,j);if(!buckets.has(k))buckets.set(k,[]);
    buckets.get(k).push(item);
   }
 }
 return (x,z)=>large.concat(buckets.get(key(Math.floor(x/4),Math.floor(z/4)))||[]);
}
export function navMesh(walk,solids,terrain,open,hidden,radius,height,lift=0){
 const floorIndex=()=>index([...walk,...solids.filter(d=>d.navSurface===true)]),cache=new Map();let floors=floorIndex(),obstacles=index(solids,Math.max(1,radius+8));
 function blocked(x,y,z){y+=lift;
  for(const {d,c,s} of obstacles(x,z)){
   if(open.has(d.id)||hidden(d.id)||d.y+d.h/2<=y+.2||d.y-d.h/2>=y+height)continue;
   const dx=x-d.x,dz=z-d.z;
   if(Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-d.w/2),Math.max(0,Math.abs(dx*s+dz*c)-d.depth/2))<radius)return true;
  }
  return false;
 }
 function bodyOverlap(x,y,z,yaw,d){y+=lift;if(d.navCollisionMode!=='box')return 0;let overlap=0;
  const px=d.navPivotX??d.navCenterX??0,pz=d.navPivotZ??d.navCenterZ??0,ox=(d.navCenterX??0)-px,oz=(d.navCenterZ??0)-pz;
  const c=Math.cos(yaw),s=Math.sin(yaw),cx=x+c*ox+s*oz,cz=z-s*ox+c*oz;
  const hw=Math.max(.04,(d.navBodyWidth??(d.navRadius??radius)*2)/2),hd=Math.max(.04,(d.navBodyDepth??(d.navRadius??radius)*2)/2);
  for(const {d:b,c:bc,s:bs} of obstacles(cx,cz)){
   if(b.id===d.id||['Suelo','Rampa','Escalera'].includes(b.type)||open.has(b.id)||hidden(b.id)||b.y+b.h/2<=y+.2||b.y-b.h/2>=y+height)continue;
   const dx=b.x-cx,dz=b.z-cz,bw=b.w/2,bd=b.depth/2;
   const dot=Math.abs(c*bc+s*bs),cross=Math.abs(s*bc-c*bs);
   if(Math.abs(dx*c-dz*s)>=hw+bw*dot+bd*cross||Math.abs(dx*s+dz*c)>=hd+bw*cross+bd*dot||Math.abs(dx*bc-dz*bs)>=bw+hw*dot+hd*cross||Math.abs(dx*bs+dz*bc)>=bd+hw*cross+hd*dot)continue;
   overlap+=Math.min(hw+bw*dot+bd*cross-Math.abs(dx*c-dz*s),hd+bw*cross+bd*dot-Math.abs(dx*s+dz*c),bw+hw*dot+hd*cross-Math.abs(dx*bc-dz*bs),bd+hw*cross+hd*dot-Math.abs(dx*bs+dz*bc));
  }return overlap;
 }
 function bodyBlocked(x,y,z,yaw,d){return bodyOverlap(x,y,z,yaw,d)>1e-5}
 function heights(x,z){
  const ys=[];
  for(const {d,c,s} of floors(x,z)){
   const dx=x-d.x,dz=z-d.z,u=dx*c-dz*s;
   if(hidden(d.id)||d.navSurface&&open.has(d.id)||Math.abs(u)>d.w/2+.001||Math.abs(dx*s+dz*c)>d.depth/2+.001)continue;
   ys.push(d.type==='Rampa'||d.type==='Escalera'?d.base+d.rise*(u/d.w+.5):d.y+d.h/2);
  }
  const h=terrain(x,z);if(Number.isFinite(h))ys.push(h);
  return ys;
 }
 function cells(i,j){
  const k=key(i,j);
  if(!cache.has(k)){
   const x=i*size,z=j*size,list=[];
   for(const y of heights(x,z)){
    if(list.some(v=>Math.abs(v.y-y)<.02)||blocked(x,y,z))continue;
    list.push({i,j,x,y,z});
   }
   cache.set(k,list);
  }
  return cache.get(k);
 }
 function nearest(p,range=.38){
  let best=null,score=Infinity;
  const a=Math.round(p.x/size),b=Math.round(p.z/size);
  const span=Math.ceil(range/size);for(let i=a-span;i<=a+span;i++)for(let j=b-span;j<=b+span;j++)for(const n of cells(i,j)){
   if(Math.hypot(p.x-n.x,p.z-n.z)>range||Math.abs(p.y-n.y)>step)continue;
   const cost=Math.hypot(p.x-n.x,p.z-n.z)+Math.abs(p.y-n.y);
   if(cost<score){best=n;score=cost}
  }
  return best;
 }
 function segment(a,b){const count=Math.max(1,Math.ceil(distance(a,b)/.08));for(let i=1;i<=count;i++){const t=i/count,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t;if(blocked(x,y,z)||!heights(x,z).some(h=>Math.abs(h-y)<.12))return false}return true}
 function smooth(path){const out=[];for(let i=0;i<path.length;){out.push(path[i]);if(i===path.length-1)break;let j=Math.min(path.length-1,i+8);while(j>i+1&&!segment(path[i],path[j]))j--;i=j}return out}
 function neighbors(n){
  const out=[],sides=[];
  for(const [di,dj] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]]){
   const next=cells(n.i+di,n.j+dj).filter(q=>Math.abs(q.y-n.y)<=step);
   if(!di||!dj)sides.push(next);
   for(const q of next){
    if(di&&dj&&![sides[di>0?0:2],sides[dj>0?1:3]].every(side=>side.some(v=>Math.abs(v.y-q.y)<=step)))continue;
    const x=(q.x+n.x)/2,z=(q.z+n.z)/2,y=(q.y+n.y)/2;
    if(!blocked(x,y,z)&&heights(x,z).some(h=>Math.abs(h-y)<step)&&segment(n,q))out.push(q);
   }
  }
  return out;
 }
 // Yield between batches so disconnected islands cannot stall a render frame.
 function* route(from,to,home=null,range=Infinity,hunting=false){
  const start=nearest(from,hunting?.65:.38),goal=nearest(to,hunting?1.6:.38);
  if(!start||!goal)return [];
  const heap=[],cost=new Map([[start,0]]),parent=new Map();
  function push(n,g){
   const entry={n,g,f:g+distance(n,goal)};
   let k=heap.length;
   while(k&&heap[(k-1)>>1].f>entry.f){heap[k]=heap[(k-1)>>1];k=(k-1)>>1}
   heap[k]=entry;
  }
  function pop(){
   const first=heap[0],last=heap.pop();
   if(heap.length){
    let k=0;
    while(2*k+1<heap.length){
     let j=2*k+1;if(heap[j+1]?.f<heap[j].f)j++;
     if(heap[j].f>=last.f)break;
     heap[k]=heap[j];k=j;
    }
    heap[k]=last;
   }
   return first;
  }
  push(start,0);
  for(let count=0;heap.length&&count<10000;count++){
   if(count&&count%32===0)yield;
   const {n,g}=pop();if(g!==cost.get(n))continue;
   if(n===goal){
    const path=[];for(let v=n;v;v=parent.get(v))path.push(v);
    return hunting?path.reverse():smooth(path.reverse());
   }
   for(const q of neighbors(n)){
    if(home&&Math.hypot(q.x-home.x,q.z-home.z)>range)continue;
    const value=g+distance(n,q);
    if(value>=(cost.get(q)??Infinity))continue;
    cost.set(q,value);parent.set(q,n);push(q,value);
   }
  }
  return [];
 }
 return {nearest,route,cache,blocked,bodyBlocked,bodyOverlap,heights,segment,clear:()=>{cache.clear();floors=floorIndex();obstacles=index(solids,Math.max(1,radius+8))}};
}

export const isAgent=d=>d.type==='Enfermera'||d.type==='Personaje'||(d.type==='GLB'&&!d.terrain&&['idle','wander','patrol'].includes(d.navMode));
export function navigation({objects,roots,walk,solids,terrain,opened,animate,notify,visible=()=>true,eyePosition=a=>({x:a.root.position.x,y:a.root.position.y+(a.d.visionHeight!=null&&a.d.visionHeight>=0?a.d.visionHeight-(a.d.navFootOffset??a.d.h/2):a.d.h*.35),z:a.root.position.z}),event=()=>{},onDeath=()=>{}}){
 const motion=actionPlayer(animate,event);
 const meshes=new Map(),agents=[],points=objects.filter(d=>d.type==='NavPoint');
 const hidden=id=>roots.get(id)?.visible===false;
 for(const d of objects.filter(isAgent)){
  const root=roots.get(d.id);if(!root)continue;
  const measured=root.children.find(c=>Number.isFinite(c.userData?.navBase))?.userData.navBase;
  if(d.navSupportMode!=='manual'&&Number.isFinite(measured))d.navFootOffset=measured;
  const lift=d.navColliderY??0;
  const physicalRadius=Math.max(.08,Number(d.navRadius)||Math.min(d.w,d.depth)*.45),radius=Math.max(physicalRadius,d.navClearance??.15),height=d.navHeight??Math.min(1.75,d.h),k=radius+':'+height+':'+lift;
  if(!meshes.has(k))meshes.set(k,navMesh(walk,solids,terrain,opened,hidden,radius,height,lift));
  const cx=d.navPivotX??d.navCenterX??0,cz=d.navPivotZ??d.navCenterZ??0,angle=root.rotation.y;for(const child of root.children){child.position.x-=cx;child.position.z-=cz}root.position.x+=Math.cos(angle)*cx+Math.sin(angle)*cz;root.position.z+=-Math.sin(angle)*cx+Math.cos(angle)*cz;agents.push({d,root,lift,physicalRadius,height,mesh:meshes.get(k),home:{x:root.position.x,y:d.y-(d.navFootOffset??d.h/2),z:root.position.z},index:0,wait:0,path:[],
   points:points.filter(p=>(p.navGroup??1)===(d.navGroup??1)).sort((a,b)=>(a.navOrder??0)-(b.navOrder??0))});
 }
 function reset(){
  for(const mesh of meshes.values())mesh.clear();
  for(const a of agents){a.path=[];a.search=null;a.wait=0;a.speed=0;a.unplaced=false}
 }
 function state(a,moving,turning=false){
  if(a.animation||a.killed)return;
  const d=a.d,chase=a.hostileState==='chase',listen=a.listen>0&&d.listenClip;
  const clip=listen||(moving?(chase?(d.runClip||d.walkClip):d.walkClip):d.idleClip);
  // Animation-only cadence: the actor may pivot without translating.
  const forward=Math.max(0,a.speed||0)/Math.max(.01,d.navSpeed??1.25);
  const ratio=moving&&!listen?Math.round(100*Math.max(turning ? .75 : 0,forward))/100:0;
  if(a.moving===moving&&a.clip===clip&&a.clipChase===chase&&a.motionRatio===ratio)return;
  a.clipChase=chase;a.moving=moving;a.clip=clip;a.motionRatio=ratio;
  const motion=!listen&&(d.walkClip||d.runClip)?{idle:d.idleClip,walk:d.walkClip,run:d.runClip,
   ratio,rate:d.walkRate??1,chaseRate:Math.max(1.05,d.chaseMultiplier??2),fade:d.navBlend??.22}:null;
  animate(a.root,clip,1,true,motion);
 }
 // Check the available space once per stop, using the same walls and doors as routing.
 function faceOpenSpace(a){
  const {root,mesh,d}=a,p=root.position,y=p.y-(d.navFootOffset??d.h/2);
  const offset=(d.navOffset??0)*Math.PI/180;
  let best=-Infinity,yaw=root.rotation.y;
  for(let i=0;i<12;i++){
   const delta=(i>6?i-12:i)*Math.PI/6,angle=root.rotation.y+delta;
   if(mesh.bodyBlocked(p.x,y,p.z,angle,d))continue;
   const dx=Math.sin(angle-offset),dz=Math.cos(angle-offset);
   let clear=0;
   for(const r of [.22,.45,.75,1.1,1.6,2.2]){
    if(mesh.blocked(p.x+r*dx,y,p.z+r*dz))break;
    clear=r;
   }
   if(!i&&clear>=1.1)return;
   const score=clear-.16*Math.abs(delta);
   if(score>best){best=score;yaw=angle}
  }
  if(yaw!==root.rotation.y)a.faceYaw=yaw;
 }
 function turnAtRest(a,dt){
  const {root,d,mesh}=a,p=root.position,y=p.y-(d.navFootOffset??d.h/2);
  const limit=(d.navTurnSpeed??180)*Math.PI/180*Math.min(dt,.05);
  const delta=a.faceYaw-root.rotation.y;
  const next=root.rotation.y+Math.max(-limit,Math.min(limit,delta));
  if(mesh.bodyBlocked(p.x,y,p.z,next,d)){a.faceYaw=null;return false}
  root.rotation.y=next;
  if(Math.abs(delta)<=limit)a.faceYaw=null;
  state(a,true,true);
  return true;
 }
 // Prefer a new patch of floor without running multiple path searches.
 function wanderTarget(a){
  const range=a.d.navRange??6,p=a.root.position,home=a.home;
  let target=home;
  for(let i=0;i<5;i++){
   const angle=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*range;
   const x=home.x+Math.sin(angle)*r,z=home.z+Math.cos(angle)*r;
   if(a.mesh.blocked(x,home.y,z)||!a.mesh.heights(x,z).some(y=>Math.abs(y-home.y)<=step))continue;
   target={x,y:home.y,z};
   const min=Math.min(range*.55,1.5);
   if(Math.hypot(x-p.x,z-p.z)<min)continue;
   if(a.previousStop&&Math.hypot(x-a.previousStop.x,z-a.previousStop.z)<min)continue;
   break;
  }
  return target;
 }
 function scheduleRoutine(a){
  const lo=Math.max(1,a.d.routineMin??15),hi=Math.max(lo,a.d.routineMax??45);
  a.routineIn=lo+Math.random()*(hi-lo);
 }
 function interruptRoutine(a){
  a.faceYaw=null;a.routineDue=false;
  if(a.animation?.routine)motion.cancel(a);
  if(a.routines.length)scheduleRoutine(a);
 }
 function startRoutine(a){
  const list=a.routines;
  let options=list.filter(item=>item.id!==a.lastRoutine);
  if(!options.length)options=list;
  const item=a.d.routineOrder==='cycle'?list[(list.findIndex(x=>x.id===a.lastRoutine)+1)%list.length]:
   options[Math.floor(Math.random()*options.length)];
  a.routineDue=false;scheduleRoutine(a);
  if(!motion.play(a,item.id,{priority:0,routine:true}))return false;
  a.lastRoutine=item.id;a.moving=false;a.wait=0;
  return true;
 }
 for(const a of agents){
  a.routines=(a.d.customAnimations||[]).filter(item=>item.routine&&item.clip);
  if(a.routines.length)scheduleRoutine(a);
 }
 const nurses=agents;
 function schedule(a){
  const interval=a.d.listenInterval??(a.d.type==='Enfermera'?9:0);
  a.next=interval>0?interval*(.7+Math.random()*.6):Infinity;
 }
 for(const a of nurses){schedule(a);a.listen=0;a.bearing=0}
 function listen(id,duration){
  const a=nurses.find(v=>v.d.id===id);if(!a)return;
  const was=a.listen>0;
  if(a.animation?.routine||a.routineDue)interruptRoutine(a);
  a.listen=Math.min(60,Math.max(0,Number(duration??a.d.listenSeconds??3.4)||0));
  if(!a.listen)schedule(a);
  if(was!==(a.listen>0))event(a.listen?'listenStart':'listenEnd',id);
 }
 function condition(c,id,v){const a=agents.find(a=>a.d.id===id);if(!a)return false;const keys={fearAbove:'fear',aggressionAbove:'aggression',curiosityAbove:'curiosity'};return keys[c]?(a.d[keys[c]]??50)>Number(v):c==='playerVisible'?!!a.sees:c==='playerAudible'?!!a.hears:false}
 function command(id,mode){const a=agents.find(a=>a.d.id===id);if(!a)return;interruptRoutine(a);a.override=mode==='aiResume'?null:mode;a.path=[];a.search=null;a.wait=0;}
 // Perception is independent of movement, animation ownership, routines and placement.
 function sense(a,dt,player,noise,playerFoot){
  if(a.killed||!a.root.visible){a.sees=false;a.hears=false;a.sense=0;return;}
  a.sense=(a.sense??0)-dt;if(a.sense>0)return;
  a.sense=.2+Math.random()*.1;
  const p=a.root.position,d=a.d,eye=eyePosition(a)||p;
  const dx=player.x-eye.x,dz=player.z-eye.z,range=Math.max(0,Number(d.visionRange??12)||0);
  const angle=Math.atan2(dx,dz)-a.root.rotation.y+(d.navOffset??0)*Math.PI/180;
  const tracking=d.hostile==='yes'&&(a.hostileState==='chase'||a.hostileState==='search');
  const sees=range>0&&Math.hypot(dx,dz,player.y-eye.y)<=range&&(tracking||Math.hypot(dx,dz)<.001||Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))<=Math.min(360,Math.max(0,d.visionFov??110))*Math.PI/360)&&visible(a,player,eye);
  const hearing=Math.max(0,Number(d.hearing??5)||0);
  const hears=hearing>0&&!!noise&&Math.abs(noise.y-(p.y-(d.navFootOffset??d.h/2)))<1.6&&Math.hypot(noise.x-p.x,noise.z-p.z)<hearing;
  if(sees)a.lastStimulus={x:player.x,y:playerFoot,z:player.z};
  else if(hears)a.lastStimulus={x:noise.x,y:noise.y,z:noise.z};
  const oldSee=!!a.sees,oldHear=!!a.hears;a.sees=!!sees;a.hears=!!hears;
  if(a.sees!==oldSee)event(a.sees?'seePlayer':'losePlayer',d.id);
  if(a.hears!==oldHear)event(a.hears?'hearPlayer':'loseSound',d.id);
 }
 function pose(dt,player,noise,playerFoot=player.y-1.65){
  for(const a of agents){
   sense(a,dt,player,noise,playerFoot);
   // Automatic hostility and procedural motion retain their existing animation guards.
   if(a.killed||a.animation&&!a.animation.attack&&!a.animation.routine||!a.root.visible||a.shove||(a.wait>0&&a.repath>0&&a.speed===0))continue;
   const p=a.root.position,dx=player.x-p.x,dz=player.z-p.z,hears=a.hears;
   if(a.d.hostile==='yes'&&a.ready&&!a.dead){
    const d=a.d,foot=p.y-(d.navFootOffset??d.h/2),dist=Math.hypot(dx,dz),sameFloor=Math.abs(playerFoot-foot)<.65;
    if(a.hostileState==='attack'){
     const delta=a.attackYaw-a.root.rotation.y,turn=Math.atan2(Math.sin(delta),Math.cos(delta)),limit=(d.navTurnSpeed??180)*Math.PI/180*Math.min(.05,dt);if(Number.isFinite(turn)){const next=a.root.rotation.y+Math.max(-limit,Math.min(limit,turn));if(a.mesh.bodyOverlap(p.x,foot,p.z,next,d)<=a.mesh.bodyOverlap(p.x,foot,p.z,a.root.rotation.y,d)+1e-5)a.root.rotation.y=next}a.attackTime+=dt;
     if(!a.attackApplied&&a.attackTime>=(d.attackDelay??.65)){
      a.attackApplied=true;
      const w=a.equipment;
      if(w){
       w.delay=w.v.cooldown;
       if(w.v.mode==='hitscan'){
        w.ammo--;
        if(!w.ammo&&w.reserve){const count=Math.min(w.reserve,w.v.magazine);w.ammo=count;w.reserve-=count;w.delay=Math.max(w.delay,w.v.reloadTime)}
       }
      }
      if(sameFloor&&dist<=(w?.v.reach??d.attackRange??1.2)+(w?0:.25)&&visible(a,player)&&onDeath(w?{...d,attackDamage:w.v.damage}:d)!==false){
       a.dead=true;event('playerDead',d.id);
      }
     }
     if(a.attackApplied&&!a.animation&&!a.dead){
      a.hostileState='chase';a.clip=null;a.attackTime=0;a.wait=0;
     }
     continue;
    }
    if((a.sees||a.hears)&&(a.animation?.routine||a.routineDue||a.faceYaw!=null))interruptRoutine(a);
    if(a.sees){a.lostTime=0;if(a.hostileState!=='chase'){a.hostileState='chase';a.path=[];a.search=null;a.wait=0;a.listen=0;event('chaseStart',d.id)}a.memory=d.searchSeconds??6;a.target={x:player.x,y:playerFoot,z:player.z}}
    else if(a.hostileState==='chase'){a.lostTime=(a.lostTime??0)+dt;if(a.lostTime>1.5){a.hostileState='search';event('chaseEnd',d.id)}}
    if(!a.sees&&a.hears&&noise&&a.hostileState!=='chase'&&a.heardNoise!==noise){a.heardNoise=noise;const fresh=a.hostileState!=='search';a.hostileState='search';a.memory=d.searchSeconds??6;a.target={...a.lastStimulus};a.listen=0;if(fresh){a.path=[];a.search=null;a.wait=0;a.repath=0;event('investigateStart',d.id)}}
    if(a.hostileState==='search'){a.memory-=dt;if(a.memory<=0){a.hostileState=null;a.target=null;a.path=[];a.search=null;a.wait=0}}
    const arm=a.equipment;
    if(a.hostileState==='chase'&&sameFloor&&dist<=(arm?.v.reach??d.attackRange??1.2)&&visible(a,player)&&(!arm||arm.delay<=0&&(arm.v.mode!=='hitscan'||arm.ammo>0))){a.hostileState='attack';a.attackApplied=false;a.attackTime=0;a.path=[];a.search=null;a.speed=0;a.attackYaw=Math.atan2(dx,dz)+(d.navOffset??0)*Math.PI/180;const key=nextAttack(a);
     if(key)motion.play(a,key,{attack:true,priority:1});
     event('attackStart',d.id,key);continue}
    if(a.hostileState==='chase'||a.hostileState==='search'){a.repath=(a.repath??0)-dt;if(a.repath<=0&&(!a.search)&&(!a.path.length||!a.routeTarget||distance(a.target,a.routeTarget)>.65)){a.repath=.65;a.path=[];a.wait=0}}
   }
   if(a.listen>0&&hears){
    const angle=Math.atan2(dx,dz)-a.root.rotation.y;
    a.bearing=Math.max(-1,Math.min(1,Math.atan2(Math.sin(angle),Math.cos(angle))));
   }else if(!a.listen)a.bearing=0;
   a.root.children[0]?.userData.pose?.(dt,!!a.moving,a.listen>0,a.bearing,a.d.navSpeed??.85);
  }
 }
 let signature='',cursor=0;
 function actorOverlap(x,y,z,r,h,ignore=null){y+=ignore?.lift??0;let overlap=0;for(const a of agents){if(a===ignore||a.killed||!a.root.visible)continue;const p=a.root.position,foot=p.y-(a.d.navFootOffset??a.d.h/2)+a.lift;if(y+h<=foot||y>=foot+a.height)continue;overlap+=Math.max(0,r+a.physicalRadius-Math.hypot(x-p.x,z-p.z));}return overlap}
 function shove(id,dx,dz,strength){const a=agents.find(a=>a.d.id===id),len=Math.hypot(dx,dz);if(!a?.ready||a.animation||a.killed||a.dead||!a.root.visible||a.d.pushable===false||len<.001)return false;const speed=Math.min(3,Math.max(.15,strength/Math.max(20,Number(a.d.physicsMass)||70)));a.shove={x:dx/len*speed,z:dz/len*speed,time:.42};a.path=[];a.search=null;a.speed=0;a.wait=0;a.clip=null;if(a.hostileState==='attack'){a.hostileState='chase';a.attackTime=0}state(a,false);return true}
 function tick(dt,playerBody=null){
  if(!agents.length)return;
  const doors=[...opened].join('|');if(doors!==signature){signature=doors;reset()}
  const deadline=performance.now()+2;
  for(let i=0;i<agents.length;i++){
   const a=agents[(i+cursor)%agents.length],{root,d,mesh}=a,p=root.position;
   if(a.killed||a.animation&&!a.animation.moving||!root.visible||a.unplaced)continue;
   if(!a.ready){
    const feet=p.y-(d.navFootOffset??d.h/2),reach=d.navGroundReach??1.5;
    // Find support under the actual pivot before testing nearby route cells.
    const support=mesh.heights(p.x,p.z).filter(y=>y<=feet+step+1e-5&&y>=feet-reach-1e-5)
     .sort((u,v)=>Math.abs(u-feet)-Math.abs(v-feet))[0];
    const reason=support===undefined?'Sin superficie bajo los pies':mesh.blocked(p.x,support,p.z)||mesh.bodyBlocked(p.x,support,p.z,root.rotation.y,d)?'Collider bloqueado al iniciar':!mesh.nearest({x:p.x,y:support,z:p.z},.65)?'Sin celda cercana · revisa el radio de navegación':'';
    if(reason){a.unplaced=true;if(!a.warned)notify(reason+' · '+d.name);a.warned=true;state(a,false);continue}
    p.y=support+(d.navFootOffset??d.h/2);a.home={x:p.x,y:support,z:p.z};a.ready=true;
   }
   if(a.shove){const s=a.shove,foot=p.y-(d.navFootOffset??d.h/2),frame=Math.min(dt,.05),dx=s.x*frame,dz=s.z*frame,count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.04));const oldActors=actorOverlap(p.x,foot,p.z,a.physicalRadius,a.height,a);const overlap=(x,z)=>playerBody&&foot+a.lift+a.height>playerBody.y&&foot+a.lift<playerBody.y+playerBody.height?Math.max(0,a.physicalRadius+playerBody.radius-Math.hypot(x-playerBody.x,z-playerBody.z)):0;const oldPlayer=overlap(p.x,p.z);let clear=true;for(let j=1;j<=count;j++){const x=p.x+dx*j/count,z=p.z+dz*j/count;if(mesh.blocked(x,foot,z)||mesh.bodyBlocked(x,foot,z,root.rotation.y,d)||!mesh.heights(x,z).some(h=>Math.abs(h-foot)<.12)||actorOverlap(x,foot,z,a.physicalRadius,a.height,a)>oldActors+1e-6||overlap(x,z)>oldPlayer+1e-6){clear=false;break}}if(clear){p.x+=dx;p.z+=dz}else{s.x=s.z=0}const decay=Math.exp(-4*frame);s.x*=decay;s.z*=decay;s.time-=frame;if(s.time<=0){a.shove=null;a.wait=.18;a.repath=.18;a.path=[];a.search=null}state(a,false);continue}
   if(a.dead||a.hostileState==='attack')continue;
   const hunting=a.hostileState==='chase'||a.hostileState==='search';
   if(!hunting&&(a.listen>0||Number.isFinite(a.next))){
    if(a.listen>0){
     if((a.listen-=dt)<=0){a.listen=0;schedule(a);event('listenEnd',d.id)}
     else{state(a,false);continue}
    }else if((a.next-=dt)<=0){listen(d.id);state(a,false);continue}
   }
   const patrol=!hunting&&!a.override&&d.navMode==='patrol';
   if(!hunting&&(a.override==='aiIdle'||(!a.override&&d.navMode==='idle')||(patrol&&!a.points.length))){
    if(patrol&&!a.warned){notify('Patrulla sin puntos · '+d.name);a.warned=true}
    state(a,false);continue;
   }
   const wandering=!hunting&&!patrol&&!a.override;
   if(wandering){
    if(a.routines.length&&!a.animation&&!a.routineDue&&(a.routineIn-=dt)<=0){
     a.routineDue=true;a.speed=0;
     if(a.faceYaw==null)faceOpenSpace(a);
    }
    if(a.faceYaw!=null&&turnAtRest(a,dt))continue;
    if(a.routineDue&&startRoutine(a))continue;
   }
   if(a.wait>0){a.wait-=dt;state(a,false);continue}
   if(!a.path.length){
    if(performance.now()>deadline){state(a,false);continue}
    if(!a.search){
     const stimulus=a.lastStimulus;const target=hunting?a.target:a.override==='aiFlee'&&stimulus?{x:p.x+(p.x-stimulus.x)*2,z:p.z+(p.z-stimulus.z)*2,y:p.y-(d.navFootOffset??d.h/2)}:a.override&&stimulus?stimulus:patrol?a.points[a.index]:wanderTarget(a);
     if(wandering)a.previousStop={x:p.x,z:p.z};
     a.routeTarget=target;a.search=mesh.route({x:p.x,y:p.y-(d.navFootOffset??d.h/2),z:p.z},target,hunting||patrol||a.override?null:a.home,d.navRange??6,hunting);
    }
    let result;
    do{result=a.search.next()}while(!result.done&&performance.now()<deadline);
    if(!result.done){state(a,false);continue}
    a.search=null;a.path=result.value;if(hunting){const from={x:p.x,y:p.y-(d.navFootOffset??d.h/2),z:p.z};while(a.path.length>1&&mesh.segment(from,a.path[1]))a.path.shift();if(a.path.length&&mesh.segment(from,a.routeTarget))a.path=[a.routeTarget];}if(!hunting)a.speed=0;a.blockedFor=0;
    if(!a.path.length){
     if(patrol){if(!a.warned)notify('Punto inaccesible · '+a.points[a.index].name);a.warned=true;a.index=(a.index+1)%a.points.length}
     if(wandering)faceOpenSpace(a);
     a.wait=.6;state(a,false);continue;
    }
   }
   const frame=Math.min(dt,.05),maxSpeed=(d.navSpeed??1.25)*(a.hostileState==='chase'?(d.chaseMultiplier??2):1),accel=d.navAcceleration??3,brake=d.navBraking??4;let moved=false,blocked=false,turning=false;
   while(a.path.length&&distance({x:p.x,y:p.y-(d.navFootOffset??d.h/2),z:p.z},a.path[0])<.015)a.path.shift();
   if(a.path.length){
    const n=a.path[0],dx=n.x-p.x,dz=n.z-p.z,dy=n.y+(d.navFootOffset??d.h/2)-p.y,len=Math.hypot(dx,dy,dz);
    const yaw=Math.atan2(dx,dz)+(d.navOffset??0)*Math.PI/180-root.rotation.y,turn=Math.atan2(Math.sin(yaw),Math.cos(yaw)),limit=(d.navTurnSpeed??180)*Math.PI/180*frame;
    if(Math.hypot(dx,dz)>.001){const next=root.rotation.y+Math.max(-limit,Math.min(limit,turn));const foot=p.y-(d.navFootOffset??d.h/2);if(mesh.bodyOverlap(p.x,foot,p.z,next,d)<=mesh.bodyOverlap(p.x,foot,p.z,root.rotation.y,d)+1e-5){turning=Math.abs(next-root.rotation.y)>1e-6&&Math.abs(turn)>.01;root.rotation.y=next;}}
    const remaining=Math.abs(Math.atan2(Math.sin(Math.atan2(dx,dz)+(d.navOffset??0)*Math.PI/180-root.rotation.y),Math.cos(Math.atan2(dx,dz)+(d.navOffset??0)*Math.PI/180-root.rotation.y))),goal=remaining>Math.PI/6?0:Math.min(maxSpeed,Math.sqrt(2*brake*len));
    const speed=a.speed??0;a.speed=Math.max(0,speed+Math.max(-brake*frame,Math.min(accel*frame,goal-speed)));
    const fraction=Math.min(1,a.speed*frame/Math.max(.0001,len)),nx=p.x+dx*fraction,ny=p.y+dy*fraction,nz=p.z+dz*fraction,foot=ny-(d.navFootOffset??d.h/2);
    const oldFoot=p.y-(d.navFootOffset??d.h/2);let sweptBlocked=false;const count=Math.max(1,Math.ceil(Math.hypot(nx-p.x,ny-p.y,nz-p.z)/.04));const playerOverlap=(x,y,z)=>playerBody&&y+a.lift+a.height>playerBody.y&&y+a.lift<playerBody.y+playerBody.height?Math.max(0,a.physicalRadius+playerBody.radius-Math.hypot(x-playerBody.x,z-playerBody.z)):0;const oldActors=actorOverlap(p.x,oldFoot,p.z,a.physicalRadius,a.height,a),oldPlayer=playerOverlap(p.x,oldFoot,p.z);for(let j=1;j<=count;j++){const t=j/count,x=p.x+(nx-p.x)*t,y=oldFoot+(foot-oldFoot)*t,z=p.z+(nz-p.z)*t;if(mesh.blocked(x,y,z)||mesh.bodyBlocked(x,y,z,root.rotation.y,d)||!mesh.heights(x,z).some(h=>Math.abs(h-y)<step)||actorOverlap(x,y,z,a.physicalRadius,a.height,a)>oldActors+1e-6||playerOverlap(x,y,z)>oldPlayer+1e-6){sweptBlocked=true;break}}
    if((fraction>0||remaining>Math.PI/6)&&(sweptBlocked||mesh.bodyOverlap(nx,foot,nz,root.rotation.y,d)>Math.max(1e-5,mesh.bodyOverlap(p.x,p.y-(d.navFootOffset??d.h/2),p.z,root.rotation.y,d)-1e-6)||mesh.blocked(nx,foot,nz)||!mesh.heights(nx,nz).some(h=>Math.abs(h-foot)<step))){
     blocked=true;a.speed=0;a.hit={x:nx,y:foot,z:nz};a.blockReason=mesh.bodyBlocked(nx,foot,nz,root.rotation.y,d)?'Collider volumétrico':mesh.blocked(nx,foot,nz)?'Radio de navegación':'Sin apoyo';a.blockedFor=(a.blockedFor??0)+frame;
     if(a.blockedFor>.35){a.path=[];a.search=null;a.wait=.35;a.blockedFor=0;mesh.clear()}
    }else{a.blockedFor=0;a.hit=null;a.blockReason='';if(fraction>0){
     if(!a.animation&&d.jumpClip&&d.autoJump!==false&&dy>=.26&&dy<=step&&Math.hypot(dx,dz)<=.55&&a.jumpNode!==n){
      a.jumpNode=n;motion.play(a,'jumpClip',{priority:1,moving:true});
     }
     p.set(nx,ny,nz);moved=true;if(fraction===1)a.path.shift()}}
   }
   if(blocked){state(a,turning,turning);continue}
   state(a,moved||turning||a.path.length>0,turning);
   if(!a.path.length){
    a.wait=hunting?.1:(patrol?a.points[a.index].navWait:undefined)??d.navWait??1;
    if(wandering&&a.wait>0)faceOpenSpace(a);
    if(patrol)a.index=(a.index+1)%a.points.length;if(a.override==='aiInvestigate')a.override='aiIdle';event('arrive',d.id);
   }
  }
  cursor=(cursor+1)%agents.length;
 }
 return {tick,reset,agents,motion,meshes,listen,pose,condition,command,actorOverlap,shove};
}
