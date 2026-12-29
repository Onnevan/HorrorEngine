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
export function paintWeights(layers,target,dab,w,h,metersW,metersH){
 if(!Number.isFinite(dab.r)||dab.r<=0)return null;
 const b=dabBounds(dab,w,h,metersW,metersH),hard=Math.max(0,Math.min(.95,(Number(dab.hard)||0)*.95)),opacity=Math.max(0,Math.min(1,Number(dab.alpha)||0));
 if(b.right<=b.left||b.bottom<=b.top||opacity===0)return null;
 for(let y=b.top;y<b.bottom;y++)for(let x=b.left;x<b.right;x++){
  const distance=Math.hypot((x+.5-b.x)/b.rx,(y+.5-b.y)/b.ry);
  if(distance>=1)continue;
  const a=opacity*(distance<=hard?1:(1-distance)/(1-hard)),i=y*w+x;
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
 for(let y=b.top;y<b.bottom;y++)for(let x=b.left;x<b.right;x++){
  const i=y*w+x,j=i*4;let remaining=1;
  for(let l=layers.length-1;l>=0;l--){
   const layer=layers[l],weight=Math.max(0,Math.min(remaining,layer.weights[i]));
   const alpha=remaining>1e-6?Math.round(255*weight/remaining):0,d=layer.pixels;
   d[j]=d[j+1]=d[j+2]=alpha;d[j+3]=255;
   remaining-=weight;
  }
 }
}
