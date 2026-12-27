// Conservative shadow cache: never change light visibility or distance-based castShadow.
export function shadowBudget(T,scene,camera,flashlight){
 const lights=[],casters=[],state=new WeakMap(),previous=new WeakMap();
 const p=new T.Vector3(),q=new T.Vector3(),target=new T.Vector3(),axis=new T.Vector3(),delta=new T.Vector3();
 let mode='balanced',scan=-Infinity,stats='',dirty=true;
 function visible(o){for(let a=o;a;a=a.parent){if(!a.visible)return false;if(a===scene)return true}return false}
 function refresh(now){lights.length=0;casters.length=0;scene.traverse(o=>{if(o.isMesh&&o.castShadow)casters.push(o);if(!o.isLight||!o.shadow)return;if(!state.has(o))state.set(o,{original:o.castShadow,auto:o.shadow.autoUpdate,last:-Infinity});if(state.get(o).original)lights.push(o)});scan=now;dirty=true}
 function affects(l,center,radius){if(l.isDirectionalLight||!l.distance||!Number.isFinite(radius))return true;delta.subVectors(center,q);const dist=delta.length();if(dist>l.distance+radius)return false;if(!l.isSpotLight||dist<=radius)return true;l.target.getWorldPosition(target);axis.subVectors(target,q).normalize();return delta.dot(axis)/dist>=Math.cos(Math.min(Math.PI,l.angle+Math.asin(Math.min(1,radius/dist))))}
 return {invalidate(){dirty=true},setMode(v){mode=v;dirty=true;for(const l of lights)state.get(l).last=-Infinity},get stats(){return stats},tick(now){
 if(now-scan>1000)refresh(now);scene.updateMatrixWorld(true);camera.getWorldPosition(p);
 const moving=[];for(const o of casters){const v=visible(o),old=previous.get(o),matrix=o.matrixWorld;const changed=!old||old.visible!==v||!old.matrix.equals(matrix);if(changed){dirty=true;previous.set(o,{visible:v,matrix:matrix.clone()})}if(!v)continue;
 // Skinned bounds may change with pose; use a deliberately conservative sphere.
 if(o.isSkinnedMesh||o.morphTargetInfluences?.length){if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();const sphere=o.geometry.boundingSphere;if(!sphere){dirty=true;continue}const center=sphere.center.clone().applyMatrix4(matrix);const radius=sphere.radius*matrix.getMaxScaleOnAxis()*2+2;moving.push({center,radius})}}
 let active=0,updates=0,dynamicCount=0;for(const l of lights){const s=state.get(l),enabled=mode!=='off';if(l.castShadow!==enabled){l.castShadow=enabled;s.last=-Infinity}if(!enabled||!visible(l))continue;if(l===flashlight&&l.userData.lampActive===false){l.shadow.autoUpdate=false;continue;}active++;l.getWorldPosition(q);l.target?.getWorldPosition(target);const signature=[q.x,q.y,q.z,target.x,target.y,target.z,l.angle,l.distance].join('|');const changed=s.signature!==signature;s.signature=signature;
 if(mode==='full'){l.shadow.autoUpdate=s.auto;l.shadow.needsUpdate=true;updates++;continue}
 l.shadow.autoUpdate=false;const dynamic=l===flashlight||moving.some(a=>affects(l,a.center,a.radius));if(dynamic)dynamicCount++;
 if(dynamic||dirty||changed||now-s.last>=1000){l.shadow.needsUpdate=true;s.last=now;updates++}}
 dirty=false;stats=active+'/'+lights.length+' luces | '+updates+' solicitadas/frame | '+dynamicCount+' fluidas'
 }}
}
