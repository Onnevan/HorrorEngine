// WebGPU failures can arrive synchronously, via rejected promises, or via device.lost.
export function isGPUFault(error){return /(?:this\.)?gl\.getSupportedExtensions|WebGL context lost|Error creating WebGL context|popErrorScope|pushErrorScope|createCommandEncoder|GPUCommandEncoder\s*[.:]\s*finish\b|GPUQueue\s*[.:]\s*submit\b|unable to make command encoder|GPUDevice|device[\s_-]*lost|GPU device.*lost/i.test(String(error?.message||error||''))}
export async function settleGPU(renderer,timeout=300){try{const queue=renderer?.backend?.device?.queue;if(queue?.onSubmittedWorkDone)await Promise.race([queue.onSubmittedWorkDone(),new Promise(resolve=>setTimeout(resolve,timeout))])}catch(e){console.warn('GPU queue',e)}}
export function disposeGPUResources(resources){for(const resource of resources){try{resource?.dispose?.()}catch(e){console.warn('Liberando recurso GPU',e)}}}

export async function waitGPUReady(renderer,timeout=8000){const queue=renderer?.backend?.device?.queue;if(!queue?.onSubmittedWorkDone)return;let timer;try{await Promise.race([queue.onSubmittedWorkDone(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('GPUDevice: tiempo de espera agotado al preparar el render')),timeout)})])}finally{clearTimeout(timer)}}
const releasedRenderers=new WeakSet();
export function releaseRenderer(renderer){if(!renderer||releasedRenderers.has(renderer))return;releasedRenderers.add(renderer);const device=renderer.backend?.device;try{renderer.setAnimationLoop(null)?.catch?.(()=>{})}catch{}disposeGPUResources([renderer]);try{device?.destroy?.()}catch(e){console.warn('Liberando dispositivo GPU',e)}}
export function startupRetryURL(href){const url=new URL(href);if(url.searchParams.get('safe')==='1'||url.searchParams.get('bootRetry')==='1')return null;url.searchParams.set('bootRetry','1');return url}

// Keep at most two submissions outstanding on touch devices. Late callbacks
// from a replaced device cannot release slots or stop the new renderer.
export function frameGate(renderer,onFailure,enabled){
 const queue=renderer.backend?.device?.queue;
 let outstanding=0,closed=false;
 return {
  ready:()=>!closed&&outstanding<2,
  close(){closed=true},
  submitted(){
   if(closed||!enabled||!queue?.onSubmittedWorkDone)return;
   outstanding++;
   let timer;
   const done=error=>{
    if(!timer)return;
    clearTimeout(timer);timer=null;outstanding--;
    if(error&&!closed)onFailure(new Error('GPUDevice: '+(error.message||error)));
   };
   timer=setTimeout(()=>done('La cola no responde'),8000);
   try{queue.onSubmittedWorkDone().then(()=>done(),done)}catch(e){done(e)}
  }
 };
}
