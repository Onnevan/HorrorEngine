// CPU alpha stamps. Built-in and imported masks are sampled in brush-local
// coordinates; stored angles make replay, undo and cloud sync deterministic.
export const BRUSH_SIZE=128;
export const BUILTIN_BRUSHES=[['soft','Circular'],['cloud','Nube irregular'],['grunge','Desgaste'],['speckle','Salpicado'],['streak','Estrías']];
const clamp=(x)=>Math.max(0,Math.min(1,x));
function hash(x,y){let s=Math.imul(x,374761393)+Math.imul(y,668265263)|0;s=Math.imul(s^(s>>>13),1274126177);return ((s^(s>>>16))>>>0)/4294967295}
function noise(x,y){const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b}
const builtin=new Map();
for(const [id] of BUILTIN_BRUSHES){
 if(id==='soft')continue;
 const pixels=new Uint8Array(BRUSH_SIZE**2);
 for(let y=0;y<BRUSH_SIZE;y++)for(let x=0;x<BRUSH_SIZE;x++){
  const u=(x+.5)/BRUSH_SIZE*2-1,v=(y+.5)/BRUSH_SIZE*2-1,r=Math.hypot(u,v),n=noise(u*3+12,v*3+26)*.65+noise(u*10+8,v*10+9)*.35;
  let a=id==='cloud'?clamp((n-.25)*2.5)*clamp((.88+n*.18-r)*5):id==='grunge'?clamp((n-.38)*4)*clamp((1-r)*4):id==='speckle'?clamp((noise(u*18+17,v*18+37)-.53)*5)*clamp((1-r)*3):clamp((noise(u*12+8,v*2+8)-.25)*2.6)*clamp((1-r)*4);
  pixels[y*BRUSH_SIZE+x]=Math.round(a*255);
 }
 builtin.set(id,pixels);
}
const decoded=new WeakMap();
export function brushPixels(id,custom){
 if(!id||id==='soft')return null;
 if(builtin.has(id))return builtin.get(id);
 const item=custom?.find(b=>b.id===id);
 if(!item||typeof item.alpha!=='string')return null;
 if(decoded.has(item))return decoded.get(item);
 try{const raw=atob(item.alpha);if(raw.length!==BRUSH_SIZE**2)return null;const p=Uint8Array.from(raw,c=>c.charCodeAt(0));decoded.set(item,p);return p}catch{return null}
}
export function encodeBrush(pixels){return btoa(String.fromCharCode(...pixels))}
export function imageBrush(rgba){
 // Transparent images use their alpha, opaque images use luminance.
 let transparency=false;for(let i=3;i<rgba.length;i+=4)if(rgba[i]<250){transparency=true;break}
 const p=new Uint8Array(BRUSH_SIZE**2);
 for(let i=0;i<p.length;i++){const k=i*4;p[i]=transparency?rgba[k+3]:Math.round(.2126*rgba[k]+.7152*rgba[k+1]+.0722*rgba[k+2])}
 return p;
}
export function stampSampler(dab,custom){
 const p=brushPixels(dab.mask,custom);if(!p)return null;
 const theta=(Number(dab.angle)||0)*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta);
 return (x,y)=>{
  const u=(x*c+y*s+1)*.5*BRUSH_SIZE-.5,v=(-x*s+y*c+1)*.5*BRUSH_SIZE-.5;
  if(u<-.5||v<-.5||u>BRUSH_SIZE-.5||v>BRUSH_SIZE-.5)return 0;
  const ix=Math.floor(u),iy=Math.floor(v),fx=u-ix,fy=v-iy;
  const at=(a,b)=>a<0||b<0||a>=BRUSH_SIZE||b>=BRUSH_SIZE?0:p[b*BRUSH_SIZE+a];
  return ((at(ix,iy)*(1-fx)+at(ix+1,iy)*fx)*(1-fy)+(at(ix,iy+1)*(1-fx)+at(ix+1,iy+1)*fx)*fy)/255;
 };
}
