import {cpuTexturePreview} from './ktx2-preview.js?v=6562';
// Small CPU-only orthographic renderer. No WebGL/WebGPU context or resource
// mutation: the scene's PBR textures and geometry remain owned by the editor.
export function makeFrame(width,height){
 const depth=new Float32Array(width*height);depth.fill(-Infinity);
 return {width,height,depth,pixels:new Uint8ClampedArray(width*height*4),covered:0,work:0};
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const wrap=(v,mode)=>mode===1000?v-Math.floor(v):mode===1002?1-Math.abs(((v%2)+2)%2-1):clamp(v,0,1);
function texel(map,u,v){
 if(!map)return -1;
 const x=Math.min(map.w-1,Math.floor(wrap(u,map.wrapS)*map.w)),y=Math.min(map.h-1,Math.floor((map.flipY?1-wrap(v,map.wrapT):wrap(v,map.wrapT))*map.h));
 return ((y*map.w+x)*4);
}
export function rasterTriangle(f,a,b,c,mat,scale=1,sampled=false){
 // Z is camera-space (larger is closer); XY is in screen pixels.
 const abx=b[0]-a[0],aby=b[1]-a[1],acx=c[0]-a[0],acy=c[1]-a[1];
 const area=abx*acy-aby*acx;
 if(!Number.isFinite(area)||Math.abs(area)<1e-8)return;
 const abz=(b[2]-a[2])*scale,acz=(c[2]-a[2])*scale;
 let nx=aby*acz-abz*acy,ny=abz*acx-abx*acz,nz=area;
 // Screen Y is down; orient visible faces toward viewer for two-sided assets.
 if(nz<0){nx=-nx;ny=-ny;nz=-nz}
 const norm=Math.hypot(nx,ny,nz)||1;
 const light=.56+.44*Math.max(0,(-.42*nx+.52*ny+.74*nz)/norm);
 const r=mat.r*light,g=mat.g*light,bl=mat.b*light,map=mat.map,p=f.pixels,zbuf=f.depth,w=f.width,h=f.height;
 const put=(x,y,l0,l1,l2)=>{
  const idx=y*w+x,z=l0*a[2]+l1*b[2]+l2*c[2];if(z<=zbuf[idx])return;
  let tr=255,tg=255,tb=255,alpha=mat.opacity??1;
  if(map){
   const k=texel(map,l0*a[3]+l1*b[3]+l2*c[3],l0*a[4]+l1*b[4]+l2*c[4]);
   tr=map.data[k];tg=map.data[k+1];tb=map.data[k+2];alpha*=map.data[k+3]/255;
  }
  if(alpha<Math.max(.13,mat.alphaTest||0))return;
  const off=idx*4;if(!p[off+3])f.covered++;
  zbuf[idx]=z;p[off]=r*tr/255;p[off+1]=g*tg/255;p[off+2]=bl*tb/255;p[off+3]=255;
 };
 const minX=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),maxX=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0])));
 const minY=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),maxY=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));
 if(maxX<minX||maxY<minY)return;
 const cost=(maxX-minX+1)*(maxY-minY+1);f.work+=cost;
 if(Math.abs(area)<.65||f.work>18000000){
  const x=Math.floor((a[0]+b[0]+c[0])/3),y=Math.floor((a[1]+b[1]+c[1])/3);
  if(x>=0&&x<w&&y>=0&&y<h)put(x,y,1/3,1/3,1/3);
  if(sampled&&Math.abs(area)>.15&&x+1<w&&x>=0&&y>=0&&y<h)put(x+1,y,1/3,1/3,1/3);
  return;
 }
 const inv=1/area;
 for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
  const dx=x+.5-a[0],dy=y+.5-a[1],l1=(dx*acy-dy*acx)*inv,l2=(abx*dy-aby*dx)*inv,l0=1-l1-l2;
  if(l0>=-1e-6&&l1>=-1e-6&&l2>=-1e-6)put(x,y,l0,l1,l2);
 }
}
function mapPixels(tex,memo){
 if(!tex?.image)return null;
 const preview=tex.isCompressedTexture?cpuTexturePreview(tex):null;if(tex.isCompressedTexture&&!preview)return null;
 if(memo.has(tex))return memo.get(tex);
 const image=preview||tex.image,iw=image.width||image.naturalWidth,ih=image.height||image.naturalHeight;
 let result=null,canvas;
 try{
  if(!iw||!ih)throw Error('Mapa sin imagen');
  const ratio=Math.min(1,128/Math.max(iw,ih)),w=Math.max(1,Math.round(iw*ratio)),h=Math.max(1,Math.round(ih*ratio));let data;
  if(image.data){
   const src=image.data,channels=src.length/(iw*ih);
   if(!Number.isInteger(channels)||channels<1||channels>4||src.BYTES_PER_ELEMENT!==1)throw Error('Formato de textura no compatible');
   data=new Uint8ClampedArray(w*h*4);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(Math.min(ih-1,Math.floor((y+.5)*ih/h))*iw+Math.min(iw-1,Math.floor((x+.5)*iw/w)))*channels,j=(y*w+x)*4;
    data[j]=src[i];data[j+1]=channels>=3?src[i+1]:src[i];data[j+2]=channels>=3?src[i+2]:src[i];data[j+3]=channels===4?src[i+3]:255;
   }
  }else{
   canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas no disponible');ctx.drawImage(image,0,0,w,h);data=ctx.getImageData(0,0,w,h).data;
  }
  result={data,w,h,wrapS:tex.wrapS,wrapT:tex.wrapT,flipY:tex.flipY};
 }catch{}finally{if(canvas)canvas.width=canvas.height=1}
 memo.set(tex,result);return result;
}
function color255(color,T){
 if(!color)return [190,198,200];
 const hex=color.getHex(T.SRGBColorSpace);
 return [hex>>16&255,hex>>8&255,hex&255];
}
// Render only the thumbnail, never issue a draw to the scene renderer. Yield
// on large meshes so Pencil input and the viewport remain interactive.
export async function renderThumbnailCPU(T,group,camera,{width=256,height=176,budget=600000,cancelled=()=>false}={}){
 const frame=makeFrame(width,height),meshes=[],maps=new Map(),tmp=new T.Vector3(),uvMat=new T.Matrix3(),mv=new T.Matrix4();
 group.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 let triangles=0;
 group.traverseVisible(o=>{if(o.isMesh&&o.geometry?.attributes.position){meshes.push(o);triangles+=Math.floor((o.geometry.index?.count??o.geometry.attributes.position.count)/3)}});
 const step=Math.max(1,Math.ceil(triangles/budget)),scale=height/(camera.top-camera.bottom),proj=camera.projectionMatrix.elements;
 const points=Array.from({length:3},()=>new Float64Array(5));let n=0,last=performance.now();
 for(const mesh of meshes){
  if(cancelled())throw Error('Miniatura cancelada');
  const geo=mesh.geometry,pos=geo.attributes.position,uv=geo.attributes.uv,vertexColor=geo.attributes.color,index=geo.index,count=index?.count??pos.count;
  const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material],groups=geo.groups.length?geo.groups:[{start:0,count,materialIndex:0}];
  mv.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld);const m=mv.elements,morphed=mesh.morphTargetInfluences?.some(v=>v!==0);
  if(mesh.isSkinnedMesh)mesh.skeleton?.update();
  for(const gr of groups){
   const mat=mats[gr.materialIndex]||mats[0];if(!mat||!mat.visible||mat.opacity===0)continue;
   const map=uv?mapPixels(mat.map,maps):null;
   if(map){const t=mat.map;if(t.matrixAutoUpdate)uvMat.setUvTransform(t.offset.x,t.offset.y,t.repeat.x,t.repeat.y,t.rotation,t.center.x,t.center.y);else uvMat.copy(t.matrix)}
   const uvm=uvMat.elements,base=color255(mat.color,T);
   // Minimum fill for a literally black material, so a valid black model does
   // not look like the old failed black thumbnail.
   const style={r:Math.max(14,base[0]),g:Math.max(14,base[1]),b:Math.max(14,base[2]),map,opacity:mat.opacity,alphaTest:mat.alphaTest};
   const end=Math.min(count,gr.start+gr.count,geo.drawRange.start+geo.drawRange.count),start=Math.max(gr.start,geo.drawRange.start);
   for(let i=start;i+2<end;i+=3*step){
    let vr=0,vg=0,vb=0;
    for(let k=0;k<3;k++){
     const j=index?index.getX(i+k):i+k,p=points[k];
     let x,y,z;
     if(mesh.isSkinnedMesh||morphed){mesh.getVertexPosition(j,tmp);x=tmp.x;y=tmp.y;z=tmp.z}
     else{x=pos.getX(j);y=pos.getY(j);z=pos.getZ(j)}
     const cx=m[0]*x+m[4]*y+m[8]*z+m[12],cy=m[1]*x+m[5]*y+m[9]*z+m[13],cz=m[2]*x+m[6]*y+m[10]*z+m[14];
     p[0]=(cx*proj[0]+proj[12]+1)*width*.5;p[1]=(1-cy*proj[5]-proj[13])*height*.5;p[2]=cz;
     if(map){const u=uv.getX(j),v=uv.getY(j);p[3]=uvm[0]*u+uvm[3]*v+uvm[6];p[4]=uvm[1]*u+uvm[4]*v+uvm[7]}
     if(mat.vertexColors&&vertexColor){vr+=vertexColor.getX(j);vg+=vertexColor.getY(j);vb+=vertexColor.getZ(j)}
    }
    if(mat.vertexColors&&vertexColor){style.r=Math.max(14,base[0]*Math.pow(clamp(vr/3,0,1),.455));style.g=Math.max(14,base[1]*Math.pow(clamp(vg/3,0,1),.455));style.b=Math.max(14,base[2]*Math.pow(clamp(vb/3,0,1),.455))}
    rasterTriangle(frame,points[0],points[1],points[2],style,scale,step>1);
    if((++n&2047)===0&&performance.now()-last>10){if(cancelled())throw Error('Miniatura cancelada');await new Promise(r=>setTimeout(r,0));last=performance.now()}
   }
  }
 }
 if(!frame.covered||cancelled())throw Error('Miniatura vacía o cancelada');
 // All-black texture can be a lost image; render a neutral silhouette rather
 // than persisting a black failure. Do not alter the actual scene texture.
 let bright=false;for(let i=0;i<frame.pixels.length;i+=4)if(frame.pixels[i+3]&&(frame.pixels[i]+frame.pixels[i+1]+frame.pixels[i+2]>12)){bright=true;break}
 if(!bright)for(let i=0;i<frame.pixels.length;i+=4)if(frame.pixels[i+3])frame.pixels.set([80,88,94,255],i);
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 try{
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas no disponible');
  const out=ctx.createImageData(width,height);out.data.set(frame.pixels);ctx.putImageData(out,0,0);
  const check=ctx.getImageData(0,0,width,height).data;
  let valid=false;for(let i=0;i<check.length;i+=4)if(check[i+3]&&(check[i]+check[i+1]+check[i+2]>12)){valid=true;break}
  if(!valid)throw Error('Miniatura ilegible');
  const url=canvas.toDataURL('image/webp',.84);if(!url.startsWith('data:image/'))throw Error('Miniatura ilegible');return url
 }finally{canvas.width=canvas.height=1}
}
