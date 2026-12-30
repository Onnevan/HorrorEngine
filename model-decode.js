// Limit simultaneous decoded source images on memory-constrained devices.
// GLTFLoader r183's source cache is preserved; only the timing and size of
// the image returned by it changes. No files or material assignments change.
export function createImageDecodeQueue(limit=1){
 const waiting=[];let active=0,peak=0,completed=0;
 function drain(){
  while(active<limit&&waiting.length){
   const {run,resolve,reject}=waiting.shift();active++;peak=Math.max(peak,active);
   Promise.resolve().then(run).then(resolve,reject).finally(()=>{active--;completed++;drain()});
  }
 }
 return {run:fn=>new Promise((resolve,reject)=>{waiting.push({run:fn,resolve,reject});drain()}),stats:()=>({active,pending:waiting.length,peak,completed})};
}
// Original dimensions keyed by the new image, so glTF sampler/UV clones
// preserve accurate before/after estimates without retaining the old bitmap.
const originalDimensions=new WeakMap();
export const originalImageSize=image=>image&&originalDimensions.get(image);
export function installImageDecodeLimit(parser,{queue,maxSize,makeCanvas=()=>document.createElement('canvas'),closeBitmap=true}){
 if(typeof parser.loadImageSource!=='function')return false;
 const load=parser.loadImageSource.bind(parser);
 parser.loadImageSource=(index,loader)=>queue.run(async()=>{
  const texture=await load(index,loader);
  const image=texture?.image;
  if(!texture||texture.isCompressedTexture||texture.isDataTexture||!image?.width||!image.height||Math.max(image.width,image.height)<=maxSize)return texture;
  // This is executed before GLTFLoader assigns sampler, color space and
  // material role, and before later source-cache clones are requested.
  try{
   const ratio=maxSize/Math.max(image.width,image.height),canvas=makeCanvas();
   canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas 2D no disponible');
   ctx.drawImage(image,0,0,canvas.width,canvas.height);
   originalDimensions.set(canvas,{width:image.width,height:image.height});
   texture.image=canvas;texture.needsUpdate=true;
   // If the host explicitly enables the Three image cache, it still owns
   // the original bitmap and we must not close it.
   if(closeBitmap)try{image.close?.()}catch{}
  }catch(e){console.warn('GLB: textura original conservada',e)}
  return texture;
 });
 return true;
}
