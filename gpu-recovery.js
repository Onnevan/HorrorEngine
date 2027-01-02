// WebGPU failures can arrive synchronously, via rejected promises, or via device.lost.
export function isGPUFault(error){return /(?:this\.)?gl\.getSupportedExtensions|WebGL context lost|Error creating WebGL context|popErrorScope|pushErrorScope|createCommandEncoder|GPUCommandEncoder\s*[.:]\s*finish\b|GPUQueue\s*[.:]\s*submit\b|unable to make command encoder|GPUDevice|device[\s_-]*lost|GPU device.*lost/i.test(String(error?.message||error||''))}
export async function settleGPU(renderer,timeout=300){try{const queue=renderer?.backend?.device?.queue;if(queue?.onSubmittedWorkDone)await Promise.race([queue.onSubmittedWorkDone(),new Promise(resolve=>setTimeout(resolve,timeout))])}catch(e){console.warn('GPU queue',e)}}
export function disposeGPUResources(resources){for(const resource of resources){try{resource?.dispose?.()}catch(e){console.warn('Liberando recurso GPU',e)}}}

export async function waitGPUReady(renderer,timeout=8000){const queue=renderer?.backend?.device?.queue;if(!queue?.onSubmittedWorkDone)return;let timer;try{await Promise.race([queue.onSubmittedWorkDone(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('GPUDevice: tiempo de espera agotado al preparar el render')),timeout)})])}finally{clearTimeout(timer)}}
const releasedRenderers=new WeakSet();
export function releaseRenderer(renderer){if(!renderer||releasedRenderers.has(renderer))return;releasedRenderers.add(renderer);const device=renderer.backend?.device;try{renderer.setAnimationLoop(null)?.catch?.(()=>{})}catch{}disposeGPUResources([renderer]);try{device?.destroy?.()}catch(e){console.warn('Liberando dispositivo GPU',e)}}
export function startupRetryURL(href){const url=new URL(href);if(url.searchParams.get('safe')==='1'||url.searchParams.get('bootRetry')==='1')return null;url.searchParams.set('bootRetry','1');return url}

// A stalled device cannot be fixed by submitting more work to the same queue.
export function isStalledGPU(error){return /device[\s_-]*lost|GPU device.*lost|context lost|cola no (?:responde|se recuperó)|tiempo de espera agotado|queue.*(?:timeout|not responding|lost)/i.test(String(error?.message||error||''))}
export function gameRestartURL(href,{alreadyRetried=false,preferWebGL=false}={}){
 const url=new URL(href);
 if(url.searchParams.get('safe')==='1')return null;
 if(preferWebGL||alreadyRetried||url.searchParams.get('bootRetry')==='1'){
  url.searchParams.delete('bootRetry');url.searchParams.set('safe','1');
 }else url.searchParams.set('bootRetry','1');
 return url;
}
// Bound submissions and ignore callbacks from a closed renderer. Safari may
// suspend the GPU while its document is in the background.
export function frameGate(renderer,onFailure,enabled,{maxOutstanding=2,timeoutMs=8000,paused=()=>false}={}){
 const queue=renderer.backend?.device?.queue;
 const pending=new Set();let closed=false,lastQueueMs=null;
 return {
  ready:(limit=maxOutstanding)=>!closed&&pending.size<Math.min(limit,maxOutstanding)&&!paused(),
  get queueMs(){return lastQueueMs},get pending(){return pending.size},
  close(){closed=true;for(const job of pending)clearTimeout(job.timer);pending.clear()},
  submitted(){
   if(closed||!enabled||!queue?.onSubmittedWorkDone||pending.size>=maxOutstanding)return;
   const job={timer:null,start:performance.now()};pending.add(job);
   const done=error=>{
    if(!pending.delete(job))return;
    if(!error)lastQueueMs=Math.round((performance.now()-job.start)*10)/10;
    clearTimeout(job.timer);
    if(error&&!closed)onFailure(new Error('GPUDevice: '+(error.message||error)));
   };
   const watch=()=>{job.timer=setTimeout(()=>{if(paused())watch();else done('La cola no responde')},timeoutMs)};
   watch();
   try{queue.onSubmittedWorkDone().then(()=>done(),done)}catch(e){done(e)}
  }
 };
}
