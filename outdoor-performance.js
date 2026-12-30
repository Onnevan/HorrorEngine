import {updateLOD,processLODJobs} from './auto-lod.js?v=6566';
// Spread distance checks across frames. Visible architecture may span many metres from its pivot.
export function outdoorPerformance(T,dualSky=false,wideSky=dualSky){
 let last=-Infinity,sweep=null,lastX=Infinity,lastZ=Infinity,lastLimit=null,lastRoots=null,lastSize=-1,initial=true,instanceSync=-Infinity;
 const p=new T.Vector3(),q=new T.Vector3(),rootVisibility=new WeakMap();
 function process(root,id,job,instances){
  if(!root.parent)return;
  root.getWorldPosition(q);const distance=Math.hypot(job.x-q.x,job.z-q.z),lod=root.userData.treeLOD;
  let changed=rootVisibility.get(root)!==root.visible;rootVisibility.set(root,root.visible);
  if(root.userData.importedTree&&!job.editor){const hide=distance>=(root.userData.heFar?job.limit*.9:job.limit);job.total++;if(hide)job.hidden++;if(root.userData.heFar!==hide)changed=true;root.userData.heFar=hide}
  if(lod){const far=distance>(lod.low.visible?32:38);lod.full.visible=!far;lod.low.visible=far;lod.full.castShadow=!far;lod.low.castShadow=dualSky&&far&&distance<56;lod.full.receiveShadow=true;lod.low.receiveShadow=dualSky&&distance<56}
  else root.traverse(m=>{if(!m.isMesh)return;if(root.userData.importedTree&&!job.editor){if(m.userData.distanceOriginalVisible===undefined)m.userData.distanceOriginalVisible=m.visible;const next=m.userData.distanceOriginalVisible&&!root.userData.heFar;if(m.visible!==next){changed=true;m.visible=next}if(m.visible&&m.material?.visible&&!m.isSkinnedMesh&&!m.morphTargetInfluences?.length)updateLOD(T,m,distance*(1+job.pressure*.25))}if(m.userData.originalShadow===undefined)m.userData.originalShadow=m.castShadow;const casts=m.userData.originalShadow&&((wideSky&&!root.userData.importedTree)||distance<(dualSky?56:45/(1+job.pressure*.25)));if(m.castShadow!==casts){m.castShadow=casts;changed=true}});
  if(changed)instances?.markDirty?.(id);
 }
 return {tick(camera,roots,now,enabled=true,editor=false,limit=100,instances=null,pressure=0){
  if(!enabled){sweep=null;initial=true;return}
  camera.getWorldPosition(p);
  const changedRoots=lastRoots!==roots||lastSize!==roots.size;if(changedRoots){sweep=null;lastRoots=roots;lastSize=roots.size}
  if(sweep&&(sweep.limit!==limit||sweep.editor!==editor||Math.hypot(p.x-sweep.x,p.z-sweep.z)>8))sweep=null;
  const moved=Math.hypot(p.x-lastX,p.z-lastZ)>=.5,changedLimit=lastLimit!==limit;
  if(!sweep&&(initial||changedRoots||changedLimit||now-last>=180&&(moved||now-last>=1000))){
   sweep={iterator:roots.entries(),x:p.x,z:p.z,limit,editor,pressure,hidden:0,total:0};last=now;lastX=p.x;lastZ=p.z;lastLimit=limit;
  }
  let stats;const end=initial?Infinity:performance.now()+1.25,maxRoots=initial?Infinity:96;
  if(sweep){let n=0;while(n<maxRoots&&performance.now()<end){const item=sweep.iterator.next();if(item.done){stats={hidden:sweep.hidden,total:sweep.total};sweep=null;break}const [id,root]=item.value;process(root,id,sweep,instances);n++}}
  const syncAll=initial||now-instanceSync>=1000;if(syncAll)instanceSync=now;
  instances?.tick({all:syncAll,budgetMs:initial?Infinity:.75});
  if(!editor)processLODJobs(initial?0:1);
  initial=false;return stats;
 }};
}
