// Classic worker: Basis Universal Emscripten distributes a classic script.
const base='https://cdn.jsdelivr.net/npm/@loaders.gl/textures@4.3.4/dist/libs/';
let runtime;
self.onmessage=async({data})=>{
 try{
  runtime??=(async()=>{
   importScripts(base+'basis_encoder.js');
   const m=await BASIS({locateFile:name=>base+name});m.initializeBasis();
   const {encodeUASTC}=await import('./ktx2-encoder-core.js?v=6562');return {m,encodeUASTC};
  })();
  const {m,encodeUASTC}=await runtime,bytes=encodeUASTC(m,data);
  self.postMessage({id:data.id,bytes:bytes.buffer},[bytes.buffer]);
 }catch(e){self.postMessage({id:data.id,error:String(e?.message||e)})}
};
