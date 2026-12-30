// Integer-safe deterministic hash shared by CPU alpha stamping and GPU TSL.
// With terrain UVs >= 0 and modulus 4093, intermediate integers are exact
// in both JS and shader float32. Existing terrain strokes keep the old hash.
export const ANGLE_HASH_MOD=4093;
export const ANGLE_HASH_X=127,ANGLE_HASH_Y=311,ANGLE_HASH_MUL=251,ANGLE_HASH_ADD=97;
const mod=(n,m)=>((n%m)+m)%m;
export function cellRotation(x,y,rotation){
 const n=mod(mod(x,ANGLE_HASH_MOD)*ANGLE_HASH_X+mod(y,ANGLE_HASH_MOD)*ANGLE_HASH_Y,ANGLE_HASH_MOD);
 const seed=mod(n*ANGLE_HASH_MUL+ANGLE_HASH_ADD,ANGLE_HASH_MOD);
 return (seed/ANGLE_HASH_MOD*2-1)*rotation;
}
// UVs grow in +X and -Z. Of the three blended samples, use the orientation
// with greatest barycentric weight at the stamp's center. In terrain X/Z
// coordinates this has the same sign as the alpha stamp's rotation.
export function stampMaterialRotation(x,z,width,depth,meters,rotation){
 if(!rotation)return 0;
 const px=(x+width/2)/(2*meters),py=(depth/2-z)/(2*meters);
 const i=Math.floor(px),j=Math.floor(py),fx=px-i,fy=py-j,high=fx+fy>=1;
 const cells=[[i+Number(high),j+Number(high),Math.abs(fx+fy-1)],[i+1,j,high?1-fy:fx],[i,j+1,high?1-fx:fy]];
 let best=cells[0];for(const c of cells.slice(1))if(c[2]>best[2])best=c;
 return cellRotation(best[0],best[1],rotation);
}
