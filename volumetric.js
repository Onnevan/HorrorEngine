import * as T from 'three';
import {Fn,If,Loop,int,texture,uniform,vec3,vec4,float,uv,getViewPosition,pass,vec2,mix,screenCoordinate} from 'three/tsl';

export function createVolume(scene,camera,depth){
 const layered=uniform(0), floorY=uniform(0), ceiling=uniform(2.5), fade=uniform(1);
 const density=uniform(.08), extinction=uniform(.15), ambient=uniform(.12), limit=uniform(35);
 const strength=uniform(1), g=uniform(.35), tint=uniform(new T.Color(0x45484b));
 const world=uniform(camera.matrixWorld), inverse=uniform(camera.projectionMatrixInverse), eye=uniform(new T.Vector3());
 // Use the surface lighting pass's comparison texture once Three has allocated it.
 const fallback=new T.DepthTexture(1,1);
 fallback.compareFunction=T.LessEqualCompare;
 const skyMap=texture(fallback), skyMatrix=uniform(new T.Matrix4());
 const skyDir=uniform(new T.Vector3()), skyColor=uniform(new T.Color());
 const skyPower=uniform(0), skyShadow=uniform(0), skyBias=uniform(0);
 let sky=null;
 const touch=navigator.maxTouchPoints>0,depthScale=touch?.25:.75;
 const shadowCamera=new T.PerspectiveCamera(60,1,.04,35);
 const shadowPass=pass(scene,shadowCamera);
 shadowPass.transparent=false;
 shadowPass.setResolutionScale(depthScale);
 const map=shadowPass.getTextureNode('depth'), matrix=uniform(new T.Matrix4());
 const shadows=uniform(0), texel=uniform(new T.Vector2()), webGL=uniform(0), focused=uniform(0);
 const sources=Array.from({length:3},()=>({
  p:uniform(new T.Vector3()),dir:uniform(new T.Vector3(0,0,-1)),color:uniform(new T.Color()),
  power:uniform(0),range:uniform(18),outer:uniform(-2),inner:uniform(-1)
 }));

 // Compare before interpolation. Express bias in light-space metres, independent of depth encoding.
 function visibility(clip,st){
  const z=clip.w.sub(.008).sub(clip.w.mul(.001)).max(shadowCamera.near);
  const projected=matrix.mul(vec4(sources[0].p.add(sources[0].dir.mul(z)),1));
  const ndc=projected.z.div(z);
  const ref=mix(ndc,ndc.mul(.5).add(.5),webGL);
  if(touch)return ref.lessThanEqual(map.sample(st.clamp(0,1)).r).select(1,0);
  const pixel=st.div(texel).sub(.5), f=pixel.fract();
  const tap=(x,y)=>{
   const coord=pixel.floor().add(vec2(x+.5,y+.5)).mul(texel).clamp(0,1);
   return ref.lessThanEqual(map.sample(coord).r).select(1,0);
  };
  return mix(mix(tap(0,0),tap(1,0),f.x),mix(tap(0,1),tap(1,1),f.x),f.y);
 }

 function composite(base,n,mode='normal'){
  const scattering=Fn(()=>{
   const ray=world.mul(vec4(getViewPosition(uv(),float(.5),inverse),0)).xyz.normalize().toVar();
   const end=getViewPosition(uv(),depth.r,inverse).length().min(limit).toVar();
   // Intersect the visible ray with the world-space slab before any light loops.
   const entry=float(0).toVar();
   const active=layered.greaterThan(0);
   If(active,()=>{
    If(ray.y.abs().lessThan(.000001),()=>{
     If(eye.y.lessThan(floorY).or(eye.y.greaterThanEqual(ceiling)),()=>{end.assign(0)});
    }).Else(()=>{
     const a=floorY.sub(eye.y).div(ray.y), b=ceiling.sub(eye.y).div(ray.y);
     entry.assign(a.min(b).clamp(0,end));
     end.assign(a.max(b).clamp(entry,end));
    });
   });
   const span=end.sub(entry).toVar();
   const yAt=t=>eye.y.add(ray.y.mul(t));
   const profileAt=y=>ceiling.sub(y).div(fade).clamp(0,1);
   const fraction=t=>active.select(profileAt(yAt(t)),float(1));
   // Mean density on a segment, clipped at both planes. Integrate the linear
   // ramp as a trapezoid and the full-density part as a rectangle.
   function mean(y0,y1){
    const low=y0.min(y1).clamp(floorY,ceiling), high=y0.max(y1).clamp(floorY,ceiling);
    const full=ceiling.sub(fade).clamp(low,high);
    const ramp=high.sub(full).mul(profileAt(full).add(profileAt(high))).mul(.5);
    const dy=y1.sub(y0).abs();
    const avg=full.sub(low).add(ramp).div(dy.max(.00001));
    const flat=y0.lessThan(floorY).select(0,profileAt(y0));
    return active.select(dy.lessThan(.00001).select(flat,avg),float(1));
   }
   const firstY=yAt(entry).toVar();
   const path=t=>t.sub(entry).mul(mean(firstY,yAt(t)));
   const optical=path(end).toVar();
   const march=optical.greaterThan(0).and(density.greaterThan(0));
   const budget=(distance,reach,maxSteps)=>distance.div(reach).clamp(0,1).sqrt()
    .mul(maxSteps*.75).add(maxSteps*.25).ceil().toVar();
   const sigma=density.mul(extinction), sum=vec3(0).toVar();
   const jitter=screenCoordinate.xy.dot(vec2(.06711056,.00583715)).fract().mul(52.982).fract().mul(.68).add(.16);
   const phase=cos=>g.mul(g).oneMinus().div(float(1).add(g.mul(g)).sub(g.mul(2).mul(cos)).max(.0225).pow(1.5)).mul(.07957747);

   for(const [index,l] of sources.entries()){
    If(march.and(l.power.greaterThan(0)),()=>{
     const origin=eye.sub(l.p), along=origin.dot(ray);
     const disc=along.mul(along).sub(origin.dot(origin)).add(l.range.mul(l.range));
     const radius=disc.max(0).sqrt();
     const lo=along.negate().sub(radius).max(entry).toVar();
     const hi=along.negate().add(radius).min(end).toVar();
     const a=matrix.mul(vec4(eye,1)), b=matrix.mul(vec4(ray,0));
     if(index===0) If(focused.greaterThan(0),()=>{
      // Clip against the light frustum before marching, including rays parallel to a plane.
      function plane(c,d){
       const cut=c.negate().div(d.abs().max(1e-6)).mul(d.sign());
       If(d.greaterThan(1e-6),()=>{lo.assign(lo.max(cut))})
        .ElseIf(d.lessThan(-1e-6),()=>{hi.assign(hi.min(cut))})
        .ElseIf(c.lessThan(0),()=>{hi.assign(0)});
      }
      plane(a.w.sub(shadowCamera.near),b.w);
      for(const axis of ['x','y']){
       plane(a.w.add(a[axis]),b.w.add(b[axis]));
       plane(a.w.sub(a[axis]),b.w.sub(b[axis]));
      }
     });
     If(hi.greaterThan(lo),()=>{
      // Keep the full budget inside the visible interval, with smaller steps near the eye.
      const span=hi.sub(lo), bias=float(3).div(lo.add(1)).add(1);
      const distanceAt=u=>lo.add(span.mul(u).div(bias.sub(bias.sub(1).mul(u))));
      const count=budget(span,l.range,index===0?(touch?Math.min(n,16):n*2):n);
      Loop({start:int(0),end:int(count),condition:"<"},({i})=>{
       const start=distanceAt(float(i).div(count)), stop=distanceAt(float(i).add(1).div(count));
       const ds=stop.sub(start), t=start.add(ds.mul(jitter));
       const offset=origin.add(ray.mul(t)), dist=offset.length().max(.001), ld=offset.div(dist);
       const angle=ld.dot(l.dir);
       const profile=angle.smoothstep(l.outer,l.inner).pow(2).toVar();
       const angular=phase(ld.dot(ray.negate())).toVar();
       if(index===0) If(focused.greaterThan(0),()=>{
        const clip=a.add(b.mul(t)), q=clip.xy.div(clip.w.max(.001));
        const r=q.length();
        // Broad spill and a tighter hotspot share the actual spot axis and aperture.
        const core=r.smoothstep(.15,.55).oneMinus();
        If(focused.lessThan(1.5),()=>{
         profile.assign(r.smoothstep(.48,1).oneMinus().mul(.075).add(core.mul(.925)));
        // A small isotropic component preserves backscatter when looking along the beam.
         angular.assign(mix(angular,float(.07957747),.45));
        });
        If(shadows.greaterThan(0).and(r.lessThan(1)),()=>{
         profile.mulAssign(visibility(clip,q.mul(vec2(.5,-.5)).add(.5)));
        });
       });
       const fall=dist.div(l.range).pow(2).oneMinus().max(0);
       const attenuation=fall.mul(fall).div(dist.mul(dist).mul(.10).add(3));
       const transmission=path(t).add(dist.mul(mean(l.p.y,yAt(t)))).mul(sigma).negate().exp();
       sum.addAssign(l.color.mul(l.power).mul(angular).mul(profile).mul(attenuation)
        .mul(transmission).mul(ds).mul(density).mul(fraction(t)));
      });
     });
    });
   }
   If(march.and(skyPower.greaterThan(0)),()=>{
    // Orthographic projection is affine, so transform the ray just once.
    const origin=skyMatrix.mul(vec4(eye,1)).xyz.toVar();
    const delta=skyMatrix.mul(vec4(ray,0)).xyz.toVar();
    const integral=float(0).toVar();
    const count=budget(span,60,n*2);
    // Invert the attenuation integral to spend more samples near the viewer.
    const attenuation=sigma.add(.035);
    const mass=span.mul(attenuation).negate().exp().oneMinus().toVar();
    const step=mass.div(attenuation.mul(count));
    Loop({start:int(0),end:int(count),condition:"<"},({i})=>{
     const u=float(i).add(jitter).div(count);
     const travel=mass.mul(u).oneMinus().max(.00001).log().negate().div(attenuation);
     const t=entry.add(travel);
     const visibility=float(1).toVar();
     If(skyShadow.greaterThan(0),()=>{
      const q=origin.add(delta.mul(t));
      const st=vec2(q.x,q.y.oneMinus());
      const lit=skyMap.sample(st.clamp(0,1)).compare(q.z.sub(skyBias));
      // Fade to unobstructed sky outside the finite directional shadow map.
      const bounds=q.min(q.oneMinus());
      const edge=bounds.x.min(bounds.y).min(bounds.z);
      visibility.assign(mix(float(1),lit,edge.smoothstep(0,.12)));
     });
     // Correct the sampling weight for variable extinction and clear air before entry.
     const correction=travel.sub(path(t)).mul(sigma).sub(entry.mul(.035)).exp();
     integral.addAssign(visibility.mul(fraction(t)).mul(correction));
    });
    const energy=integral.mul(step).mul(density).mul(phase(ray.dot(skyDir))).mul(skyPower);
    sum.addAssign(skyColor.mul(energy));
   });
   const light=sum.mul(strength);
   if(mode==='scatter')return vec4(light,1);
   if(mode==='additive')return vec4(base.rgb.add(light),base.a);
   const haze=tint.mul(ambient).mul(optical.mul(density).negate().exp().oneMinus());
   return vec4(base.rgb.mul(optical.mul(sigma).negate().exp()).add(haze).add(light),base.a);
  });
  return scattering();
 }

 const target=new T.Vector3(),pos=new T.Vector3(),size=new T.Vector2();
 let last=-Infinity, lights=[];
 function update(post,renderer){
  camera.updateMatrixWorld(true);
  eye.value.setFromMatrixPosition(camera.matrixWorld);
  layered.value=Number(!!post.volumeLayer);
  floorY.value=Number(post.fogBase??0);
  const height=Math.max(.05,Number(post.fogHeight??2.5));
  ceiling.value=floorY.value+height;
  fade.value=T.MathUtils.clamp(Number(post.fogFade??1),.01,height);
  density.value=Math.max(0,Number(post.fogDensity??.08));
  limit.value=Math.max(1,Number(post.fogDistance??100));
  ambient.value=Math.max(0,Number(post.volumeAmbient??.12));
  extinction.value=Math.max(0,Number(post.volumeExtinction??.15));
  strength.value=Math.max(0,Number(post.volumeStrength??1));
  g.value=T.MathUtils.clamp(Number(post.volumeAnisotropy??.35),0,.85);
  tint.value.set(post.fogColor||'#45484b');
  const now=performance.now();
  if(now-last>250||sky&&!sky.parent){
   last=now;
   lights=[]; sky=null;
   scene.traverseVisible(l=>{
    if(l.isDirectionalLight&&l.userData.skyLight)sky=l;
    if((l.isSpotLight||l.isPointLight)&&l.parent!==camera&&l.intensity>0){
     lights.push({l,d:l.getWorldPosition(pos).distanceToSquared(eye.value)});
    }
   });
   lights.sort((a,b)=>a.d-b.d);
  }
  skyPower.value=skyShadow.value=0;
  if(sky?.parent&&sky.visible){
   sky.getWorldPosition(skyDir.value);
   sky.target.getWorldPosition(target);
   skyDir.value.sub(target).normalize();
   skyColor.value.copy(sky.color);
   skyPower.value=Math.max(0,sky.intensity)*T.MathUtils.clamp(Number(post.volumeSky??1),0,5)*.65;
   const shadow=sky.shadow, depthMap=shadow.map?.depthTexture;
   if(post.volumeShadows!==false&&sky.castShadow&&renderer.shadowMap.enabled&&depthMap?.compareFunction!=null){
    skyMap.value=depthMap;
    skyMatrix.value.copy(shadow.matrix);
    skyBias.value=.04/(shadow.camera.far-shadow.camera.near);
    skyShadow.value=1;
   }
  }
  if(!skyShadow.value)skyMap.value=fallback;
  const lamp=camera.children.find(l=>l.isSpotLight&&l.userData.heLampVolume!==false&&l.visible&&l.intensity>0);
  focused.value=shadows.value=0;
  for(let i=0;i<3;i++){
   const u=sources[i],l=lamp&&i===0?lamp:lights[i-Number(!!lamp)]?.l;
   u.power.value=0;
   if(!l?.parent)continue;
   let visible=true;
   for(let p=l;p;p=p.parent)if(!p.visible)visible=false;
   if(!visible)continue;
   l.getWorldPosition(u.p.value);
   u.color.value.copy(l.color);
   u.power.value=Math.max(0,l.intensity)*(l===lamp?6:4);
   u.range.value=l.distance||35;
   if(!l.isSpotLight){u.outer.value=-2;u.inner.value=-1;continue}
   l.target.getWorldPosition(target);
   u.dir.value.copy(target).sub(u.p.value).normalize();
   u.outer.value=Math.cos(l.angle);
   u.inner.value=Math.max(u.outer.value+.00001,Math.cos(l.angle*(1-l.penumbra)));
   if(i!==0)continue;
   focused.value=Number(l===lamp?1:2);
   shadows.value=Number(l.castShadow&&post.volumeShadows!==false);
   renderer.getDrawingBufferSize(size);
   texel.value.set(1/Math.max(1,Math.floor(size.x*depthScale)),1/Math.max(1,Math.floor(size.y*depthScale)));
   shadowCamera.coordinateSystem=renderer.coordinateSystem;
   webGL.value=Number(renderer.coordinateSystem===T.WebGLCoordinateSystem);
   shadowCamera.position.copy(u.p.value);
   shadowCamera.fov=Math.min(179,T.MathUtils.radToDeg(l.angle)*2);
   shadowCamera.far=Math.max(.2,u.range.value);
   shadowCamera.lookAt(target);
   shadowCamera.updateProjectionMatrix();
   shadowCamera.updateMatrixWorld(true);
   matrix.value.multiplyMatrices(shadowCamera.projectionMatrix,shadowCamera.matrixWorldInverse);
  }
 }
 return {composite,update};
}
