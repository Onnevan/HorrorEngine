// Three spatially stable, rotated material samples on a triangular grid.
// Neighboring triangles share vertex transforms, so rotation/phase changes
// are blended seamlessly. All PBR channels use exactly the same transforms.
import {texture,vec2,vec3,float,mix,step,fract,floor,sin,cos,dot} from 'three/tsl';
import {ANGLE_HASH_MOD,ANGLE_HASH_X,ANGLE_HASH_Y,ANGLE_HASH_MUL,ANGLE_HASH_ADD} from './terrain-orientation.js?v=6557';
export function terrainRotation(value){return [45,90,180].includes(Number(value))?Number(value):0}
const random=(p,seed)=>fract(sin(dot(p,vec2(127.1+seed,311.7-seed))).mul(43758.5453));
export function terrainSampler(worldUV,meters,aspect,rotation,synced=false){
 const base=worldUV.mul(vec2(1/meters,aspect/meters));
 if(!rotation)return {sample:tex=>texture(tex,base),normal:(tex,dx)=>{
  const n=texture(tex,base).rgb;return vec3(n.x,dx?float(1).sub(n.y):n.y,n.z);
 }};
 const p=worldUV.div(meters*2).toVar(),cell=floor(p).toVar(),f=fract(p).toVar();
 const high=step(1,f.x.add(f.y)).toVar();
 const ids=[cell.add(vec2(high)),cell.add(vec2(1,0)),cell.add(vec2(0,1))];
 const w=[f.x.add(f.y).sub(1).abs(),mix(f.x,float(1).sub(f.y),high),mix(f.y,float(1).sub(f.x),high)].map(v=>v.mul(v).mul(float(3).sub(v.mul(2))).toVar());
 const sum=w[0].add(w[1]).add(w[2]).max(.00001).toVar();
 const transforms=ids.map((id,i)=>{
  const seed=synced?id.x.mod(ANGLE_HASH_MOD).mul(ANGLE_HASH_X).add(id.y.mod(ANGLE_HASH_MOD).mul(ANGLE_HASH_Y)).mod(ANGLE_HASH_MOD).mul(ANGLE_HASH_MUL).add(ANGLE_HASH_ADD).mod(ANGLE_HASH_MOD).div(ANGLE_HASH_MOD):random(id,0);
  const angle=seed.mul(2).sub(1).mul(rotation*Math.PI/180).toVar(),c=cos(angle).toVar(),s=sin(angle).toVar();
  const local=p.sub(id).mul(2).toVar();
  const coord=vec2(local.x.mul(c).sub(local.y.mul(s)),local.x.mul(s).add(local.y.mul(c))).mul(vec2(1,aspect))
   .add(vec2(random(id,51),random(id,97))).toVar();
  return {c,s,coord,w:w[i].div(sum).toVar()};
 });
 function blend(fn){return transforms.map(t=>fn(t).mul(t.w)).reduce((a,b)=>a.add(b))}
 return {sample:tex=>blend(t=>texture(tex,t.coord)),normal:(tex,dx)=>{
  // Normal XY must be rotated back from sample UV into terrain tangent space.
  const n=blend(t=>{
   const rgb=texture(tex,t.coord).rgb.toVar(),x=rgb.x.mul(2).sub(1),y=rgb.y.mul(2).sub(1).mul(dx?-1:1);
   return vec3(x.mul(t.c).add(y.mul(t.s)),y.mul(t.c).sub(x.mul(t.s)),rgb.z.mul(2).sub(1));
  });
  return n.normalize().mul(.5).add(.5);
 }};
}
