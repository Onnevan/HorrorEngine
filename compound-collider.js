// Static GLB surface proxy. Work in fitted entity-local metres, Y up.
export function compound(d){
 if(d.physicsDynamic||d.terrain||d.idleClip||d.navMode&&d.navMode!=='off'||!['GLB','Mesa','Caja'].includes(d.type))return false;
 if(d.colliderShape)return d.colliderShape==='compound';
 return !d.colliderProfile&&!['tree','scatter','animal'].includes(d.outdoorKind)&&
  (d.outdoorKind==='cabin'||(d.type==='GLB'&&d.w>=4&&d.depth>=4&&d.h>=2.4));
}
function clip(poly,axis,t,sign){
 const out=[];let a=poly[poly.length-1];
 for(const b of poly){
  const u=(a[axis]-t)*sign,v=(b[axis]-t)*sign;
  if((u<0)!==(v<0)){
   const f=u/(u-v);out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]);
  }
  if(v>=0)out.push(b);a=b;
 }
 return out;
}
export function voxelize(bounds,triangles,step=.2,opening=null){
 const [x0,y0,z0,x1,y1,z1]=bounds;
 const dims=[x1-x0,y1-y0,z1-z0];
 if(!dims.every(v=>Number.isFinite(v)&&v>=0))throw Error('Geometría no válida');
 let size=Math.max(.08,Math.min(.6,+step||.2),...dims.map(v=>v/256));
 let nx,ny,nz,dy;
 do{
  dy=size*.5;nx=1+Math.floor(dims[0]/size);ny=1+Math.floor(dims[1]/dy);nz=1+Math.floor(dims[2]/size);
  if(nx*ny*nz<=2400000)break;
  size*=1.14;
 }while(true);
 const layer=nx*nz,grid=new Uint8Array(layer*ny);
 const ix=x=>Math.min(nx-1,Math.max(0,Math.floor((x-x0)/size)));
 const iz=z=>Math.min(nz-1,Math.max(0,Math.floor((z-z0)/size)));
 const iy=y=>Math.min(ny-1,Math.max(0,Math.floor((y-y0)/dy)));
 triangles((a,b,c)=>{
  const left=ix(Math.min(a[0],b[0],c[0])),right=ix(Math.max(a[0],b[0],c[0]));
  const poly=[a,b,c];
  for(let i=left;i<=right;i++){
   const col=left===right?poly:clip(clip(poly,0,x0+i*size,1),0,x0+(i+1)*size,-1);
   if(!col.length)continue;
   let lo=Infinity,hi=-Infinity;
   for(const p of col){lo=Math.min(lo,p[2]);hi=Math.max(hi,p[2])}
   const start=iz(lo),end=iz(hi);
   for(let j=start;j<=end;j++){
    const section=start===end?col:clip(clip(col,2,z0+j*size,1),2,z0+(j+1)*size,-1);
    let low=Infinity,high=-Infinity;
    for(const p of section){low=Math.min(low,p[1]);high=Math.max(high,p[1])}
    if(!section.length)continue;
    for(let k=iy(low),top=iy(high);k<=top;k++)grid[i+j*nx+k*layer]=1;
   }
  }
 });
 if(opening){
  const {x,z,w,depth,bottom,h}=opening;
  for(let k=0;k<ny;k++){
   const y=y0+(k+.5)*dy;if(y<bottom||y>bottom+h)continue;
   for(let j=0;j<nz;j++)if(Math.abs(z0+(j+.5)*size-z)<=depth/2)
    for(let i=0;i<nx;i++)if(Math.abs(x0+(i+.5)*size-x)<=w/2)grid[i+j*nx+k*layer]=0;
  }
 }
 const boxes=[];
 for(let k=0;k<ny;k++)for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const start=k*layer+j*nx+i;if(!grid[start])continue;
  let w=1,d=1,h=1;
  while(i+w<nx&&grid[start+w])w++;
  rows:while(j+d<nz){for(let a=0;a<w;a++)if(!grid[start+d*nx+a])break rows;d++}
  levels:while(k+h<ny){for(let b=0;b<d;b++)for(let a=0;a<w;a++)if(!grid[start+h*layer+b*nx+a])break levels;h++}
  for(let b=0;b<h;b++)for(let a=0;a<d;a++){
   const base=start+b*layer+a*nx;grid.fill(0,base,base+w);
  }
  boxes.push({x:x0+(i+w/2)*size,y:y0+(k+h/2)*dy,z:z0+(j+d/2)*size,w:w*size,h:h*dy,depth:d*size});
 }
 return boxes;
}
export function worldBoxes(d,boxes){
 const a=(d.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 return boxes.map(b=>({...b,id:d.id,type:'GLB',level:d.level,rot:d.rot||0,colliderShape:'box',
 x:d.x+b.x*c+b.z*s,z:d.z-b.x*s+b.z*c,y:d.y+b.y}));
}
const cache=new Map();
export function proxyBoxes(T,d,g,src){
 const key=JSON.stringify([src,d.w,d.h,d.depth,d.visualScale,d.visual?.rotation,d.visual?.fit,d.proxyStep,d.proxyOpening]);
 if(cache.has(key))return cache.get(key);
 g.updateWorldMatrix(true,true);
 const inv=g.parent?g.parent.matrixWorld.clone().invert():new T.Matrix4(),parts=[],bounds=new T.Box3();
 g.traverseVisible(o=>{
  if(!o.isMesh||o.isSkinnedMesh||!o.geometry?.attributes.position)return;
  const geo=o.geometry,m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);
  if(!geo.boundingBox)geo.computeBoundingBox();
  bounds.union(geo.boundingBox.clone().applyMatrix4(m));parts.push([geo,m]);
 });
 if(!parts.length)throw Error("Sin geometría estática");
 const boxes=voxelize([...bounds.min.toArray(),...bounds.max.toArray()],emit=>{
  const v=new T.Vector3();
  for(const [geo,m] of parts){
   const pos=geo.attributes.position,idx=geo.index,n=idx?idx.count:pos.count;
   const point=i=>v.fromBufferAttribute(pos,idx?idx.getX(i):i).applyMatrix4(m).toArray();
   for(let i=0;i+2<n;i+=3)emit(point(i),point(i+1),point(i+2));
  }
 },d.proxyStep||.3,d.proxyOpening);
 if(cache.size>=20)cache.delete(cache.keys().next().value);
 cache.set(key,boxes);return boxes;
}

export function preview(T,boxes){
 const points=new Float32Array(boxes.length*72);let i=0;
 for(const b of boxes){
  for(const axis of [1,2,4])for(let n=0;n<8;n++)if(!(n&axis))for(const p of [n,n|axis]){
   points[i++]=b.x+(p&1?.5:-.5)*b.w;
   points[i++]=b.y+(p&2?.5:-.5)*b.h;
   points[i++]=b.z+(p&4?.5:-.5)*b.depth;
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(points,3));
 const line=new T.LineSegments(geo,new T.LineBasicMaterial({color:0x45e6ce,transparent:true,opacity:.48,depthWrite:false}));
 line.userData={colliderOutline:true,compound:true,count:boxes.length};
 line.raycast=()=>{};
 return line;
}