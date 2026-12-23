import {Fn,If,uniform,texture,cubeTexture,vec2,vec3,float} from 'three/tsl';

// Shared by all surface lights. Volumetric sampling keeps its own budget.
const softness=uniform(1);
export function setSoftness(post){
 const value=Number(post.shadowSoftness??1);
 softness.value=post.softShadows===false?0:Math.min(2,Math.max(0,Number.isFinite(value)?value:1));
}

// Rotated grid, four hardware-filtered comparisons. Fixed offsets avoid
// per-pixel trigonometry and screen-space noise when the camera moves.
const grid=[[-.375,-1.125],[1.125,-.375],[.375,1.125],[-1.125,.375]];
const makeFilter=softness=>Fn(({depthTexture,shadowCoord,shadow,bd3D,dp})=>{
 const result=float(0).toVar();
 const radius=softness.div(shadow.mapSize.x);
 const point=shadow.isPointLightShadow;
 const compare=coord=>point?cubeTexture(depthTexture,coord).compare(dp):texture(depthTexture,coord).compare(shadowCoord.z);
 const center=point?bd3D:shadowCoord.xy;
 If(softness.lessThanEqual(0),()=>{
  result.assign(compare(center));
 }).Else(()=>{
  let dx,dy;
  if(point){
   const axis=bd3D.y.abs().lessThan(.95).select(vec3(0,1,0),vec3(1,0,0));
   const tangent=bd3D.cross(axis).normalize();
   dx=tangent.mul(radius);
   dy=bd3D.cross(tangent).mul(radius);
  }
  for(const [x,y] of grid){
   const offset=point?dx.mul(x).add(dy.mul(y)):vec2(x,y).mul(radius);
   result.addAssign(compare(center.add(offset)).mul(.25));
  }
 });
 return result;
});

const inherited=makeFilter(softness);
export function filterLight(light,settings={}){
 if(!light?.shadow)return light;
 const value=Number(settings?.shadowSoftness??1);
 const local=settings?.shadowMode==='hard'?0:Math.min(2,Math.max(0,Number.isFinite(value)?value:1));
 light.shadow.filterNode=['hard','soft'].includes(settings?.shadowMode)
  ?makeFilter(uniform(local)):inherited;
 return light;
}
export function filterSky(scene,settings){
 const sky=scene.getObjectByName('__outdoor');
 sky?.children.forEach(child=>{if(child.isDirectionalLight)filterLight(child,settings)});
}
