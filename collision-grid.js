// Conservative X/Z broad phase. Exact collision and support tests remain unchanged.
// Physics bodies and oversized/invalid colliders are always tested.
export function collisionGrid(items,radius,{dynamicIds=new Set(),walk=false,cellSize=4}={}){
 const cells=new Map(),fallback=[],cache=new Map(),padding=Math.max(0,Number(radius)||0)+.002;
 const key=(x,z)=>x+','+z;
 for(let i=0;i<items.length;i++){
  const d=items[i],cp=d.colliderProfile,mw=d.colliderModelW??d.w,md=d.colliderModelD??d.depth;
  const a=(d.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  let u=0,v=0,hx=d.w/2,hz=d.depth/2;
  if(!walk){
   if(cp){u=cp.x*mw;v=cp.z*md;hx=Math.max(.01,cp.w*mw/2);hz=Math.max(.01,cp.d*md/2)}
   else{hx=Math.max(.01,hx*(d.colliderScale??1));hz=Math.max(.01,hz*(d.colliderScale??1))}
   const shape=d.colliderShape||(d.outdoorKind==='tree'?'cylinder':'box');
   if(['cylinder','sphere','cone'].includes(shape)){const r=cp?cp.r*Math.max(mw,md):d.colliderRadius>0?d.colliderRadius:Math.max(hx,hz);hx=hz=Math.max(hx,hz,r)}
  }
  const x=d.x+u*c+v*s,z=d.z-u*s+v*c,ex=Math.abs(c)*hx+Math.abs(s)*hz+padding,ez=Math.abs(s)*hx+Math.abs(c)*hz+padding;
  const x0=Math.floor((x-ex)/cellSize),x1=Math.floor((x+ex)/cellSize),z0=Math.floor((z-ez)/cellSize),z1=Math.floor((z+ez)/cellSize);
  if(dynamicIds.has(d.id)||![x0,x1,z0,z1].every(Number.isSafeInteger)||x1<x0||z1<z0||(x1-x0+1)*(z1-z0+1)>256){fallback.push(i);continue}
  for(let ix=x0;ix<=x1;ix++)for(let iz=z0;iz<=z1;iz++){const k=key(ix,iz);let a=cells.get(k);if(!a)cells.set(k,a=[]);a.push(i)}
 }
 const fallbackItems=fallback.map(i=>items[i]);let lastKey,lastItems;
 return {query(x,z){if(!Number.isFinite(x)||!Number.isFinite(z))return items;const k=key(Math.floor(x/cellSize),Math.floor(z/cellSize));if(k===lastKey)return lastItems;lastKey=k;const indices=cells.get(k);if(!indices)return lastItems=fallbackItems;let result=cache.get(k);if(!result){result=(fallback.length?[...indices,...fallback].sort((a,b)=>a-b):indices).map(i=>items[i]);cache.set(k,result)}return lastItems=result},get stats(){return {cells:cells.size,fallback:fallback.length,total:items.length}}};
}
