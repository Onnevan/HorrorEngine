import {compressGLB,encodingDimensions} from './ktx2-glb.js?v=6562';
const abortError=()=>new DOMException('Conversión cancelada','AbortError');
export async function convertTexturesToKTX2(blob,{maxSize=2048,signal,onProgress}={}){
 if(![1024,2048,4096].includes(maxSize))throw Error('Resolución KTX2 no válida');
 signal?.throwIfAborted();
 const worker=new Worker(new URL('./ktx2-encoder-worker.js?v=6562',import.meta.url));
 let pending=null,id=0;
 const stop=()=>{pending?.reject(abortError());worker.terminate()};
 signal?.addEventListener('abort',stop,{once:true});
 worker.onmessage=({data})=>{if(pending?.id!==data.id)return;const job=pending;pending=null;clearTimeout(job.timer);if(data.error)job.reject(Error(data.error));else job.resolve(new Uint8Array(data.bytes))};
 worker.onerror=e=>{if(pending){clearTimeout(pending.timer);pending.reject(Error(e.message||'Error del codificador KTX2'));pending=null}};
 async function encode(item){
  signal?.throwIfAborted();
  const bitmap=await createImageBitmap(new Blob([item.bytes],{type:item.mime}),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
  let pixels,dimensions,canvas,preview;
  try{
   dimensions=encodingDimensions(bitmap.width,bitmap.height,maxSize);
   canvas=document.createElement('canvas');canvas.width=dimensions.width;canvas.height=dimensions.height;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas no disponible');
   ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
   if(item.srgb){const c=document.createElement('canvas'),ratio=Math.min(1,128/Math.max(canvas.width,canvas.height));c.width=Math.max(1,Math.round(canvas.width*ratio));c.height=Math.max(1,Math.round(canvas.height*ratio));try{c.getContext('2d').drawImage(canvas,0,0,c.width,c.height);const b=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(b)preview=new Uint8Array(await b.arrayBuffer())}finally{c.width=c.height=1}}
  }finally{bitmap.close();if(canvas)canvas.width=canvas.height=1}
  signal?.throwIfAborted();
  const bytes=await new Promise((resolve,reject)=>{
   const job={id:++id,resolve,reject,timer:setTimeout(()=>{pending=null;worker.terminate();reject(Error('Tiempo agotado al codificar '+item.name))},360000)};pending=job;
   worker.postMessage({id:job.id,pixels:pixels.buffer,...dimensions,srgb:item.srgb,normal:item.normal},[pixels.buffer]);
  });
  return {bytes,preview};
 }
 try{return await compressGLB(await blob.arrayBuffer(),encode,{signal,onProgress})}
 finally{signal?.removeEventListener('abort',stop);if(pending)clearTimeout(pending.timer);worker.terminate()}
}
