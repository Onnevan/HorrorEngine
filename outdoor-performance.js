import {updateLOD} from './auto-lod.js?v=1';
// Outdoor rendering budgets; logical entity visibility is never modified.
export function outdoorPerformance(T){let last=-Infinity;const p=new T.Vector3(),q=new T.Vector3();return {tick(camera,roots,now,enabled=true,editor=false,limit=100,instances=null){if(!enabled||now-last<180)return;last=now;let hidden=0,total=0;camera.getWorldPosition(p);for(const root of roots.values()){if(!root.parent)continue;root.getWorldPosition(q);const distance=Math.hypot(p.x-q.x,p.z-q.z),lod=root.userData.treeLOD;if(root.userData.importedTree&&!editor){
 const hide=distance>=(root.userData.heFar?limit*.9:limit);
 total++;if(hide)hidden++;
 root.userData.heFar=hide;
}
if(lod){const far=distance> (lod.low.visible?32:38);lod.full.visible=!far;lod.low.visible=far;lod.full.castShadow=distance<30;lod.low.castShadow=false;lod.full.receiveShadow=distance<45;lod.low.receiveShadow=false}else root.traverse(m=>{if(!m.isMesh)return;if(root.userData.importedTree&&!editor){if(m.userData.distanceOriginalVisible===undefined)m.userData.distanceOriginalVisible=m.visible;m.visible=m.userData.distanceOriginalVisible&&!root.userData.heFar;if(m.visible&&m.material?.visible&&!m.isSkinnedMesh&&!m.morphTargetInfluences?.length)updateLOD(T,m,distance)}if(m.userData.originalShadow===undefined)m.userData.originalShadow=m.castShadow;m.castShadow=m.userData.originalShadow&&distance<45})}
 instances?.tick();
 return {hidden,total};
}}}
