import * as T from 'three';
import {uniform,vec3,vec4,float,uv,getViewPosition} from 'three/tsl';
// Screen-space single scattering, integrated in world space up to opaque depth.
export function createVolume(scene,camera,depth){
 const density=uniform(.08),extinction=uniform(.15),ambient=uniform(.12),limit=uniform(35),strength=uniform(1),g=uniform(.35),tint=uniform(new T.Color(0x45484b)),world=uniform(camera.matrixWorld),inverse=uniform(camera.projectionMatrixInverse),eye=uniform(new T.Vector3());
 const sources=Array.from({length:3},()=>({p:uniform(new T.Vector3()),dir:uniform(new T.Vector3(0,0,-1)),color:uniform(new T.Color()),power:uniform(0),range:uniform(18),outer:uniform(-2),inner:uniform(-1)}));
 const view=getViewPosition(uv(),depth.r,inverse),rayView=getViewPosition(uv(),float(.5),inverse),delta=world.mul(vec4(rayView,0)).xyz,dir=delta.normalize(),len=view.length().max(.001),end=depth.r.greaterThanEqual(.999999).select(limit,len.min(limit));
 function composite(base,n,mode='normal'){
  const sigma=density.mul(extinction),trans=end.mul(sigma).negate().exp();let sum=vec3(0);
  for(let i=0;i<n;i++){
   const start=limit.mul((i/n)**2).min(end),stop=limit.mul(((i+1)/n)**2).min(end),step=stop.sub(start).max(0),t=start.add(step.mul(.5)),weight=step.mul(density),p=eye.add(dir.mul(t));let incoming=vec3(0);
   for(const l of sources){
    const offset=p.sub(l.p),dist=offset.length().max(.05),ld=offset.div(dist),cone=ld.dot(l.dir).sub(l.outer).div(l.inner.sub(l.outer).max(.001)).clamp(0,1),fall=float(1).sub(dist.div(l.range).pow(2)).clamp(0,1);
    // Incoming photon direction is light-to-sample; outgoing is sample-to-camera.
    const cosTheta=ld.dot(dir.negate()),phase=float(1).sub(g.mul(g)).div(float(1).add(g.mul(g)).sub(g.mul(2).mul(cosTheta)).max(.025).pow(1.5)).mul(.07957747);
    const energy=l.power.mul(cone.mul(cone)).mul(fall.mul(fall)).mul(dist.mul(sigma).negate().exp()).div(dist.mul(dist).add(1.5)).mul(dist.div(.8).clamp(0,1));
    incoming=incoming.add(l.color.mul(energy).mul(phase));
   }
   sum=sum.add(incoming.mul(start.mul(sigma).negate().exp()).mul(weight));
  }
  const scattering=sum.mul(strength);if(mode==='scatter')return vec4(scattering,1);if(mode==='additive')return vec4(base.rgb.add(scattering),base.a);return vec4(base.rgb.mul(trans).add(tint.mul(ambient).mul(float(1).sub(end.mul(density).negate().exp()))).add(scattering),base.a);
 }
 let last=-Infinity,lights=[];const lp=new T.Vector3(),tp=new T.Vector3();
 return {composite,update(post){camera.updateMatrixWorld(true);eye.value.setFromMatrixPosition(camera.matrixWorld);density.value=Math.max(0,Number(post.fogDensity??.08));limit.value=Math.max(1,Number(post.fogDistance??35));ambient.value=Math.max(0,Number(post.volumeAmbient??.12));extinction.value=Math.max(0,Number(post.volumeExtinction??.15));strength.value=Math.max(0,Number(post.volumeStrength??1));g.value=Math.max(0,Math.min(.85,Number(post.volumeAnisotropy??.35)));tint.value.set(post.fogColor||'#45484b');const now=performance.now();if(now-last>250){last=now;lights=[];scene.traverseVisible(l=>{if(l.isSpotLight||l.isPointLight){l.getWorldPosition(lp);lights.push({l,d:lp.distanceToSquared(eye.value),camera:l.parent===camera})}});lights.sort((a,b)=>Number(b.camera)-Number(a.camera)||a.d-b.d);lights=lights.slice(0,3)}for(let i=0;i<3;i++){const u=sources[i],l=lights[i]?.l;let visible=!!l;for(let p=l;p;p=p.parent)if(!p.visible)visible=false;if(!visible||!l.parent){u.power.value=0;continue}l.getWorldPosition(u.p.value);u.color.value.copy(l.color);u.power.value=Math.max(0,l.intensity)*(l.parent===camera?6:4);u.range.value=l.distance||35;if(l.isSpotLight){l.target.getWorldPosition(tp);u.dir.value.copy(tp).sub(u.p.value).normalize();u.outer.value=Math.cos(l.angle);u.inner.value=Math.cos(l.angle*(1-Math.min(l.penumbra,.22)))}else{u.outer.value=-2;u.inner.value=-1}}}};
}
