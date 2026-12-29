import {stampSampler} from './terrain-brush.js?v=6554';
// Coverage is independent of texture pixels. Source-over painting preserves the base,
// even when different materials and tile scales are painted over one another.
export function dabBounds(dab,w,h,metersW,metersH){
 const x=(dab.x/metersW+.5)*w,y=(dab.z/metersH+.5)*h,rx=dab.r*w/metersW,ry=dab.r*h/metersH;
 return {x,y,rx,ry,left:Math.max(0,Math.floor(x-rx)),right:Math.min(w,Math.ceil(x+rx)),
  top:Math.max(0,Math.floor(y-ry)),bottom:Math.min(h,Math.ceil(y+ry))};
}
export function mergeBounds(a,b){
 return a?{left:Math.min(a.left,b.left),right:Math.max(a.right,b.right),top:Math.min(a.top,b.top),bottom:Math.max(a.bottom,b.bottom)}:b;
}
export function paintWeights(layers,target,dab,w,h,metersW,metersH,custom){
 if(!Number.isFinite(dab.r)||dab.r<=0)return null;
 const b=dabBounds(dab,w,h,metersW,metersH),hard=Math.max(0,Math.min(.95,(Number(dab.hard)||0)*.95)),opacity=Math.max(0,Math.min(1,Number(dab.alpha)||0));
 if(b.right<=b.left||b.bottom<=b.top||opacity===0)return null;
 const stamp=stampSampler(dab,custom);
 for(let y=b.top;y<b.bottom;y++)for(let x=b.left;x<b.right;x++){
  const nx=(x+.5-b.x)/b.rx,ny=(y+.5-b.y)/b.ry,distance=Math.hypot(nx,ny);
  if(distance>=1)continue;
  const a=opacity*(distance<=hard?1:(1-distance)/(1-hard))*(stamp?stamp(nx,ny):1),i=y*w+x;
  for(const layer of layers){
   const before=layer.weights[i],after=before*(1-a)+(layer===target?a:0);
   layer.weights[i]=after;layer.total+=after-before;
  }
 }
 return b;
}
// Convert composited coverage to conditional alpha for fixed draw order. A layer
// behind B contributes wA after B has been drawn, not wA*(1-wB) a second time.
export function writeAlphas(layers,b,w){
 const changed=new Set();
 for(let y=b.top;y<b.bottom;y++)for(let x=b.left;x<b.right;x++){
  const i=y*w+x;let remaining=1;
  for(let l=layers.length-1;l>=0;l--){
   const layer=layers[l],weight=Math.max(0,Math.min(remaining,layer.weights[i]));
   const alpha=remaining>1e-6?Math.round(255*weight/remaining):0,d=layer.pixels;
   const k=i*(layer.stride||1);if(d[k]!==alpha){d[k]=alpha;changed.add(layer)}
   remaining-=weight;
  }
 }
 return changed;
}
// Store premultiplied roughness in R and coverage in G. The same source-over
// rule as material paint, without a Canvas2D backing store or color conversion.
export function paintWet(pixels,dab,w,h,metersW,metersH,custom){
 if(!Number.isFinite(dab.r)||dab.r<=0)return false;
 const b=dabBounds(dab,w,h,metersW,metersH),hard=Math.max(0,Math.min(.95,(Number(dab.hard)||0)*.95)),opacity=Math.max(0,Math.min(1,Number(dab.alpha)||0)),value=Math.max(0,Math.min(1,Number(dab.value)||0));
 let changed=false;
 const stamp=stampSampler(dab,custom);
 for(let y=b.top;y<b.bottom;y++)for(let x=b.left;x<b.right;x++){
  const nx=(x+.5-b.x)/b.rx,ny=(y+.5-b.y)/b.ry,distance=Math.hypot(nx,ny);
  if(distance>=1)continue;
  const a=opacity*(distance<=hard?1:(1-distance)/(1-hard))*(stamp?stamp(nx,ny):1),i=(y*w+x)*2;
  const v=Math.round(pixels[i]*(1-a)+255*value*a),coverage=Math.round(pixels[i+1]*(1-a)+255*a);
  if(pixels[i]!==v||pixels[i+1]!==coverage){pixels[i]=v;pixels[i+1]=coverage;changed=true}
 }
 return changed;
}
