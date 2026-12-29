// Rasterize a completed polyline once, with constant width and continuous
// longitudinal distance. Each pixel chooses the nearest segment, not a pile
// of overlapping dabs. The field is replayable on any terrain resolution.
export const PATH_U_RANGE=32;
export const pathExtent=(w,h)=>Math.max(128,4*(w+h));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function simplifyPath(points,min=.05){
 const result=[];for(const p of points||[]){
  if(!Number.isFinite(p.x)||!Number.isFinite(p.z))continue;
  const last=result.at(-1);if(!last||Math.hypot(p.x-last.x,p.z-last.z)>=min)result.push({x:p.x,z:p.z});
 }
 return result;
}
export function smoothPath(points){
 return points.map((p,i)=>i===0||i===points.length-1?{...p}:{x:(points[i-1].x+2*p.x+points[i+1].x)/4,z:(points[i-1].z+2*p.z+points[i+1].z)/4});
}
export function packPathUV(bytes,i,u,v,extent){
 const a=Math.round(clamp((u+PATH_U_RANGE)/(2*PATH_U_RANGE),0,1)*65535),b=Math.round(clamp(v/extent,0,1)*65535);
 bytes[i]=a>>8;bytes[i+1]=a&255;bytes[i+2]=b>>8;bytes[i+3]=b&255;
}
export function unpackPathUV(bytes,i,extent){
 return [((bytes[i]*256+bytes[i+1])/65535*2-1)*PATH_U_RANGE,(bytes[i+2]*256+bytes[i+3])/65535*extent];
}
export function paintPath(layers,target,stroke,w,h,mw,mh){
 const r=clamp(Number(stroke.r)||0,0,30),opacity=clamp(Number(stroke.alpha)||0,0,1),hard=clamp(Number(stroke.hard)||0,0,1)*.95;
 const pts=simplifyPath(stroke.path);if(!target?.direction||pts.length<2||!r||!opacity)return null;
 const dx=mw/w,dz=mh/h,pad=Math.max(dx,dz)*1.5,reach=r+pad;
 const bounds={left:w,right:0,top:h,bottom:0};
 for(const p of pts){bounds.left=Math.min(bounds.left,clamp(Math.floor((p.x-reach+mw/2)/dx),0,w));bounds.right=Math.max(bounds.right,clamp(Math.ceil((p.x+reach+mw/2)/dx),0,w));bounds.top=Math.min(bounds.top,clamp(Math.floor((p.z-reach+mh/2)/dz),0,h));bounds.bottom=Math.max(bounds.bottom,clamp(Math.ceil((p.z+reach+mh/2)/dz),0,h))}
 const bw=bounds.right-bounds.left,bh=bounds.bottom-bounds.top;if(bw<=0||bh<=0)return null;
 const distances=new Float32Array(bw*bh);distances.fill(Infinity);
 const across=new Float32Array(bw*bh),along=new Float32Array(bw*bh),axis=new Uint16Array(bw*bh);
 let length=r+pad;
 for(let j=1;j<pts.length;j++){
  const a=pts[j-1],b=pts[j],len=Math.hypot(b.x-a.x,b.z-a.z);if(len<1e-6)continue;
  const tx=(b.x-a.x)/len,tz=(b.z-a.z)/len;
  const orient=(Math.round((-tz*.5+.5)*255)<<8)|Math.round((-tx*.5+.5)*255);
  const x0=clamp(Math.floor((Math.min(a.x,b.x)-reach+mw/2)/dx),bounds.left,bounds.right),x1=clamp(Math.ceil((Math.max(a.x,b.x)+reach+mw/2)/dx),bounds.left,bounds.right);
  const y0=clamp(Math.floor((Math.min(a.z,b.z)-reach+mh/2)/dz),bounds.top,bounds.bottom),y1=clamp(Math.ceil((Math.max(a.z,b.z)+reach+mh/2)/dz),bounds.top,bounds.bottom);
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const px=(x+.5)*dx-mw/2-a.x,pz=(y+.5)*dz-mh/2-a.z,t=clamp(px*tx+pz*tz,0,len);
   const dist=Math.hypot(px-t*tx,pz-t*tz),i=(y-bounds.top)*bw+x-bounds.left;
   if(dist>reach||dist>=distances[i])continue;
   distances[i]=dist;across[i]=-px*tz+pz*tx;along[i]=length+(j===1&&t===0||j===pts.length-1&&t===len?px*tx+pz*tz:t);axis[i]=orient;
  }
  length+=len;
 }
 const extent=pathExtent(mw,mh);
 for(let y=bounds.top;y<bounds.bottom;y++)for(let x=bounds.left;x<bounds.right;x++){
  const k=(y-bounds.top)*bw+x-bounds.left,dist=distances[k],i=y*w+x;
  if(!Number.isFinite(dist))continue;
  // Extend the UV field a texel outside the painted edge for linear filtering,
  // but do not modify an older visible path outside the new stroke.
  if(dist<r||target.weights[i]<1e-6){
   packPathUV(target.direction.pixels,i*4,across[k],along[k],extent);
   target.pixels[i*4+1]=axis[k]>>8;target.pixels[i*4+2]=axis[k]&255;
  }
  if(dist>=r)continue;
  const d=dist/r,a=opacity*(d<=hard?1:(1-d)/(1-hard));
  for(const layer of layers){const before=layer.weights[i],after=before*(1-a)+(layer===target?a:0);layer.weights[i]=after;layer.total+=after-before}
 }
 return bounds;
}
